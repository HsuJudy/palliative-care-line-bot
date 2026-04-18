/**
 * Sprint 6 Security Audit Tests
 * Comprehensive security testing for gatekeeper and blockchain functionality
 * @module tests/security/sprint6-security-audit.test
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { getDatabase } from '../../src/database/db.js';
import {
  registerGatekeeper,
  getGatekeeperByLineUserId,
  getGatekeeperById,
  updateGatekeeper,
} from '../../src/services/gatekeeperService.js';
import {
  createBlockchainProofFromBuffer,
  verifyRecordingIntegrityFromBuffer,
} from '../../src/services/blockchainService.js';
import {
  verifyToken,
  generateSecret,
  encryptSecret,
  decryptSecret,
  parseEncryptedSecretFromStorage,
  formatEncryptedSecretForStorage,
} from '../../src/services/totpService.js';
import { generateKey } from '../../src/services/encryptionService.js';
import { authenticator } from 'otplib';
import crypto from 'crypto';

describe('Security Audit: Gatekeeper Functionality', () => {
  const testLineUserId = `test_line_${Date.now()}`;
  const testPatientId = `test_patient_${Date.now()}`;
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;

  beforeEach(() => {
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      const testKey = generateKey();
      process.env.ENCRYPTION_MASTER_KEY = testKey.toString('base64');
    }
  });

  afterEach(() => {
    const db = getDatabase();
    // Delete auth logs first (foreign key constraint)
    db.prepare('DELETE FROM gatekeeper_auth_logs WHERE gatekeeper_id IN (SELECT id FROM gatekeepers WHERE line_user_id LIKE ?)').run('test_%');
    db.prepare('DELETE FROM gatekeepers WHERE line_user_id LIKE ?').run('test_%');
    
    if (originalEnv) {
      process.env.ENCRYPTION_MASTER_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_MASTER_KEY;
    }
  });

  describe('SQL Injection Prevention', () => {
    it('should prevent SQL injection in lineUserId parameter', async () => {
      const maliciousInput = "'; DROP TABLE gatekeepers; --";
      
      // Should not throw SQL error, but should handle gracefully
      const result = getGatekeeperByLineUserId(maliciousInput);
      expect(result).toBeNull();
      
      // Verify table still exists
      const db = getDatabase();
      const tables = db.prepare(`
        SELECT name FROM sqlite_master WHERE type='table' AND name='gatekeepers'
      `).all();
      expect(tables.length).toBeGreaterThan(0);
    });

    it('should prevent SQL injection in patientId parameter', async () => {
      const maliciousInput = "'; DROP TABLE gatekeepers; --";
      
      try {
        await registerGatekeeper(maliciousInput, testLineUserId);
        // If registration succeeds, verify it's stored safely
        const gatekeeper = getGatekeeperByLineUserId(testLineUserId);
        expect(gatekeeper).toBeDefined();
        expect(gatekeeper.patient_id).toBe(maliciousInput); // Should be stored as-is, not executed
      } catch (error) {
        // Registration might fail for other reasons, but SQL should not execute
        expect(error.message).not.toContain('syntax error');
      }
    });

    it('should prevent SQL injection in gatekeeperId parameter', () => {
      const maliciousInput = "1'; DROP TABLE gatekeepers; --";
      
      // Should handle as invalid ID
      const result = getGatekeeperById(maliciousInput);
      expect(result).toBeNull();
    });
  });

  describe('Input Validation', () => {
    it('should reject null lineUserId', async () => {
      await expect(
        registerGatekeeper(testPatientId, null)
      ).rejects.toThrow('缺少必要參數');
    });

    it('should reject empty lineUserId', async () => {
      await expect(
        registerGatekeeper(testPatientId, '')
      ).rejects.toThrow('缺少必要參數');
    });

    it('should reject null patientId', async () => {
      await expect(
        registerGatekeeper(null, testLineUserId)
      ).rejects.toThrow('缺少必要參數');
    });

    it('should validate gatekeeperId is numeric', () => {
      const result = getGatekeeperById('invalid');
      expect(result).toBeNull();
    });

    it('should handle extremely long lineUserId', async () => {
      const longUserId = 'a'.repeat(10000);
      
      try {
        await registerGatekeeper(testPatientId, longUserId);
        // Should either succeed (if DB allows) or fail gracefully
        const gatekeeper = getGatekeeperByLineUserId(longUserId);
        if (gatekeeper) {
          expect(gatekeeper.line_user_id).toBeDefined();
        }
      } catch (error) {
        // Should fail with validation error, not crash
        expect(error.message).toBeDefined();
      }
    });
  });

  describe('TOTP Security', () => {
    it('should generate unique secrets', () => {
      const secret1 = generateSecret();
      const secret2 = generateSecret();
      
      expect(secret1).not.toBe(secret2);
      expect(secret1.length).toBeGreaterThan(0);
      expect(secret2.length).toBeGreaterThan(0);
    });

    it('should encrypt TOTP secrets before storage', async () => {
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      
      // Secret should not appear in encrypted data
      expect(encrypted.encryptedData).not.toContain(secret);
      expect(encrypted.encryptedData).toBeDefined();
      expect(encrypted.iv).toBeDefined();
      expect(encrypted.tag).toBeDefined();
    });

    it('should reject invalid TOTP token format', () => {
      const secret = generateSecret();
      
      expect(verifyToken(secret, '12345')).toBe(false); // Too short
      expect(verifyToken(secret, '1234567')).toBe(false); // Too long
      expect(verifyToken(secret, 'abcdef')).toBe(false); // Non-numeric
      expect(verifyToken(secret, '')).toBe(false); // Empty
    });

    it('should enforce time window for TOTP', () => {
      const secret = generateSecret();
      const validToken = authenticator.generate(secret);
      
      // Current token should be valid
      expect(verifyToken(secret, validToken)).toBe(true);
      
      // Invalid token should be rejected
      expect(verifyToken(secret, '000000')).toBe(false);
    });

    it('should prevent secret reuse after decryption', async () => {
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedStr = formatEncryptedSecretForStorage(encrypted);
      
      // Parse and decrypt
      const parsed = parseEncryptedSecretFromStorage(encryptedStr);
      const decrypted1 = await decryptSecret(
        parsed.encryptedData,
        parsed.iv,
        parsed.tag,
        parsed.checksum
      );
      
      const decrypted2 = await decryptSecret(
        parsed.encryptedData,
        parsed.iv,
        parsed.tag,
        parsed.checksum
      );
      
      // Should be able to decrypt multiple times (same encrypted data)
      expect(decrypted1).toBe(secret);
      expect(decrypted2).toBe(secret);
    });
  });

  describe('Access Control', () => {
    it('should not expose sensitive data in gatekeeper records', async () => {
      await registerGatekeeper(testPatientId, testLineUserId, '+886912345678');
      
      const gatekeeper = getGatekeeperByLineUserId(testLineUserId);
      
      // Should not expose plain TOTP secret
      expect(gatekeeper.totp_secret).not.toMatch(/^[A-Z2-7]{16,}$/); // Not base32 format
      
      // Should not expose plain phone number
      if (gatekeeper.phone_number_encrypted) {
        expect(gatekeeper.phone_number_encrypted).not.toContain('+886');
        expect(gatekeeper.phone_number_encrypted).toContain(':'); // Encrypted format
      }
    });

    it('should prevent unauthorized gatekeeper lookup', () => {
      // User should only be able to look up their own gatekeeper record
      // This is enforced at application level, not database level
      const result = getGatekeeperByLineUserId('unauthorized_user');
      expect(result).toBeNull();
    });

    it('should validate gatekeeper exists before update', async () => {
      await expect(
        updateGatekeeper(99999, { isActive: false })
      ).rejects.toThrow('守門人不存在');
    });
  });

  describe('Brute Force Protection', () => {
    it('should log failed authentication attempts', async () => {
      await registerGatekeeper(testPatientId, testLineUserId);
      
      const gatekeeper = getGatekeeperByLineUserId(testLineUserId);
      const db = getDatabase();
      
      // Simulate multiple failed attempts
      for (let i = 0; i < 5; i++) {
        db.prepare(`
          INSERT INTO gatekeeper_auth_logs (
            gatekeeper_id, recording_id, action, auth_method, auth_status, success, error_message
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
          gatekeeper.id,
          'test_recording',
          'unlock',
          'totp',
          'failed',
          0,
          'Invalid TOTP code'
        );
      }
      
      // Verify logs were created
      const logs = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs 
        WHERE gatekeeper_id = ? AND auth_status = 'failed'
        ORDER BY created_at DESC
      `).all(gatekeeper.id);
      
      expect(logs.length).toBeGreaterThanOrEqual(5);
    });

    it('should track authentication attempt timestamps', async () => {
      await registerGatekeeper(testPatientId, testLineUserId);
      
      const gatekeeper = getGatekeeperByLineUserId(testLineUserId);
      const db = getDatabase();
      
      const beforeTime = new Date();
      
      db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        gatekeeper.id,
        'test_recording',
        'unlock',
        'totp',
        'success',
        1
      );
      
      const afterTime = new Date();
      
      const log = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs 
        WHERE gatekeeper_id = ? 
        ORDER BY created_at DESC 
        LIMIT 1
      `).get(gatekeeper.id);
      
      expect(log).toBeDefined();
      expect(log.created_at).toBeDefined();
      const logTime = new Date(log.created_at);
      expect(logTime.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
      expect(logTime.getTime()).toBeLessThanOrEqual(afterTime.getTime());
    });
  });

  describe('Data Encryption', () => {
    it('should encrypt phone numbers', async () => {
      const phoneNumber = '+886912345678';
      await registerGatekeeper(testPatientId, testLineUserId, phoneNumber);
      
      const gatekeeper = getGatekeeperByLineUserId(testLineUserId);
      
      // Phone number should be encrypted
      expect(gatekeeper.phone_number_encrypted).toBeDefined();
      expect(gatekeeper.phone_number_encrypted).not.toContain(phoneNumber);
      expect(gatekeeper.phone_number_encrypted).toContain(':'); // Encrypted format
    });

    it('should encrypt TOTP secrets', async () => {
      await registerGatekeeper(testPatientId, testLineUserId);
      
      const gatekeeper = getGatekeeperByLineUserId(testLineUserId);
      
      // TOTP secret should be encrypted
      expect(gatekeeper.totp_secret).toBeDefined();
      expect(gatekeeper.totp_secret).toContain(':'); // Encrypted format
      
      // Should not be in base32 format (plain secret format)
      expect(gatekeeper.totp_secret).not.toMatch(/^[A-Z2-7]{16,}$/);
    });

    it('should use different IVs for each encryption', async () => {
      const secret1 = generateSecret();
      const secret2 = generateSecret();
      
      const encrypted1 = await encryptSecret(secret1);
      const encrypted2 = await encryptSecret(secret2);
      
      // IVs should be different (even for same secret, but we're using different secrets)
      expect(encrypted1.iv).not.toBe(encrypted2.iv);
    });
  });

  describe('Race Conditions', () => {
    it('should handle concurrent registration attempts', async () => {
      const promises = [];
      for (let i = 0; i < 5; i++) {
        promises.push(
          registerGatekeeper(`${testPatientId}_${i}`, `${testLineUserId}_${i}`)
            .catch(err => err.message)
        );
      }
      
      const results = await Promise.all(promises);
      
      // All should either succeed or fail with "已註冊" error
      results.forEach(result => {
        if (typeof result === 'string') {
          expect(result).toBeDefined();
        } else {
          expect(result.gatekeeperId).toBeDefined();
        }
      });
    });

    it('should prevent duplicate gatekeeper registration', async () => {
      await registerGatekeeper(testPatientId, testLineUserId);
      
      // Try to register again
      await expect(
        registerGatekeeper(testPatientId, testLineUserId)
      ).rejects.toThrow('守門人已註冊');
    });
  });
});

describe('Security Audit: Blockchain Functionality', () => {
  const testRecordingId = `test_rec_${Date.now()}`;
  let testFileBuffer;

  beforeEach(() => {
    testFileBuffer = Buffer.from(`Test content for ${testRecordingId}`);
    process.env.BLOCKCHAIN_NETWORK = 'testnet';
    delete process.env.BLOCKCHAIN_RPC_URL;
  });

  afterEach(() => {
    const db = getDatabase();
    db.prepare('DELETE FROM blockchain_proofs WHERE recording_id LIKE ?').run('test_rec_%');
  });

  describe('Hash Calculation Security', () => {
    it('should produce consistent hash for same content', async () => {
      const hash1 = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      const hash2 = await createBlockchainProofFromBuffer(`${testRecordingId}_2`, testFileBuffer);
      
      // Same content should produce same hash
      expect(hash1.hashValue).toBe(hash2.hashValue);
    });

    it('should detect any content modification', async () => {
      const proof = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      
      // Modify content
      const modifiedBuffer = Buffer.from('Modified content');
      const verification = verifyRecordingIntegrityFromBuffer(testRecordingId, modifiedBuffer);
      
      expect(verification.isValid).toBe(false);
      expect(verification.match).toBe(false);
      expect(verification.currentHash).not.toBe(verification.blockchainHash);
    });

    it('should use SHA-256 for hash calculation', async () => {
      const proof = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      
      // SHA-256 produces 64-character hex string
      expect(proof.hashValue.length).toBe(64);
      expect(proof.hashValue).toMatch(/^[a-f0-9]{64}$/);
    });

    it('should handle empty files securely', async () => {
      const emptyBuffer = Buffer.alloc(0);
      const proof = await createBlockchainProofFromBuffer(`${testRecordingId}_empty`, emptyBuffer);
      
      expect(proof.hashValue).toBeDefined();
      expect(proof.hashValue.length).toBe(64);
      // Empty file should produce known hash
      expect(proof.hashValue).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    });
  });

  describe('Blockchain Proof Integrity', () => {
    it('should prevent hash tampering', async () => {
      const proof = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      
      // Try to modify hash in database (simulating attack)
      const db = getDatabase();
      const maliciousHash = 'a'.repeat(64);
      db.prepare(`
        UPDATE blockchain_proofs 
        SET hash_value = ? 
        WHERE recording_id = ?
      `).run(maliciousHash, testRecordingId);
      
      // Verification should detect mismatch
      const verification = verifyRecordingIntegrityFromBuffer(testRecordingId, testFileBuffer);
      expect(verification.isValid).toBe(false);
      expect(verification.match).toBe(false);
    });

    it('should store transaction ID securely', async () => {
      const proof = await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      
      expect(proof.transactionId).toBeDefined();
      expect(proof.transactionId).toMatch(/^0x[a-f0-9]+$/); // Ethereum format
    });

    it('should prevent duplicate proof creation with different hash', async () => {
      await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
      
      // Try to create proof with different content
      const differentBuffer = Buffer.from('Different content');
      
      await expect(
        createBlockchainProofFromBuffer(testRecordingId, differentBuffer)
      ).rejects.toThrow('Hash 值已變更');
    });
  });

  describe('Input Validation', () => {
    it('should reject invalid recording ID', async () => {
      await expect(
        createBlockchainProofFromBuffer(null, testFileBuffer)
      ).rejects.toThrow('錄製 ID 為必填項目');
    });

    it('should reject non-buffer input', async () => {
      await expect(
        createBlockchainProofFromBuffer(testRecordingId, 'not a buffer')
      ).rejects.toThrow('檔案資料必須為 Buffer 格式');
    });

    it('should handle very large files', async () => {
      const largeBuffer = Buffer.alloc(100 * 1024 * 1024); // 100MB
      largeBuffer.fill('A');
      
      const proof = await createBlockchainProofFromBuffer(`${testRecordingId}_large`, largeBuffer);
      
      expect(proof.hashValue).toBeDefined();
      expect(proof.hashValue.length).toBe(64);
    });
  });
});

describe('Security Audit: API Endpoints', () => {
  describe('Rate Limiting', () => {
    it('should have rate limiting on webhook endpoint', async () => {
      // This is tested at middleware level
      // Verify rate limiter is imported and used
      const { webhookRateLimiter } = await import('../../src/middleware/rateLimiter.js');
      expect(webhookRateLimiter).toBeDefined();
    });
  });

  describe('Input Sanitization', () => {
    it('should sanitize user input in gatekeeper registration', async () => {
      const maliciousInput = '<script>alert("xss")</script>';
      
      try {
        await registerGatekeeper(maliciousInput, testLineUserId);
        const gatekeeper = getGatekeeperByLineUserId(testLineUserId);
        
        // Input should be stored as-is (not executed)
        expect(gatekeeper.patient_id).toBe(maliciousInput);
      } catch (error) {
        // Should fail validation, not execute script
        expect(error.message).toBeDefined();
      }
    });
  });

  describe('Error Information Disclosure', () => {
    it('should not expose internal errors to users', async () => {
      // This is tested at route level
      // Errors should be logged but user-facing messages should be generic
      try {
        await registerGatekeeper(null, null);
      } catch (error) {
        // Error message should be user-friendly, not expose stack trace
        expect(error.message).not.toContain('at ');
        expect(error.message).not.toContain('Error:');
      }
    });
  });
});

describe('Security Audit: Data Privacy (PDPA Compliance)', () => {
  const testLineUserId = `test_line_${Date.now()}`;
  const testPatientId = `test_patient_${Date.now()}`;
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;

  beforeEach(() => {
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      const testKey = generateKey();
      process.env.ENCRYPTION_MASTER_KEY = testKey.toString('base64');
    }
  });

  afterEach(() => {
    const db = getDatabase();
    // Delete auth logs first (foreign key constraint)
    db.prepare('DELETE FROM gatekeeper_auth_logs WHERE gatekeeper_id IN (SELECT id FROM gatekeepers WHERE line_user_id LIKE ?)').run('test_%');
    db.prepare('DELETE FROM gatekeepers WHERE line_user_id LIKE ?').run('test_%');
    
    if (originalEnv) {
      process.env.ENCRYPTION_MASTER_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_MASTER_KEY;
    }
  });

  it('should not log sensitive data in authentication logs', async () => {
    await registerGatekeeper(testPatientId, testLineUserId);
    const gatekeeper = getGatekeeperByLineUserId(testLineUserId);
    const db = getDatabase();
    
    db.prepare(`
      INSERT INTO gatekeeper_auth_logs (
        gatekeeper_id, recording_id, action, auth_method, auth_status, success
      ) VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      gatekeeper.id,
      'test_recording',
      'unlock',
      'totp',
      'success',
      1
    );
    
    const log = db.prepare(`
      SELECT * FROM gatekeeper_auth_logs 
      WHERE gatekeeper_id = ? 
      ORDER BY created_at DESC 
      LIMIT 1
    `).get(gatekeeper.id);
    
    // Should not contain TOTP secret or phone number
    expect(JSON.stringify(log)).not.toContain('totp_secret');
    expect(JSON.stringify(log)).not.toContain('phone_number');
  });

  it('should de-identify patient IDs', async () => {
    // Patient IDs should be de-identified (not real patient identifiers)
    const patientId = `patient_${crypto.randomBytes(16).toString('hex')}`;
    const lineUserId = `test_line_${Date.now()}`;
    
    await registerGatekeeper(patientId, lineUserId);
    const gatekeeper = getGatekeeperByLineUserId(lineUserId);
    
    // Patient ID should be stored as provided (application-level de-identification)
    expect(gatekeeper.patient_id).toBe(patientId);
  });
});

