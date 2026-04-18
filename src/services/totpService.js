/**
 * TOTP Service
 * Handles Time-based One-Time Password (TOTP) generation, QR code creation, and verification
 * Complies with RFC 6238 standard
 * @module services/totpService
 */

import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { encryptText, decryptText } from './encryptionService.js';
import crypto from 'crypto';

// TOTP configuration
const TOTP_ISSUER = process.env.TOTP_ISSUER || '安寧照護 LINE Bot';
const TOTP_WINDOW = parseInt(process.env.TOTP_WINDOW || '1', 10); // ±1 time window (30 seconds each)

// Master key for encrypting TOTP secrets
// Use the same master key approach as keyManagementService
const MASTER_KEY_ENV = 'ENCRYPTION_MASTER_KEY';

/**
 * Get master key for encrypting TOTP secrets
 * @returns {Buffer} Master key (32 bytes)
 */
function getMasterKey() {
  const masterKeyBase64 = process.env[MASTER_KEY_ENV];
  
  if (!masterKeyBase64) {
    throw new Error(`環境變數 ${MASTER_KEY_ENV} 未設定。請在 .env 檔案中設定主金鑰。`);
  }
  
  try {
    return Buffer.from(masterKeyBase64, 'base64');
  } catch (error) {
    throw new Error(`主金鑰格式錯誤：必須為 Base64 編碼的 32 字節金鑰`);
  }
}

/**
 * Generate a new TOTP secret
 * @returns {string} TOTP secret (base32 encoded)
 */
export function generateSecret() {
  return authenticator.generateSecret();
}

/**
 * Generate QR Code data URL for TOTP setup
 * @param {string} secret - TOTP secret
 * @param {string} userId - User ID (LINE User ID)
 * @param {string} [accountName] - Account name (optional, defaults to userId)
 * @returns {Promise<string>} QR Code data URL (base64 image)
 */
export async function generateQRCode(secret, userId, accountName = null) {
  const account = accountName || userId;
  const otpauthUrl = authenticator.keyuri(account, TOTP_ISSUER, secret);
  
  try {
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      width: 300,
      margin: 2
    });
    
    return qrCodeDataUrl;
  } catch (error) {
    throw new Error(`QR Code 生成失敗：${error.message}`);
  }
}

/**
 * Verify TOTP token
 * @param {string} secret - TOTP secret
 * @param {string} token - TOTP token to verify
 * @returns {boolean} Whether token is valid
 */
export function verifyToken(secret, token) {
  try {
    return authenticator.check(token, secret, {
      window: TOTP_WINDOW // Allow ±1 time window (30 seconds each)
    });
  } catch (error) {
    console.error('TOTP 驗證錯誤:', error);
    return false;
  }
}

/**
 * Encrypt TOTP secret for storage
 * @param {string} secret - TOTP secret (base32)
 * @returns {Promise<Object>} Encrypted secret with IV, tag, and checksum
 */
export async function encryptSecret(secret) {
  if (!secret || typeof secret !== 'string') {
    throw new Error('TOTP secret 必須是字串');
  }
  
  const masterKey = getMasterKey();
  const encrypted = await encryptText(secret, masterKey);
  
  return {
    encryptedData: encrypted.encryptedData,
    iv: encrypted.iv,
    tag: encrypted.tag,
    checksum: encrypted.checksum
  };
}

/**
 * Decrypt TOTP secret from storage
 * @param {string} encryptedDataBase64 - Base64-encoded encrypted data
 * @param {string} ivBase64 - Base64-encoded IV
 * @param {string} tagBase64 - Base64-encoded tag
 * @param {string} expectedChecksum - Expected SHA-256 checksum (optional)
 * @returns {Promise<string>} Decrypted TOTP secret
 */
export async function decryptSecret(encryptedDataBase64, ivBase64, tagBase64, expectedChecksum = null) {
  if (!encryptedDataBase64 || !ivBase64 || !tagBase64) {
    throw new Error('缺少必要的加密資料');
  }
  
  const masterKey = getMasterKey();
  const decrypted = await decryptText(
    encryptedDataBase64,
    masterKey,
    ivBase64,
    tagBase64,
    expectedChecksum,
    false // Don't parse as JSON
  );
  
  return decrypted;
}

/**
 * Format encrypted secret for database storage
 * @param {Object} encrypted - Encrypted secret object
 * @returns {string} Formatted string for database storage
 */
export function formatEncryptedSecretForStorage(encrypted) {
  // Store as: encryptedData:iv:tag:checksum
  return `${encrypted.encryptedData}:${encrypted.iv}:${encrypted.tag}:${encrypted.checksum}`;
}

/**
 * Parse encrypted secret from database storage
 * @param {string} stored - Stored encrypted secret string
 * @returns {Object} Parsed encrypted secret object
 */
export function parseEncryptedSecretFromStorage(stored) {
  const parts = stored.split(':');
  
  if (parts.length !== 4) {
    throw new Error('加密的 TOTP secret 格式錯誤');
  }
  
  return {
    encryptedData: parts[0],
    iv: parts[1],
    tag: parts[2],
    checksum: parts[3]
  };
}

