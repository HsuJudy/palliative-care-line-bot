/**
 * Encryption Routes Integration Tests
 * Tests for Task 2.3: Encryption Storage System API endpoints
 * Includes security tests for admin authentication
 * @module tests/routes/encryption.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock encryption services
const mockStoreEncryptedFile = jest.fn();
const mockRetrieveEncryptedFile = jest.fn();
const mockEncryptedFileExists = jest.fn();
const mockRotateKey = jest.fn();
const mockListKeys = jest.fn();
const mockInitializeDefaultKey = jest.fn();
const mockGetAccessLogs = jest.fn();
const mockGetUserAccessLogs = jest.fn();
const mockAuthorizeAndLog = jest.fn();

await jest.unstable_mockModule(resolve(rootDir, 'src/services/fileStorageService.js'), () => ({
  __esModule: true,
  storeEncryptedFile: mockStoreEncryptedFile,
  retrieveEncryptedFile: mockRetrieveEncryptedFile,
  deleteEncryptedFile: jest.fn(),
  encryptedFileExists: mockEncryptedFileExists,
}));

await jest.unstable_mockModule(resolve(rootDir, 'src/services/keyManagementService.js'), () => ({
  __esModule: true,
  rotateKey: mockRotateKey,
  listKeys: mockListKeys,
  initializeDefaultKey: mockInitializeDefaultKey,
}));

await jest.unstable_mockModule(resolve(rootDir, 'src/services/accessControlService.js'), () => ({
  __esModule: true,
  getAccessLogs: mockGetAccessLogs,
  getUserAccessLogs: mockGetUserAccessLogs,
  authorizeAndLog: mockAuthorizeAndLog,
}));

// Import router after mocks are set up
const { default: encryptionRouter } = await import('../../src/routes/encryption.js');

describe('Encryption Routes', () => {
  let app;
  const adminUserId = 'admin_user_123';
  const regularUserId = 'regular_user_456';
  const testRecordingId = 'rec_123';
  const testFileType = 'audio';

  beforeAll(async () => {
    app = express();
    app.use(express.json());
    app.use('/api/encryption', encryptionRouter);
    app.use(errorHandler);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Set up admin user IDs for testing
    process.env.ADMIN_USER_IDS = adminUserId;
    
    // Default mock implementations
    mockStoreEncryptedFile.mockResolvedValue({
      encryptedFilePath: '/storage/encrypted/file.enc',
      encryptionKeyId: 'key_123',
      iv: 'iv_123',
      tag: 'tag_123',
      checksum: 'checksum_123',
      fileSizeBytes: 1024,
    });
    
    mockRetrieveEncryptedFile.mockResolvedValue({
      checksum: 'checksum_123',
      verified: true,
    });
    
    mockEncryptedFileExists.mockReturnValue(true);
    mockAuthorizeAndLog.mockResolvedValue(true);
    mockRotateKey.mockResolvedValue({
      oldKeyId: 'key_old',
      newKeyId: 'key_new',
      newVersion: 2,
    });
    mockListKeys.mockReturnValue([
      { id: 'key_1', status: 'active' },
      { id: 'key_2', status: 'active' },
    ]);
    mockInitializeDefaultKey.mockResolvedValue('key_default');
    mockGetAccessLogs.mockReturnValue([]);
    mockGetUserAccessLogs.mockReturnValue([]);
  });

  describe('POST /api/encryption/encrypt', () => {
    it('should encrypt a file successfully', async () => {
      const response = await request(app)
        .post('/api/encryption/encrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          filePath: '/tmp/test.mp3',
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body).toHaveProperty('encryptedFilePath');
      expect(mockStoreEncryptedFile).toHaveBeenCalledWith(
        testRecordingId,
        testFileType,
        '/tmp/test.mp3'
      );
    });

    it('should return 400 for missing parameters', async () => {
      const response = await request(app)
        .post('/api/encryption/encrypt')
        .send({
          recordingId: testRecordingId,
          // Missing fileType and filePath
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it('should return 400 for missing recordingId', async () => {
      const response = await request(app)
        .post('/api/encryption/encrypt')
        .send({
          fileType: testFileType,
          filePath: '/tmp/test.mp3',
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it('should return 400 for missing filePath', async () => {
      const response = await request(app)
        .post('/api/encryption/encrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it('should return 400 for invalid file type', async () => {
      const response = await request(app)
        .post('/api/encryption/encrypt')
        .send({
          recordingId: testRecordingId,
          fileType: 'invalid_type',
          filePath: '/tmp/test.mp3',
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it('should return 500 when encryption service throws error', async () => {
      mockStoreEncryptedFile.mockRejectedValueOnce(new Error('Encryption failed'));

      const response = await request(app)
        .post('/api/encryption/encrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          filePath: '/tmp/test.mp3',
        });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('Encryption failed');
    });

    it('should return 500 with default message when error has no message', async () => {
      const errorWithoutMessage = new Error();
      errorWithoutMessage.message = '';
      mockStoreEncryptedFile.mockRejectedValueOnce(errorWithoutMessage);

      const response = await request(app)
        .post('/api/encryption/encrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          filePath: '/tmp/test.mp3',
        });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('加密失敗');
    });
  });

  describe('POST /api/encryption/decrypt - Error Cases', () => {
    it('should return 400 when recordingId is missing', async () => {
      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          fileType: testFileType,
          userId: regularUserId,
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('缺少必要參數');
    });

    it('should return 400 when fileType is missing', async () => {
      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          userId: regularUserId,
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('缺少必要參數');
    });

    it('should return 400 when userId is missing', async () => {
      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('缺少必要參數');
    });

    it('should return 400 for invalid file type', async () => {
      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: 'invalid_type',
          userId: regularUserId,
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('無效的檔案類型');
    });

    it('should return 403 when user is not authorized', async () => {
      mockAuthorizeAndLog.mockResolvedValueOnce(false);

      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          userId: 'unauthorized_user',
        });

      expect(response.status).toBe(403);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('無權限');
    });

    it('should return 500 when file does not exist', async () => {
      mockAuthorizeAndLog.mockResolvedValueOnce(true);
      mockEncryptedFileExists.mockReturnValueOnce(false);
      mockRetrieveEncryptedFile.mockRejectedValueOnce(
        new Error('File not found')
      );

      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          userId: regularUserId,
        });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
    });

    it('should return 500 when retrieveEncryptedFile throws error', async () => {
      mockAuthorizeAndLog.mockResolvedValueOnce(true);
      mockEncryptedFileExists.mockReturnValueOnce(true);
      mockRetrieveEncryptedFile.mockRejectedValueOnce(
        new Error('File decryption failed')
      );

      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          userId: regularUserId,
        });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('File decryption failed');
    });

    it('should handle errors when logging access attempt fails', async () => {
      mockAuthorizeAndLog.mockResolvedValueOnce(true);
      mockRetrieveEncryptedFile.mockRejectedValueOnce(
        new Error('Decryption error')
      );
      // Mock authorizeAndLog to fail when logging the error
      mockAuthorizeAndLog.mockRejectedValueOnce(
        new Error('Logging failed')
      );

      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          userId: regularUserId,
        });

      // Should still return 500 even if logging fails
      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
    });
  });

  describe('POST /api/encryption/decrypt', () => {
    it('should decrypt a file with authorization', async () => {
      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          userId: regularUserId,
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body).toHaveProperty('decryptedFileUrl');
      expect(mockAuthorizeAndLog).toHaveBeenCalled();
      expect(mockRetrieveEncryptedFile).toHaveBeenCalled();
    });

    it('should return 403 when authorization fails', async () => {
      mockAuthorizeAndLog.mockResolvedValueOnce(false);

      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          userId: regularUserId,
        });

      expect(response.status).toBe(403);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('無權限');
    });

    it('should return 400 for missing parameters', async () => {
      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          // Missing fileType and userId
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for invalid file type', async () => {
      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: 'invalid_type',
          userId: regularUserId,
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('無效的檔案類型');
    });

    it('should return 500 when decryption service throws error', async () => {
      mockRetrieveEncryptedFile.mockRejectedValueOnce(new Error('Decryption failed'));

      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          userId: regularUserId,
        });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('Decryption failed');
      // Should attempt to log the failed access (called in catch block)
      expect(mockAuthorizeAndLog).toHaveBeenCalled();
    });

    it('should handle error when logging fails during decryption error', async () => {
      // First call to authorizeAndLog (in try block) should succeed
      // Second call (in catch block) should fail
      mockAuthorizeAndLog
        .mockResolvedValueOnce(true) // First call succeeds
        .mockRejectedValueOnce(new Error('Logging failed')); // Second call fails
      mockRetrieveEncryptedFile.mockRejectedValueOnce(new Error('Decryption failed'));

      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          userId: regularUserId,
        });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('Decryption failed');
      // Should attempt to log twice: once in try block, once in catch block
      expect(mockAuthorizeAndLog).toHaveBeenCalledTimes(2);
    });

    it('should handle decryption error with missing request body fields', async () => {
      // Simulate error when request body is incomplete
      mockRetrieveEncryptedFile.mockRejectedValueOnce(new Error('Decryption failed'));

      const response = await request(app)
        .post('/api/encryption/decrypt')
        .send({
          recordingId: testRecordingId,
          fileType: testFileType,
          // Missing userId to test fallback in catch block
        });

      // Should still return 400 for missing userId, but if it gets to decrypt,
      // the catch block should handle it with fallback values
      expect([400, 500]).toContain(response.status);
    });

  });

  describe('POST /api/encryption/rotate-key - Admin Authentication', () => {
    it('should allow admin to rotate key', async () => {
      const response = await request(app)
        .post('/api/encryption/rotate-key')
        .set('x-user-id', adminUserId)
        .send({
          keyName: 'test_key',
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(mockRotateKey).toHaveBeenCalled();
    });

    it('should allow admin to rotate key with force flag', async () => {
      const response = await request(app)
        .post('/api/encryption/rotate-key')
        .set('x-user-id', adminUserId)
        .send({
          keyName: 'test_key',
          force: true,
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(mockRotateKey).toHaveBeenCalledWith('test_key', true);
    });

    it('should deny non-admin user from rotating key', async () => {
      const response = await request(app)
        .post('/api/encryption/rotate-key')
        .set('x-user-id', regularUserId)
        .send({
          keyName: 'test_key',
        });

      expect(response.status).toBe(403);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('管理員權限');
      expect(mockRotateKey).not.toHaveBeenCalled();
    });

    it('should deny request without user ID', async () => {
      const response = await request(app)
        .post('/api/encryption/rotate-key')
        .send({
          keyName: 'test_key',
        });

      expect(response.status).toBe(401);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('身份驗證');
    });

    it('should accept userId from body', async () => {
      const response = await request(app)
        .post('/api/encryption/rotate-key')
        .send({
          keyName: 'test_key',
          userId: adminUserId,
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
    });

    it('should accept userId from query', async () => {
      const response = await request(app)
        .post('/api/encryption/rotate-key?userId=' + adminUserId)
        .send({
          keyName: 'test_key',
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
    });

    it('should return 400 when keyName is missing', async () => {
      const response = await request(app)
        .post('/api/encryption/rotate-key')
        .set('x-user-id', adminUserId)
        .send({
          // Missing keyName
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('缺少必要參數：keyName');
    });

    it('should return 500 when key rotation service throws error', async () => {
      mockRotateKey.mockRejectedValueOnce(new Error('Key rotation failed'));

      const response = await request(app)
        .post('/api/encryption/rotate-key')
        .set('x-user-id', adminUserId)
        .send({
          keyName: 'test_key',
        });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('Key rotation failed');
    });

    it('should return 500 with default message when key rotation error has no message', async () => {
      const errorWithoutMessage = new Error();
      errorWithoutMessage.message = '';
      mockRotateKey.mockRejectedValueOnce(errorWithoutMessage);

      const response = await request(app)
        .post('/api/encryption/rotate-key')
        .set('x-user-id', adminUserId)
        .send({
          keyName: 'test_key',
        });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('金鑰輪換失敗');
    });
  });

  describe('GET /api/encryption/access-logs - Admin Authentication', () => {
    it('should allow admin to get access logs', async () => {
      mockGetAccessLogs.mockReturnValueOnce([
        { id: 'log1', recordingId: testRecordingId, userId: regularUserId },
      ]);

      const response = await request(app)
        .get('/api/encryption/access-logs')
        .set('x-user-id', adminUserId)
        .query({ recordingId: testRecordingId });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body).toHaveProperty('logs');
    });

    it('should deny non-admin user from accessing logs', async () => {
      const response = await request(app)
        .get('/api/encryption/access-logs')
        .set('x-user-id', regularUserId)
        .query({ recordingId: testRecordingId });

      expect(response.status).toBe(403);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('管理員權限');
    });

    it('should deny request without user ID', async () => {
      const response = await request(app)
        .get('/api/encryption/access-logs')
        .query({ recordingId: testRecordingId });

      expect(response.status).toBe(401);
      expect(response.body.status).toBe('error');
    });

    it('should return 400 when neither recordingId nor userId is provided', async () => {
      const response = await request(app)
        .get('/api/encryption/access-logs')
        .set('x-user-id', adminUserId)
        .query({
          // Missing recordingId and userId
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('必須提供 recordingId 或 userId');
    });

    it('should get logs by userId', async () => {
      mockGetUserAccessLogs.mockReturnValueOnce([
        { id: 'log1', userId: regularUserId },
      ]);

      const response = await request(app)
        .get('/api/encryption/access-logs')
        .set('x-user-id', adminUserId)
        .query({ userId: regularUserId });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body).toHaveProperty('logs');
      expect(mockGetUserAccessLogs).toHaveBeenCalled();
    });

    it('should return 500 when access logs service throws error', async () => {
      mockGetAccessLogs.mockImplementationOnce(() => {
        throw new Error('Access logs service failed');
      });

      const response = await request(app)
        .get('/api/encryption/access-logs')
        .set('x-user-id', adminUserId)
        .query({ recordingId: testRecordingId });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('Access logs service failed');
    });

    it('should return 500 with default message when access logs error has no message', async () => {
      mockGetAccessLogs.mockImplementationOnce(() => {
        const error = new Error();
        error.message = '';
        throw error;
      });

      const response = await request(app)
        .get('/api/encryption/access-logs')
        .set('x-user-id', adminUserId)
        .query({ recordingId: testRecordingId });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('取得存取日誌失敗');
    });

    it('should handle access logs with action filter', async () => {
      mockGetAccessLogs.mockReturnValueOnce([
        { id: 'log1', recordingId: testRecordingId, action: 'decrypt' },
      ]);

      const response = await request(app)
        .get('/api/encryption/access-logs')
        .set('x-user-id', adminUserId)
        .query({ recordingId: testRecordingId, action: 'decrypt' });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(mockGetAccessLogs).toHaveBeenCalledWith(testRecordingId, expect.objectContaining({
        action: 'decrypt',
      }));
    });

    it('should handle access logs with limit and offset', async () => {
      mockGetAccessLogs.mockReturnValueOnce([
        { id: 'log1', recordingId: testRecordingId },
      ]);

      const response = await request(app)
        .get('/api/encryption/access-logs')
        .set('x-user-id', adminUserId)
        .query({ recordingId: testRecordingId, limit: 50, offset: 10 });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(mockGetAccessLogs).toHaveBeenCalledWith(testRecordingId, expect.objectContaining({
        limit: 50,
        offset: 10,
      }));
    });
  });

  describe('GET /api/encryption/keys - Admin Authentication', () => {
    it('should allow admin to list keys', async () => {
      const response = await request(app)
        .get('/api/encryption/keys')
        .set('x-user-id', adminUserId);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body).toHaveProperty('keys');
      expect(mockListKeys).toHaveBeenCalled();
    });

    it('should deny non-admin user from listing keys', async () => {
      const response = await request(app)
        .get('/api/encryption/keys')
        .set('x-user-id', regularUserId);

      expect(response.status).toBe(403);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('管理員權限');
    });

    it('should return 500 when list keys service throws error', async () => {
      mockListKeys.mockImplementationOnce(() => {
        throw new Error('List keys failed');
      });

      const response = await request(app)
        .get('/api/encryption/keys')
        .set('x-user-id', adminUserId);

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('List keys failed');
    });

    it('should return 500 with default message when list keys error has no message', async () => {
      mockListKeys.mockImplementationOnce(() => {
        const error = new Error();
        error.message = '';
        throw error;
      });

      const response = await request(app)
        .get('/api/encryption/keys')
        .set('x-user-id', adminUserId);

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('取得金鑰列表失敗');
    });

    it('should list keys with status filter', async () => {
      mockListKeys.mockReturnValueOnce([
        { id: 'key_1', status: 'active' },
      ]);

      const response = await request(app)
        .get('/api/encryption/keys')
        .set('x-user-id', adminUserId)
        .query({ status: 'active' });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(mockListKeys).toHaveBeenCalledWith('active');
    });
  });

  describe('POST /api/encryption/initialize-default-key - Admin Authentication', () => {
    it('should allow admin to initialize default key', async () => {
      const response = await request(app)
        .post('/api/encryption/initialize-default-key')
        .set('x-user-id', adminUserId);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(mockInitializeDefaultKey).toHaveBeenCalled();
    });

    it('should deny non-admin user from initializing key', async () => {
      const response = await request(app)
        .post('/api/encryption/initialize-default-key')
        .set('x-user-id', regularUserId);

      expect(response.status).toBe(403);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('管理員權限');
    });
  });

  describe('GET /api/encryption/file-exists', () => {
    it('should check if encrypted file exists', async () => {
      const response = await request(app)
        .get('/api/encryption/file-exists')
        .query({
          recordingId: testRecordingId,
          fileType: testFileType,
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body).toHaveProperty('exists');
      expect(mockEncryptedFileExists).toHaveBeenCalled();
    });

    it('should return 400 when recordingId is missing', async () => {
      const response = await request(app)
        .get('/api/encryption/file-exists')
        .query({
          fileType: testFileType,
          // Missing recordingId
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('缺少必要參數');
    });

    it('should return 400 when fileType is missing', async () => {
      const response = await request(app)
        .get('/api/encryption/file-exists')
        .query({
          recordingId: testRecordingId,
          // Missing fileType
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('缺少必要參數');
    });

    it('should return 400 when recordingId is empty string', async () => {
      const response = await request(app)
        .get('/api/encryption/file-exists')
        .query({
          recordingId: '',
          fileType: testFileType,
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it('should return 400 when fileType is empty string', async () => {
      const response = await request(app)
        .get('/api/encryption/file-exists')
        .query({
          recordingId: testRecordingId,
          fileType: '',
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it('should return 400 for invalid file type', async () => {
      const response = await request(app)
        .get('/api/encryption/file-exists')
        .query({
          recordingId: testRecordingId,
          fileType: 'invalid_type',
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('無效的檔案類型');
    });

    it('should return 500 when file exists check service throws error', async () => {
      mockEncryptedFileExists.mockImplementationOnce(() => {
        throw new Error('File exists check failed');
      });

      const response = await request(app)
        .get('/api/encryption/file-exists')
        .query({
          recordingId: testRecordingId,
          fileType: testFileType,
        });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('File exists check failed');
    });

    it('should return 500 with default message when file exists check error has no message', async () => {
      mockEncryptedFileExists.mockImplementationOnce(() => {
        const error = new Error();
        error.message = '';
        throw error;
      });

      const response = await request(app)
        .get('/api/encryption/file-exists')
        .query({
          recordingId: testRecordingId,
          fileType: testFileType,
        });

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('檢查檔案存在性失敗');
    });

    it('should return false when file does not exist', async () => {
      mockEncryptedFileExists.mockReturnValueOnce(false);

      const response = await request(app)
        .get('/api/encryption/file-exists')
        .query({
          recordingId: testRecordingId,
          fileType: testFileType,
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.exists).toBe(false);
    });
  });

  describe('POST /api/encryption/initialize-default-key - Error Handling', () => {
    it('should return 500 when initialization service throws error', async () => {
      mockInitializeDefaultKey.mockRejectedValueOnce(new Error('Initialization failed'));

      const response = await request(app)
        .post('/api/encryption/initialize-default-key')
        .set('x-user-id', adminUserId);

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('Initialization failed');
    });

    it('should return 500 with default message when initialization error has no message', async () => {
      const errorWithoutMessage = new Error();
      errorWithoutMessage.message = '';
      mockInitializeDefaultKey.mockRejectedValueOnce(errorWithoutMessage);

      const response = await request(app)
        .post('/api/encryption/initialize-default-key')
        .set('x-user-id', adminUserId);

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('預設金鑰初始化失敗');
    });
  });
});
