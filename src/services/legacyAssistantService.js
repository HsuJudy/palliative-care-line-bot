/**
 * Legacy Assistant Service
 * Handles funeral preferences and digital legacy account management
 * @module services/legacyAssistantService
 */

import { getDatabase } from '../database/db.js';
import { 
  createFuneralPreferenceId, 
  validateFuneralPreference,
  FuneralStyles 
} from '../models/funeralPreference.js';
import { 
  createDigitalLegacyAccountId, 
  validateDigitalLegacyAccount,
  Platforms,
  ActionPreferences 
} from '../models/digitalLegacyAccount.js';
import { saveConversationState, getConversationState } from './conversationStateService.js';
import { FlowTypes } from '../models/conversationState.js';
import { encryptText, decryptText } from './encryptionService.js';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Start funeral preference flow
 * @param {string} userId - LINE User ID
 * @returns {Promise<Object>} Initial state
 */
export async function startFuneralFlow(userId) {
  if (!userId) {
    throw new Error('缺少用戶 ID');
  }

  // Initialize conversation state
  await saveConversationState(userId, FlowTypes.FUNERAL, 0, {
    step: 'style_selection',
    preferences: {}
  });

  return {
    styles: Object.values(FuneralStyles),
    currentStep: 'style_selection'
  };
}

/**
 * Save funeral preference
 * @param {string} userId - LINE User ID
 * @param {Object} preference - Preference data
 * @returns {Promise<Object>} Saved preference
 */
