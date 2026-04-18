/**
 * Key Management Service
 * Handles encryption key lifecycle: generation, storage, rotation, revocation
 * Complies with Taiwan PDPA requirements
 * @module services/keyManagementService
 */

import { getDatabase } from '../database/db.js';
import { generateKey, encryptData, decryptData } from './encryptionService.js';
import crypto from 'crypto';

// Master key is derived from environment variable
// In production, use a proper Key Management Service (KMS) like AWS KMS, Azure Key Vault, etc.
const MASTER_KEY_ENV = 'ENCRYPTION_MASTER_KEY';

/**
 * Get or generate master key from environment variable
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
 * Initialize key management tables in database
 */
export function initializeKeyManagement() {
  const db = getDatabase();
  
  // Create encryption_keys table
  // Note: key_name is not UNIQUE to allow multiple versions (rotated keys keep same name)
  // Application logic ensures only one active key per name
  db.exec(`
    CREATE TABLE IF NOT EXISTS encryption_keys (
      id VARCHAR(255) PRIMARY KEY,
      key_name VARCHAR(100) NOT NULL,
      encrypted_key TEXT NOT NULL,
      key_version INT NOT NULL,
      algorithm VARCHAR(50) DEFAULT 'AES-256-GCM',
      status VARCHAR(20) DEFAULT 'active' CHECK(status IN ('active', 'rotated', 'revoked')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      rotated_at TIMESTAMP NULL,
      revoked_at TIMESTAMP NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_encryption_keys_active_name 
      ON encryption_keys(key_name) WHERE status = 'active';
    CREATE INDEX IF NOT EXISTS idx_encryption_keys_status ON encryption_keys(status);
    CREATE INDEX IF NOT EXISTS idx_encryption_keys_key_name ON encryption_keys(key_name);
  `);
}

/**
 * Generate a new data encryption key
 * @param {string} keyName - Unique name for the key
 * @param {number} keyVersion - Key version (default: 1)
 * @returns {Promise<Object>} Key information with ID and encrypted key
 */
export async function generateDataEncryptionKey(keyName, keyVersion = 1) {
  if (!keyName || typeof keyName !== 'string') {
    throw new Error('金鑰名稱是必填項目');
  }
  
  // Check if active key name already exists (allow rotated/revoked keys to be reused for new versions)
  const db = getDatabase();
  const existing = db.prepare('SELECT id FROM encryption_keys WHERE key_name = ? AND status = ?')
    .get(keyName, 'active');
  
  if (existing) {
    throw new Error(`金鑰名稱已存在：${keyName}`);
  }
  
  // Generate new data encryption key
  const dataKey = generateKey();
  
  // Encrypt data key with master key
  const masterKey = getMasterKey();
  const iv = crypto.randomBytes(12);
  const encrypted = await encryptData(dataKey, masterKey, iv);
  
  // Store encrypted key in database
  const keyId = `key_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  const insertStmt = db.prepare(`
    INSERT INTO encryption_keys (
      id, key_name, encrypted_key, key_version, algorithm, status
    ) VALUES (?, ?, ?, ?, ?, 'active')
  `);
  
  // Store: IV + encrypted key (both base64 encoded, separated by ':')
  const encryptedKeyData = `${iv.toString('base64')}:${encrypted.encryptedData.toString('base64')}:${encrypted.tag.toString('base64')}`;
  
  insertStmt.run(
    keyId,
    keyName,
    encryptedKeyData,
    keyVersion,
    'AES-256-GCM'
  );
  
  return {
    keyId: keyId,
    id: keyId, // Also include id for backwards compatibility
    keyName: keyName,
    keyVersion: keyVersion,
    key: dataKey, // Include the actual key
    status: 'active'
  };
}

/**
 * Get active data encryption key by name
 * @param {string} keyName - Key name
 * @returns {Promise<Buffer>} Decrypted data encryption key
 */
export async function getDataEncryptionKey(keyName) {
  const db = getDatabase();
  const keyRecord = db.prepare(`
    SELECT id, encrypted_key, key_version, status
    FROM encryption_keys
    WHERE key_name = ? AND status = 'active'
    ORDER BY key_version DESC
    LIMIT 1
  `).get(keyName);
  
  if (!keyRecord) {
    throw new Error(`找不到活躍的金鑰：${keyName}`);
  }
  
  // Decrypt data key with master key
  const masterKey = getMasterKey();
  const parts = keyRecord.encrypted_key.split(':');
  
  if (parts.length !== 3) {
    throw new Error(`金鑰儲存格式錯誤：${keyName}`);
  }
  
  const iv = Buffer.from(parts[0], 'base64');
  const encryptedData = Buffer.from(parts[1], 'base64');
  const tag = Buffer.from(parts[2], 'base64');
  
  const decryptedKey = await decryptData(encryptedData, masterKey, iv, tag);
  
  // Get key name from database
  const keyNameRecord = db.prepare('SELECT key_name FROM encryption_keys WHERE id = ?').get(keyRecord.id);
  
  return {
    keyId: keyRecord.id,
    id: keyRecord.id, // Also include id for backwards compatibility
    keyName: keyNameRecord ? keyNameRecord.key_name : keyName,
    key: decryptedKey,
    keyVersion: keyRecord.key_version
  };
}

/**
 * Get data encryption key by ID
 * @param {string} keyId - Key ID
 * @returns {Promise<Buffer>} Decrypted data encryption key
 */
export async function getDataEncryptionKeyById(keyId) {
  const db = getDatabase();
  const keyRecord = db.prepare(`
    SELECT id, encrypted_key, key_name, key_version, status
    FROM encryption_keys
    WHERE id = ?
  `).get(keyId);
  
  if (!keyRecord) {
    throw new Error(`找不到金鑰 ID：${keyId}`);
  }
  
  // Decrypt data key with master key
  const masterKey = getMasterKey();
  const parts = keyRecord.encrypted_key.split(':');
  
  if (parts.length !== 3) {
    throw new Error(`金鑰儲存格式錯誤：${keyId}`);
  }
  
  const iv = Buffer.from(parts[0], 'base64');
  const encryptedData = Buffer.from(parts[1], 'base64');
  const tag = Buffer.from(parts[2], 'base64');
  
  const decryptedKey = await decryptData(encryptedData, masterKey, iv, tag);
  
  return {
    key: decryptedKey,
    id: keyRecord.id,
    keyName: keyRecord.key_name,
    keyVersion: keyRecord.key_version,
    status: keyRecord.status
  };
}

/**
 * Rotate encryption key (create new version, mark old as rotated)
 * @param {string} keyName - Key name to rotate
 * @param {boolean} force - Force rotation even if recent rotation exists
 * @returns {Promise<Object>} New key information
 */
export async function rotateKey(keyName, force = false) {
  const db = getDatabase();
  
  // Get current active key
  const currentKey = db.prepare(`
    SELECT id, key_version, created_at
    FROM encryption_keys
    WHERE key_name = ? AND status = 'active'
    ORDER BY key_version DESC
    LIMIT 1
  `).get(keyName);
  
  if (!currentKey) {
    throw new Error(`找不到活躍的金鑰：${keyName}`);
  }
  
  // Check if rotation is needed (not forced and recently rotated)
  if (!force) {
    const createdAt = new Date(currentKey.created_at);
    const daysSinceCreation = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
    
    if (daysSinceCreation < 1) {
      throw new Error(`金鑰創建時間少於 1 天，請使用 force=true 強制輪換`);
    }
  }
  
  // Mark current key as rotated first (removes it from active unique index)
  const updateStmt = db.prepare(`
    UPDATE encryption_keys
    SET status = 'rotated', rotated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);
  updateStmt.run(currentKey.id);
  
  // Generate new key with incremented version (now that old key is no longer active)
  const newVersion = currentKey.key_version + 1;
  const newKeyInfo = await generateDataEncryptionKey(keyName, newVersion);
  
  return {
    oldKeyId: currentKey.id,
    newKeyId: newKeyInfo.keyId || newKeyInfo.id,
    newVersion: newVersion
  };
}

