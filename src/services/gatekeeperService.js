/**
 * Gatekeeper Service
 * Handles gatekeeper registration, TOTP setup, and authentication
 * @module services/gatekeeperService
 */

import { getDatabase } from '../database/db.js';
import { generateSecret, encryptSecret, formatEncryptedSecretForStorage } from './totpService.js';
import { encryptText } from './encryptionService.js';
import { getDataEncryptionKey, generateDataEncryptionKey, initializeKeyManagement } from './keyManagementService.js';
import crypto from 'crypto';

const PHONE_NUMBER_KEY_NAME = 'gatekeeper_phone_key';

// Initialize key management on module load
initializeKeyManagement();

/**
 * Get or create phone number encryption key
 * @returns {Promise<Object>} Key information with key buffer
 */
async function getOrCreatePhoneNumberKey() {
  try {
    return await getDataEncryptionKey(PHONE_NUMBER_KEY_NAME);
  } catch (error) {
    // Key doesn't exist or can't be decrypted (wrong master key), create a new one
    if (error.message.includes('找不到活躍的金鑰') || error.message.includes('解密失敗') || error.message.includes('unable to authenticate')) {
      console.log(`建立電話號碼加密金鑰：${PHONE_NUMBER_KEY_NAME}`);
      // If key exists but can't be decrypted, revoke it first
      const db = getDatabase();
      try {
        db.prepare(`
          UPDATE encryption_keys 
          SET status = 'revoked', revoked_at = CURRENT_TIMESTAMP 
          WHERE key_name = ? AND status = 'active'
        `).run(PHONE_NUMBER_KEY_NAME);
      } catch (err) {
        // Ignore if update fails
      }
      return await generateDataEncryptionKey(PHONE_NUMBER_KEY_NAME);
    }
    throw error;
  }
}

/**
 * Register a new gatekeeper
 * @param {string} patientId - Patient ID (de-identified)
 * @param {string} lineUserId - LINE User ID
 * @param {string} [phoneNumber] - Phone number (optional, will be encrypted)
 * @returns {Promise<Object>} Registration result with gatekeeperId and totpSetupUrl
 */
