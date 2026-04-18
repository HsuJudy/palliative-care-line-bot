/**
 * Sprint 6 Integration Tests
 * Comprehensive integration tests for Gatekeeper Authentication + Blockchain Proof-of-Existence
 * Tests the complete flow from gatekeeper registration to legacy unlock with blockchain verification
 * 
 * @module tests/integration/sprint6-gatekeeper-blockchain.test
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { getDatabase } from '../../src/database/db.js';
import {
  createBlockchainProofFromBuffer,
  getBlockchainProof,
  verifyRecordingIntegrityFromBuffer
} from '../../src/services/blockchainService.js';
import {
  generateSecret,
  encryptSecret,
  formatEncryptedSecretForStorage,
  parseEncryptedSecretFromStorage,
  verifyToken,
  generateQRCode
} from '../../src/services/totpService.js';
import { generateKey } from '../../src/services/encryptionService.js';
import { authenticator } from 'otplib';
import crypto from 'crypto';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

describe('Sprint 6: Gatekeeper + Blockchain Integration', () => {
  const testDir = join(__dirname, '..', '..', 'storage', 'test', 'integration');
  let testLineUserId;
  let testPatientId;
  let testGatekeeperId;
  let testRecordingId;
  let testFileBuffer;
  let testLegacyId;
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;

  beforeAll(async () => {
    // Create test directory
    if (!existsSync(testDir)) {
      await mkdir(testDir, { recursive: true });
    }
  });

  beforeEach(() => {
    // Set up test encryption key
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      const testKey = generateKey();
      process.env.ENCRYPTION_MASTER_KEY = testKey.toString('base64');
    }

    // Set testnet mode for blockchain
    process.env.BLOCKCHAIN_NETWORK = 'testnet';
    delete process.env.BLOCKCHAIN_RPC_URL;

    // Generate test IDs
    const timestamp = Date.now();
    const random = crypto.randomBytes(4).toString('hex');
    testLineUserId = `test_line_${timestamp}_${random}`;
    testPatientId = `test_patient_${timestamp}_${random}`;
    testRecordingId = `test_rec_${timestamp}_${random}`;
    testLegacyId = `legacy_${timestamp}_${random}`;
    testFileBuffer = Buffer.from(`Test legacy recording content for ${testRecordingId}`);

    // Clean up test data
    const db = getDatabase();
    db.prepare('DELETE FROM gatekeeper_auth_logs WHERE gatekeeper_id IN (SELECT id FROM gatekeepers WHERE line_user_id LIKE ?)').run('test_%');
    db.prepare('DELETE FROM gatekeepers WHERE line_user_id LIKE ?').run('test_%');
    db.prepare('DELETE FROM blockchain_proofs WHERE recording_id LIKE ?').run('test_%');
  });

  afterEach(async () => {
    // Clean up test data
    const db = getDatabase();
    db.prepare('DELETE FROM gatekeeper_auth_logs WHERE gatekeeper_id IN (SELECT id FROM gatekeepers WHERE line_user_id LIKE ?)').run('test_%');
    db.prepare('DELETE FROM gatekeepers WHERE line_user_id LIKE ?').run('test_%');
    db.prepare('DELETE FROM blockchain_proofs WHERE recording_id LIKE ?').run('test_%');

    // Restore original env
    if (originalEnv) {
      process.env.ENCRYPTION_MASTER_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_MASTER_KEY;
    }
  });

  describe('Complete Flow: Legacy Recording with Gatekeeper and Blockchain', () => {
    it('should complete full flow: register gatekeeper → create blockchain proof → authenticate → unlock', async () => {
      const db = getDatabase();

      // Step 1: Register gatekeeper
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      const gatekeeperResult = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?)
      `).run(
        testLineUserId,
        testLineUserId,
        testPatientId,
        encryptedSecretStr,
        1
      );

      const insertedGatekeeperId = gatekeeperResult.lastInsertRowid;
      testGatekeeperId = insertedGatekeeperId;
      expect(testGatekeeperId).toBeDefined();
      expect(typeof testGatekeeperId).toBe('number');

      // Verify gatekeeper was actually inserted
      const verifyGatekeeper = db.prepare('SELECT id FROM gatekeepers WHERE id = ?').get(testGatekeeperId);
      expect(verifyGatekeeper).toBeDefined();
      expect(verifyGatekeeper.id).toBe(testGatekeeperId);

      // Step 2: Generate QR code for TOTP setup
      const qrCode = await generateQRCode(secret, testLineUserId);
      expect(qrCode).toMatch(/^data:image\/png;base64,/);

      // Step 3: Create blockchain proof for legacy recording
      const blockchainProof = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      expect(blockchainProof).toBeDefined();
      expect(blockchainProof.hashValue).toBeDefined();
      expect(blockchainProof.transactionId).toBeDefined();

      // Step 4: Verify blockchain proof exists
      const retrievedProof = getBlockchainProof(testRecordingId);
      expect(retrievedProof).toBeDefined();
      expect(retrievedProof.hashValue).toBe(blockchainProof.hashValue);

      // Step 5: Gatekeeper generates TOTP token
      const totpToken = authenticator.generate(secret);
      expect(totpToken).toBeDefined();

      // Step 6: Verify TOTP token
      const isValidToken = verifyToken(secret, totpToken);
      expect(isValidToken).toBe(true);

      // Step 7: Log gatekeeper authentication (recording_id can be NULL if recording doesn't exist yet)
      const authLogResult = db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success, ip_address
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        testGatekeeperId,
        testRecordingId, // This can be any string, no FK constraint on recording_id
        'unlock',
        'totp',
        'success',
        1,
        '127.0.0.1'
      );

      expect(authLogResult.lastInsertRowid).toBeDefined();

      // Step 8: Verify recording integrity before unlock
      const integrityCheck = verifyRecordingIntegrityFromBuffer(testRecordingId, testFileBuffer);
      expect(integrityCheck.isValid).toBe(true);
      expect(integrityCheck.match).toBe(true);

      // Step 9: Verify authentication log was created
      const authLog = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs WHERE id = ?
      `).get(authLogResult.lastInsertRowid);

      expect(authLog).toBeDefined();
      expect(authLog.gatekeeper_id).toBe(testGatekeeperId);
      expect(authLog.recording_id).toBe(testRecordingId);
      expect(authLog.auth_status).toBe('success');
    });

    it('should detect tampered recording and prevent unlock', async () => {
      const db = getDatabase();

      // Register gatekeeper
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      const gatekeeperResult = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?)
      `).run(
        testLineUserId,
        testLineUserId,
        testPatientId,
        encryptedSecretStr,
        1
      );

      testGatekeeperId = gatekeeperResult.lastInsertRowid;

      // Create blockchain proof
      const blockchainProof = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      expect(blockchainProof).toBeDefined();

      // Tamper with recording
      const tamperedBuffer = Buffer.from('Tampered content');
      
      // Verify integrity - should fail
      const integrityCheck = verifyRecordingIntegrityFromBuffer(testRecordingId, tamperedBuffer);
      expect(integrityCheck.isValid).toBe(false);
      expect(integrityCheck.match).toBe(false);
      expect(integrityCheck.error).toBeDefined();

      // Even with valid TOTP, unlock should be prevented due to integrity check failure
      const totpToken = authenticator.generate(secret);
      const isValidToken = verifyToken(secret, totpToken);
      expect(isValidToken).toBe(true);

      // Log failed unlock attempt
      const authLogResult = db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success, error_message
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        testGatekeeperId,
        testRecordingId,
        'unlock',
        'totp',
        'failed',
        0,
        'Recording integrity check failed'
      );

      const authLog = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs WHERE id = ?
      `).get(authLogResult.lastInsertRowid);

      expect(authLog.success).toBe(0);
      expect(authLog.error_message).toContain('integrity');
    });

    it('should prevent unlock with invalid TOTP even if recording is valid', async () => {
      const db = getDatabase();

      // Register gatekeeper
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      const gatekeeperResult = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?)
      `).run(
        testLineUserId,
        testLineUserId,
        testPatientId,
        encryptedSecretStr,
        1
      );

      testGatekeeperId = gatekeeperResult.lastInsertRowid;

      // Create blockchain proof
      const blockchainProof = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      expect(blockchainProof).toBeDefined();

      // Verify recording integrity - should pass
      const integrityCheck = verifyRecordingIntegrityFromBuffer(testRecordingId, testFileBuffer);
      expect(integrityCheck.isValid).toBe(true);

      // Try with invalid TOTP
      const invalidToken = '000000';
      const isValidToken = verifyToken(secret, invalidToken);
      expect(isValidToken).toBe(false);

      // Log failed authentication
      const authLogResult = db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success, error_message
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        testGatekeeperId,
        testRecordingId,
        'unlock',
        'totp',
        'failed',
        0,
        'Invalid TOTP token'
      );

      const authLog = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs WHERE id = ?
      `).get(authLogResult.lastInsertRowid);

      expect(authLog.success).toBe(0);
      expect(authLog.auth_status).toBe('failed');
    });
  });

  describe('Multiple Gatekeepers and Recordings', () => {
    it('should handle multiple gatekeepers for different recordings', async () => {
      const db = getDatabase();

      // Register two gatekeepers
      const secret1 = generateSecret();
      const encrypted1 = await encryptSecret(secret1);
      const encryptedSecretStr1 = formatEncryptedSecretForStorage(encrypted1);

      const gatekeeper1Result = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?)
      `).run(
        `${testLineUserId}_1`,
        `${testLineUserId}_1`,
        testPatientId,
        encryptedSecretStr1,
        1
      );

      const secret2 = generateSecret();
      const encrypted2 = await encryptSecret(secret2);
      const encryptedSecretStr2 = formatEncryptedSecretForStorage(encrypted2);

      const gatekeeper2Result = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?)
      `).run(
        `${testLineUserId}_2`,
        `${testLineUserId}_2`,
        testPatientId,
        encryptedSecretStr2,
        1
      );

      // Create blockchain proofs for two recordings
      const buffer1 = Buffer.from('Recording 1 content');
      const buffer2 = Buffer.from('Recording 2 content');
      
      const proof1 = await createBlockchainProofFromBuffer(`${testRecordingId}_1`, buffer1);
      const proof2 = await createBlockchainProofFromBuffer(`${testRecordingId}_2`, buffer2);

      expect(proof1.hashValue).not.toBe(proof2.hashValue);

      // Authenticate gatekeeper 1 for recording 1
      const token1 = authenticator.generate(secret1);
      const isValid1 = verifyToken(secret1, token1);
      expect(isValid1).toBe(true);

      db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        gatekeeper1Result.lastInsertRowid,
        `${testRecordingId}_1`,
        'unlock',
        'totp',
        'success',
        1
      );

      // Authenticate gatekeeper 2 for recording 2
      const token2 = authenticator.generate(secret2);
      const isValid2 = verifyToken(secret2, token2);
      expect(isValid2).toBe(true);

      db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        gatekeeper2Result.lastInsertRowid,
        `${testRecordingId}_2`,
        'unlock',
        'totp',
        'success',
        1
      );

      // Verify logs are separate
      const logs1 = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs WHERE gatekeeper_id = ?
      `).all(gatekeeper1Result.lastInsertRowid);

      const logs2 = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs WHERE gatekeeper_id = ?
      `).all(gatekeeper2Result.lastInsertRowid);

      expect(logs1.length).toBe(1);
      expect(logs2.length).toBe(1);
      expect(logs1[0].recording_id).toBe(`${testRecordingId}_1`);
      expect(logs2[0].recording_id).toBe(`${testRecordingId}_2`);
    });
  });

  describe('Security and Compliance', () => {
    it('should encrypt TOTP secrets in database', async () => {
      const db = getDatabase();
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      const gatekeeperResult = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?)
      `).run(
        testLineUserId,
        testLineUserId,
        testPatientId,
        encryptedSecretStr,
        1
      );

      const stored = db.prepare(`
        SELECT totp_secret FROM gatekeepers WHERE id = ?
      `).get(gatekeeperResult.lastInsertRowid);

      // Verify secret is encrypted (doesn't contain original secret)
      expect(stored.totp_secret).not.toContain(secret);
      expect(stored.totp_secret).toContain(':'); // Encrypted format

      // Verify we can decrypt it
      const parsed = parseEncryptedSecretFromStorage(stored.totp_secret);
      const decrypted = await import('../../src/services/totpService.js').then(m => 
        m.decryptSecret(parsed.encryptedData, parsed.iv, parsed.tag, parsed.checksum)
      );
      expect(decrypted).toBe(secret);
    });

    it('should log all authentication attempts with timestamps', async () => {
      const db = getDatabase();
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      const gatekeeperResult = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?)
      `).run(
        testLineUserId,
        testLineUserId,
        testPatientId,
        encryptedSecretStr,
        1
      );

      // Log multiple attempts
      const attempts = [
        { token: authenticator.generate(secret), shouldSucceed: true },
        { token: '000000', shouldSucceed: false },
        { token: authenticator.generate(secret), shouldSucceed: true }
      ];

      const gatekeeperIdForLogs = gatekeeperResult.lastInsertRowid;
      
      // Verify gatekeeper exists before inserting logs
      const gatekeeperCheck = db.prepare('SELECT id FROM gatekeepers WHERE id = ?').get(gatekeeperIdForLogs);
      if (!gatekeeperCheck) {
        throw new Error(`Gatekeeper ${gatekeeperIdForLogs} does not exist`);
      }

      for (const attempt of attempts) {
        const isValid = verifyToken(secret, attempt.token);
        expect(isValid).toBe(attempt.shouldSucceed);

        db.prepare(`
          INSERT INTO gatekeeper_auth_logs (
            gatekeeper_id, recording_id, action, auth_method, auth_status, success, error_message
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
          gatekeeperIdForLogs,
          testRecordingId,
          'unlock',
          'totp',
          isValid ? 'success' : 'failed',
          isValid ? 1 : 0,
          isValid ? null : 'Invalid TOTP token'
        );
      }

      // Verify all attempts were logged
      const logs = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs 
        WHERE gatekeeper_id = ? 
        ORDER BY created_at ASC
      `).all(gatekeeperResult.lastInsertRowid);

      expect(logs.length).toBe(3);
      expect(logs[0].auth_status).toBe('success');
      expect(logs[1].auth_status).toBe('failed');
      expect(logs[2].auth_status).toBe('success');
      expect(logs.every(log => log.created_at)).toBeTruthy();
    });

    it('should maintain blockchain proof integrity across multiple verifications', async () => {
      // Create blockchain proof
      const proof1 = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      
      // Verify multiple times
      const verification1 = verifyRecordingIntegrityFromBuffer(testRecordingId, testFileBuffer);
      const verification2 = verifyRecordingIntegrityFromBuffer(testRecordingId, testFileBuffer);
      const verification3 = verifyRecordingIntegrityFromBuffer(testRecordingId, testFileBuffer);

      expect(verification1.isValid).toBe(true);
      expect(verification2.isValid).toBe(true);
      expect(verification3.isValid).toBe(true);
      expect(verification1.currentHash).toBe(verification2.currentHash);
      expect(verification2.currentHash).toBe(verification3.currentHash);
      expect(verification1.blockchainHash).toBe(proof1.hashValue);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle inactive gatekeeper gracefully', async () => {
      const db = getDatabase();
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      const gatekeeperResult = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?)
      `).run(
        testLineUserId,
        testLineUserId,
        testPatientId,
        encryptedSecretStr,
        0 // Inactive
      );

      // Try to find active gatekeeper
      const activeGatekeeper = db.prepare(`
        SELECT * FROM gatekeepers WHERE line_user_id = ? AND is_active = 1
      `).get(testLineUserId);

      expect(activeGatekeeper).toBeUndefined();
    });

    it('should handle missing blockchain proof gracefully', () => {
      const verification = verifyRecordingIntegrityFromBuffer('non_existent_recording', testFileBuffer);
      
      expect(verification.isValid).toBe(false);
      expect(verification.error).toBe('找不到區塊鏈存證記錄');
      expect(verification.blockchainHash).toBeNull();
    });

    it('should handle concurrent blockchain proof creation', async () => {
      const promises = [];
      for (let i = 0; i < 5; i++) {
        const buffer = Buffer.from(`Content ${i}`);
        promises.push(createBlockchainProofFromBuffer(`${testRecordingId}_${i}`, buffer));
      }

      const proofs = await Promise.all(promises);
      
      expect(proofs.length).toBe(5);
      proofs.forEach((proof, index) => {
        expect(proof).toBeDefined();
        expect(proof.recordingId).toBe(`${testRecordingId}_${index}`);
      });
    });
  });
});

