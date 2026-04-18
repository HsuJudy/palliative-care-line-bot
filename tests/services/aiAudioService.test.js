/**
 * AI Audio Service Unit Tests
 * Tests for Task 2.1: AI Denoising & Audio Enhancement
 * @module tests/services/aiAudioService.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Mock Deepgram SDK
const mockDeepgramClient = {
  listen: {
    prerecorded: {
      transcribeFile: jest.fn(),
    },
  },
};

const mockCreateClient = jest.fn().mockReturnValue(mockDeepgramClient);

await jest.unstable_mockModule('@deepgram/sdk', () => ({
  __esModule: true,
  createClient: mockCreateClient,
}));

// Mock fluent-ffmpeg
const mockFFmpeg = jest.fn();
const mockFFmpegInstance = {
  audioFilters: jest.fn().mockReturnThis(),
  toFormat: jest.fn().mockReturnThis(),
  audioCodec: jest.fn().mockReturnThis(),
  audioFrequency: jest.fn().mockReturnThis(),
  audioChannels: jest.fn().mockReturnThis(),
  audioBitrate: jest.fn().mockReturnThis(),
  on: jest.fn().mockReturnThis(),
  save: jest.fn().mockReturnThis(),
};

mockFFmpeg.mockReturnValue(mockFFmpegInstance);

await jest.unstable_mockModule('fluent-ffmpeg', () => ({
  __esModule: true,
  default: mockFFmpeg,
}));

// Mock child_process
const mockExecSync = jest.fn();
await jest.unstable_mockModule('child_process', () => ({
  __esModule: true,
  execSync: (...args) => mockExecSync(...args),
}));

// Mock fs
const mockExistsSync = jest.fn();
const mockMkdirSync = jest.fn();
const mockReadFileSync = jest.fn();
await jest.unstable_mockModule('fs', () => ({
  __esModule: true,
  default: {},
  existsSync: (...args) => mockExistsSync(...args),
  mkdirSync: (...args) => mockMkdirSync(...args),
  readFileSync: (...args) => mockReadFileSync(...args),
  // Include other fs methods that might be needed
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn(),
  },
}));

describe('AI Audio Service', () => {
  const testAudioBuffer = Buffer.from('fake audio data');
  const testMimeType = 'audio/mpeg';
  const testInputPath = '/tmp/test_input.wav';
  const testOutputPath = '/tmp/test_output.wav';

  let processAudioWithAI, getAvailableProviders, AI_PROVIDERS;

  beforeAll(async () => {
    // Set up environment
    process.env.DEEPGRAM_API_KEY = 'test-deepgram-key';
    
    const module = await import('../../src/services/aiAudioService.js');
    processAudioWithAI = module.processAudioWithAI;
    getAvailableProviders = module.getAvailableProviders;
    AI_PROVIDERS = module.AI_PROVIDERS;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockExistsSync.mockReturnValue(true);
    mockExecSync.mockReturnValue(true); // ffmpeg is available
    mockReadFileSync.mockReturnValue(testAudioBuffer);
  });

  describe('processAudioWithAI - Local Provider', () => {
    it('should process audio with local enhancement', async () => {
      // Setup ffmpeg mock to call 'end' event
      mockFFmpegInstance.on.mockImplementation((event, callback) => {
        if (event === 'end') {
          setTimeout(() => callback(), 10);
        }
        return mockFFmpegInstance;
      });

      const result = await processAudioWithAI(
        testInputPath,
        testMimeType,
        {
          provider: AI_PROVIDERS.LOCAL,
          enableDenoising: true,
          enableEnhancement: true,
        },
        testOutputPath
      );

      expect(result.success).toBe(true);
      expect(result.provider).toBe(AI_PROVIDERS.LOCAL);
      expect(result.processedAudioPath).toBe(testOutputPath);
      expect(result.qualityImprovementScore).toBeGreaterThan(0);
      expect(result.noiseReductionLevel).toBeGreaterThan(0);
      expect(mockFFmpeg).toHaveBeenCalledWith(testInputPath);
      expect(mockFFmpegInstance.save).toHaveBeenCalledWith(testOutputPath);
    });

    it('should apply denoising filters when enabled', async () => {
      mockFFmpegInstance.on.mockImplementation((event, callback) => {
        if (event === 'end') {
          setTimeout(() => callback(), 10);
        }
        return mockFFmpegInstance;
      });

      await processAudioWithAI(
        testInputPath,
        testMimeType,
        {
          provider: AI_PROVIDERS.LOCAL,
          enableDenoising: true,
        },
        testOutputPath
      );

      expect(mockFFmpegInstance.audioFilters).toHaveBeenCalled();
    });

    it('should apply enhancement filters when enabled', async () => {
      mockFFmpegInstance.on.mockImplementation((event, callback) => {
        if (event === 'end') {
          setTimeout(() => callback(), 10);
        }
        return mockFFmpegInstance;
      });

      await processAudioWithAI(
        testInputPath,
        testMimeType,
        {
          provider: AI_PROVIDERS.LOCAL,
          enableEnhancement: true,
        },
        testOutputPath
      );

      expect(mockFFmpegInstance.audioFilters).toHaveBeenCalled();
    });

    it('should throw error when ffmpeg is not available', async () => {
      // Reset mock to throw error
      mockExecSync.mockImplementationOnce(() => {
        throw new Error('ffmpeg not found');
      });

      await expect(
        processAudioWithAI(
          testInputPath,
          testMimeType,
          {
            provider: AI_PROVIDERS.LOCAL,
          },
          testOutputPath
        )
      ).rejects.toThrow('ffmpeg 未安裝或不在 PATH 中');
      
      // Restore mock for other tests
      mockExecSync.mockReturnValue(true);
    });

    it('should throw error when output path is missing', async () => {
      await expect(
        processAudioWithAI(
          testInputPath,
          testMimeType,
          {
            provider: AI_PROVIDERS.LOCAL,
          }
        )
      ).rejects.toThrow('輸出路徑為必填項目');
    });

    it('should throw error when buffer is provided instead of file path', async () => {
      await expect(
        processAudioWithAI(
          testAudioBuffer,
          testMimeType,
          {
            provider: AI_PROVIDERS.LOCAL,
          },
          testOutputPath
        )
      ).rejects.toThrow('本地處理模式需要檔案路徑');
    });

    it('should handle ffmpeg errors', async () => {
      mockFFmpegInstance.on.mockImplementation((event, callback) => {
        if (event === 'error') {
          setTimeout(() => callback(new Error('FFmpeg error')), 10);
        }
        return mockFFmpegInstance;
      });

      await expect(
        processAudioWithAI(
          testInputPath,
          testMimeType,
          {
            provider: AI_PROVIDERS.LOCAL,
          },
          testOutputPath
        )
      ).rejects.toThrow('音訊增強處理失敗');
    });

    it('should create output directory if it does not exist', async () => {
      // Mock directory doesn't exist
      mockExistsSync.mockImplementation((path) => {
        // Return false for the output directory check
        if (path === '/tmp') {
          return false;
        }
        // Return true for input file
        return path === testInputPath;
      });
      
      mockFFmpegInstance.on.mockImplementation((event, callback) => {
        if (event === 'end') {
          setTimeout(() => callback(), 10);
        }
        return mockFFmpegInstance;
      });

      await processAudioWithAI(
        testInputPath,
        testMimeType,
        {
          provider: AI_PROVIDERS.LOCAL,
        },
        testOutputPath
      );

      // Verify mkdirSync was called to create the output directory
      expect(mockMkdirSync).toHaveBeenCalled();
      
      // Restore mock for other tests
      mockExistsSync.mockReturnValue(true);
    });
  });

  describe('processAudioWithAI - Deepgram Provider', () => {
    beforeEach(() => {
      process.env.DEEPGRAM_API_KEY = 'test-deepgram-key';
    });

    it('should process audio with Deepgram when API key is set', async () => {
      mockDeepgramClient.listen.prerecorded.transcribeFile.mockResolvedValue({
        result: {
          results: {
            channels: [{
              alternatives: [{
                transcript: '測試轉錄文字',
                confidence: 0.95,
              }],
            }],
          },
        },
      });

      const result = await processAudioWithAI(
        testAudioBuffer,
        testMimeType,
        {
          provider: AI_PROVIDERS.DEEPGRAM,
        }
      );

      expect(result.success).toBe(true);
      expect(result.provider).toBe(AI_PROVIDERS.DEEPGRAM);
      expect(result.transcription).toBe('測試轉錄文字');
      expect(result.confidence).toBe(0.95);
      expect(mockDeepgramClient.listen.prerecorded.transcribeFile).toHaveBeenCalled();
    });

    it('should read file when file path is provided', async () => {
      // Reset mock to return buffer
      mockReadFileSync.mockReturnValueOnce(testAudioBuffer);

      mockDeepgramClient.listen.prerecorded.transcribeFile.mockResolvedValue({
        result: {
          results: {
            channels: [{
              alternatives: [{
                transcript: '測試',
                confidence: 0.9,
              }],
            }],
          },
        },
      });

      await processAudioWithAI(
        testInputPath,
        testMimeType,
        {
          provider: AI_PROVIDERS.DEEPGRAM,
        }
      );

      expect(mockReadFileSync).toHaveBeenCalledWith(testInputPath);
    });

    it('should throw error when Deepgram API key is not set', async () => {
      delete process.env.DEEPGRAM_API_KEY;
      mockCreateClient.mockReturnValue(null);

      await expect(
        processAudioWithAI(
          testAudioBuffer,
          testMimeType,
          {
            provider: AI_PROVIDERS.DEEPGRAM,
          }
        )
      ).rejects.toThrow('Deepgram client not initialized');
    });

    it('should handle Deepgram API errors', async () => {
      mockDeepgramClient.listen.prerecorded.transcribeFile.mockRejectedValue(
        new Error('API error')
      );

      await expect(
        processAudioWithAI(
          testAudioBuffer,
          testMimeType,
          {
            provider: AI_PROVIDERS.DEEPGRAM,
          }
        )
      ).rejects.toThrow('Deepgram 處理失敗');
    });

    it('should calculate noise reduction from confidence', async () => {
      mockDeepgramClient.listen.prerecorded.transcribeFile.mockResolvedValue({
        result: {
          results: {
            channels: [{
              alternatives: [{
                transcript: '測試',
                confidence: 0.8,
              }],
            }],
          },
        },
      });

      const result = await processAudioWithAI(
        testAudioBuffer,
        testMimeType,
        {
          provider: AI_PROVIDERS.DEEPGRAM,
        }
      );

      expect(result.noiseReductionLevel).toBe(80);
    });
  });

  describe('processAudioWithAI - Unsupported Providers', () => {
    it('should throw error for unsupported provider', async () => {
      await expect(
        processAudioWithAI(
          testAudioBuffer,
          testMimeType,
          {
            provider: 'unsupported',
          }
        )
      ).rejects.toThrow('不支援的 AI 服務提供者');
    });

    it('should throw error for AssemblyAI (not implemented)', async () => {
      await expect(
        processAudioWithAI(
          testAudioBuffer,
          testMimeType,
          {
            provider: 'assemblyai',
          }
        )
      ).rejects.toThrow('尚未實作');
    });

    it('should throw error for OpenAI (not implemented)', async () => {
      await expect(
        processAudioWithAI(
          testAudioBuffer,
          testMimeType,
          {
            provider: 'openai',
          }
        )
      ).rejects.toThrow('尚未實作');
    });
  });

  describe('getAvailableProviders', () => {
    it('should return LOCAL provider when no API keys are set', () => {
      delete process.env.DEEPGRAM_API_KEY;
      const providers = getAvailableProviders();
      expect(providers).toContain(AI_PROVIDERS.LOCAL);
      expect(providers).not.toContain(AI_PROVIDERS.DEEPGRAM);
    });

    it('should return DEEPGRAM and LOCAL when API key is set', () => {
      process.env.DEEPGRAM_API_KEY = 'test-key';
      const providers = getAvailableProviders();
      expect(providers).toContain(AI_PROVIDERS.LOCAL);
      expect(providers).toContain(AI_PROVIDERS.DEEPGRAM);
    });
  });

  describe('Default Provider', () => {
    it('should use default provider when not specified', async () => {
      process.env.DEEPGRAM_API_KEY = 'test-key';
      process.env.AI_AUDIO_PROVIDER = AI_PROVIDERS.DEEPGRAM;

      mockDeepgramClient.listen.prerecorded.transcribeFile.mockResolvedValue({
        result: {
          results: {
            channels: [{
              alternatives: [{
                transcript: '測試',
                confidence: 0.9,
              }],
            }],
          },
        },
      });

      const result = await processAudioWithAI(
        testAudioBuffer,
        testMimeType
      );

      expect(result.provider).toBe(AI_PROVIDERS.DEEPGRAM);
    });
  });
});

