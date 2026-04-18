/**
 * TOTP Service Unit Tests
 * Tests for Sprint 6: TOTP 2FA functionality
 * @module tests/services/totpService.test
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import {
  generateSecret,
  generateQRCode,
  verifyToken,
  encryptSecret,
  decryptSecret,
  formatEncryptedSecretForStorage,
  parseEncryptedSecretFromStorage
} from '../../src/services/totpService.js';
import { generateKey } from '../../src/services/encryptionService.js';
import { authenticator } from 'otplib';

describe('TOTP Service', () => {
  // Set up a master key for testing
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;
  
  beforeEach(() => {
    // Generate a test master key if not set
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      const testKey = generateKey();
      process.env.ENCRYPTION_MASTER_KEY = testKey.toString('base64');
    }
  });
  
  afterEach(() => {
    // Restore original env
    if (originalEnv) {
      process.env.ENCRYPTION_MASTER_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_MASTER_KEY;
    }
  });
  
  describe('generateSecret', () => {
    it('should generate a valid TOTP secret', () => {
      const secret = generateSecret();
      
      expect(secret).toBeDefined();
      expect(typeof secret).toBe('string');
      expect(secret.length).toBeGreaterThan(0);
    });
    
    it('should generate different secrets each time', () => {
      const secret1 = generateSecret();
      const secret2 = generateSecret();
      
      expect(secret1).not.toBe(secret2);
    });
  });
  
  describe('generateQRCode', () => {
    it('should generate a QR code data URL', async () => {
      const secret = generateSecret();
      const userId = 'test_user_123';
      
      const qrCode = await generateQRCode(secret, userId);
      
      expect(qrCode).toBeDefined();
      expect(typeof qrCode).toBe('string');
      expect(qrCode).toMatch(/^data:image\/png;base64,/);
    });
    
    it('should generate QR code with custom account name', async () => {
      const secret = generateSecret();
      const userId = 'test_user_123';
      const accountName = 'Test Account';
      
      const qrCode = await generateQRCode(secret, userId, accountName);
      
      expect(qrCode).toBeDefined();
      expect(qrCode).toMatch(/^data:image\/png;base64,/);
    });
  });
  
  describe('verifyToken', () => {
    it('should verify a valid TOTP token', () => {
      const secret = generateSecret();
      
      // Generate a current token
      const token = authenticator.generate(secret);
      
      const isValid = verifyToken(secret, token);
      
      expect(isValid).toBe(true);
    });
    
    it('should reject an invalid TOTP token', () => {
      const secret = generateSecret();
      const invalidToken = '000000';
      
      const isValid = verifyToken(secret, invalidToken);
      
      expect(isValid).toBe(false);
    });
    
    it('should reject tokens with wrong format', () => {
      const secret = generateSecret();
      const invalidToken = 'abc123';
      
      const isValid = verifyToken(secret, invalidToken);
      
      expect(isValid).toBe(false);
    });
  });
  
  describe('encryptSecret and decryptSecret', () => {
    it('should encrypt and decrypt a TOTP secret', async () => {
      const secret = generateSecret();
      
      // Encrypt
      const encrypted = await encryptSecret(secret);
      
      expect(encrypted).toBeDefined();
      expect(encrypted.encryptedData).toBeDefined();
      expect(encrypted.iv).toBeDefined();
      expect(encrypted.tag).toBeDefined();
      expect(encrypted.checksum).toBeDefined();
      
      // Decrypt
      const decrypted = await decryptSecret(
        encrypted.encryptedData,
        encrypted.iv,
        encrypted.tag,
        encrypted.checksum
      );
      
      expect(decrypted).toBe(secret);
    });
    
    it('should fail decryption with wrong checksum', async () => {
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      
      await expect(
        decryptSecret(
          encrypted.encryptedData,
          encrypted.iv,
          encrypted.tag,
          'wrong_checksum'
        )
      ).rejects.toThrow();
    });
  });
  
  describe('formatEncryptedSecretForStorage and parseEncryptedSecretFromStorage', () => {
    it('should format and parse encrypted secret correctly', async () => {
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      
      // Format for storage
      const formatted = formatEncryptedSecretForStorage(encrypted);
      
      expect(formatted).toBeDefined();
      expect(typeof formatted).toBe('string');
      expect(formatted.split(':')).toHaveLength(4);
      
      // Parse from storage
      const parsed = parseEncryptedSecretFromStorage(formatted);
      
      expect(parsed.encryptedData).toBe(encrypted.encryptedData);
      expect(parsed.iv).toBe(encrypted.iv);
      expect(parsed.tag).toBe(encrypted.tag);
      expect(parsed.checksum).toBe(encrypted.checksum);
    });
    
    it('should throw error for invalid format', () => {
      expect(() => {
        parseEncryptedSecretFromStorage('invalid:format');
      }).toThrow('加密的 TOTP secret 格式錯誤');
    });
  });
  
  describe('Integration: Full TOTP flow', () => {
    it('should complete full TOTP setup and verification flow', async () => {
      // 1. Generate secret
      const secret = generateSecret();
      
      // 2. Generate QR code
      const qrCode = await generateQRCode(secret, 'test_user');
      expect(qrCode).toMatch(/^data:image\/png;base64,/);
      
      // 3. Encrypt and store
      const encrypted = await encryptSecret(secret);
      const formatted = formatEncryptedSecretForStorage(encrypted);
      
      // 4. Parse and decrypt
      const parsed = parseEncryptedSecretFromStorage(formatted);
      const decrypted = await decryptSecret(
        parsed.encryptedData,
        parsed.iv,
        parsed.tag,
        parsed.checksum
      );
      
      expect(decrypted).toBe(secret);
      
      // 5. Verify token
      const token = authenticator.generate(decrypted);
      const isValid = verifyToken(decrypted, token);
      
      expect(isValid).toBe(true);
    });
  });
});