export async function registerGatekeeper(patientId, lineUserId, phoneNumber = null) {
  if (!patientId || !lineUserId) {
    throw new Error('缺少必要參數：patientId, lineUserId');
  }

  const db = getDatabase();

  // Check if gatekeeper already exists
  const existing = db.prepare(`
    SELECT id FROM gatekeepers WHERE line_user_id = ? OR user_id = ?
  `).get(lineUserId, lineUserId);

  if (existing) {
    throw new Error('守門人已註冊');
  }

  // Encrypt phone number if provided
  let phoneNumberEncrypted = null;
  if (phoneNumber) {
    try {
      const keyInfo = await getOrCreatePhoneNumberKey();
      const encrypted = await encryptText(phoneNumber, keyInfo.key);
      phoneNumberEncrypted = formatEncryptedSecretForStorage({
        encryptedData: encrypted.encryptedData,
        iv: encrypted.iv,
        tag: encrypted.tag,
        checksum: encrypted.checksum
      });
    } catch (error) {
      console.warn('電話號碼加密失敗，將不儲存電話號碼:', error);
      // Continue without phone number
    }
  }

  // Generate TOTP secret
  const secret = generateSecret();
  const encrypted = await encryptSecret(secret);
  const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

  // Insert gatekeeper
  const result = db.prepare(`
    INSERT INTO gatekeepers (
      user_id, line_user_id, patient_id, phone_number_encrypted, totp_secret, is_active
    ) VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    lineUserId,
    lineUserId,
    patientId,
    phoneNumberEncrypted,
    encryptedSecretStr,
    1
  );

  return {
    gatekeeperId: result.lastInsertRowid,
    lineUserId: lineUserId,
    totpSetupUrl: `/api/security/totp/setup?userId=${lineUserId}`
  };
}

/**
 * Get gatekeeper by LINE User ID
 * @param {string} lineUserId - LINE User ID
 * @returns {Object|null} Gatekeeper record or null if not found
 */
export function getGatekeeperByLineUserId(lineUserId) {
  const db = getDatabase();
  
  const gatekeeper = db.prepare(`
    SELECT * FROM gatekeepers WHERE line_user_id = ? OR user_id = ?
  `).get(lineUserId, lineUserId);

  return gatekeeper || null;
}

/**
 * Get gatekeeper by ID
 * @param {number} gatekeeperId - Gatekeeper database ID
 * @returns {Object|null} Gatekeeper record or null if not found
 */
export function getGatekeeperById(gatekeeperId) {
  const db = getDatabase();
  
  const gatekeeper = db.prepare(`
    SELECT * FROM gatekeepers WHERE id = ?
  `).get(gatekeeperId);

  return gatekeeper || null;
}

/**
 * Update gatekeeper information
 * @param {number} gatekeeperId - Gatekeeper database ID
 * @param {Object} updates - Fields to update (patientId, phoneNumber, isActive)
 * @returns {Promise<Object>} Updated gatekeeper record
 */
export async function updateGatekeeper(gatekeeperId, updates) {
  const db = getDatabase();

  // Check if gatekeeper exists
  const existing = getGatekeeperById(gatekeeperId);
  if (!existing) {
    throw new Error('守門人不存在');
  }

  // Build update query dynamically
  const fields = [];
  const values = [];

  if (updates.patientId !== undefined) {
    fields.push('patient_id = ?');
    values.push(updates.patientId);
  }

  if (updates.phoneNumber !== undefined) {
    if (updates.phoneNumber === null) {
      fields.push('phone_number_encrypted = NULL');
    } else {
      try {
        const keyInfo = await getOrCreatePhoneNumberKey();
        const encrypted = await encryptText(updates.phoneNumber, keyInfo.key);
        const phoneNumberEncrypted = formatEncryptedSecretForStorage({
          encryptedData: encrypted.encryptedData,
          iv: encrypted.iv,
          tag: encrypted.tag,
          checksum: encrypted.checksum
        });
        fields.push('phone_number_encrypted = ?');
        values.push(phoneNumberEncrypted);
      } catch (error) {
        console.warn('電話號碼加密失敗:', error);
        throw new Error('電話號碼加密失敗');
      }
    }
  }

  if (updates.isActive !== undefined) {
    fields.push('is_active = ?');
    values.push(updates.isActive ? 1 : 0);
  }

  if (fields.length === 0) {
    return existing;
  }

  // Add updated_at
  fields.push('updated_at = CURRENT_TIMESTAMP');
  values.push(gatekeeperId);

  const updateStmt = db.prepare(`
    UPDATE gatekeepers SET ${fields.join(', ')} WHERE id = ?
  `);
  updateStmt.run(...values);

  return getGatekeeperById(gatekeeperId);
}

/**
 * Deactivate gatekeeper
 * @param {number} gatekeeperId - Gatekeeper database ID
 * @returns {Object} Updated gatekeeper record
 */
export async function deactivateGatekeeper(gatekeeperId) {
  return await updateGatekeeper(gatekeeperId, { isActive: false });
}

/**
 * Activate gatekeeper
 * @param {number} gatekeeperId - Gatekeeper database ID
 * @returns {Object} Updated gatekeeper record
 */
export async function activateGatekeeper(gatekeeperId) {
  return await updateGatekeeper(gatekeeperId, { isActive: true });
}

/**
 * List gatekeepers for a patient
 * @param {string} patientId - Patient ID
 * @returns {Array<Object>} List of gatekeeper records
 */
export function listGatekeepersByPatientId(patientId) {
  const db = getDatabase();
  
  const gatekeepers = db.prepare(`
    SELECT id, user_id, line_user_id, patient_id, is_active, created_at, updated_at
    FROM gatekeepers
    WHERE patient_id = ?
    ORDER BY created_at DESC
  `).all(patientId);

  return gatekeepers;
}
