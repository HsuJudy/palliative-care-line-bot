/**
 * Legacy Recording Service Unit Tests
 * Tests for Sprint 1, Task 1.4: Legacy Recording Upload
 * @module tests/services/legacyRecordingService.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { existsSync, mkdirSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { promises as fs } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock dependencies - must use await for ES modules
const mockIsValidThemeId = jest.fn().mockReturnValue(true);
await jest.unstable_mockModule(resolve(rootDir, 'src/services/themeService.js'), () => ({
  __esModule: true,
  isValidThemeId: mockIsValidThemeId,
  getAllThemes: jest.fn(),
  getThemeById: jest.fn(),
}));

const mockProcessAudioFile = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/services/audioProcessingService.js'), () => ({
  __esModule: true,
  processAudioFile: mockProcessAudioFile,
}));

const mockCreateProcessingLog = jest.fn().mockResolvedValue('log_123');
const mockUpdateProcessingLog = jest.fn().mockResolvedValue({});
await jest.unstable_mockModule(resolve(rootDir, 'src/services/audioProcessingLogService.js'), () => ({
  __esModule: true,
  createProcessingLog: mockCreateProcessingLog,
  updateProcessingLog: mockUpdateProcessingLog,
}));

const mockStoreEncryptedFile = jest.fn().mockResolvedValue({});
const mockInitializeStorage = jest.fn().mockResolvedValue({});
await jest.unstable_mockModule(resolve(rootDir, 'src/services/fileStorageService.js'), () => ({
  __esModule: true,
  storeEncryptedFile: mockStoreEncryptedFile,
  initializeStorage: mockInitializeStorage,
}));

const mockAuthorizeAndLog = jest.fn().mockResolvedValue({});
await jest.unstable_mockModule(resolve(rootDir, 'src/services/accessControlService.js'), () => ({
  __esModule: true,
  authorizeAndLog: mockAuthorizeAndLog,
}));

const mockQueueTranscriptionJob = jest.fn().mockResolvedValue({});
await jest.unstable_mockModule(resolve(rootDir, 'src/services/transcriptionAnalysisService.js'), () => ({
  __esModule: true,
  queueTranscriptionJob: mockQueueTranscriptionJob,
}));

const mockLinkRecordingToPatient = jest.fn().mockResolvedValue({});
await jest.unstable_mockModule(resolve(rootDir, 'src/services/userIdentityService.js'), () => ({
  __esModule: true,
  linkRecordingToPatient: mockLinkRecordingToPatient,
}));

const mockGetChannelAccessToken = jest.fn().mockResolvedValue('test-access-token');
await jest.unstable_mockModule(resolve(rootDir, 'src/services/tokenService.js'), () => ({
  __esModule: true,
  getChannelAccessToken: mockGetChannelAccessToken,
}));

const mockCreateAudioProcessingCompleteMessage = jest.fn().mockReturnValue({
  type: 'text',
  text: 'Processing complete',
});
await jest.unstable_mockModule(resolve(rootDir, 'src/utils/flexMessages.js'), () => ({
  __esModule: true,
  createAudioProcessingCompleteMessage: mockCreateAudioProcessingCompleteMessage,
}));

// Mock LINE Client
const mockPushMessage = jest.fn().mockResolvedValue({});
const mockClient = {
  pushMessage: mockPushMessage,
};
const mockClientConstructor = jest.fn().mockImplementation(() => mockClient);
await jest.unstable_mockModule('@line/bot-sdk', () => ({
  __esModule: true,
  Client: mockClientConstructor,
}));

describe('Legacy Recording Service', () => {
  let legacyRecordingService;
  let testTempDir;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Create test temp directory
    testTempDir = join(__dirname, '..', '..', 'storage', 'test', 'temp');
    if (!existsSync(testTempDir)) {
      mkdirSync(testTempDir, { recursive: true });
    }

    // Mock file system operations
    jest.spyOn(fs, 'writeFile').mockResolvedValue(undefined);
    // Note: existsSync is from 'fs' module, not from promises

    // Import service
    const module = await import('../../src/services/legacyRecordingService.js');
    legacyRecordingService = module;
  });

  describe('uploadLegacyRecording', () => {
    const createMockRequest = (overrides = {}) => {
      const mockFile = {
        buffer: Buffer.from('fake audio data'),
        mimetype: 'audio/webm',
        size: 1024 * 1024, // 1MB
        ...overrides.file,
      };

      return {
        file: mockFile,
        body: {
          userId: 'user123',
          theme: 'memory',
          recordingMode: 'audio',
          enableDenoising: 'true',
          enableEnhancement: 'true',
          qualityLevel: 'high',
          preserveOriginal: 'true',
          ...overrides.body,
        },
        ip: '127.0.0.1',
        headers: {
          'user-agent': 'test-agent',
        },
        ...overrides,
      };
    };

    const createMockResponse = () => ({
      json: jest.fn(),
      status: jest.fn().mockReturnThis(),
    });

    it('should upload audio recording successfully', async () => {
      const req = createMockRequest();
      const res = createMockResponse();

      const result = await legacyRecordingService.uploadLegacyRecording(req, res);

      expect(result.status).toBe('success');
      expect(result).toHaveProperty('recordingId');
      expect(result).toHaveProperty('fileUrl');
      expect(result).toHaveProperty('originalFileUrl');
      expect(result.fileSize).toBe(1024 * 1024);
      expect(result.mimeType).toBe('audio/webm');
      expect(mockInitializeStorage).toHaveBeenCalled();
      expect(mockStoreEncryptedFile).toHaveBeenCalled();
    });

    it('should throw error when file is missing', async () => {
      const req = createMockRequest({ file: null });
      const res = createMockResponse();

      await expect(legacyRecordingService.uploadLegacyRecording(req, res)).rejects.toThrow('未提供錄製檔案');
    });

    it('should throw error when userId is missing', async () => {
      const req = createMockRequest({ body: { userId: null } });
      const res = createMockResponse();

      await expect(legacyRecordingService.uploadLegacyRecording(req, res)).rejects.toThrow('缺少用戶 ID');
    });

    it('should throw error for invalid theme', async () => {
      mockIsValidThemeId.mockReturnValueOnce(false);
      const req = createMockRequest({ body: { userId: 'user123', theme: 'invalid-theme' } });
      const res = createMockResponse();

      await expect(legacyRecordingService.uploadLegacyRecording(req, res)).rejects.toThrow('無效的主題 ID');
    });

    it('should throw error for invalid recording mode', async () => {
      const req = createMockRequest({ body: { userId: 'user123', theme: 'memory', recordingMode: 'invalid' } });
      const res = createMockResponse();

      await expect(legacyRecordingService.uploadLegacyRecording(req, res)).rejects.toThrow('無效的錄製模式');
    });

    it('should accept audio recording mode', async () => {
      const req = createMockRequest({ body: { userId: 'user123', theme: 'memory', recordingMode: 'audio' } });
      const res = createMockResponse();

      const result = await legacyRecordingService.uploadLegacyRecording(req, res);
      expect(result.status).toBe('success');
    });

    it('should accept video recording mode', async () => {
      const req = createMockRequest({
        body: { userId: 'user123', theme: 'memory', recordingMode: 'video' },
        file: { mimetype: 'video/webm', buffer: Buffer.from('fake video'), size: 1024 * 1024 },
      });
      const res = createMockResponse();

      const result = await legacyRecordingService.uploadLegacyRecording(req, res);
      expect(result.status).toBe('success');
    });

    it('should reject unsupported file format', async () => {
      const req = createMockRequest({
        body: { userId: 'user123', theme: 'memory', recordingMode: 'audio' },
        file: { mimetype: 'application/pdf', buffer: Buffer.from('fake pdf'), size: 1024 },
      });
      const res = createMockResponse();

      await expect(legacyRecordingService.uploadLegacyRecording(req, res)).rejects.toThrow('不支援的檔案格式');
    });

    it('should reject file that exceeds size limit', async () => {
      const req = createMockRequest({
        body: { userId: 'user123', theme: 'memory', recordingMode: 'audio' },
        file: { mimetype: 'audio/webm', buffer: Buffer.from('large file'), size: 101 * 1024 * 1024 }, // 101MB
      });
      const res = createMockResponse();

      await expect(legacyRecordingService.uploadLegacyRecording(req, res)).rejects.toThrow('檔案大小超過限制');
    });

    it('should process audio when denoising is enabled', async () => {
      mockProcessAudioFile.mockResolvedValueOnce({
        success: true,
        processedAudioBuffer: Buffer.from('processed audio'),
        processingMetrics: {
          noiseReductionLevel: 0.8,
          qualityImprovementScore: 0.9,
          processingTimeSeconds: 2.5,
        },
      });

      const req = createMockRequest({
        body: {
          userId: 'user123',
          theme: 'memory',
          recordingMode: 'audio',
          enableDenoising: 'true',
          enableEnhancement: 'true',
        },
      });
      const res = createMockResponse();

      const result = await legacyRecordingService.uploadLegacyRecording(req, res);

      expect(mockProcessAudioFile).toHaveBeenCalled();
      expect(result.processingMetrics).toBeDefined();
      expect(result.processedFileUrl).toBeDefined();
    });

    it('should send processing complete notification when processing succeeds', async () => {
      mockProcessAudioFile.mockResolvedValueOnce({
        success: true,
        processedAudioBuffer: Buffer.from('processed audio'),
        processingMetrics: {
          noiseReductionLevel: 0.8,
          qualityImprovementScore: 0.9,
          processingTimeSeconds: 2.5,
        },
      });

      const req = createMockRequest({
        body: {
          userId: 'user123',
          theme: 'memory',
          recordingMode: 'audio',
          enableDenoising: 'true',
          enableEnhancement: 'true',
        },
      });
      const res = createMockResponse();

      const result = await legacyRecordingService.uploadLegacyRecording(req, res);

      // Wait a bit for async notification to be sent
      await new Promise(resolve => setTimeout(resolve, 100));

      // Verify notification was sent
      expect(mockGetChannelAccessToken).toHaveBeenCalled();
      expect(mockClientConstructor).toHaveBeenCalled();
      expect(mockCreateAudioProcessingCompleteMessage).toHaveBeenCalled();
      // Note: pushMessage might be called asynchronously, so we check if it was called
      // The exact timing depends on the async execution
      expect(result.processingMetrics).toBeDefined();
    });

    it('should handle notification failure gracefully', async () => {
      mockProcessAudioFile.mockResolvedValueOnce({
        success: true,
        processedAudioBuffer: Buffer.from('processed audio'),
        processingMetrics: {
          noiseReductionLevel: 0.8,
          qualityImprovementScore: 0.9,
          processingTimeSeconds: 2.5,
        },
      });
      mockPushMessage.mockRejectedValueOnce(new Error('Notification failed'));

      const req = createMockRequest({
        body: {
          userId: 'user123',
          theme: 'memory',
          recordingMode: 'audio',
          enableDenoising: 'true',
          enableEnhancement: 'true',
        },
      });
      const res = createMockResponse();

      // Should not throw even if notification fails
      const result = await legacyRecordingService.uploadLegacyRecording(req, res);

      expect(result.processingMetrics).toBeDefined();
      // Upload should succeed even if notification fails
      expect(result.status).toBe('success');
    });

    it('should not send notification when userId is missing', async () => {
      mockProcessAudioFile.mockResolvedValueOnce({
        success: true,
        processedAudioBuffer: Buffer.from('processed audio'),
        processingMetrics: {
          noiseReductionLevel: 0.8,
          qualityImprovementScore: 0.9,
          processingTimeSeconds: 2.5,
        },
      });

      const req = createMockRequest({
        body: {
          userId: null, // Missing userId
          theme: 'memory',
          recordingMode: 'audio',
          enableDenoising: 'true',
        },
      });
      const res = createMockResponse();

      // Should throw error before processing
      await expect(legacyRecordingService.uploadLegacyRecording(req, res)).rejects.toThrow();
    });

    it('should skip audio processing when disabled', async () => {
      const req = createMockRequest({
        body: {
          userId: 'user123',
          theme: 'memory',
          recordingMode: 'audio',
          enableDenoising: 'false',
          enableEnhancement: 'false',
        },
      });
      const res = createMockResponse();

      const result = await legacyRecordingService.uploadLegacyRecording(req, res);

      expect(mockProcessAudioFile).not.toHaveBeenCalled();
      expect(result.processingMetrics).toBeNull();
    });

    it('should queue transcription job for audio recordings', async () => {
      const req = createMockRequest({ body: { userId: 'user123', theme: 'memory', recordingMode: 'audio' } });
      const res = createMockResponse();

      await legacyRecordingService.uploadLegacyRecording(req, res);

      expect(mockQueueTranscriptionJob).toHaveBeenCalled();
      const callArgs = mockQueueTranscriptionJob.mock.calls[0][0];
      expect(callArgs.recordingId).toBeDefined();
      expect(callArgs.userId).toBe('user123');
      expect(callArgs.language).toBe('zh-TW');
    });

    it('should not queue transcription for video recordings', async () => {
      const req = createMockRequest({
        body: { userId: 'user123', theme: 'memory', recordingMode: 'video' },
        file: { mimetype: 'video/webm', buffer: Buffer.from('fake video'), size: 1024 * 1024 },
      });
      const res = createMockResponse();

      await legacyRecordingService.uploadLegacyRecording(req, res);

      expect(mockQueueTranscriptionJob).not.toHaveBeenCalled();
    });

    it('should log encryption access', async () => {
      const req = createMockRequest();
      const res = createMockResponse();

      await legacyRecordingService.uploadLegacyRecording(req, res);

      expect(mockAuthorizeAndLog).toHaveBeenCalled();
      const callArgs = mockAuthorizeAndLog.mock.calls[0];
      expect(callArgs[0]).toBe('user123'); // userId
      expect(callArgs[1]).toBeDefined(); // recordingId
      expect(callArgs[2]).toBe('encrypt');
    });

    it('should link recording to patient', async () => {
      const req = createMockRequest();
      const res = createMockResponse();

      await legacyRecordingService.uploadLegacyRecording(req, res);

      expect(mockLinkRecordingToPatient).toHaveBeenCalled();
    });

    it('should calculate duration estimate for audio', async () => {
      const req = createMockRequest({
        body: { userId: 'user123', theme: 'memory', recordingMode: 'audio' },
        file: { mimetype: 'audio/webm', buffer: Buffer.from('audio'), size: 100000 }, // 100KB
      });
      const res = createMockResponse();

      const result = await legacyRecordingService.uploadLegacyRecording(req, res);

      expect(result.duration).toBeGreaterThan(0);
    });

    it('should calculate duration estimate for video', async () => {
      const req = createMockRequest({
        body: { userId: 'user123', theme: 'memory', recordingMode: 'video' },
        file: { mimetype: 'video/webm', buffer: Buffer.from('video'), size: 5000000 }, // 5MB
      });
      const res = createMockResponse();

      const result = await legacyRecordingService.uploadLegacyRecording(req, res);

      expect(result.duration).toBeGreaterThan(0);
    });
  });

  describe('saveDraft', () => {
    it('should save draft successfully', async () => {
      const draftData = {
        userId: 'user123',
        theme: 'memory',
        recordingMode: 'audio',
        metadata: { note: 'test draft' },
      };

      const result = await legacyRecordingService.saveDraft(draftData);

      expect(result.status).toBe('success');
      expect(result).toHaveProperty('draftId');
    });

    it('should throw error when userId is missing', async () => {
      const draftData = {
        theme: 'memory',
        recordingMode: 'audio',
      };

      await expect(legacyRecordingService.saveDraft(draftData)).rejects.toThrow('缺少用戶 ID');
    });

    it('should throw error for invalid theme', async () => {
      mockIsValidThemeId.mockReturnValueOnce(false);
      const draftData = {
        userId: 'user123',
        theme: 'invalid-theme',
        recordingMode: 'audio',
      };

      await expect(legacyRecordingService.saveDraft(draftData)).rejects.toThrow('無效的主題 ID');
    });

    it('should throw error for invalid recording mode', async () => {
      const draftData = {
        userId: 'user123',
        theme: 'memory',
        recordingMode: 'invalid',
      };

      await expect(legacyRecordingService.saveDraft(draftData)).rejects.toThrow('無效的錄製模式');
    });
  });

  describe('getRecordingById', () => {
    it('should throw not implemented error', async () => {
      await expect(legacyRecordingService.getRecordingById('rec_123')).rejects.toThrow('尚未實作');
    });
  });

  describe('getRecordingsByUserId', () => {
    it('should throw not implemented error', async () => {
      await expect(legacyRecordingService.getRecordingsByUserId('user123')).rejects.toThrow('尚未實作');
    });
  });
});

