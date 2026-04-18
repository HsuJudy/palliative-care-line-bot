/**
 * Encryption Routes
 * Handles encryption/decryption API endpoints
 * @module routes/encryption
 */

import express from 'express';
import { storeEncryptedFile, retrieveEncryptedFile, deleteEncryptedFile, encryptedFileExists } from '../services/fileStorageService.js';
import { rotateKey, listKeys, initializeDefaultKey } from '../services/keyManagementService.js';
import { getAccessLogs, getUserAccessLogs, authorizeAndLog } from '../services/accessControlService.js';
import { isValidFileType, isValidAction } from '../models/encryption.js';
import { requireAdmin } from '../middleware/adminAuth.js';

const router = express.Router();

/**
 * Get client IP address from request
 * @param {Object} req - Express request object
 * @returns {string} IP address
 */
function getClientIp(req) {
  return req.ip || 
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.connection?.remoteAddress ||
    'unknown';
}

/**
 * POST /api/encryption/encrypt
 * Encrypt file (internal use)
 * Note: This is typically called internally by other services, not directly by clients
 */
router.post('/encrypt', async (req, res) => {
  try {
    const { recordingId, fileType, filePath } = req.body;
    
    if (!recordingId || !fileType || !filePath) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：recordingId, fileType, filePath'
      });
    }
    
    if (!isValidFileType(fileType)) {
      return res.status(400).json({
        status: 'error',
        message: `無效的檔案類型：${fileType}`
      });
    }
    
    const result = await storeEncryptedFile(recordingId, fileType, filePath);
    
    res.json({
      status: 'success',
      encryptedFilePath: result.encryptedFilePath,
      encryptionKeyId: result.encryptionKeyId,
      iv: result.iv,
      tag: result.tag,
      checksum: result.checksum,
      fileSizeBytes: result.fileSizeBytes
    });
  } catch (error) {
    console.error('Encryption error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '加密失敗'
    });
  }
});

/**
 * POST /api/encryption/decrypt
 * Decrypt file (requires authorization)
 */
router.post('/decrypt', async (req, res) => {
  try {
    const { recordingId, fileType, userId } = req.body;
    
    if (!recordingId || !fileType || !userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：recordingId, fileType, userId'
      });
    }
    
    if (!isValidFileType(fileType)) {
      return res.status(400).json({
        status: 'error',
        message: `無效的檔案類型：${fileType}`
      });
    }
    
    // Authorize and log access
    const authorized = await authorizeAndLog(
      userId,
      recordingId,
      'decrypt',
      fileType,
      {
        ipAddress: getClientIp(req),
        userAgent: req.headers['user-agent']
      }
    );
    
    if (!authorized) {
      return res.status(403).json({
        status: 'error',
        message: '無權限存取此檔案'
      });
    }
    
    // Generate temporary output path
    const tempOutputPath = `/tmp/decrypt_${recordingId}_${fileType}_${Date.now()}`;
    
    // Decrypt file
    const result = await retrieveEncryptedFile(recordingId, fileType, tempOutputPath);
    
    // In a production system, you would:
    // 1. Upload to temporary storage (S3, etc.)
    // 2. Generate signed URL with expiration
    // 3. Return URL to client
    
    // For now, we'll return success with file path
    // In production, return a signed URL instead
    res.json({
      status: 'success',
      decryptedFileUrl: tempOutputPath, // TODO: Generate signed URL
      expiresAt: new Date(Date.now() + 3600000).toISOString(), // 1 hour
      checksum: result.checksum,
      verified: result.verified
    });
  } catch (error) {
    console.error('Decryption error:', error);
    
    // Log failed access attempt
    try {
      await authorizeAndLog(
        req.body.userId || 'unknown',
        req.body.recordingId || 'unknown',
        'decrypt',
        req.body.fileType || 'unknown',
        {
          ipAddress: getClientIp(req),
          userAgent: req.headers['user-agent']
        }
      );
    } catch (logError) {
      console.error('Failed to log access:', logError);
    }
    
    res.status(500).json({
      status: 'error',
      message: error.message || '解密失敗'
    });
  }
});

/**
 * POST /api/encryption/rotate-key
 * Rotate encryption key (admin function)
 */
router.post('/rotate-key', requireAdmin, async (req, res) => {
  try {
    const { keyName, force } = req.body;
    
    if (!keyName) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：keyName'
      });
    }
    
    const result = await rotateKey(keyName, force === true);
    
    res.json({
      status: 'success',
      oldKeyId: result.oldKeyId,
      newKeyId: result.newKeyId,
      newVersion: result.newVersion,
      message: '金鑰輪換成功'
    });
  } catch (error) {
    console.error('Key rotation error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '金鑰輪換失敗'
    });
  }
});

/**
 * GET /api/encryption/access-logs
 * Get access logs (admin function)
 */
router.get('/access-logs', requireAdmin, async (req, res) => {
  try {
    const { recordingId, userId, action, limit = 100, offset = 0 } = req.query;
    
    let logs;
    
    if (recordingId) {
      logs = getAccessLogs(recordingId, {
        limit: parseInt(limit),
        offset: parseInt(offset),
        action: action || null,
        userId: userId || null
      });
    } else if (userId) {
      logs = getUserAccessLogs(userId, {
        limit: parseInt(limit),
        offset: parseInt(offset),
        action: action || null
      });
    } else {
      return res.status(400).json({
        status: 'error',
        message: '必須提供 recordingId 或 userId'
      });
    }
    
    res.json({
      status: 'success',
      logs: logs,
      total: logs.length
    });
  } catch (error) {
    console.error('Access logs error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得存取日誌失敗'
    });
  }
});

/**
 * GET /api/encryption/keys
 * List encryption keys (admin function)
 */
router.get('/keys', requireAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    
    const keys = listKeys(status || null);
    
    res.json({
      status: 'success',
      keys: keys,
      total: keys.length
    });
  } catch (error) {
    console.error('List keys error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得金鑰列表失敗'
    });
  }
});

/**
 * GET /api/encryption/file-exists
 * Check if encrypted file exists
 */
router.get('/file-exists', async (req, res) => {
  try {
    const { recordingId, fileType } = req.query;
    
    if (!recordingId || !fileType) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：recordingId, fileType'
      });
    }
    
    if (!isValidFileType(fileType)) {
      return res.status(400).json({
        status: 'error',
        message: `無效的檔案類型：${fileType}`
      });
    }
    
    const exists = encryptedFileExists(recordingId, fileType);
    
    res.json({
      status: 'success',
      exists: exists
    });
  } catch (error) {
    console.error('File exists check error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '檢查檔案存在性失敗'
    });
  }
});

/**
 * POST /api/encryption/initialize-default-key
 * Initialize default encryption key (admin function, one-time setup)
 */
router.post('/initialize-default-key', requireAdmin, async (req, res) => {
  try {
    
    const keyId = await initializeDefaultKey();
    
    res.json({
      status: 'success',
      keyId: keyId,
      message: '預設金鑰初始化成功'
    });
  } catch (error) {
    console.error('Initialize default key error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '預設金鑰初始化失敗'
    });
  }
});

export default router;

