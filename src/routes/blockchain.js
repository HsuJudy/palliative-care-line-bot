/**
 * Blockchain Routes
 * Handles blockchain proof-of-existence API endpoints
 * @module routes/blockchain
 */

import express from 'express';
import {
  createBlockchainProofFromFile,
  createBlockchainProofFromBuffer,
  getBlockchainProof,
  verifyRecordingIntegrity,
  verifyRecordingIntegrityFromBuffer,
  calculateFileHash,
  calculateBufferHash
} from '../services/blockchainService.js';
import { retrieveEncryptedFile } from '../services/fileStorageService.js';
import { getDatabase } from '../database/db.js';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = express.Router();

// Configure multer for file uploads (for verification)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB
  }
});

/**
 * POST /api/blockchain/proof/create
 * Create blockchain proof for a recording
 * Body: { recordingId: string, [filePath: string] }
 */
router.post('/proof/create', async (req, res) => {
  try {
    const { recordingId, filePath } = req.body;

    if (!recordingId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：recordingId'
      });
    }

    // If filePath is provided, use it; otherwise try to find the encrypted file
    let actualFilePath = filePath;
    if (!actualFilePath) {
      const db = getDatabase();
      const fileRecord = db.prepare(`
        SELECT encrypted_file_path FROM encrypted_files
        WHERE recording_id = ? AND file_type = 'audio'
        LIMIT 1
      `).get(recordingId);

      if (!fileRecord) {
        return res.status(404).json({
          status: 'error',
          message: '找不到錄製檔案'
        });
      }

      actualFilePath = fileRecord.encrypted_file_path;
    }

    if (!existsSync(actualFilePath)) {
      return res.status(404).json({
        status: 'error',
        message: '檔案不存在'
      });
    }

    // Create blockchain proof
    const proof = await createBlockchainProofFromFile(recordingId, actualFilePath);

    res.json({
      status: 'success',
      data: {
        proofId: proof.id,
        recordingId: proof.recordingId,
        hashValue: proof.hashValue,
        transactionId: proof.transactionId,
        blockNumber: proof.blockNumber,
        verificationStatus: proof.verificationStatus,
        timestamp: proof.timestamp
      }
    });
  } catch (error) {
    console.error('建立區塊鏈存證失敗:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '建立區塊鏈存證失敗'
    });
  }
});

/**
 * POST /api/blockchain/proof/create-from-buffer
 * Create blockchain proof from uploaded file buffer
 * Body: multipart/form-data with file and recordingId
 */
router.post('/proof/create-from-buffer', upload.single('file'), async (req, res) => {
  try {
    const { recordingId } = req.body;

    if (!recordingId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：recordingId'
      });
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        status: 'error',
        message: '未提供檔案'
      });
    }

    // Create blockchain proof from buffer
    const proof = await createBlockchainProofFromBuffer(recordingId, req.file.buffer);

    res.json({
      status: 'success',
      data: {
        proofId: proof.id,
        recordingId: proof.recordingId,
        hashValue: proof.hashValue,
        transactionId: proof.transactionId,
        blockNumber: proof.blockNumber,
        verificationStatus: proof.verificationStatus,
        timestamp: proof.timestamp
      }
    });
  } catch (error) {
    console.error('建立區塊鏈存證失敗:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '建立區塊鏈存證失敗'
    });
  }
});

/**
 * GET /api/blockchain/proof/:recordingId
 * Get blockchain proof for a recording
 */
router.get('/proof/:recordingId', (req, res) => {
  try {
    const { recordingId } = req.params;

    if (!recordingId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：recordingId'
      });
    }

    const proof = getBlockchainProof(recordingId);

    if (!proof) {
      return res.status(404).json({
        status: 'error',
        message: '找不到區塊鏈存證記錄'
      });
    }

    res.json({
      status: 'success',
      data: {
        proofId: proof.id,
        recordingId: proof.recordingId,
        hashValue: proof.hashValue,
        blockchainNetwork: proof.blockchainNetwork,
        transactionId: proof.transactionId,
        blockNumber: proof.blockNumber,
        blockHash: proof.blockHash,
        timestamp: proof.timestamp,
        verificationStatus: proof.verificationStatus,
        createdAt: proof.createdAt
      }
    });
  } catch (error) {
    console.error('查詢區塊鏈存證失敗:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '查詢區塊鏈存證失敗'
    });
  }
});

/**
 * POST /api/blockchain/proof/verify
 * Verify recording integrity
 * Body: { recordingId: string, [filePath: string] }
 */
router.post('/proof/verify', async (req, res) => {
  try {
    const { recordingId, filePath } = req.body;

    if (!recordingId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：recordingId'
      });
    }

    // If filePath is provided, use it; otherwise try to find the encrypted file
    let actualFilePath = filePath;
    if (!actualFilePath) {
      const db = getDatabase();
      const fileRecord = db.prepare(`
        SELECT encrypted_file_path FROM encrypted_files
        WHERE recording_id = ? AND file_type = 'audio'
        LIMIT 1
      `).get(recordingId);

      if (!fileRecord) {
        return res.status(404).json({
          status: 'error',
          message: '找不到錄製檔案'
        });
      }

      actualFilePath = fileRecord.encrypted_file_path;
    }

    if (!existsSync(actualFilePath)) {
      return res.status(404).json({
        status: 'error',
        message: '檔案不存在'
      });
    }

    // Verify integrity
    const verification = await verifyRecordingIntegrity(recordingId, actualFilePath);

    res.json({
      status: verification.isValid ? 'success' : 'error',
      data: {
        isValid: verification.isValid,
        error: verification.error || null,
        currentHash: verification.currentHash,
        blockchainHash: verification.blockchainHash,
        match: verification.match,
        proof: verification.proof
      }
    });
  } catch (error) {
    console.error('驗證區塊鏈存證失敗:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '驗證區塊鏈存證失敗'
    });
  }
});

/**
 * POST /api/blockchain/proof/verify-from-buffer
 * Verify recording integrity from uploaded file buffer
 * Body: multipart/form-data with file and recordingId
 */
router.post('/proof/verify-from-buffer', upload.single('file'), (req, res) => {
  try {
    const { recordingId } = req.body;

    if (!recordingId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：recordingId'
      });
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        status: 'error',
        message: '未提供檔案'
      });
    }

    // Verify integrity from buffer
    const verification = verifyRecordingIntegrityFromBuffer(recordingId, req.file.buffer);

    res.json({
      status: verification.isValid ? 'success' : 'error',
      data: {
        isValid: verification.isValid,
        error: verification.error || null,
        currentHash: verification.currentHash,
        blockchainHash: verification.blockchainHash,
        match: verification.match,
        proof: verification.proof
      }
    });
  } catch (error) {
    console.error('驗證區塊鏈存證失敗:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '驗證區塊鏈存證失敗'
    });
  }
});

/**
 * POST /api/blockchain/hash/calculate
 * Calculate hash for a file (utility endpoint)
 * Body: multipart/form-data with file
 */
router.post('/hash/calculate', upload.single('file'), async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        status: 'error',
        message: '未提供檔案'
      });
    }

    const hash = calculateBufferHash(req.file.buffer);

    res.json({
      status: 'success',
      data: {
        hashValue: hash,
        algorithm: 'SHA-256',
        fileSize: req.file.size
      }
    });
  } catch (error) {
    console.error('計算 Hash 失敗:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '計算 Hash 失敗'
    });
  }
});

export default router;

