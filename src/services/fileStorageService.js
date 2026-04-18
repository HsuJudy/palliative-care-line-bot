/**
 * File Storage Service
 * Handles encrypted file storage and retrieval
 * Integrates with encryption service for PDPA compliance
 * @module services/fileStorageService
 */

import { join, dirname } from 'path';
import { mkdir, stat, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { encryptFile, decryptFile } from './encryptionService.js';
import { getDataEncryptionKey } from './keyManagementService.js';
import { getDatabase } from '../database/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Storage base directory
const STORAGE_BASE_DIR = process.env.ENCRYPTED_STORAGE_PATH || 
  join(__dirname, '..', '..', 'storage', 'encrypted');

// Default encryption key name
const DEFAULT_KEY_NAME = 'legacy_recording_key';

/**
 * Initialize file storage directory structure
 */
export async function initializeStorage() {
  if (!existsSync(STORAGE_BASE_DIR)) {
    await mkdir(STORAGE_BASE_DIR, { recursive: true });
  }
  
  // Create subdirectories
  const subdirs = ['audio', 'transcription', 'emotion_analysis'];
  for (const subdir of subdirs) {
    const dirPath = join(STORAGE_BASE_DIR, subdir);
    if (!existsSync(dirPath)) {
      await mkdir(dirPath, { recursive: true });
    }
  }
}

/**
 * Generate encrypted file path
 * @param {string} recordingId - Recording ID
 * @param {string} fileType - File type ('audio', 'transcription', 'emotion_analysis')
 * @returns {string} Encrypted file path
 */
function getEncryptedFilePath(recordingId, fileType) {
  const fileName = `${recordingId}.encrypted`;
  return join(STORAGE_BASE_DIR, fileType, fileName);
}

/**
 * Store encrypted file
 * @param {string} recordingId - Recording ID
 * @param {string} fileType - File type ('audio', 'transcription', 'emotion_analysis')
 * @param {string} sourceFilePath - Source file path (will be deleted after encryption)
 * @param {string} keyName - Encryption key name (optional, defaults to default key)
 * @returns {Promise<Object>} Encryption result with file path, key ID, IV, tag, checksum
 */
export async function storeEncryptedFile(recordingId, fileType, sourceFilePath, keyName = DEFAULT_KEY_NAME) {
  if (!existsSync(sourceFilePath)) {
    throw new Error(`來源檔案不存在：${sourceFilePath}`);
  }
  
  if (!['audio', 'transcription', 'emotion_analysis'].includes(fileType)) {
    throw new Error(`無效的檔案類型：${fileType}`);
  }
  
  // Get encryption key
  const keyInfo = await getDataEncryptionKey(keyName);
  const encryptionKey = keyInfo.key;
  
  // Generate encrypted file path
  const encryptedFilePath = getEncryptedFilePath(recordingId, fileType);
  
  // Encrypt file
  const encryptionResult = await encryptFile(
    sourceFilePath,
    encryptedFilePath,
    encryptionKey
  );
  
  // Get original file size
  const sourceStats = await stat(sourceFilePath);
  
  // Store encryption metadata in database
  const db = getDatabase();
  const encryptedFileId = `ef_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  
  const insertStmt = db.prepare(`
    INSERT INTO encrypted_files (
      id, recording_id, file_type, original_file_path,
      encrypted_file_path, encryption_key_id, iv, tag,
      file_size_bytes, checksum
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  insertStmt.run(
    encryptedFileId,
    recordingId,
    fileType,
    sourceFilePath,
    encryptedFilePath,
    keyInfo.id,
    encryptionResult.iv.toString('base64'),
    encryptionResult.tag.toString('base64'),
    sourceStats.size,
    encryptionResult.checksum
  );
  
  // Delete source file after successful encryption (optional, can be configured)
  const deleteSource = process.env.DELETE_SOURCE_AFTER_ENCRYPTION !== 'false';
  if (deleteSource) {
    try {
      await unlink(sourceFilePath);
    } catch (error) {
      console.warn(`無法刪除來源檔案 ${sourceFilePath}：${error.message}`);
    }
  }
  
  return {
    encryptedFileId: encryptedFileId,
    encryptedFilePath: encryptedFilePath,
    encryptionKeyId: keyInfo.id,
    iv: encryptionResult.iv.toString('base64'),
    tag: encryptionResult.tag.toString('base64'),
    checksum: encryptionResult.checksum,
    fileSizeBytes: sourceStats.size,
    encryptedFileSizeBytes: encryptionResult.fileSize
  };
}

/**
 * Store encrypted data (text/JSON) as file
 * @param {string} recordingId - Recording ID
 * @param {string} fileType - File type ('audio', 'transcription', 'emotion_analysis')
 * @param {string|Object} data - Data to encrypt (string or JSON object)
 * @param {string} keyName - Encryption key name (optional)
 * @returns {Promise<Object>} Encryption result
 */
export async function storeEncryptedData(recordingId, fileType, data, keyName = DEFAULT_KEY_NAME) {
  if (!['audio', 'transcription', 'emotion_analysis'].includes(fileType)) {
    throw new Error(`無效的檔案類型：${fileType}`);
  }
  
  // Get encryption key
  const keyInfo = await getDataEncryptionKey(keyName);
  const encryptionKey = keyInfo.key;
  
  // Convert data to buffer
  const dataBuffer = typeof data === 'string' 
    ? Buffer.from(data, 'utf8')
    : Buffer.from(JSON.stringify(data), 'utf8');
  
  // Save to temporary file
  const tempFilePath = join(STORAGE_BASE_DIR, 'temp', `${recordingId}_${fileType}_${Date.now()}.tmp`);
  const tempDir = dirname(tempFilePath);
  if (!existsSync(tempDir)) {
    await mkdir(tempDir, { recursive: true });
  }
  
  const fs = await import('fs');
  await fs.promises.writeFile(tempFilePath, dataBuffer);
  
  try {
    // Encrypt and store
    const result = await storeEncryptedFile(recordingId, fileType, tempFilePath, keyName);
    return result;
  } finally {
    // Clean up temp file if it still exists
    if (existsSync(tempFilePath)) {
      try {
        await unlink(tempFilePath);
      } catch (error) {
        // Ignore cleanup errors
      }
    }
  }
}

/**
 * Retrieve and decrypt file
 * @param {string} recordingId - Recording ID
 * @param {string} fileType - File type ('audio', 'transcription', 'emotion_analysis')
 * @param {string} outputFilePath - Output file path for decrypted data
 * @returns {Promise<Object>} Decryption result with checksum
 */
export async function retrieveEncryptedFile(recordingId, fileType, outputFilePath) {
  const db = getDatabase();
  
  // Get encryption metadata
  const fileRecord = db.prepare(`
    SELECT id, encrypted_file_path, encryption_key_id, iv, tag, checksum
    FROM encrypted_files
    WHERE recording_id = ? AND file_type = ?
    ORDER BY created_at DESC
    LIMIT 1
  `).get(recordingId, fileType);
  
  if (!fileRecord) {
    throw new Error(`找不到加密檔案：recordingId=${recordingId}, fileType=${fileType}`);
  }
  
  if (!existsSync(fileRecord.encrypted_file_path)) {
    throw new Error(`加密檔案不存在於檔案系統：${fileRecord.encrypted_file_path}`);
  }
  
  // Get decryption key
  const { getDataEncryptionKeyById } = await import('./keyManagementService.js');
  const keyInfo = await getDataEncryptionKeyById(fileRecord.encryption_key_id);
  
  if (keyInfo.status === 'revoked') {
    throw new Error(`金鑰已被撤銷，無法解密檔案`);
  }
  
  const decryptionKey = keyInfo.key;
  const iv = Buffer.from(fileRecord.iv, 'base64');
  const tag = Buffer.from(fileRecord.tag, 'base64');
  
  // Decrypt file
  const decryptionResult = await decryptFile(
    fileRecord.encrypted_file_path,
    outputFilePath,
    decryptionKey,
    fileRecord.checksum
  );
  
  return {
    decryptedFilePath: outputFilePath,
    checksum: decryptionResult.checksum,
    expectedChecksum: fileRecord.checksum,
    verified: decryptionResult.checksum === fileRecord.checksum
  };
}

/**
 * Retrieve and decrypt data (text/JSON) from file
 * @param {string} recordingId - Recording ID
 * @param {string} fileType - File type ('audio', 'transcription', 'emotion_analysis')
 * @param {boolean} parseJson - Whether to parse as JSON
 * @returns {Promise<string|Object>} Decrypted data
 */
export async function retrieveEncryptedData(recordingId, fileType, parseJson = false) {
  // Create temporary output file
  const tempOutputPath = join(STORAGE_BASE_DIR, 'temp', `decrypt_${recordingId}_${fileType}_${Date.now()}.tmp`);
  const tempDir = dirname(tempOutputPath);
  if (!existsSync(tempDir)) {
    await mkdir(tempDir, { recursive: true });
  }
  
  try {
    // Decrypt to temp file
    await retrieveEncryptedFile(recordingId, fileType, tempOutputPath);
    
    // Read decrypted data
    const fs = await import('fs');
    const data = await fs.promises.readFile(tempOutputPath, 'utf8');
    
    return parseJson ? JSON.parse(data) : data;
  } finally {
    // Clean up temp file
    if (existsSync(tempOutputPath)) {
      try {
        await unlink(tempOutputPath);
      } catch (error) {
        // Ignore cleanup errors
      }
    }
  }
}

/**
 * Delete encrypted file (secure deletion)
 * @param {string} recordingId - Recording ID
 * @param {string} fileType - File type ('audio', 'transcription', 'emotion_analysis')
 * @returns {Promise<Object>} Deletion result
 */
export async function deleteEncryptedFile(recordingId, fileType) {
  const db = getDatabase();
  
  // Get file record
  const fileRecord = db.prepare(`
    SELECT id, encrypted_file_path
    FROM encrypted_files
    WHERE recording_id = ? AND file_type = ?
  `).get(recordingId, fileType);
  
  if (!fileRecord) {
    // File doesn't exist, return gracefully (idempotent operation)
    return {
      deleted: false,
      fileId: null
    };
  }
  
  // Delete from database first
  const deleteStmt = db.prepare('DELETE FROM encrypted_files WHERE id = ?');
  deleteStmt.run(fileRecord.id);
  
  // Delete physical file
  if (existsSync(fileRecord.encrypted_file_path)) {
    await unlink(fileRecord.encrypted_file_path);
  }
  
  return {
    deleted: true,
    fileId: fileRecord.id
  };
}

/**
 * Check if encrypted file exists
 * @param {string} recordingId - Recording ID
 * @param {string} fileType - File type
 * @returns {boolean} Whether file exists
 */
export function encryptedFileExists(recordingId, fileType) {
  const db = getDatabase();
  
  const fileRecord = db.prepare(`
    SELECT id, encrypted_file_path
    FROM encrypted_files
    WHERE recording_id = ? AND file_type = ?
    LIMIT 1
  `).get(recordingId, fileType);
  
  if (!fileRecord) {
    return false;
  }
  
  return existsSync(fileRecord.encrypted_file_path);
}

/**
 * Decrypt file for sending (temporary decryption with access control)
 * Creates a temporary decrypted file that will be cleaned up after use
 * @param {string} recordingId - Recording ID
 * @param {string} fileType - File type ('audio', 'transcription', 'emotion_analysis')
 * @param {Array<string>} recipientIds - Array of authorized recipient user IDs
 * @param {number} expiresInSeconds - Expiration time in seconds (default: 3600 = 1 hour)
 * @returns {Promise<Object>} Temporary file info with path and expiration
 */
export async function decryptFileForSending(recordingId, fileType, recipientIds, expiresInSeconds = 3600) {
  // Verify file exists
  if (!encryptedFileExists(recordingId, fileType)) {
    throw new Error(`找不到加密檔案：recordingId=${recordingId}, fileType=${fileType}`);
  }
  
  // Create temporary output file path
  const tempDir = join(STORAGE_BASE_DIR, 'temp', 'sending');
  if (!existsSync(tempDir)) {
    await mkdir(tempDir, { recursive: true });
  }
  
  const tempFileName = `send_${recordingId}_${fileType}_${Date.now()}_${Math.random().toString(36).substring(7)}.tmp`;
  const tempFilePath = join(tempDir, tempFileName);
  
  // Decrypt file to temporary location
  await retrieveEncryptedFile(recordingId, fileType, tempFilePath);
  
  // Calculate expiration time
  const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);
  
  // Log access (decryption for sending)
  const { authorizeAndLog } = await import('./accessControlService.js');
  for (const recipientId of recipientIds) {
    try {
      await authorizeAndLog(
        recipientId,
        recordingId,
        'decrypt',
        fileType,
        {
          ipAddress: 'internal',
          userAgent: 'trigger-service'
        }
      );
    } catch (error) {
      console.warn(`Failed to log access for recipient ${recipientId}:`, error);
    }
  }
  
  return {
    temporaryFilePath: tempFilePath,
    expiresAt: expiresAt.toISOString(),
    expiresInSeconds: expiresInSeconds
  };
}

/**
 * Clean up temporary decrypted file
 * @param {string} tempFilePath - Temporary file path
 * @returns {Promise<boolean>} Success status
 */
export async function cleanupTemporaryFile(tempFilePath) {
  try {
    if (existsSync(tempFilePath)) {
      await unlink(tempFilePath);
      console.log(`🧹 Cleaned up temporary file: ${tempFilePath}`);
      return true;
    }
    return false;
  } catch (error) {
    console.error(`Failed to cleanup temporary file ${tempFilePath}:`, error);
    return false;
  }
}

/**
 * Clean up expired temporary files in sending directory
 * Removes files older than the expiration time (default: 1 hour)
 * Should be called periodically (e.g., via cron job)
 * @param {number} maxAgeHours - Maximum age in hours (default: 1)
 * @returns {Promise<number>} Number of files cleaned up
 */
export async function cleanupExpiredTemporaryFiles(maxAgeHours = 1) {
  const sendingDir = join(STORAGE_BASE_DIR, 'temp', 'sending');
  if (!existsSync(sendingDir)) {
    return 0;
  }
  
  let cleanedCount = 0;
  const maxAgeMs = maxAgeHours * 60 * 60 * 1000;
  const now = Date.now();
  
  try {
    const fs = await import('fs');
    const files = await fs.promises.readdir(sendingDir);
    
    for (const file of files) {
      const filePath = join(sendingDir, file);
      try {
        const stats = await fs.promises.stat(filePath);
        const fileAge = now - stats.mtimeMs;
        
        // Remove files older than maxAge
        if (fileAge > maxAgeMs) {
          await unlink(filePath);
          cleanedCount++;
          console.log(`🧹 Cleaned up expired temporary file: ${filePath} (age: ${Math.round(fileAge / 1000 / 60)} minutes)`);
        }
      } catch (error) {
        console.warn(`Failed to process temporary file ${filePath}:`, error);
      }
    }
    
    if (cleanedCount > 0) {
      console.log(`✅ Cleaned up ${cleanedCount} expired temporary file(s)`);
    }
  } catch (error) {
    console.error(`Failed to cleanup expired temporary files:`, error);
  }
  
  return cleanedCount;
}

