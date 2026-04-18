/**
 * Encryption Data Models
 * @module models/encryption
 */

/**
 * @typedef {Object} EncryptionKey
 * @property {string} id - Unique key identifier
 * @property {string} keyName - Unique key name
 * @property {string} encryptedKey - Base64 encoded encrypted key (encrypted with master key)
 * @property {number} keyVersion - Key version number
 * @property {'AES-256-GCM'} algorithm - Encryption algorithm
 * @property {'active'|'rotated'|'revoked'} status - Key status
 * @property {Date} createdAt - Creation timestamp
 * @property {Date|null} rotatedAt - Rotation timestamp
 * @property {Date|null} revokedAt - Revocation timestamp
 */

/**
 * @typedef {Object} EncryptedFile
 * @property {string} id - Unique file identifier
 * @property {string} recordingId - Recording identifier
 * @property {'audio'|'transcription'|'emotion_analysis'} fileType - File type
 * @property {string|null} originalFilePath - Original file path (before encryption)
 * @property {string} encryptedFilePath - Encrypted file path
 * @property {string} encryptionKeyId - Encryption key ID used
 * @property {string} iv - Base64 encoded Initialization Vector
 * @property {string} tag - Base64 encoded Authentication Tag
 * @property {number} fileSizeBytes - Original file size in bytes
 * @property {string} checksum - SHA-256 hash of original file
 * @property {Date} createdAt - Creation timestamp
 */

/**
 * @typedef {Object} EncryptionResult
 * @property {string} encryptedFilePath - Path to encrypted file
 * @property {string} encryptionKeyId - Key ID used for encryption
 * @property {string} iv - Base64 encoded IV
 * @property {string} tag - Base64 encoded authentication tag
 * @property {string} checksum - SHA-256 hash
 */

/**
 * @typedef {Object} DecryptionResult
 * @property {Buffer} decryptedData - Decrypted data buffer
 * @property {string} checksum - SHA-256 hash of decrypted data
 */

/**
 * @typedef {Object} AccessLog
 * @property {string} id - Unique log identifier
 * @property {string} recordingId - Recording identifier
 * @property {string} userId - User ID (LINE User ID)
 * @property {'encrypt'|'decrypt'|'view'|'delete'} action - Action type
 * @property {'audio'|'transcription'|'emotion_analysis'} fileType - File type
 * @property {string|null} ipAddress - IP address
 * @property {string|null} userAgent - User agent string
 * @property {boolean} success - Whether action succeeded
 * @property {string|null} errorMessage - Error message if failed
 * @property {Date} createdAt - Timestamp
 */

/**
 * Generate a unique encryption key ID
 * @param {string} keyName - Key name
 * @returns {string} Unique key ID
 */
export function createEncryptionKeyId(keyName) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 10);
  return `key_${keyName}_${timestamp}_${random}`;
}

/**
 * Generate a unique encrypted file ID
 * @param {string} recordingId - Recording ID
 * @param {string} fileType - File type
 * @returns {string} Unique encrypted file ID
 */
export function createEncryptedFileId(recordingId, fileType) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 10);
  return `ef_${recordingId}_${fileType}_${timestamp}_${random}`;
}

/**
 * Generate a unique access log ID
 * @returns {string} Unique log ID
 */
export function createAccessLogId() {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 10);
  return `log_${timestamp}_${random}`;
}

/**
 * Validate file type
 * @param {string} fileType - File type to validate
 * @returns {boolean} Whether file type is valid
 */
export function isValidFileType(fileType) {
  return ['audio', 'transcription', 'emotion_analysis'].includes(fileType);
}

/**
 * Validate action type
 * @param {string} action - Action type to validate
 * @returns {boolean} Whether action type is valid
 */
export function isValidAction(action) {
  return ['encrypt', 'decrypt', 'view', 'delete'].includes(action);
}

/**
 * Format file size for display
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

