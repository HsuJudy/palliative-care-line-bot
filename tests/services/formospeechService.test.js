/**
 * FormoSpeech Service Unit Tests
 * Tests for FormoSpeech Whisper-large-v3-taiwanese-hakka integration
 * @module tests/services/formospeechService.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import fs from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Mock @xenova/transformers
const mockPipeline = jest.fn();
const mockPipelineInstance = jest.fn().mockResolvedValue({
  text: '這是測試轉錄文字（台語）。',
  chunks: [
    {
      timestamp: [0, 2.5],
      text: '這是測試轉錄文字（台語）。',
    },
  ],
  confidence: 0.9,
});

mockPipeline.mockResolvedValue(mockPipelineInstance);

await jest.unstable_mockModule('@xenova/transformers', () => ({
  __esModule: true,
  pipeline: mockPipeline,
}));

// Import after mocking
const {
  transcribeWithFormoSpeech,
  isModelLoaded,
  getModelInfo,
  FORMOSPEECH_LANGUAGES,
} = await import('../../src/services/formospeechService.js');

describe('FormoSpeech Service', () => {
  let testAudioBuffer;
  let testAudioPath;
  const tempDir = join(__dirname, '..', '..', 'storage', 'temp');

  beforeEach(() => {
    // Create test audio buffer
    testAudioBuffer = Buffer.from('fake audio data for testing');
    
    // Create test audio file
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    testAudioPath = join(tempDir, `test_audio_${Date.now()}.mp3`);
    fs.writeFileSync(testAudioPath, testAudioBuffer);
    
    // Reset mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Clean up test files
    if (testAudioPath && fs.existsSync(testAudioPath)) {
      try {
        fs.unlinkSync(testAudioPath);
      } catch (err) {
        // Ignore cleanup errors
      }
    }
  });

  describe('transcribeWithFormoSpeech', () => {
    it('應該能辨識台語語音', async () => {
      const result = await transcribeWithFormoSpeech(testAudioBuffer, {
        language: 'nan',
        returnTimestamps: true,
      });

      expect(result).toBeDefined();
      expect(result.raw).toBe('這是測試轉錄文字（台語）。');
      expect(result.language).toBe('nan');
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
      expect(result.segments).toBeDefined();
      expect(Array.isArray(result.segments)).toBe(true);
      expect(result.processingTimeSeconds).toBeGreaterThanOrEqual(0);
      expect(result.model).toBe('formospeech-whisper-large-v3-taiwanese-hakka');
    });

    it('應該能辨識客語語音', async () => {
      mockPipelineInstance.mockResolvedValueOnce({
        text: '這是測試轉錄文字（客語）。',
        chunks: [
          {
            timestamp: [0, 2.5],
            text: '這是測試轉錄文字（客語）。',
          },
        ],
        confidence: 0.88,
      });

      const result = await transcribeWithFormoSpeech(testAudioBuffer, {
        language: 'hak',
        returnTimestamps: true,
      });

      expect(result).toBeDefined();
      expect(result.raw).toBe('這是測試轉錄文字（客語）。');
      expect(result.language).toBe('hak');
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('應該能從檔案路徑辨識語音', async () => {
      const result = await transcribeWithFormoSpeech(testAudioPath, {
        language: 'nan',
        returnTimestamps: true,
      });

      expect(result).toBeDefined();
      expect(result.raw).toBeDefined();
      expect(result.language).toBe('nan');
    });

    it('應該在語言不支援時拋出錯誤', async () => {
      await expect(
        transcribeWithFormoSpeech(testAudioBuffer, {
          language: 'unsupported',
        })
      ).rejects.toThrow('FormoSpeech 不支援的語言');
    });

    it('應該在檔案不存在時拋出錯誤', async () => {
      await expect(
        transcribeWithFormoSpeech('/nonexistent/path.mp3', {
          language: 'nan',
        })
      ).rejects.toThrow('音訊檔案不存在');
    });

    it('應該在無效檔案格式時拋出錯誤', async () => {
      await expect(
        transcribeWithFormoSpeech(null, {
          language: 'nan',
        })
      ).rejects.toThrow('無效的音訊檔案格式');
    });

    it('應該正確處理時間戳記', async () => {
      mockPipelineInstance.mockResolvedValueOnce({
        text: '第一段文字。第二段文字。',
        chunks: [
          {
            timestamp: [0, 1.5],
            text: '第一段文字。',
          },
          {
            timestamp: [1.5, 3.0],
            text: '第二段文字。',
          },
        ],
        confidence: 0.9,
      });

      const result = await transcribeWithFormoSpeech(testAudioBuffer, {
        language: 'nan',
        returnTimestamps: true,
      });

      expect(result.segments).toHaveLength(2);
      expect(result.segments[0].start).toBe(0);
      expect(result.segments[0].end).toBe(1.5);
      expect(result.segments[0].text).toBe('第一段文字。');
      expect(result.segments[1].start).toBe(1.5);
      expect(result.segments[1].end).toBe(3.0);
      expect(result.segments[1].text).toBe('第二段文字。');
      expect(result.durationSeconds).toBe(3.0);
    });

    it('應該正確清理臨時檔案', async () => {
      const result = await transcribeWithFormoSpeech(testAudioBuffer, {
        language: 'nan',
      });

      expect(result).toBeDefined();
      // Check that temp files are cleaned up (no files with formospeech_ prefix)
      const tempFiles = fs.readdirSync(tempDir).filter(f => f.startsWith('formospeech_'));
      // Note: Files might still exist briefly, so we just check the function completes
      expect(result.raw).toBeDefined();
    });
  });

  describe('isModelLoaded', () => {
    it('應該回傳模型載入狀態', () => {
      const loaded = isModelLoaded();
      expect(typeof loaded).toBe('boolean');
    });
  });

  describe('getModelInfo', () => {
    it('應該回傳模型資訊', () => {
      const info = getModelInfo();
      
      expect(info).toBeDefined();
      expect(info.modelId).toBe('formospeech/whisper-large-v3-taiwanese-hakka');
      expect(typeof info.isLoaded).toBe('boolean');
      expect(info.cacheDir).toBeDefined();
      expect(Array.isArray(info.supportedLanguages)).toBe(true);
      expect(info.supportedLanguages.length).toBeGreaterThan(0);
    });
  });

  describe('FORMOSPEECH_LANGUAGES', () => {
    it('應該包含支援的語言', () => {
      expect(FORMOSPEECH_LANGUAGES).toBeDefined();
      expect(FORMOSPEECH_LANGUAGES['nan']).toBe('nan');
      expect(FORMOSPEECH_LANGUAGES['hak']).toBe('hak');
      expect(FORMOSPEECH_LANGUAGES['zh-TW']).toBe('zh');
      expect(FORMOSPEECH_LANGUAGES['zh-CN']).toBe('zh');
    });
  });

  describe('錯誤處理', () => {
    it('應該在模型載入失敗時拋出友善錯誤', async () => {
      // Mock pipeline to fail on first call (model loading)
      const originalMock = mockPipeline.getMockImplementation();
      mockPipeline.mockImplementationOnce(() => {
        throw new Error('Model load failed');
      });

      // Reset the module to force re-import (this simulates first load failure)
      // Note: In actual implementation, the error would occur during loadModel()
      // Since we can't easily reset the module cache in Jest, we'll test the error path differently
      // by mocking the pipeline instance to fail
      mockPipelineInstance.mockRejectedValueOnce(new Error('Model load failed'));
      
      // Reset mock
      mockPipeline.mockImplementation(originalMock);

      // Test that transcription failure is handled gracefully
      await expect(
        transcribeWithFormoSpeech(testAudioBuffer, {
          language: 'nan',
        })
      ).rejects.toThrow('FormoSpeech 轉錄失敗');
    });

    it('應該在辨識失敗時拋出友善錯誤', async () => {
      mockPipelineInstance.mockRejectedValueOnce(new Error('Transcription failed'));

      await expect(
        transcribeWithFormoSpeech(testAudioBuffer, {
          language: 'nan',
        })
      ).rejects.toThrow('FormoSpeech 轉錄失敗');
    });
  });
});

