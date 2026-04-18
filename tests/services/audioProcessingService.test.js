/**
 * Audio Processing Service Unit Tests
 * Tests for Sprint 2, Task 2.1: AI Denoising & Audio Enhancement
 * @module tests/services/audioProcessingService.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { Buffer } from 'buffer';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock audio utils
const mockGetFormatFromMimeType = jest.fn();
const mockIsFormatSupported = jest.fn().mockReturnValue(true);
const mockGetTempFilePath = jest.fn();
const mockConvertToWav = jest.fn().mockResolvedValue(undefined);
const mockGetAudioMetadata = jest.fn().mockResolvedValue({ duration: 10.5 });
const mockEstimateNoiseLevel = jest.fn().mockReturnValue(0.3);
const mockConvertToMp3 = jest.fn().mockResolvedValue(undefined);
const mockCleanupTempFiles = jest.fn().mockResolvedValue(undefined);

await jest.unstable_mockModule(resolve(rootDir, 'src/utils/audioUtils.js'), () => ({
  __esModule: true,
  getFormatFromMimeType: mockGetFormatFromMimeType,
  isFormatSupported: mockIsFormatSupported,
  getTempFilePath: mockGetTempFilePath,
  convertToWav: mockConvertToWav,
  getAudioMetadata: mockGetAudioMetadata,
  estimateNoiseLevel: mockEstimateNoiseLevel,
  convertToMp3: mockConvertToMp3,
  cleanupTempFiles: mockCleanupTempFiles,
}));

// Mock AI audio service
const mockProcessAudioWithAI = jest.fn().mockResolvedValue({
  success: true,
  noiseReductionLevel: 80,
  qualityImprovementScore: 75,
});

await jest.unstable_mockModule(resolve(rootDir, 'src/services/aiAudioService.js'), () => ({
  __esModule: true,
  processAudioWithAI: mockProcessAudioWithAI,
}));

// Mock file system
const mockReadFileSync = jest.fn().mockReturnValue(Buffer.from('fake audio data'));
const mockExistsSync = jest.fn().mockReturnValue(true);

await jest.unstable_mockModule('fs', () => ({
  __esModule: true,
  default: {
    readFileSync: mockReadFileSync,
    existsSync: mockExistsSync,
  },
  readFileSync: mockReadFileSync,
  existsSync: mockExistsSync,
}));

describe('Audio Processing Service', () => {
  let audioProcessingService;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Setup default mocks
    mockGetFormatFromMimeType.mockReturnValue('mp3');
    mockGetTempFilePath.mockImplementation((id, type, ext) => 
      `/tmp/${id}_${type}.${ext}`
    );

    const module = await import('../../src/services/audioProcessingService.js');
    audioProcessingService = module;
  });

  describe('processAudioFile', () => {
    it('should process audio file successfully', async () => {
      const request = {
        recordingId: 'rec123',
        audioFile: Buffer.from('fake audio'),
        mimeType: 'audio/mp3',
        options: {
          enableDenoising: true,
          enableEnhancement: true,
          qualityLevel: 'high',
        },
      };

      const result = await audioProcessingService.processAudioFile(request);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('processedAudioBuffer');
      expect(result).toHaveProperty('processingMetrics');
      expect(mockConvertToWav).toHaveBeenCalled();
    });

    it('should throw error for missing recordingId', async () => {
      const request = {
        audioFile: Buffer.from('fake audio'),
        mimeType: 'audio/mp3',
      };

      await expect(audioProcessingService.processAudioFile(request)).rejects.toThrow('錄製 ID 為必填項目');
    });

    it('should throw error for invalid audio file format', async () => {
      const request = {
        recordingId: 'rec123',
        audioFile: 'not a buffer',
        mimeType: 'audio/mp3',
      };

      await expect(audioProcessingService.processAudioFile(request)).rejects.toThrow('Buffer 格式');
    });

    it('should throw error for unsupported MIME type', async () => {
      mockGetFormatFromMimeType.mockReturnValueOnce(null);

      const request = {
        recordingId: 'rec123',
        audioFile: Buffer.from('fake audio'),
        mimeType: 'audio/unsupported',
      };

      await expect(audioProcessingService.processAudioFile(request)).rejects.toThrow('不支援的 MIME 類型');
    });

    it('should process without AI when disabled', async () => {
      const request = {
        recordingId: 'rec123',
        audioFile: Buffer.from('fake audio'),
        mimeType: 'audio/mp3',
        options: {
          enableDenoising: false,
          enableEnhancement: false,
        },
      };

      const result = await audioProcessingService.processAudioFile(request);

      expect(result.success).toBe(true);
      expect(mockProcessAudioWithAI).not.toHaveBeenCalled();
    });

    it('should include processing metrics', async () => {
      const request = {
        recordingId: 'rec123',
        audioFile: Buffer.from('fake audio'),
        mimeType: 'audio/mp3',
        options: {
          enableDenoising: true,
        },
      };

      const result = await audioProcessingService.processAudioFile(request);

      expect(result.processingMetrics).toHaveProperty('noiseReductionLevel');
      expect(result.processingMetrics).toHaveProperty('qualityImprovementScore');
      expect(result.processingMetrics).toHaveProperty('processingTimeSeconds');
      expect(result.processingMetrics).toHaveProperty('originalDurationSeconds');
    });

    it('should handle AI processing errors gracefully', async () => {
      mockProcessAudioWithAI.mockRejectedValueOnce(new Error('AI processing failed'));

      const request = {
        recordingId: 'rec123',
        audioFile: Buffer.from('fake audio'),
        mimeType: 'audio/mp3',
        options: {
          enableDenoising: true,
        },
      };

      // Service returns failed status object instead of throwing
      const result = await audioProcessingService.processAudioFile(request);
      expect(result.success).toBe(false);
      expect(result.status).toBe('failed');
      expect(result).toHaveProperty('errorMessage');
    });
  });

  describe('analyzeAudioQuality', () => {
    it('should analyze audio quality', async () => {
      const audioBuffer = Buffer.from('fake audio data');
      const mimeType = 'audio/mp3';

      const result = await audioProcessingService.analyzeAudioQuality(audioBuffer, mimeType);

      expect(result).toHaveProperty('qualityScore');
      expect(result).toHaveProperty('noiseLevel');
      expect(result).toHaveProperty('recommendations');
    });

    it('should return recommendations for low quality audio', async () => {
      mockEstimateNoiseLevel.mockReturnValueOnce(0.8); // High noise

      const audioBuffer = Buffer.from('fake audio data');
      const mimeType = 'audio/mp3';

      const result = await audioProcessingService.analyzeAudioQuality(audioBuffer, mimeType);

      expect(result.recommendations).toBeDefined();
      expect(Array.isArray(result.recommendations)).toBe(true);
    });
  });
});
