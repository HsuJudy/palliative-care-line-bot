/**
 * Blockchain Service Comprehensive Tests
 * Tests for Sprint 6: Blockchain Proof-of-Existence functionality
 * @module tests/services/blockchainService.test
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import {
  calculateFileHash,
  calculateBufferHash,
  createBlockchainProofFromFile,
  createBlockchainProofFromBuffer,
  getBlockchainProof,
  verifyRecordingIntegrity,
  verifyRecordingIntegrityFromBuffer
} from '../../src/services/blockchainService.js';
import { getDatabase } from '../../src/database/db.js';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

describe('Blockchain Service', () => {
  const testDir = join(__dirname, '..', '..', 'storage', 'test', 'blockchain');
  let testFilePath;
  let testRecordingId;
  let testFileBuffer;

  beforeEach(async () => {
    // Create test directory
    if (!existsSync(testDir)) {
      await mkdir(testDir, { recursive: true });
    }

    // Create test file
    testRecordingId = `test_rec_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    testFileBuffer = Buffer.from('Test audio content for blockchain proof');
    testFilePath = join(testDir, `${testRecordingId}.mp3`);
    await writeFile(testFilePath, testFileBuffer);

    // Set testnet mode for blockchain
    process.env.BLOCKCHAIN_NETWORK = 'testnet';
    delete process.env.BLOCKCHAIN_RPC_URL;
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
      db.prepare('DELETE FROM blockchain_proofs WHERE recording_id LIKE ?').run(`test_rec_%`);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('calculateFileHash', () => {
    it('should calculate SHA-256 hash of a file', async () => {
      const hash = await calculateFileHash(testFilePath);
      
      expect(hash).toBeDefined();
      expect(typeof hash).toBe('string');
      expect(hash.length).toBe(64); // SHA-256 hex string is 64 characters
      expect(hash).toMatch(/^[a-f0-9]{64}$/); // Hex string pattern
    });

    it('should produce consistent hash for same file', async () => {
      const hash1 = await calculateFileHash(testFilePath);
      const hash2 = await calculateFileHash(testFilePath);
      
      expect(hash1).toBe(hash2);
    });

    it('should produce different hash for different files', async () => {
      const anotherFile = join(testDir, 'another_file.mp3');
      await writeFile(anotherFile, Buffer.from('Different content'));
      
      const hash1 = await calculateFileHash(testFilePath);
      const hash2 = await calculateFileHash(anotherFile);
      
      expect(hash1).not.toBe(hash2);
      
      // Cleanup
      await unlink(anotherFile);
    });

    it('should throw error for non-existent file', async () => {
      const nonExistentPath = join(testDir, 'non_existent.mp3');
      
      await expect(calculateFileHash(nonExistentPath)).rejects.toThrow('檔案不存在');
    });

    it('should handle empty file', async () => {
      const emptyFile = join(testDir, 'empty.mp3');
      await writeFile(emptyFile, Buffer.alloc(0));
      
      const hash = await calculateFileHash(emptyFile);
      
      expect(hash).toBeDefined();
      expect(hash.length).toBe(64);
      
      // Cleanup
      await unlink(emptyFile);
    });

    it('should handle large files', async () => {
      const largeFile = join(testDir, 'large.mp3');
      const largeBuffer = Buffer.alloc(10 * 1024 * 1024); // 10MB
      largeBuffer.fill('A');
      await writeFile(largeFile, largeBuffer);
      
      const hash = await calculateFileHash(largeFile);
      
      expect(hash).toBeDefined();
      expect(hash.length).toBe(64);
      
      // Cleanup
      await unlink(largeFile);
    });
  });

  describe('calculateBufferHash', () => {
    it('should calculate SHA-256 hash of a buffer', () => {
      const buffer = Buffer.from('Test content');
      const hash = calculateBufferHash(buffer);
      
      expect(hash).toBeDefined();
      expect(typeof hash).toBe('string');
      expect(hash.length).toBe(64);
      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });

    it('should produce consistent hash for same buffer', () => {
      const buffer = Buffer.from('Test content');
      const hash1 = calculateBufferHash(buffer);
      const hash2 = calculateBufferHash(buffer);
      
      expect(hash1).toBe(hash2);
    });

    it('should produce different hash for different buffers', () => {
      const buffer1 = Buffer.from('Content 1');
      const buffer2 = Buffer.from('Content 2');
      
      const hash1 = calculateBufferHash(buffer1);
      const hash2 = calculateBufferHash(buffer2);
      
      expect(hash1).not.toBe(hash2);
    });

    it('should handle empty buffer', () => {
      const emptyBuffer = Buffer.alloc(0);
      const hash = calculateBufferHash(emptyBuffer);
      
      expect(hash).toBeDefined();
      expect(hash.length).toBe(64);
      // Empty buffer should produce e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
      expect(hash).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    });

    it('should match file hash when buffer is file content', async () => {
      const fileHash = await calculateFileHash(testFilePath);
      const bufferHash = calculateBufferHash(testFileBuffer);
      
      expect(fileHash).toBe(bufferHash);
    });
  });

  describe('createBlockchainProofFromFile', () => {
    it('should create blockchain proof for a file', async () => {
      const proof = await createBlockchainProofFromFile(testRecordingId, testFilePath);
      
      expect(proof).toBeDefined();
      expect(proof.id).toBeDefined();
      expect(proof.recordingId).toBe(testRecordingId);
      expect(proof.hashValue).toBeDefined();
      expect(proof.hashValue.length).toBe(64);
      expect(proof.blockchainNetwork).toBe('testnet');
      expect(proof.transactionId).toBeDefined();
      expect(proof.transactionId).toMatch(/^0x[a-f0-9]+$/);
      expect(proof.blockNumber).toBeDefined();
      expect(proof.verificationStatus).toBeDefined();
      expect(['pending', 'confirmed']).toContain(proof.verificationStatus);
      expect(proof.timestamp).toBeInstanceOf(Date);
    });

    it('should return existing proof if hash matches', async () => {
      const proof1 = await createBlockchainProofFromFile(testRecordingId, testFilePath);
      const proof2 = await createBlockchainProofFromFile(testRecordingId, testFilePath);
      
      expect(proof1.id).toBe(proof2.id);
      expect(proof1.transactionId).toBe(proof2.transactionId);
    });

    it('should throw error if hash changed', async () => {
      await createBlockchainProofFromFile(testRecordingId, testFilePath);
      
      // Modify file
      await writeFile(testFilePath, Buffer.from('Modified content'));
      
      await expect(
        createBlockchainProofFromFile(testRecordingId, testFilePath)
      ).rejects.toThrow('錄製檔案的 Hash 值已變更');
    });

    it('should throw error for missing recordingId', async () => {
      await expect(
        createBlockchainProofFromFile(null, testFilePath)
      ).rejects.toThrow('錄製 ID 為必填項目');
    });

    it('should throw error for non-existent file', async () => {
      const nonExistentPath = join(testDir, 'non_existent.mp3');
      
      await expect(
        createBlockchainProofFromFile(testRecordingId, nonExistentPath)
      ).rejects.toThrow('檔案不存在');
    });

    it('should store proof in database', async () => {
      const proof = await createBlockchainProofFromFile(testRecordingId, testFilePath);
      
      const db = getDatabase();
      const stored = db.prepare(`
        SELECT * FROM blockchain_proofs WHERE recording_id = ?
      `).get(testRecordingId);
      
      expect(stored).toBeDefined();
      expect(stored.recording_id).toBe(testRecordingId);
      expect(stored.hash_value).toBe(proof.hashValue);
      expect(stored.transaction_id).toBe(proof.transactionId);
    });
  });

  describe('createBlockchainProofFromBuffer', () => {
    it('should create blockchain proof from buffer', async () => {
      const proof = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      
      expect(proof).toBeDefined();
      expect(proof.id).toBeDefined();
      expect(proof.recordingId).toBe(testRecordingId);
      expect(proof.hashValue).toBeDefined();
      expect(proof.hashValue.length).toBe(64);
      expect(proof.blockchainNetwork).toBe('testnet');
      expect(proof.transactionId).toBeDefined();
      expect(proof.verificationStatus).toBeDefined();
    });

    it('should return existing proof if hash matches', async () => {
      const proof1 = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      const proof2 = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      
      expect(proof1.id).toBe(proof2.id);
    });

    it('should throw error if hash changed', async () => {
      await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      
      const modifiedBuffer = Buffer.from('Modified content');
      
      await expect(
        createBlockchainProofFromBuffer(testRecordingId, modifiedBuffer)
      ).rejects.toThrow('錄製檔案的 Hash 值已變更');
    });

    it('should throw error for missing recordingId', async () => {
      await expect(
        createBlockchainProofFromBuffer(null, testFileBuffer)
      ).rejects.toThrow('錄製 ID 為必填項目');
    });

    it('should throw error for non-buffer input', async () => {
      await expect(
        createBlockchainProofFromBuffer(testRecordingId, 'not a buffer')
      ).rejects.toThrow('檔案資料必須為 Buffer 格式');
    });

    it('should produce same hash as file version', async () => {
      const fileProof = await createBlockchainProofFromFile(testRecordingId, testFilePath);
      
      // Use different recording ID to avoid conflict
      const bufferRecordingId = `${testRecordingId}_buffer`;
      const bufferProof = await createBlockchainProofFromBuffer(bufferRecordingId, testFileBuffer);
      
      expect(fileProof.hashValue).toBe(bufferProof.hashValue);
    });
  });

  describe('getBlockchainProof', () => {
    it('should retrieve existing blockchain proof', async () => {
      const createdProof = await createBlockchainProofFromFile(testRecordingId, testFilePath);
      const retrievedProof = getBlockchainProof(testRecordingId);
      
      expect(retrievedProof).toBeDefined();
      expect(retrievedProof.id).toBe(createdProof.id);
      expect(retrievedProof.recordingId).toBe(testRecordingId);
      expect(retrievedProof.hashValue).toBe(createdProof.hashValue);
      expect(retrievedProof.transactionId).toBe(createdProof.transactionId);
    });

    it('should return null for non-existent proof', () => {
      const proof = getBlockchainProof('non_existent_recording');
      
      expect(proof).toBeNull();
    });

    it('should handle multiple proofs for different recordings', async () => {
      const recordingId1 = `${testRecordingId}_1`;
      const recordingId2 = `${testRecordingId}_2`;
      const file1 = join(testDir, 'file1.mp3');
      const file2 = join(testDir, 'file2.mp3');
      
      await writeFile(file1, Buffer.from('Content 1'));
      await writeFile(file2, Buffer.from('Content 2'));
      
      const proof1 = await createBlockchainProofFromFile(recordingId1, file1);
      const proof2 = await createBlockchainProofFromFile(recordingId2, file2);
      
      const retrieved1 = getBlockchainProof(recordingId1);
      const retrieved2 = getBlockchainProof(recordingId2);
      
      expect(retrieved1.id).toBe(proof1.id);
      expect(retrieved2.id).toBe(proof2.id);
      expect(retrieved1.hashValue).not.toBe(retrieved2.hashValue);
      
      // Cleanup
      await unlink(file1);
      await unlink(file2);
    });
  });

  describe('verifyRecordingIntegrity', () => {
    it('should verify integrity of unchanged file', async () => {
      await createBlockchainProofFromFile(testRecordingId, testFilePath);
      
      const verification = await verifyRecordingIntegrity(testRecordingId, testFilePath);
      
      expect(verification.isValid).toBe(true);
      expect(verification.match).toBe(true);
      expect(verification.error).toBeNull();
      expect(verification.currentHash).toBeDefined();
      expect(verification.blockchainHash).toBeDefined();
      expect(verification.currentHash).toBe(verification.blockchainHash);
      expect(verification.proof).toBeDefined();
    });

    it('should detect tampered file', async () => {
      await createBlockchainProofFromFile(testRecordingId, testFilePath);
      
      // Modify file
      await writeFile(testFilePath, Buffer.from('Tampered content'));
      
      const verification = await verifyRecordingIntegrity(testRecordingId, testFilePath);
      
      expect(verification.isValid).toBe(false);
      expect(verification.match).toBe(false);
      expect(verification.error).toBeDefined();
      expect(verification.currentHash).not.toBe(verification.blockchainHash);
    });

    it('should return error for non-existent proof', async () => {
      const verification = await verifyRecordingIntegrity('non_existent', testFilePath);
      
      expect(verification.isValid).toBe(false);
      expect(verification.error).toBe('找不到區塊鏈存證記錄');
      expect(verification.currentHash).toBeNull();
      expect(verification.blockchainHash).toBeNull();
    });

    it('should return error for non-existent file', async () => {
      await createBlockchainProofFromFile(testRecordingId, testFilePath);
      
      const nonExistentPath = join(testDir, 'non_existent.mp3');
      const verification = await verifyRecordingIntegrity(testRecordingId, nonExistentPath);
      
      expect(verification.isValid).toBe(false);
      expect(verification.error).toBeDefined();
      expect(verification.error).toContain('無法計算檔案 Hash');
    });

    it('should include proof details in verification result', async () => {
      const proof = await createBlockchainProofFromFile(testRecordingId, testFilePath);
      const verification = await verifyRecordingIntegrity(testRecordingId, testFilePath);
      
      expect(verification.proof).toBeDefined();
      expect(verification.proof.transactionId).toBe(proof.transactionId);
      expect(verification.proof.blockNumber).toBe(proof.blockNumber);
      expect(verification.proof.timestamp).toBeDefined();
    });
  });

  describe('verifyRecordingIntegrityFromBuffer', () => {
    it('should verify integrity of unchanged buffer', async () => {
      await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      
      const verification = verifyRecordingIntegrityFromBuffer(testRecordingId, testFileBuffer);
      
      expect(verification.isValid).toBe(true);
      expect(verification.match).toBe(true);
      expect(verification.error).toBeNull();
      expect(verification.currentHash).toBe(verification.blockchainHash);
    });

    it('should detect tampered buffer', async () => {
      await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      
      const tamperedBuffer = Buffer.from('Tampered content');
      const verification = verifyRecordingIntegrityFromBuffer(testRecordingId, tamperedBuffer);
      
      expect(verification.isValid).toBe(false);
      expect(verification.match).toBe(false);
      expect(verification.error).toBeDefined();
      expect(verification.currentHash).not.toBe(verification.blockchainHash);
    });

    it('should return error for non-existent proof', () => {
      const verification = verifyRecordingIntegrityFromBuffer('non_existent', testFileBuffer);
      
      expect(verification.isValid).toBe(false);
      expect(verification.error).toBe('找不到區塊鏈存證記錄');
    });

    it('should match file verification result', async () => {
      await createBlockchainProofFromFile(testRecordingId, testFilePath);
      
      const fileVerification = await verifyRecordingIntegrity(testRecordingId, testFilePath);
      const bufferVerification = verifyRecordingIntegrityFromBuffer(testRecordingId, testFileBuffer);
      
      expect(fileVerification.isValid).toBe(bufferVerification.isValid);
      expect(fileVerification.currentHash).toBe(bufferVerification.currentHash);
    });
  });

  describe('Integration: Full Blockchain Flow', () => {
    it('should complete full proof creation and verification flow', async () => {
      // 1. Create proof from file
      const proof = await createBlockchainProofFromFile(testRecordingId, testFilePath);
      expect(proof).toBeDefined();
      
      // 2. Retrieve proof
      const retrieved = getBlockchainProof(testRecordingId);
      expect(retrieved.id).toBe(proof.id);
      
      // 3. Verify integrity
      const verification = await verifyRecordingIntegrity(testRecordingId, testFilePath);
      expect(verification.isValid).toBe(true);
      expect(verification.match).toBe(true);
      
      // 4. Verify from buffer
      const bufferVerification = verifyRecordingIntegrityFromBuffer(testRecordingId, testFileBuffer);
      expect(bufferVerification.isValid).toBe(true);
    });

    it('should handle concurrent proof creation attempts', async () => {
      const promises = [
        createBlockchainProofFromFile(`${testRecordingId}_1`, testFilePath),
        createBlockchainProofFromFile(`${testRecordingId}_2`, testFilePath),
        createBlockchainProofFromFile(`${testRecordingId}_3`, testFilePath)
      ];
      
      const proofs = await Promise.all(promises);
      
      expect(proofs).toHaveLength(3);
      proofs.forEach(proof => {
        expect(proof).toBeDefined();
        expect(proof.hashValue).toBeDefined();
      });
    });

    it('should maintain data integrity across multiple operations', async () => {
      // Create proof
      const proof1 = await createBlockchainProofFromFile(testRecordingId, testFilePath);
      
      // Verify
      const verification1 = await verifyRecordingIntegrity(testRecordingId, testFilePath);
      expect(verification1.isValid).toBe(true);
      
      // Get proof again
      const proof2 = getBlockchainProof(testRecordingId);
      expect(proof2.hashValue).toBe(proof1.hashValue);
      
      // Verify again
      const verification2 = await verifyRecordingIntegrity(testRecordingId, testFilePath);
      expect(verification2.isValid).toBe(true);
      expect(verification2.currentHash).toBe(verification1.currentHash);
    });
  });
});

