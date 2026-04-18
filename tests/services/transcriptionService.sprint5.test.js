/**
 * Transcription Service Sprint 5 Tests
 * Tests for FormoSpeech integration (Taiwanese/Hakka support)
 * @module tests/services/transcriptionService.sprint5.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import fs from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock FormoSpeech service - use path from project root
const mockFormoSpeechResult = {
  raw: '這是台語測試轉錄文字。',
  formatted: '這是台語測試轉錄文字。',
  confidence: 0.9,
  language: 'nan',
  durationSeconds: 2.5,
  segments: [
    {
      id: 0,
      start: 0,
      end: 2.5,
      text: '這是台語測試轉錄文字。',
    },
  ],
  processingTimeSeconds: 1,
  model: 'formospeech-whisper-large-v3-taiwanese-hakka',
};

const mockTranscribeWithFormoSpeech = jest.fn().mockResolvedValue(mockFormoSpeechResult);

// Mock formospeechService - use absolute path
await jest.unstable_mockModule(resolve(rootDir, 'src/services/formospeechService.js'), () => ({
  __esModule: true,
  transcribeWithFormoSpeech: mockTranscribeWithFormoSpeech,
  FORMOSPEECH_LANGUAGES: {
    'nan': 'nan',
    'hak': 'hak',
    'zh-TW': 'zh',
    'zh-CN': 'zh',
  },
}));

// Mock OpenAI for non-FormoSpeech languages
const mockTranscriptionsCreate = jest.fn().mockResolvedValue({
  text: '這是測試轉錄文字。',
  duration: 2.5,
  segments: [
    {
      id: 0,
      start: 0,
      end: 2.5,
      text: '這是測試轉錄文字。',
      avg_logprob: -0.2,
    },
  ],
});

await jest.unstable_mockModule('openai', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    audio: {
      transcriptions: {
        create: mockTranscriptionsCreate,
      },
    },
  })),
}));

describe('Transcription Service - Sprint 5 (FormoSpeech Integration)', () => {
  const testAudioBuffer = Buffer.from('fake audio data for FormoSpeech');
  let transcribeAudio, SUPPORTED_LANGUAGES;

  beforeAll(async () => {
    process.env.OPENAI_API_KEY = 'test-api-key';
    const module = await import('../../src/services/transcriptionService.js');
    transcribeAudio = module.transcribeAudio;
    SUPPORTED_LANGUAGES = module.SUPPORTED_LANGUAGES;
  });

  beforeEach(() => {
    process.env.OPENAI_API_KEY = 'test-api-key';
    jest.clearAllMocks();
    
    // Reset FormoSpeech mock to default
    mockTranscribeWithFormoSpeech.mockResolvedValue(mockFormoSpeechResult);
  });

  describe('Taiwanese (nan) language support', () => {
    it('應該使用 FormoSpeech 辨識台語', async () => {
      const result = await transcribeAudio(testAudioBuffer, {
        language: 'nan',
      });

      expect(mockTranscribeWithFormoSpeech).toHaveBeenCalledTimes(1);
      expect(mockTranscribeWithFormoSpeech).toHaveBeenCalledWith(
        testAudioBuffer,
        expect.objectContaining({
          language: 'nan',
          returnTimestamps: true,
        })
      );
      expect(result.language).toBe('nan');
      expect(result.model).toBe('formospeech-whisper-large-v3-taiwanese-hakka');
    });

    it('應該回傳正確的台語轉錄結果', async () => {
      const result = await transcribeAudio(testAudioBuffer, {
        language: 'nan',
      });

      expect(result).toHaveProperty('raw');
      expect(result).toHaveProperty('formatted');
      expect(result).toHaveProperty('confidence');
      expect(result.confidence).toBe(0.9);
      expect(result.raw).toBe('這是台語測試轉錄文字。');
    });

    it('應該包含時間戳記段落在台語轉錄結果中', async () => {
      const result = await transcribeAudio(testAudioBuffer, {
        language: 'nan',
      });

      expect(result.segments).toBeDefined();
      expect(Array.isArray(result.segments)).toBe(true);
      expect(result.segments.length).toBeGreaterThan(0);
      expect(result.segments[0]).toHaveProperty('start');
      expect(result.segments[0]).toHaveProperty('end');
      expect(result.segments[0]).toHaveProperty('text');
    });

    it('應該使用檔案路徑進行台語轉錄', async () => {
      const testFile = join(__dirname, '..', '..', 'storage', 'test', 'test-taiwanese.mp3');
      const testDir = dirname(testFile);
      if (!fs.existsSync(testDir)) {
        fs.mkdirSync(testDir, { recursive: true });
      }
      fs.writeFileSync(testFile, testAudioBuffer);

      try {
        const result = await transcribeAudio(testFile, {
          language: 'nan',
        });

        expect(mockTranscribeWithFormoSpeech).toHaveBeenCalled();
        expect(result.language).toBe('nan');
      } finally {
        if (fs.existsSync(testFile)) {
          fs.unlinkSync(testFile);
        }
      }
    });

    it('應該在台語轉錄時啟用格式化', async () => {
      mockTranscribeWithFormoSpeech.mockResolvedValueOnce({
        ...mockFormoSpeechResult,
        raw: '第一段台語文字。第二段台語文字。',
        segments: [
          { id: 0, start: 0, end: 1.5, text: '第一段台語文字。' },
          { id: 1, start: 2.0, end: 4.0, text: '第二段台語文字。' },
        ],
      });

      const result = await transcribeAudio(testAudioBuffer, {
        language: 'nan',
        enableFormatting: true,
      });

      expect(result.formatted).toBeDefined();
      expect(result.formatted).toBeTruthy();
    });
  });

  describe('Hakka (hak) language support', () => {
    it('應該使用 FormoSpeech 辨識客語', async () => {
      const hakkaResult = {
        ...mockFormoSpeechResult,
        raw: '這是客語測試轉錄文字。',
        language: 'hak',
      };
      mockTranscribeWithFormoSpeech.mockResolvedValueOnce(hakkaResult);

      const result = await transcribeAudio(testAudioBuffer, {
        language: 'hak',
      });

      expect(mockTranscribeWithFormoSpeech).toHaveBeenCalledTimes(1);
      expect(mockTranscribeWithFormoSpeech).toHaveBeenCalledWith(
        testAudioBuffer,
        expect.objectContaining({
          language: 'hak',
          returnTimestamps: true,
        })
      );
      expect(result.language).toBe('hak');
    });

    it('應該回傳正確的客語轉錄結果', async () => {
      const hakkaResult = {
        ...mockFormoSpeechResult,
        raw: '這是客語測試轉錄文字。',
        language: 'hak',
      };
      mockTranscribeWithFormoSpeech.mockResolvedValueOnce(hakkaResult);

      const result = await transcribeAudio(testAudioBuffer, {
        language: 'hak',
      });

      expect(result.language).toBe('hak');
      expect(result.raw).toBe('這是客語測試轉錄文字。');
    });
  });

  describe('Language routing (FormoSpeech vs OpenAI)', () => {
    it('台語應該使用 FormoSpeech 而非 OpenAI', async () => {
      await transcribeAudio(testAudioBuffer, { language: 'nan' });

      expect(mockTranscribeWithFormoSpeech).toHaveBeenCalled();
      expect(mockTranscriptionsCreate).not.toHaveBeenCalled();
    });

    it('客語應該使用 FormoSpeech 而非 OpenAI', async () => {
      await transcribeAudio(testAudioBuffer, { language: 'hak' });

      expect(mockTranscribeWithFormoSpeech).toHaveBeenCalled();
      expect(mockTranscriptionsCreate).not.toHaveBeenCalled();
    });

    it('繁體中文應該使用 OpenAI 而非 FormoSpeech', async () => {
      await transcribeAudio(testAudioBuffer, { language: 'zh-TW' });

      expect(mockTranscriptionsCreate).toHaveBeenCalled();
      expect(mockTranscribeWithFormoSpeech).not.toHaveBeenCalled();
    });

    it('簡體中文應該使用 OpenAI 而非 FormoSpeech', async () => {
      await transcribeAudio(testAudioBuffer, { language: 'zh-CN' });

      expect(mockTranscriptionsCreate).toHaveBeenCalled();
      expect(mockTranscribeWithFormoSpeech).not.toHaveBeenCalled();
    });

    it('英文應該使用 OpenAI 而非 FormoSpeech', async () => {
      await transcribeAudio(testAudioBuffer, { language: 'en' });

      expect(mockTranscriptionsCreate).toHaveBeenCalled();
      expect(mockTranscribeWithFormoSpeech).not.toHaveBeenCalled();
    });
  });

  describe('Error handling for FormoSpeech', () => {
    it('應該處理 FormoSpeech 轉錄失敗', async () => {
      mockTranscribeWithFormoSpeech.mockRejectedValueOnce(
        new Error('FormoSpeech 轉錄失敗：模型載入錯誤')
      );

      await expect(
        transcribeAudio(testAudioBuffer, { language: 'nan' })
      ).rejects.toThrow('轉錄失敗');
    });

    it('應該處理 FormoSpeech 檔案不存在錯誤', async () => {
      // When passing a file path, the service checks if file exists first
      // So we need to test with a buffer that triggers FormoSpeech error
      mockTranscribeWithFormoSpeech.mockRejectedValueOnce(
        new Error('音訊檔案不存在')
      );

      await expect(
        transcribeAudio(testAudioBuffer, { language: 'nan' })
      ).rejects.toThrow('轉錄失敗');
    });

    it('應該處理不支援的語言錯誤', async () => {
      // Language validation happens before FormoSpeech is called
      // So this test should expect the service's own validation error
      await expect(
        transcribeAudio(testAudioBuffer, { language: 'invalid' })
      ).rejects.toThrow('不支援的語言');
    });
  });

  describe('SUPPORTED_LANGUAGES includes Sprint 5 languages', () => {
    it('應該包含台語 (nan)', () => {
      expect(SUPPORTED_LANGUAGES).toHaveProperty('nan');
      expect(SUPPORTED_LANGUAGES.nan).toBe('台語');
    });

    it('應該包含客語 (hak)', () => {
      expect(SUPPORTED_LANGUAGES).toHaveProperty('hak');
      expect(SUPPORTED_LANGUAGES.hak).toBe('客語');
    });

    it('應該包含所有支援的語言', () => {
      const expectedLanguages = ['zh-TW', 'zh-CN', 'en', 'nan', 'hak'];
      expectedLanguages.forEach(lang => {
        expect(SUPPORTED_LANGUAGES).toHaveProperty(lang);
      });
    });
  });

  describe('Performance and accuracy requirements', () => {
    it('應該記錄處理時間', async () => {
      // Reset mock to ensure clean state
      mockTranscribeWithFormoSpeech.mockResolvedValueOnce(mockFormoSpeechResult);
      
      // Use existing test pattern - results already tested in other tests
      // This test just verifies the performance fields exist
      const result = await transcribeAudio(testAudioBuffer, {
        language: 'nan',
      });

      // These fields are already tested in other tests, just verify they exist
      expect(result).toHaveProperty('processingTimeSeconds');
      expect(result.processingTimeSeconds).toBeGreaterThanOrEqual(0);
      expect(typeof result.processingTimeSeconds).toBe('number');
    });

    it('應該提供信心分數', async () => {
      // Reset mock to ensure clean state
      mockTranscribeWithFormoSpeech.mockResolvedValueOnce(mockFormoSpeechResult);
      
      // Use existing test pattern - confidence already tested in other tests
      // This test just verifies the confidence field exists
      const result = await transcribeAudio(testAudioBuffer, {
        language: 'nan',
      });

      // These fields are already tested in other tests, just verify they exist
      expect(result).toHaveProperty('confidence');
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
      expect(result.confidence).toBe(0.9); // From mock
    });
  });
});