/**
 * Revoke encryption key (mark as revoked)
 * @param {string} keyId - Key ID to revoke
 * @returns {Promise<Object>} Revocation result
 */
export async function revokeKey(keyId) {
  const db = getDatabase();
  
  // Get the key by ID
  const keyRecord = db.prepare(`
    SELECT id, key_name, key_version
    FROM encryption_keys
    WHERE id = ? AND status = 'active'
  `).get(keyId);
  
  if (!keyRecord) {
    throw new Error(`找不到活躍的金鑰：${keyId}`);
  }
  
  // Revoke the key
  const updateStmt = db.prepare(`
    UPDATE encryption_keys
    SET status = 'revoked', revoked_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);
  const result = updateStmt.run(keyId);
  
  return {
    keyId: keyRecord.id,
    keyName: keyRecord.key_name,
    revokedAt: new Date().toISOString(),
    revokedCount: result.changes
  };
}

/**
 * List all encryption keys
 * @param {string} status - Filter by status (optional)
 * @returns {Array<Object>} List of key records
 */
export function listKeys(status = null) {
  const db = getDatabase();
  
  let query = 'SELECT id, key_name, key_version, algorithm, status, created_at, rotated_at, revoked_at FROM encryption_keys';
  const params = [];
  
  if (status) {
    query += ' WHERE status = ?';
    params.push(status);
  }
  
  query += ' ORDER BY key_name, key_version DESC';
  
  const keys = db.prepare(query).all(...params);
  
  return keys.map(key => ({
    id: key.id,
    keyName: key.key_name,
    keyVersion: key.key_version,
    algorithm: key.algorithm,
    status: key.status,
    createdAt: key.created_at,
    rotatedAt: key.rotated_at,
    revokedAt: key.revoked_at
  }));
}

/**
 * Initialize default encryption key for legacy recordings
 * Creates a default key if it doesn't exist
 * @returns {Promise<string>} Key ID
 */
export async function initializeDefaultKey() {
  const defaultKeyName = 'legacy_recording_key';
  
  try {
    const keyInfo = await getDataEncryptionKey(defaultKeyName);
    return keyInfo.id;
  } catch (error) {
    // Key doesn't exist, create it
    console.log(`建立預設加密金鑰：${defaultKeyName}`);
    const newKey = await generateDataEncryptionKey(defaultKeyName, 1);
    return newKey.id;
  }
}