export async function saveFuneralPreference(userId, preference) {
  if (!userId) {
    throw new Error('缺少用戶 ID');
  }

  const validation = validateFuneralPreference({ ...preference, userId });
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const db = getDatabase();
  
  // Check if user already has a preference
  const existingStmt = db.prepare(`
    SELECT id FROM funeral_preferences
    WHERE user_id = ? AND status != 'archived'
    ORDER BY created_at DESC
    LIMIT 1
  `);
  const existing = existingStmt.get(userId);

  let preferenceId;
  if (existing) {
    // Update existing
    preferenceId = existing.id;
    const updateStmt = db.prepare(`
      UPDATE funeral_preferences
      SET style = ?, preferred_date = ?, location = ?, participant_count = ?,
          special_requests = ?, notes = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    updateStmt.run(
      preference.style || null,
      preference.preferredDate || null,
      preference.location || null,
      preference.participantCount || null,
      preference.specialRequests || null,
      preference.notes || null,
      preference.status || 'draft',
      preferenceId
    );
  } else {
    // Create new
    preferenceId = createFuneralPreferenceId(userId);
    const insertStmt = db.prepare(`
      INSERT INTO funeral_preferences 
      (id, user_id, style, preferred_date, location, participant_count, 
       special_requests, notes, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `);
    
    insertStmt.run(
      preferenceId,
      userId,
      preference.style || null,
      preference.preferredDate || null,
      preference.location || null,
      preference.participantCount || null,
      preference.specialRequests || null,
      preference.notes || null,
      preference.status || 'draft'
    );
  }

  return await getFuneralPreference(userId);
}

/**
 * Get funeral preference for a user
 * @param {string} userId - LINE User ID
 * @returns {Promise<Object|null>} Preference object or null
 */
export async function getFuneralPreference(userId) {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, user_id as userId, style, preferred_date as preferredDate,
           location, participant_count as participantCount,
           special_requests as specialRequests, notes, status,
           created_at as createdAt, updated_at as updatedAt
    FROM funeral_preferences
    WHERE user_id = ? AND status != 'archived'
    ORDER BY created_at DESC
    LIMIT 1
  `);
  
  return stmt.get(userId) || null;
}

/**
 * Start digital legacy flow
 * @param {string} userId - LINE User ID
 * @returns {Promise<Object>} Initial state with platform options
 */
export async function startDigitalLegacyFlow(userId) {
  if (!userId) {
    throw new Error('缺少用戶 ID');
  }

  // Initialize conversation state
  await saveConversationState(userId, FlowTypes.DIGITAL_LEGACY, 0, {
    step: 'platform_selection',
    accounts: []
  });

  return {
    platforms: Object.values(Platforms),
    actionPreferences: Object.values(ActionPreferences),
    currentStep: 'platform_selection'
  };
}

/**
 * Save digital legacy account
 * @param {string} userId - LINE User ID
 * @param {Object} accountData - Account data
 * @returns {Promise<Object>} Saved account
 */
export async function saveDigitalLegacyAccount(userId, accountData) {
  if (!userId) {
    throw new Error('缺少用戶 ID');
  }

  // Encrypt sensitive data if encryption key is available
  let encryptedAccountIdentifier = accountData.accountIdentifier || null;
  let encryptedDelegateContact = accountData.delegateContact || null;

  if (process.env.ENCRYPTION_KEY && encryptedAccountIdentifier) {
    try {
      const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
      const encrypted = await encryptText(encryptedAccountIdentifier, key);
      // Store as JSON string containing encrypted data, IV, tag, and checksum
      encryptedAccountIdentifier = JSON.stringify(encrypted);
    } catch (error) {
      console.warn('Failed to encrypt account identifier:', error.message);
      // Store unencrypted if encryption fails (not ideal but allows graceful degradation)
    }
  }

  if (process.env.ENCRYPTION_KEY && encryptedDelegateContact) {
    try {
      const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
      const encrypted = await encryptText(encryptedDelegateContact, key);
      encryptedDelegateContact = JSON.stringify(encrypted);
    } catch (error) {
      console.warn('Failed to encrypt delegate contact:', error.message);
    }
  }

  const validation = validateDigitalLegacyAccount({ ...accountData, userId });
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const db = getDatabase();
  const accountId = createDigitalLegacyAccountId(userId, accountData.platform);

  const insertStmt = db.prepare(`
    INSERT INTO digital_legacy_accounts 
    (id, user_id, platform, account_identifier, preferred_action,
     delegate_user_id, delegate_name, delegate_contact, notes, status,
     created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `);
  
  insertStmt.run(
    accountId,
    userId,
    accountData.platform,
    encryptedAccountIdentifier,
    accountData.preferredAction,
    accountData.delegateUserId || null,
    accountData.delegateName || null,
    encryptedDelegateContact,
    accountData.notes || null,
    accountData.status || 'pending'
  );

  return await getDigitalLegacyAccount(accountId);
}

/**
 * Get digital legacy account by ID
 * @param {string} accountId - Account ID
 * @returns {Promise<Object|null>} Account object or null
 */
export async function getDigitalLegacyAccount(accountId) {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, user_id as userId, platform, account_identifier as accountIdentifier,
           preferred_action as preferredAction, delegate_user_id as delegateUserId,
           delegate_name as delegateName, delegate_contact as delegateContact,
           notes, status, created_at as createdAt, updated_at as updatedAt
    FROM digital_legacy_accounts
    WHERE id = ?
  `);
  
  const account = stmt.get(accountId);
  if (!account) {
    return null;
  }

  // Decrypt sensitive data if encryption key is available
  if (process.env.ENCRYPTION_KEY && account.accountIdentifier) {
    try {
      const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
      const encrypted = JSON.parse(account.accountIdentifier);
      account.accountIdentifier = await decryptText(
        encrypted.encryptedData,
        key,
        encrypted.iv,
        encrypted.tag,
        encrypted.checksum
      );
    } catch (error) {
      // If parsing/decryption fails, assume it's plain text (backward compatibility)
      console.warn('Failed to decrypt account identifier:', error.message);
    }
  }

  if (process.env.ENCRYPTION_KEY && account.delegateContact) {
    try {
      const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
      const encrypted = JSON.parse(account.delegateContact);
      account.delegateContact = await decryptText(
        encrypted.encryptedData,
        key,
        encrypted.iv,
        encrypted.tag,
        encrypted.checksum
      );
    } catch (error) {
      console.warn('Failed to decrypt delegate contact:', error.message);
    }
  }

  return account;
}

/**
 * Get all digital legacy accounts for a user
 * @param {string} userId - LINE User ID
 * @returns {Promise<Array>} Array of account objects
 */
export async function getUserDigitalLegacyAccounts(userId) {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, user_id as userId, platform, account_identifier as accountIdentifier,
           preferred_action as preferredAction, delegate_user_id as delegateUserId,
           delegate_name as delegateName, delegate_contact as delegateContact,
           notes, status, created_at as createdAt, updated_at as updatedAt
    FROM digital_legacy_accounts
    WHERE user_id = ?
    ORDER BY created_at DESC
  `);
  
  const accounts = stmt.all(userId);

  // Decrypt sensitive data
  if (process.env.ENCRYPTION_KEY) {
    const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
    for (const account of accounts) {
      if (account.accountIdentifier) {
        try {
          const encrypted = JSON.parse(account.accountIdentifier);
          account.accountIdentifier = await decryptText(
            encrypted.encryptedData,
            key,
            encrypted.iv,
            encrypted.tag,
            encrypted.checksum
          );
        } catch (error) {
          // If parsing/decryption fails, assume it's plain text
          console.warn('Failed to decrypt account identifier:', error.message);
        }
      }
      if (account.delegateContact) {
        try {
          const encrypted = JSON.parse(account.delegateContact);
          account.delegateContact = await decryptText(
            encrypted.encryptedData,
            key,
            encrypted.iv,
            encrypted.tag,
            encrypted.checksum
          );
        } catch (error) {
          console.warn('Failed to decrypt delegate contact:', error.message);
        }
      }
    }
  }

  return accounts;
}

/**
 * Get digital legacy delegation template
 * @returns {Promise<Object>} Template information with content
 */
export async function getDigitalLegacyDelegationTemplate() {
  const templatePath = join(__dirname, '..', '..', 'templates', 'digital-legacy-delegation.md');
  
  try {
    const templateContent = readFileSync(templatePath, 'utf8');
    return {
      templateUrl: '/templates/digital-legacy-delegation.md',
      description: '數位遺產委託書範本',
      content: templateContent,
      format: 'markdown'
    };
  } catch (error) {
    console.warn('Failed to read template file:', error.message);
    return {
      templateUrl: '/templates/digital-legacy-delegation.md',
      description: '數位遺產委託書範本',
      content: null,
      format: 'markdown'
    };
  }
}

