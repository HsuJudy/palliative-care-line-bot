/**
 * Encryption Service Unit Tests
 * Tests for Task 2.3: Encryption Storage System
 * @module tests/services/encryptionService.test
 */

import { describe, it, expect, beforeEach } from '@jest/globals';
import {
  encryptData,
  decryptData,
  encryptFile,
  decryptFile,
  encryptText,
  decryptText,
  generateKey,
  deriveKeyFromPassword,
} from '../../src/services/encryptionService.js';
import fs from 'fs';
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { mkdir, rm, writeFile, readFile } from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

describe('Encryption Service', () => {
  let testKey;
  const testDir = join(__dirname, '..', '..', 'storage', 'test');

  beforeEach(async () => {
    // Generate a test key for each test
    testKey = generateKey();
    
    // Create test directory
    if (!fs.existsSync(testDir)) {
      await mkdir(testDir, { recursive: true });
    }
  });

  afterEach(async () => {
    // Clean up test files
    try {
      if (fs.existsSync(testDir)) {
        const files = await fs.promises.readdir(testDir);
        for (const file of files) {
          await rm(join(testDir, file), { force: true });
        }
      }
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('generateKey', () => {
    it('should generate a 32-byte key', () => {
      const key = generateKey();
      expect(key).toBeInstanceOf(Buffer);
      expect(key.length).toBe(32);
    });

    it('should generate unique keys', () => {
      const key1 = generateKey();
      const key2 = generateKey();
      expect(key1).not.toEqual(key2);
    });
  });

  describe('deriveKeyFromPassword', () => {
    it('should derive a key from password', async () => {
      const password = 'test-password-123';
      const salt = Buffer.from('test-salt-123456789012345678901234567890'); // 32 bytes
      const result = await deriveKeyFromPassword(password, salt);
      
      expect(result).toHaveProperty('key');
      expect(result).toHaveProperty('salt');
      expect(result.key).toBeInstanceOf(Buffer);
      expect(result.key.length).toBe(32);
    });

    it('should derive the same key from the same password and salt', async () => {
      const password = 'test-password-123';
      const salt = Buffer.from('test-salt-123456789012345678901234567890'); // 32 bytes
      const result1 = await deriveKeyFromPassword(password, salt);
      const result2 = await deriveKeyFromPassword(password, salt);
      
      expect(result1.key).toEqual(result2.key);
    });

    it('should derive different keys from different passwords', async () => {
      const salt = Buffer.from('test-salt-123456789012345678901234567890'); // 32 bytes
      const result1 = await deriveKeyFromPassword('password1', salt);
      const result2 = await deriveKeyFromPassword('password2', salt);
      
      expect(result1.key).not.toEqual(result2.key);
    });
  });

  describe('encryptData / decryptData', () => {
    it('should encrypt and decrypt data correctly', async () => {
      const originalData = Buffer.from('Hello, World! This is test data.');
      
      const encrypted = await encryptData(originalData, testKey);
      expect(encrypted.encryptedData).toBeInstanceOf(Buffer);
      expect(encrypted.iv).toBeInstanceOf(Buffer);
      expect(encrypted.tag).toBeInstanceOf(Buffer);
      expect(encrypted.checksum).toBeTruthy();
      expect(encrypted.encryptedData).not.toEqual(originalData);

      const decrypted = await decryptData(
        encrypted.encryptedData,
        testKey,
        encrypted.iv,
        encrypted.tag,
        encrypted.checksum
      );
      
      expect(decrypted).toEqual(originalData);
    });

    it('should fail decryption with wrong key', async () => {
      const originalData = Buffer.from('Test data');
      const encrypted = await encryptData(originalData, testKey);
      const wrongKey = generateKey();

      await expect(
        decryptData(
          encrypted.encryptedData,
          wrongKey,
          encrypted.iv,
          encrypted.tag,
          encrypted.checksum
        )
      ).rejects.toThrow();
    });

    it('should fail decryption with wrong tag', async () => {
      const originalData = Buffer.from('Test data');
      const encrypted = await encryptData(originalData, testKey);
      const wrongTag = Buffer.from('wrong-tag-1234567890123456');

      await expect(
        decryptData(
          encrypted.encryptedData,
          testKey,
          encrypted.iv,
          wrongTag,
          encrypted.checksum
        )
      ).rejects.toThrow();
    });

    it('should verify checksum', async () => {
      const originalData = Buffer.from('Test data with checksum');
      const encrypted = await encryptData(originalData, testKey);
      
      const decrypted = await decryptData(
        encrypted.encryptedData,
        testKey,
        encrypted.iv,
        encrypted.tag,
        encrypted.checksum
      );
      
      expect(decrypted).toEqual(originalData);
    });

    it('should handle empty buffer', async () => {
      const originalData = Buffer.alloc(0);
      const encrypted = await encryptData(originalData, testKey);
      const decrypted = await decryptData(
        encrypted.encryptedData,
        testKey,
        encrypted.iv,
        encrypted.tag,
        encrypted.checksum
      );
      
      expect(decrypted).toEqual(originalData);
    });

    it('should handle large data', async () => {
      const originalData = Buffer.alloc(1024 * 1024, 'a'); // 1MB
      const encrypted = await encryptData(originalData, testKey);
      const decrypted = await decryptData(
        encrypted.encryptedData,
        testKey,
        encrypted.iv,
        encrypted.tag,
        encrypted.checksum
      );
      
      expect(decrypted).toEqual(originalData);
    });
  });

  describe('encryptText / decryptText', () => {
    it('should encrypt and decrypt text correctly', async () => {
      const originalText = 'This is a test string with 中文 characters';
      
      const encrypted = await encryptText(originalText, testKey);
      expect(encrypted.encryptedData).toBeTruthy();
      expect(encrypted.iv).toBeTruthy();
      expect(encrypted.tag).toBeTruthy();
      expect(encrypted.checksum).toBeTruthy();
      expect(encrypted.encryptedData).not.toBe(originalText);

      const decrypted = await decryptText(
        encrypted.encryptedData,
        testKey,
        encrypted.iv,
        encrypted.tag,
        encrypted.checksum
      );
      
      expect(decrypted).toBe(originalText);
    });

    it('should encrypt and decrypt JSON', async () => {
      const originalData = {
        name: 'Test User',
        age: 30,
        data: { nested: 'value' },
      };
      
      const encrypted = await encryptText(originalData, testKey);
      const decrypted = await decryptText(
        encrypted.encryptedData,
        testKey,
        encrypted.iv,
        encrypted.tag,
        encrypted.checksum,
        true // parseJson = true
      );
      
      expect(decrypted).toEqual(originalData);
    });

    it('should handle empty string', async () => {
      const originalText = '';
      const encrypted = await encryptText(originalText, testKey);
      const decrypted = await decryptText(
        encrypted.encryptedData,
        testKey,
        encrypted.iv,
        encrypted.tag,
        encrypted.checksum
      );
      
      expect(decrypted).toBe(originalText);
    });
  });

  describe('encryptFile / decryptFile', () => {
    it('should encrypt and decrypt file correctly', async () => {
      const testFile = join(testDir, 'test-encrypt.txt');
      const encryptedFile = join(testDir, 'test-encrypted.enc');
      const decryptedFile = join(testDir, 'test-decrypted.txt');
      const originalText = 'This is a test file for encryption and decryption.';
      
      // Create test file
      writeFileSync(testFile, originalText, 'utf8');
      
      // Encrypt file
      const encryptResult = await encryptFile(testFile, encryptedFile, testKey);
      expect(encryptResult).toHaveProperty('iv');
      expect(encryptResult).toHaveProperty('tag');
      expect(encryptResult).toHaveProperty('checksum');
      expect(existsSync(encryptedFile)).toBe(true);
      
      // Decrypt file
      const decryptResult = await decryptFile(encryptedFile, decryptedFile, testKey, encryptResult.checksum);
      expect(decryptResult).toHaveProperty('checksum');
      expect(decryptResult.checksum).toBe(encryptResult.checksum);
      expect(existsSync(decryptedFile)).toBe(true);
      
      // Verify content
      const decryptedText = readFileSync(decryptedFile, 'utf8');
      expect(decryptedText).toBe(originalText);
      
      // Clean up
      unlinkSync(testFile);
      unlinkSync(encryptedFile);
      unlinkSync(decryptedFile);
    }, 30000); // 30 second timeout

    it('should fail if input file does not exist', async () => {
      const nonExistentPath = join(testDir, 'non-existent.txt');
      const encryptedFilePath = join(testDir, 'test-encrypted.enc');

      await expect(
        encryptFile(nonExistentPath, encryptedFilePath, testKey)
      ).rejects.toThrow();
    });

    it('should handle large files', async () => {
      const testFile = join(testDir, 'test-large.txt');
      const encryptedFile = join(testDir, 'test-large-encrypted.enc');
      const decryptedFile = join(testDir, 'test-large-decrypted.txt');
      
      // Create a larger test file (1MB)
      const largeText = 'A'.repeat(1024 * 1024); // 1MB
      writeFileSync(testFile, largeText, 'utf8');
      
      // Encrypt file
      const encryptResult = await encryptFile(testFile, encryptedFile, testKey);
      expect(encryptResult).toHaveProperty('checksum');
      expect(existsSync(encryptedFile)).toBe(true);
      
      // Decrypt file
      const decryptResult = await decryptFile(encryptedFile, decryptedFile, testKey, encryptResult.checksum);
      expect(decryptResult.checksum).toBe(encryptResult.checksum);
      expect(existsSync(decryptedFile)).toBe(true);
      
      // Verify content
      const decryptedText = readFileSync(decryptedFile, 'utf8');
      expect(decryptedText.length).toBe(largeText.length);
      expect(decryptedText).toBe(largeText);
      
      // Clean up
      unlinkSync(testFile);
      unlinkSync(encryptedFile);
      unlinkSync(decryptedFile);
    }, 60000); // 60 second timeout for large files
  });

  describe('Error handling', () => {
    it('should throw error for invalid key length', async () => {
      const invalidKey = Buffer.alloc(16); // Wrong length
      const data = Buffer.from('test');

      await expect(encryptData(data, invalidKey)).rejects.toThrow();
    });

    it('should throw error for non-Buffer data', async () => {
      const data = 'not a buffer';

      await expect(encryptData(data, testKey)).rejects.toThrow();
    });

    it('should throw error for invalid IV length', async () => {
      const data = Buffer.from('test');
      const encrypted = await encryptData(data, testKey);
      const invalidIv = Buffer.alloc(8); // Wrong length

      await expect(
        decryptData(encrypted.encryptedData, testKey, invalidIv, encrypted.tag, encrypted.checksum)
      ).rejects.toThrow();
    });
  });
});

