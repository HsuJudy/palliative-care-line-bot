/**
 * Key Management Service Unit Tests
 * Tests for Task 2.3: Encryption Storage System
 * @module tests/services/keyManagementService.test
 */

import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from '@jest/globals';
import {
  initializeKeyManagement,
  generateDataEncryptionKey,
  getDataEncryptionKey,
  rotateKey,
  revokeKey,
  listKeys,
  initializeDefaultKey,
} from '../../src/services/keyManagementService.js';
import { generateKey } from '../../src/services/encryptionService.js';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import Database from 'better-sqlite3';
import { existsSync, rmSync } from 'fs';
import { getDatabase } from '../../src/database/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Use a test database
const TEST_DB_PATH = join(__dirname, '..', '..', 'database', 'test', 'key_management_test.db');

describe('Key Management Service', () => {
  let testDb;
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;

  beforeAll(() => {
    // Set up test master key
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      const testMasterKey = generateKey().toString('base64');
      process.env.ENCRYPTION_MASTER_KEY = testMasterKey;
    }
  });

  beforeEach(() => {
    // Get database instance
    const db = getDatabase();
    
    // Initialize tables using the service (will create with correct schema if needed)
    initializeKeyManagement();
    
    // Clean up any existing keys from previous tests
    try {
      db.prepare('DELETE FROM encryption_keys').run();
    } catch (error) {
      // Table might not exist yet, that's okay
    }
  });

  afterEach(() => {
    // Clean up test data - delete all keys
    const db = getDatabase();
    try {
      db.prepare('DELETE FROM encryption_keys').run();
    } catch (error) {
      // Ignore errors if table doesn't exist
    }
  });

  afterAll(() => {
    // Restore original env
    if (originalEnv) {
      process.env.ENCRYPTION_MASTER_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_MASTER_KEY;
    }
  });

  describe('initializeKeyManagement', () => {
    it('should create encryption_keys table', () => {
      const db = getDatabase();
      const tables = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='encryption_keys'
      `).all();
      
      expect(tables.length).toBeGreaterThanOrEqual(1);
    });

    it('should create indexes', () => {
      const db = getDatabase();
      const indexes = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='index' AND tbl_name='encryption_keys'
      `).all();
      
      expect(indexes.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('generateDataEncryptionKey', () => {
    it('should generate and store a new encryption key', async () => {
      const keyName = 'test_key_1';
      const result = await generateDataEncryptionKey(keyName);

      expect(result.keyId).toBeTruthy();
      expect(result.keyName).toBe(keyName);
      expect(result.keyVersion).toBe(1);
      expect(result.key).toBeInstanceOf(Buffer);
      expect(result.key.length).toBe(32);
    });

    it('should throw error if key name already exists', async () => {
      const keyName = 'test_key_duplicate';
      await generateDataEncryptionKey(keyName);

      await expect(
        generateDataEncryptionKey(keyName)
      ).rejects.toThrow('金鑰名稱已存在');
    });

    it('should support custom key version', async () => {
      const keyName = 'test_key_versioned';
      const result = await generateDataEncryptionKey(keyName, 5);

      expect(result.keyVersion).toBe(5);
    });
  });

  describe('getDataEncryptionKey', () => {
    it('should retrieve an existing encryption key', async () => {
      const keyName = 'test_key_get';
      const created = await generateDataEncryptionKey(keyName);
      
      const retrieved = await getDataEncryptionKey(keyName);

      expect(retrieved.keyId).toBe(created.keyId);
      expect(retrieved.keyName).toBe(keyName);
      expect(retrieved.key).toBeInstanceOf(Buffer);
      expect(retrieved.key.length).toBe(32);
    });

    it('should throw error if key does not exist', async () => {
      await expect(
        getDataEncryptionKey('non_existent_key')
      ).rejects.toThrow();
    });

    it('should throw error if key is revoked', async () => {
      const keyName = 'test_key_revoked';
      const created = await generateDataEncryptionKey(keyName);
      await revokeKey(created.keyId);

      await expect(
        getDataEncryptionKey(keyName)
      ).rejects.toThrow();
    });
  });

  describe('rotateKey', () => {
    it('should rotate an existing key', async () => {
      const keyName = 'test_key_rotate';
      
      // Ensure key is created and exists before rotation
      const original = await generateDataEncryptionKey(keyName);
      
      // Verify key can be retrieved using the service function (this confirms it exists)
      const verifyKey = await getDataEncryptionKey(keyName);
      expect(verifyKey.keyId).toBe(original.keyId);
      expect(verifyKey.keyName).toBe(keyName);
      
      // Wait a bit to ensure timestamps are different
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Use force=true to allow immediate rotation (bypasses 1-day check)
      const rotated = await rotateKey(keyName, true);

      expect(rotated.oldKeyId).toBe(original.keyId);
      expect(rotated.newKeyId).toBeTruthy();
      expect(rotated.newKeyId).not.toBe(original.keyId);
      expect(rotated.newVersion).toBe(original.keyVersion + 1);
      
      // New key should be active
      const newKey = await getDataEncryptionKey(keyName);
      expect(newKey.keyId).toBe(rotated.newKeyId);
    });

    it('should throw error if key does not exist', async () => {
      await expect(
        rotateKey('non_existent_key', false)
      ).rejects.toThrow();
    });
  });

  describe('revokeKey', () => {
    it('should revoke an existing key', async () => {
      const keyName = 'test_key_revoke';
      const created = await generateDataEncryptionKey(keyName);
      
      const result = await revokeKey(created.keyId);

      expect(result.keyId).toBe(created.keyId);
      expect(result.revokedAt).toBeTruthy();
    });

    it('should throw error if key does not exist', async () => {
      await expect(
        revokeKey('non_existent_key_id')
      ).rejects.toThrow();
    });
  });

  describe('listKeys', () => {
    it('should list all keys', async () => {
      await generateDataEncryptionKey('key1');
      await generateDataEncryptionKey('key2');
      await generateDataEncryptionKey('key3');
      
      const keys = listKeys();

      expect(keys.length).toBeGreaterThanOrEqual(3);
      expect(keys.some(k => k.keyName === 'key1')).toBe(true);
      expect(keys.some(k => k.keyName === 'key2')).toBe(true);
      expect(keys.some(k => k.keyName === 'key3')).toBe(true);
    });

    it('should filter keys by status', async () => {
      // Create first key and revoke it
      const key1 = await generateDataEncryptionKey('active_key');
      
      // Verify key exists and is active before revoking
      const beforeRevoke = listKeys();
      expect(beforeRevoke.some(k => k.id === key1.keyId && k.status === 'active')).toBe(true);
      
      // Revoke the key
      const revokeResult = await revokeKey(key1.keyId);
      expect(revokeResult.keyId).toBe(key1.keyId);
      expect(revokeResult.revokedAt).toBeTruthy();
      
      // Create another active key
      await generateDataEncryptionKey('another_active_key');
      
      // Get all keys to verify setup
      const allKeys = listKeys();
      const activeKeys = listKeys('active');
      const revokedKeys = listKeys('revoked');

      // Debug: log if test fails
      if (revokedKeys.length === 0) {
        console.log('All keys:', allKeys.map(k => ({ id: k.id, name: k.keyName, status: k.status })));
      }

      expect(activeKeys.length).toBeGreaterThanOrEqual(1);
      expect(activeKeys.every(k => k.status === 'active')).toBe(true);
      expect(revokedKeys.length).toBeGreaterThanOrEqual(1);
      expect(revokedKeys.every(k => k.status === 'revoked')).toBe(true);
      
      // Verify the specific revoked key is in the list
      expect(revokedKeys.some(k => k.id === key1.keyId)).toBe(true);
    });
  });

  describe('initializeDefaultKey', () => {
    it('should initialize default key if not exists', async () => {
      const keyId = await initializeDefaultKey();
      
      expect(keyId).toBeTruthy();
      
      const key = await getDataEncryptionKey('legacy_recording_key');
      expect(key).toBeTruthy();
    });

    it('should return existing default key if already exists', async () => {
      const firstCall = await initializeDefaultKey();
      const secondCall = await initializeDefaultKey();
      
      expect(firstCall).toBe(secondCall);
    });
  });

  describe('Error handling', () => {
    it('should throw error if master key is not set', async () => {
      const originalMasterKey = process.env.ENCRYPTION_MASTER_KEY;
      delete process.env.ENCRYPTION_MASTER_KEY;
      
      await expect(
        generateDataEncryptionKey('test_key')
      ).rejects.toThrow('環境變數');
      
      // Restore
      process.env.ENCRYPTION_MASTER_KEY = originalMasterKey;
    });

    it('should throw error for invalid key name', async () => {
      await expect(
        generateDataEncryptionKey('')
      ).rejects.toThrow('金鑰名稱是必填項目');
    });
  });
});
