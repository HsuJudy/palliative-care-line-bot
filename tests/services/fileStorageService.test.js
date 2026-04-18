/**
 * File Storage Service Unit Tests
 * Tests for Task 2.3: Encryption Storage System
 * @module tests/services/fileStorageService.test
 */

import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from '@jest/globals';
import {
  initializeStorage,
  storeEncryptedFile,
  storeEncryptedData,
  retrieveEncryptedFile,
  retrieveEncryptedData,
  deleteEncryptedFile,
  encryptedFileExists,
} from '../../src/services/fileStorageService.js';
import { generateKey } from '../../src/services/encryptionService.js';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { mkdir, rm, writeFile, readFile, readdir } from 'fs/promises';
import { existsSync } from 'fs';
import { getDatabase } from '../../src/database/db.js';
import { initializeKeyManagement, initializeDefaultKey, getDataEncryptionKey } from '../../src/services/keyManagementService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Use actual services with test database - no mocking needed

describe('File Storage Service', () => {
  const testStorageDir = join(__dirname, '..', '..', 'storage', 'test', 'encrypted');
  const testRecordingId = 'test_rec_123';
  const testData = { name: 'Test', value: 'Data' };
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;

  beforeAll(() => {
    // Set up a consistent test master key - generate once and reuse
    // This ensures keys encrypted in one test can be decrypted in another
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      // Generate a proper 32-byte key and store it
      const testMasterKey = generateKey();
      process.env.ENCRYPTION_MASTER_KEY = testMasterKey.toString('base64');
    }
    
    // Initialize key management tables
    initializeKeyManagement();
  });

  beforeEach(async () => {
    // Initialize key management first
    initializeKeyManagement();
    
    // Clean up ALL database records from previous tests (including keys)
    const db = getDatabase();
    try {
      db.prepare('DELETE FROM encrypted_files').run();
      // Delete ALL keys - we'll recreate the default key fresh
      db.prepare('DELETE FROM encryption_keys').run();
    } catch (error) {
      // Tables might not exist, that's okay
    }
    
    // Setup: Create a fresh default key for file operations
    // This ensures the key is encrypted with the current master key
    await initializeDefaultKey();

    // Initialize storage
    await initializeStorage();
  });

  afterEach(async () => {
    // Clean up database records
    const db = getDatabase();
    try {
      db.prepare('DELETE FROM encrypted_files').run();
      // Clean up all keys - they'll be recreated in beforeEach
      db.prepare('DELETE FROM encryption_keys').run();
    } catch (error) {
      // Ignore errors if tables don't exist
    }
    
    // Clean up test files
    if (existsSync(testStorageDir)) {
      try {
        const files = await readdir(testStorageDir, { recursive: true });
        for (const file of files) {
          const filePath = join(testStorageDir, file);
          if (existsSync(filePath)) {
            await rm(filePath, { force: true });
          }
        }
      } catch (error) {
        // Ignore cleanup errors
      }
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

  describe('initializeStorage', () => {
    it('should create storage directories', async () => {
      await initializeStorage();
      
      const baseDir = process.env.ENCRYPTED_STORAGE_PATH || 
        join(__dirname, '..', '..', 'storage', 'encrypted');
      
      expect(existsSync(join(baseDir, 'audio'))).toBe(true);
      expect(existsSync(join(baseDir, 'transcription'))).toBe(true);
      expect(existsSync(join(baseDir, 'emotion_analysis'))).toBe(true);
    });
  });

  describe('storeEncryptedFile', () => {
    it('should encrypt and store a file', async () => {
      const sourceFilePath = join(testStorageDir, 'source.txt');
      const sourceContent = 'Test file content';
      
      // Create source file
      await mkdir(testStorageDir, { recursive: true });
      await writeFile(sourceFilePath, sourceContent);

      const result = await storeEncryptedFile(testRecordingId, 'audio', sourceFilePath);

      expect(result.encryptedFilePath).toBeTruthy();
      expect(result.encryptionKeyId).toBeTruthy();
      expect(result.iv).toBeTruthy();
      expect(result.tag).toBeTruthy();
      expect(result.checksum).toBeTruthy();
      expect(result.fileSizeBytes).toBe(sourceContent.length);
      expect(existsSync(result.encryptedFilePath)).toBe(true);
    });

    it('should throw error if source file does not exist', async () => {
      await expect(
        storeEncryptedFile(testRecordingId, 'audio', '/nonexistent/path.txt')
      ).rejects.toThrow('來源檔案不存在');
    });

    it('should throw error for invalid file type', async () => {
      const sourceFilePath = join(testStorageDir, 'source.txt');
      await writeFile(sourceFilePath, 'test');

      await expect(
        storeEncryptedFile(testRecordingId, 'invalid_type', sourceFilePath)
      ).rejects.toThrow('無效的檔案類型');
    });

    it('should support different file types', async () => {
      // Ensure default key exists before starting the loop
      await initializeDefaultKey();
      
      // Wait a bit to ensure key is committed
      await new Promise(resolve => setTimeout(resolve, 50));
      
      const types = ['audio', 'transcription', 'emotion_analysis'];
      for (const fileType of types) {
        // Verify key exists before each operation, recreate if needed
        try {
          await getDataEncryptionKey('legacy_recording_key');
        } catch (error) {
          // Key doesn't exist, recreate it
          await initializeDefaultKey();
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        
        // Create a new source file for each type since storeEncryptedFile deletes it
        const sourceFilePath = join(testStorageDir, `source_${fileType}.txt`);
        await writeFile(sourceFilePath, 'test content');
        
        const result = await storeEncryptedFile(testRecordingId, fileType, sourceFilePath);
        expect(result.encryptedFilePath).toContain(fileType);
      }
    });
  });

  describe('retrieveEncryptedFile', () => {
    it('should decrypt and retrieve a file', async () => {
      const sourceFilePath = join(testStorageDir, 'source.txt');
      const sourceContent = 'Test file content for retrieval';
      await writeFile(sourceFilePath, sourceContent);

      const stored = await storeEncryptedFile(testRecordingId, 'audio', sourceFilePath);
      const outputFilePath = join(testStorageDir, 'output.txt');

      const result = await retrieveEncryptedFile(testRecordingId, 'audio', outputFilePath);

      expect(result.decryptedFilePath).toBe(outputFilePath);
      expect(result.verified).toBe(true);
      expect(existsSync(outputFilePath)).toBe(true);
      
      const retrievedContent = await readFile(outputFilePath, 'utf-8');
      expect(retrievedContent).toBe(sourceContent);
    });

    it('should throw error if encrypted file does not exist', async () => {
      await expect(
        retrieveEncryptedFile('nonexistent_recording', 'audio', '/output.txt')
      ).rejects.toThrow();
    });

    it('should verify checksum on decryption', async () => {
      const sourceFilePath = join(testStorageDir, 'source.txt');
      await writeFile(sourceFilePath, 'test content');
      await storeEncryptedFile(testRecordingId, 'audio', sourceFilePath);
      const outputFilePath = join(testStorageDir, 'output.txt');

      const result = await retrieveEncryptedFile(testRecordingId, 'audio', outputFilePath);
      expect(result.verified).toBe(true);
    });
  });

  describe('storeEncryptedData', () => {
    it('should encrypt and store data', async () => {
      // Ensure default key exists
      await initializeDefaultKey();
      
      const result = await storeEncryptedData(testRecordingId, 'transcription', testData);

      expect(result.encryptedFilePath).toBeTruthy();
      expect(result.encryptionKeyId).toBeTruthy();
      expect(result.iv).toBeTruthy();
      expect(result.tag).toBeTruthy();
      expect(result.checksum).toBeTruthy();
    });

    it('should store JSON data correctly', async () => {
      // Ensure default key exists
      await initializeDefaultKey();
      
      const complexData = {
        transcription: 'Test transcription',
        emotions: { grateful: 0.8, love: 0.7 },
        metadata: { duration: 120 },
      };

      const result = await storeEncryptedData(testRecordingId, 'emotion_analysis', complexData);

      // Verify the key still exists before retrieval
      const keyCheck = await getDataEncryptionKey('legacy_recording_key').catch(() => null);
      if (!keyCheck) {
        await initializeDefaultKey();
      }

      const retrieved = await retrieveEncryptedData(testRecordingId, 'emotion_analysis', true);
      
      expect(retrieved).toEqual(complexData);
    });
  });

  describe('retrieveEncryptedData', () => {
    it('should decrypt and retrieve data', async () => {
      await storeEncryptedData(testRecordingId, 'transcription', testData);
      const retrieved = await retrieveEncryptedData(testRecordingId, 'transcription', true);

      expect(retrieved).toEqual(testData);
    });

    it('should throw error if data does not exist', async () => {
      await expect(
        retrieveEncryptedData('nonexistent_recording', 'transcription')
      ).rejects.toThrow();
    });
  });

  describe('deleteEncryptedFile', () => {
    it('should delete encrypted file', async () => {
      const sourceFilePath = join(testStorageDir, 'source.txt');
      await writeFile(sourceFilePath, 'test');
      const stored = await storeEncryptedFile(testRecordingId, 'audio', sourceFilePath);

      expect(existsSync(stored.encryptedFilePath)).toBe(true);

      await deleteEncryptedFile(testRecordingId, 'audio');

      expect(existsSync(stored.encryptedFilePath)).toBe(false);
    });

    it('should not throw error if file does not exist', async () => {
      await expect(
        deleteEncryptedFile('nonexistent_recording', 'audio')
      ).resolves.not.toThrow();
    });
  });

  describe('encryptedFileExists', () => {
    it('should return true if file exists', async () => {
      const sourceFilePath = join(testStorageDir, 'source.txt');
      await writeFile(sourceFilePath, 'test');
      await storeEncryptedFile(testRecordingId, 'audio', sourceFilePath);

      expect(encryptedFileExists(testRecordingId, 'audio')).toBe(true);
    });

    it('should return false if file does not exist', () => {
      expect(encryptedFileExists('nonexistent_recording', 'audio')).toBe(false);
    });
  });
});

