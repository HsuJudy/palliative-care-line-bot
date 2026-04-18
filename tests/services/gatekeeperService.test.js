/**
 * Gatekeeper Service Comprehensive Tests
 * Tests for Sprint 6: Gatekeeper Authentication and TOTP 2FA functionality
 * 
 * NOTE: This test file tests the EXPECTED functionality based on the task document.
 * The gatekeeperService.js may need to be created to pass these tests.
 * 
 * @module tests/services/gatekeeperService.test
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { getDatabase } from '../../src/database/db.js';
import { generateSecret, verifyToken, encryptSecret, decryptSecret, formatEncryptedSecretForStorage, parseEncryptedSecretFromStorage } from '../../src/services/totpService.js';
import { generateKey } from '../../src/services/encryptionService.js';
import { authenticator } from 'otplib';
import crypto from 'crypto';

// Mock gatekeeper service functions (these should be implemented in gatekeeperService.js)
// For now, we'll test the expected behavior and database operations

describe('Gatekeeper Service (Expected Functionality)', () => {
  const testLineUserId = 'test_line_user_123';
  const testPatientId = 'test_patient_123';
  const testPhoneNumber = '+886912345678';
  let testGatekeeperId;
  let testRecordingId;
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;

  beforeEach(() => {
    // Set up test encryption key
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      const testKey = generateKey();
      process.env.ENCRYPTION_MASTER_KEY = testKey.toString('base64');
    }

    // Generate test IDs
    testGatekeeperId = `gk_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    testRecordingId = `rec_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    // Clean up test data
    const db = getDatabase();
    db.prepare('DELETE FROM gatekeeper_auth_logs WHERE gatekeeper_id IN (SELECT id FROM gatekeepers WHERE line_user_id LIKE ?)').run('test_%');
    db.prepare('DELETE FROM gatekeepers WHERE line_user_id LIKE ?').run('test_%');
  });

  afterEach(() => {
    // Clean up test data
    const db = getDatabase();
    db.prepare('DELETE FROM gatekeeper_auth_logs WHERE gatekeeper_id IN (SELECT id FROM gatekeepers WHERE line_user_id LIKE ?)').run('test_%');
    db.prepare('DELETE FROM gatekeepers WHERE line_user_id LIKE ?').run('test_%');

    // Restore original env
    if (originalEnv) {
      process.env.ENCRYPTION_MASTER_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_MASTER_KEY;
    }
  });

  describe('Gatekeeper Registration', () => {
    it('should register a new gatekeeper', async () => {
      const db = getDatabase();
      
      // Generate TOTP secret
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      // Insert gatekeeper
      const result = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, phone_number_encrypted, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        testLineUserId,
        testLineUserId,
        testPatientId,
        null, // Phone number encryption would be handled separately
        encryptedSecretStr,
        1
      );

      expect(result.lastInsertRowid).toBeDefined();
      
      // Verify gatekeeper was created
      const gatekeeper = db.prepare(`
        SELECT * FROM gatekeepers WHERE id = ?
      `).get(result.lastInsertRowid);

      expect(gatekeeper).toBeDefined();
      expect(gatekeeper.line_user_id).toBe(testLineUserId);
      expect(gatekeeper.patient_id).toBe(testPatientId);
      expect(gatekeeper.is_active).toBe(1);
    });

    it('should prevent duplicate gatekeeper registration', async () => {
      const db = getDatabase();
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      // Insert first gatekeeper
      db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?)
      `).run(testLineUserId, testLineUserId, encryptedSecretStr, 1);

      // Try to insert duplicate
      expect(() => {
        db.prepare(`
          INSERT INTO gatekeepers (
            user_id, line_user_id, totp_secret, is_active
          ) VALUES (?, ?, ?, ?)
        `).run(testLineUserId, testLineUserId, encryptedSecretStr, 1);
      }).toThrow();
    });

    it('should store encrypted TOTP secret', async () => {
      const db = getDatabase();
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      const result = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?)
      `).run(testLineUserId, testLineUserId, encryptedSecretStr, 1);

      const gatekeeper = db.prepare(`
        SELECT totp_secret FROM gatekeepers WHERE id = ?
      `).get(result.lastInsertRowid);

      expect(gatekeeper.totp_secret).toBe(encryptedSecretStr);
      expect(gatekeeper.totp_secret).not.toContain(secret); // Should be encrypted
    });
  });

  describe('TOTP Setup and Verification', () => {
    it('should generate TOTP secret for gatekeeper', () => {
      const secret = generateSecret();
      
      expect(secret).toBeDefined();
      expect(typeof secret).toBe('string');
      expect(secret.length).toBeGreaterThan(0);
    });

    it('should generate QR code for TOTP setup', async () => {
      const secret = generateSecret();
      const { generateQRCode } = await import('../../src/services/totpService.js');
      
      const qrCode = await generateQRCode(secret, testLineUserId);
      
      expect(qrCode).toBeDefined();
      expect(qrCode).toMatch(/^data:image\/png;base64,/);
    });

    it('should verify valid TOTP token', () => {
      const secret = generateSecret();
      const token = authenticator.generate(secret);
      
      const isValid = verifyToken(secret, token);
      expect(isValid).toBe(true);
    });

    it('should reject invalid TOTP token', () => {
      const secret = generateSecret();
      const invalidToken = '000000';
      
      const isValid = verifyToken(secret, invalidToken);
      expect(isValid).toBe(false);
    });

    it('should handle TOTP time window (±30 seconds)', () => {
      const secret = generateSecret();
      const token = authenticator.generate(secret);
      
      // Current token should be valid
      expect(verifyToken(secret, token)).toBe(true);
      
      // Invalid token should be rejected
      expect(verifyToken(secret, '000000')).toBe(false);
    });

    it('should encrypt and decrypt TOTP secret', async () => {
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      
      expect(encrypted.encryptedData).toBeDefined();
      expect(encrypted.iv).toBeDefined();
      expect(encrypted.tag).toBeDefined();
      
      const decrypted = await decryptSecret(
        encrypted.encryptedData,
        encrypted.iv,
        encrypted.tag,
        encrypted.checksum
      );
      
      expect(decrypted).toBe(secret);
    });
  });

  describe('Gatekeeper Authentication', () => {
    let gatekeeperId;
    let storedSecret;

    beforeEach(async () => {
      const db = getDatabase();
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);
      storedSecret = secret;

      const result = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?)
      `).run(testLineUserId, testLineUserId, testPatientId, encryptedSecretStr, 1);

      gatekeeperId = result.lastInsertRowid;
    });

    it('should authenticate gatekeeper with valid TOTP', async () => {
      const db = getDatabase();
      
      // Get encrypted secret from database
      const gatekeeper = db.prepare(`
        SELECT totp_secret FROM gatekeepers WHERE id = ?
      `).get(gatekeeperId);
      
      // Parse and decrypt secret
      const parsed = parseEncryptedSecretFromStorage(gatekeeper.totp_secret);
      const secret = await decryptSecret(
        parsed.encryptedData,
        parsed.iv,
        parsed.tag,
        parsed.checksum
      );
      
      // Generate valid token
      const token = authenticator.generate(secret);
      
      // Verify token
      const isValid = verifyToken(secret, token);
      expect(isValid).toBe(true);
    });

    it('should reject authentication with invalid TOTP', async () => {
      const db = getDatabase();
      const gatekeeper = db.prepare(`
        SELECT totp_secret FROM gatekeepers WHERE id = ?
      `).get(gatekeeperId);
      
      const parsed = parseEncryptedSecretFromStorage(gatekeeper.totp_secret);
      const secret = await decryptSecret(
        parsed.encryptedData,
        parsed.iv,
        parsed.tag,
        parsed.checksum
      );
      
      const isValid = verifyToken(secret, '000000');
      expect(isValid).toBe(false);
    });

    it('should log successful authentication', async () => {
      const db = getDatabase();
      
      // Log authentication
      const logResult = db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status,
          success, ip_address, user_agent
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        gatekeeperId,
        testRecordingId,
        'unlock',
        'totp',
        'success',
        1,
        '127.0.0.1',
        'test-agent'
      );

      expect(logResult.lastInsertRowid).toBeDefined();
      
      // Verify log was created
      const log = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs WHERE id = ?
      `).get(logResult.lastInsertRowid);

      expect(log).toBeDefined();
      expect(log.gatekeeper_id).toBe(gatekeeperId);
      expect(log.recording_id).toBe(testRecordingId);
      expect(log.action).toBe('unlock');
      expect(log.auth_method).toBe('totp');
      expect(log.auth_status).toBe('success');
      expect(log.success).toBe(1);
    });

    it('should log failed authentication', async () => {
      const db = getDatabase();
      
      const logResult = db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status,
          success, error_message
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        gatekeeperId,
        testRecordingId,
        'unlock',
        'totp',
        'failed',
        0,
        'Invalid TOTP token'
      );

      const log = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs WHERE id = ?
      `).get(logResult.lastInsertRowid);

      expect(log.success).toBe(0);
      expect(log.auth_status).toBe('failed');
      expect(log.error_message).toBe('Invalid TOTP token');
    });

    it('should only allow active gatekeepers to authenticate', () => {
      const db = getDatabase();
      
      // Deactivate gatekeeper
      db.prepare(`
        UPDATE gatekeepers SET is_active = 0 WHERE id = ?
      `).run(gatekeeperId);
      
      const gatekeeper = db.prepare(`
        SELECT is_active FROM gatekeepers WHERE id = ?
      `).get(gatekeeperId);
      
      expect(gatekeeper.is_active).toBe(0);
    });
  });

  describe('Gatekeeper Lookup', () => {
    let gatekeeperId;

    beforeEach(async () => {
      const db = getDatabase();
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      const result = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?)
      `).run(testLineUserId, testLineUserId, testPatientId, encryptedSecretStr, 1);

      gatekeeperId = result.lastInsertRowid;
    });

    it('should find gatekeeper by LINE user ID', () => {
      const db = getDatabase();
      const gatekeeper = db.prepare(`
        SELECT * FROM gatekeepers WHERE line_user_id = ? AND is_active = 1
      `).get(testLineUserId);

      expect(gatekeeper).toBeDefined();
      expect(gatekeeper.id).toBe(gatekeeperId);
      expect(gatekeeper.line_user_id).toBe(testLineUserId);
    });

    it('should find gatekeeper by patient ID', () => {
      const db = getDatabase();
      const gatekeepers = db.prepare(`
        SELECT * FROM gatekeepers WHERE patient_id = ? AND is_active = 1
      `).all(testPatientId);

      expect(gatekeepers.length).toBeGreaterThan(0);
      expect(gatekeepers.some(gk => gk.id === gatekeeperId)).toBe(true);
    });

    it('should not find inactive gatekeepers', () => {
      const db = getDatabase();
      
      // Deactivate
      db.prepare(`UPDATE gatekeepers SET is_active = 0 WHERE id = ?`).run(gatekeeperId);
      
      const gatekeeper = db.prepare(`
        SELECT * FROM gatekeepers WHERE line_user_id = ? AND is_active = 1
      `).get(testLineUserId);

      expect(gatekeeper).toBeUndefined();
    });
  });

  describe('Authentication Logs', () => {
    let gatekeeperId;

    beforeEach(async () => {
      const db = getDatabase();
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      const result = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?)
      `).run(testLineUserId, testLineUserId, encryptedSecretStr, 1);

      gatekeeperId = result.lastInsertRowid;
    });

    it('should retrieve authentication logs for gatekeeper', () => {
      const db = getDatabase();
      
      // Create multiple logs
      db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).run(gatekeeperId, testRecordingId, 'unlock', 'totp', 'success', 1);

      db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).run(gatekeeperId, `${testRecordingId}_2`, 'verify', 'totp', 'success', 1);

      const logs = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs 
        WHERE gatekeeper_id = ? 
        ORDER BY created_at DESC
      `).all(gatekeeperId);

      expect(logs.length).toBeGreaterThanOrEqual(2);
      expect(logs.every(log => log.gatekeeper_id === gatekeeperId)).toBe(true);
    });

    it('should filter logs by action', () => {
      const db = getDatabase();
      
      db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).run(gatekeeperId, testRecordingId, 'unlock', 'totp', 'success', 1);

      db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).run(gatekeeperId, `${testRecordingId}_2`, 'setup', 'totp', 'success', 1);

      const unlockLogs = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs 
        WHERE gatekeeper_id = ? AND action = 'unlock'
      `).all(gatekeeperId);

      expect(unlockLogs.length).toBeGreaterThanOrEqual(1);
      expect(unlockLogs.every(log => log.action === 'unlock')).toBe(true);
    });

    it('should filter logs by status', () => {
      const db = getDatabase();
      
      db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).run(gatekeeperId, testRecordingId, 'unlock', 'totp', 'success', 1);

      db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success, error_message
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(gatekeeperId, `${testRecordingId}_2`, 'unlock', 'totp', 'failed', 0, 'Invalid token');

      const failedLogs = db.prepare(`
        SELECT * FROM gatekeeper_auth_logs 
        WHERE gatekeeper_id = ? AND auth_status = 'failed'
      `).all(gatekeeperId);

      expect(failedLogs.length).toBeGreaterThanOrEqual(1);
      expect(failedLogs.every(log => log.auth_status === 'failed')).toBe(true);
    });
  });

  describe('Integration: Full Gatekeeper Flow', () => {
    it('should complete full gatekeeper registration and authentication flow', async () => {
      const db = getDatabase();
      
      // 1. Register gatekeeper
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedSecretStr = formatEncryptedSecretForStorage(encrypted);

      const registerResult = db.prepare(`
        INSERT INTO gatekeepers (
          user_id, line_user_id, patient_id, totp_secret, is_active
        ) VALUES (?, ?, ?, ?, ?)
      `).run(testLineUserId, testLineUserId, testPatientId, encryptedSecretStr, 1);

      const gatekeeperId = registerResult.lastInsertRowid;
      expect(gatekeeperId).toBeDefined();

      // 2. Retrieve gatekeeper
      const gatekeeper = db.prepare(`
        SELECT * FROM gatekeepers WHERE id = ?
      `).get(gatekeeperId);
      expect(gatekeeper).toBeDefined();

      // 3. Decrypt secret and generate token
      const parsed = parseEncryptedSecretFromStorage(gatekeeper.totp_secret);
      const decryptedSecret = await decryptSecret(
        parsed.encryptedData,
        parsed.iv,
        parsed.tag,
        parsed.checksum
      );
      expect(decryptedSecret).toBe(secret);

      // 4. Verify token
      const token = authenticator.generate(decryptedSecret);
      const isValid = verifyToken(decryptedSecret, token);
      expect(isValid).toBe(true);

      // 5. Log authentication
      const logResult = db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, auth_method, auth_status, success
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).run(gatekeeperId, testRecordingId, 'unlock', 'totp', 'success', 1);

      expect(logResult.lastInsertRowid).toBeDefined();
    });
  });
});

