/**
 * Blockchain Routes Integration Tests
 * Tests for Sprint 6: Blockchain Proof-of-Existence API endpoints
 * @module tests/routes/blockchain.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { getDatabase } from '../../src/database/db.js';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import crypto from 'crypto';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Import router after setting up test environment
const { default: blockchainRouter } = await import('../../src/routes/blockchain.js');

describe('Blockchain Routes', () => {
  let app;
  const testDir = join(__dirname, '..', '..', 'storage', 'test', 'blockchain-routes');
  let testFilePath;
  let testRecordingId;
  let testFileBuffer;

  beforeAll(async () => {
    app = express();
    app.use(express.json());
    app.use('/api/blockchain', blockchainRouter);
    app.use(errorHandler);
    
    // Set testnet mode for blockchain
    process.env.BLOCKCHAIN_NETWORK = 'testnet';
    delete process.env.BLOCKCHAIN_RPC_URL;
  });

  beforeEach(async () => {
    // Create test directory
    if (!existsSync(testDir)) {
      await mkdir(testDir, { recursive: true });
    }

    // Create test file
    testRecordingId = `test_rec_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    testFileBuffer = Buffer.from('Test audio content for blockchain proof API');
    testFilePath = join(testDir, `${testRecordingId}.mp3`);
    await writeFile(testFilePath, testFileBuffer);

    // Clean up any existing test records
    const db = getDatabase();
    db.prepare('DELETE FROM blockchain_proofs WHERE recording_id LIKE ?').run('test_rec_%');
  });

  afterEach(async () => {
    // Clean up test files
    try {
      if (testFilePath && existsSync(testFilePath)) {
        await unlink(testFilePath);
      }
    } catch (error) {
      // Ignore cleanup errors
    }

    // Clean up database records
    try {
      const db = getDatabase();
      db.prepare('DELETE FROM blockchain_proofs WHERE recording_id LIKE ?').run('test_rec_%');
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('POST /api/blockchain/proof/create', () => {
    it('should create blockchain proof with file path', async () => {
      const response = await request(app)
        .post('/api/blockchain/proof/create')
        .send({
          recordingId: testRecordingId,
          filePath: testFilePath
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeDefined();
      expect(response.body.data.proofId).toBeDefined();
      expect(response.body.data.recordingId).toBe(testRecordingId);
      expect(response.body.data.hashValue).toBeDefined();
      expect(response.body.data.hashValue.length).toBe(64);
      expect(response.body.data.transactionId).toBeDefined();
      expect(response.body.data.verificationStatus).toBeDefined();
    });

    it('should create blockchain proof without filePath (uses encrypted_files table)', async () => {
      // First, create an encrypted file record
      const db = getDatabase();
      const encryptedFileId = `ef_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
      db.prepare(`
        INSERT INTO encrypted_files (
          id, recording_id, file_type, encrypted_file_path,
          encryption_key_id, iv, tag, file_size_bytes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        encryptedFileId,
        testRecordingId,
        'audio',
        testFilePath,
        'key_test',
        'iv_test',
        'tag_test',
        testFileBuffer.length
      );

      const response = await request(app)
        .post('/api/blockchain/proof/create')
        .send({
          recordingId: testRecordingId
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeDefined();
    });

    it('should return 400 for missing recordingId', async () => {
      const response = await request(app)
        .post('/api/blockchain/proof/create')
        .send({
          filePath: testFilePath
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('缺少必要參數');
    });

    it('should return 404 for non-existent file', async () => {
      const response = await request(app)
        .post('/api/blockchain/proof/create')
        .send({
          recordingId: testRecordingId,
          filePath: join(testDir, 'non_existent.mp3')
        });

      expect(response.status).toBe(404);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('檔案不存在');
    });

    it('should return 404 for non-existent recording in encrypted_files', async () => {
      const response = await request(app)
        .post('/api/blockchain/proof/create')
        .send({
          recordingId: 'non_existent_recording'
        });

      expect(response.status).toBe(404);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('找不到錄製檔案');
    });
  });

  describe('POST /api/blockchain/proof/create-from-buffer', () => {
    it('should create blockchain proof from uploaded file', async () => {
      const response = await request(app)
        .post('/api/blockchain/proof/create-from-buffer')
        .field('recordingId', testRecordingId)
        .attach('file', testFileBuffer, 'test.mp3');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeDefined();
      expect(response.body.data.proofId).toBeDefined();
      expect(response.body.data.recordingId).toBe(testRecordingId);
      expect(response.body.data.hashValue).toBeDefined();
    });

    it('should return 400 for missing recordingId', async () => {
      const response = await request(app)
        .post('/api/blockchain/proof/create-from-buffer')
        .attach('file', testFileBuffer, 'test.mp3');

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('缺少必要參數');
    });

    it('should return 400 for missing file', async () => {
      const response = await request(app)
        .post('/api/blockchain/proof/create-from-buffer')
        .field('recordingId', testRecordingId);

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('未提供檔案');
    });
  });

  describe('GET /api/blockchain/proof/:recordingId', () => {
    it('should retrieve existing blockchain proof', async () => {
      // First create a proof
      await request(app)
        .post('/api/blockchain/proof/create')
        .send({
          recordingId: testRecordingId,
          filePath: testFilePath
        });

      const response = await request(app)
        .get(`/api/blockchain/proof/${testRecordingId}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeDefined();
      expect(response.body.data.proofId).toBeDefined();
      expect(response.body.data.recordingId).toBe(testRecordingId);
      expect(response.body.data.hashValue).toBeDefined();
      expect(response.body.data.blockchainNetwork).toBeDefined();
      expect(response.body.data.transactionId).toBeDefined();
      expect(response.body.data.timestamp).toBeDefined();
      expect(response.body.data.verificationStatus).toBeDefined();
    });

    it('should return 404 for non-existent proof', async () => {
      const response = await request(app)
        .get('/api/blockchain/proof/non_existent_recording');

      expect(response.status).toBe(404);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('找不到區塊鏈存證記錄');
    });

    it('should return 400 for missing recordingId parameter', async () => {
      const response = await request(app)
        .get('/api/blockchain/proof/');

      expect(response.status).toBe(404); // Express returns 404 for missing route parameter
    });
  });

  describe('POST /api/blockchain/proof/verify', () => {
    it('should verify integrity of unchanged file', async () => {
      // First create a proof
      await request(app)
        .post('/api/blockchain/proof/create')
        .send({
          recordingId: testRecordingId,
          filePath: testFilePath
        });

      const response = await request(app)
        .post('/api/blockchain/proof/verify')
        .send({
          recordingId: testRecordingId,
          filePath: testFilePath
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeDefined();
      expect(response.body.data.isValid).toBe(true);
      expect(response.body.data.match).toBe(true);
      expect(response.body.data.error).toBeNull();
      expect(response.body.data.currentHash).toBeDefined();
      expect(response.body.data.blockchainHash).toBeDefined();
      expect(response.body.data.currentHash).toBe(response.body.data.blockchainHash);
      expect(response.body.data.proof).toBeDefined();
    });

    it('should detect tampered file', async () => {
      // First create a proof
      await request(app)
        .post('/api/blockchain/proof/create')
        .send({
          recordingId: testRecordingId,
          filePath: testFilePath
        });

      // Modify file
      await writeFile(testFilePath, Buffer.from('Tampered content'));

      const response = await request(app)
        .post('/api/blockchain/proof/verify')
        .send({
          recordingId: testRecordingId,
          filePath: testFilePath
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('error');
      expect(response.body.data.isValid).toBe(false);
      expect(response.body.data.match).toBe(false);
      expect(response.body.data.error).toBeDefined();
      expect(response.body.data.currentHash).not.toBe(response.body.data.blockchainHash);
    });

    it('should return error for non-existent proof', async () => {
      const response = await request(app)
        .post('/api/blockchain/proof/verify')
        .send({
          recordingId: 'non_existent',
          filePath: testFilePath
        });

      expect(response.status).toBe(200); // Verification returns error status in body, not HTTP status
      expect(response.body.status).toBe('error');
      expect(response.body.data.isValid).toBe(false);
      expect(response.body.data.error).toContain('找不到區塊鏈存證記錄');
    });

    it('should verify without filePath (uses encrypted_files table)', async () => {
      // First, create an encrypted file record and proof
      const db = getDatabase();
      const encryptedFileId = `ef_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
      db.prepare(`
        INSERT INTO encrypted_files (
          id, recording_id, file_type, encrypted_file_path,
          encryption_key_id, iv, tag, file_size_bytes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        encryptedFileId,
        testRecordingId,
        'audio',
        testFilePath,
        'key_test',
        'iv_test',
        'tag_test',
        testFileBuffer.length
      );

      await request(app)
        .post('/api/blockchain/proof/create')
        .send({
          recordingId: testRecordingId,
          filePath: testFilePath
        });

      const response = await request(app)
        .post('/api/blockchain/proof/verify')
        .send({
          recordingId: testRecordingId
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.isValid).toBe(true);
    });
  });

  describe('POST /api/blockchain/proof/verify-from-buffer', () => {
    it('should verify integrity from uploaded file', async () => {
      // First create a proof
      await request(app)
        .post('/api/blockchain/proof/create-from-buffer')
        .field('recordingId', testRecordingId)
        .attach('file', testFileBuffer, 'test.mp3');

      const response = await request(app)
        .post('/api/blockchain/proof/verify-from-buffer')
        .field('recordingId', testRecordingId)
        .attach('file', testFileBuffer, 'test.mp3');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.isValid).toBe(true);
      expect(response.body.data.match).toBe(true);
    });

    it('should detect tampered buffer', async () => {
      // First create a proof
      await request(app)
        .post('/api/blockchain/proof/create-from-buffer')
        .field('recordingId', testRecordingId)
        .attach('file', testFileBuffer, 'test.mp3');

      const tamperedBuffer = Buffer.from('Tampered content');

      const response = await request(app)
        .post('/api/blockchain/proof/verify-from-buffer')
        .field('recordingId', testRecordingId)
        .attach('file', tamperedBuffer, 'test.mp3');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('error');
      expect(response.body.data.isValid).toBe(false);
      expect(response.body.data.match).toBe(false);
    });

    it('should return error for missing recordingId', async () => {
      const response = await request(app)
        .post('/api/blockchain/proof/verify-from-buffer')
        .attach('file', testFileBuffer, 'test.mp3');

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('缺少必要參數');
    });
  });

  describe('POST /api/blockchain/hash/calculate', () => {
    it('should calculate hash for uploaded file', async () => {
      const response = await request(app)
        .post('/api/blockchain/hash/calculate')
        .attach('file', testFileBuffer, 'test.mp3');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeDefined();
      expect(response.body.data.hashValue).toBeDefined();
      expect(response.body.data.hashValue.length).toBe(64);
      expect(response.body.data.algorithm).toBe('SHA-256');
      expect(response.body.data.fileSize).toBe(testFileBuffer.length);
    });

    it('should return consistent hash for same file', async () => {
      const response1 = await request(app)
        .post('/api/blockchain/hash/calculate')
        .attach('file', testFileBuffer, 'test.mp3');

      const response2 = await request(app)
        .post('/api/blockchain/hash/calculate')
        .attach('file', testFileBuffer, 'test.mp3');

      expect(response1.body.data.hashValue).toBe(response2.body.data.hashValue);
    });

    it('should return 400 for missing file', async () => {
      const response = await request(app)
        .post('/api/blockchain/hash/calculate');

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('未提供檔案');
    });
  });

  describe('Integration: Full API Flow', () => {
    it('should complete full proof creation and verification flow via API', async () => {
      // 1. Create proof
      const createResponse = await request(app)
        .post('/api/blockchain/proof/create')
        .send({
          recordingId: testRecordingId,
          filePath: testFilePath
        });

      expect(createResponse.status).toBe(200);
      const proofId = createResponse.body.data.proofId;

      // 2. Retrieve proof
      const getResponse = await request(app)
        .get(`/api/blockchain/proof/${testRecordingId}`);

      expect(getResponse.status).toBe(200);
      expect(getResponse.body.data.proofId).toBe(proofId);

      // 3. Verify integrity
      const verifyResponse = await request(app)
        .post('/api/blockchain/proof/verify')
        .send({
          recordingId: testRecordingId,
          filePath: testFilePath
        });

      expect(verifyResponse.status).toBe(200);
      expect(verifyResponse.body.data.isValid).toBe(true);
    });

    it('should handle buffer-based flow via API', async () => {
      // 1. Create proof from buffer
      const createResponse = await request(app)
        .post('/api/blockchain/proof/create-from-buffer')
        .field('recordingId', testRecordingId)
        .attach('file', testFileBuffer, 'test.mp3');

      expect(createResponse.status).toBe(200);

      // 2. Verify from buffer
      const verifyResponse = await request(app)
        .post('/api/blockchain/proof/verify-from-buffer')
        .field('recordingId', testRecordingId)
        .attach('file', testFileBuffer, 'test.mp3');

      expect(verifyResponse.status).toBe(200);
      expect(verifyResponse.body.data.isValid).toBe(true);
    });
  });
});
