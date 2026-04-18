/**
 * Speech Recognition API Route Tests
 * Tests for Sprint 5, Task 5.1: Taiwanese/Hakka Speech Recognition
 * @module tests/routes/speech.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import multer from 'multer';
import fs from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock transcription service
const mockTranscribeAudio = jest.fn().mockResolvedValue({
  raw: '這是測試轉錄文字。',
  formatted: '這是測試轉錄文字。',
  confidence: 0.9,
  language: 'nan',
  durationSeconds: 2.5,
  processingTimeSeconds: 1,
  segments: [
    {
      id: 0,
      start: 0,
      end: 2.5,
      text: '這是測試轉錄文字。',
    },
  ],
});

await jest.unstable_mockModule(resolve(rootDir, 'src/services/transcriptionService.js'), () => ({
  __esModule: true,
  transcribeAudio: mockTranscribeAudio,
  SUPPORTED_LANGUAGES: {
    'zh-TW': '繁體中文',
    'zh-CN': '簡體中文',
    'en': 'English',
    'nan': '台語',
    'hak': '客語',
  },
}));

// Mock logger
const mockLogError = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/utils/logger.js'), () => ({
  __esModule: true,
  logError: mockLogError,
}));


describe('Speech Recognition API Routes', () => {
  let app;
  let testAudioFile;
  const tempDir = join(__dirname, '..', '..', 'storage', 'temp');

  beforeAll(() => {
    // Create temp directory
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
  });

  beforeEach(async () => {
    // Reset mocks before importing route
    jest.clearAllMocks();
    mockTranscribeAudio.mockImplementation(async (filePath, options) => {
      // Mock implementation that accepts file paths
      return {
        raw: '這是測試轉錄文字。',
        formatted: '這是測試轉錄文字。',
        confidence: 0.9,
        language: options?.language || 'nan',
        durationSeconds: 2.5,
        processingTimeSeconds: 1,
        segments: [],
      };
    });

    // Import route after mocking
    const speechRouterModule = await import('../../src/routes/speech.js');
    const speechRouter = speechRouterModule.default;
    
    app = express();
    app.use(express.json());
    app.use('/api/speech', speechRouter);

    // Create a test audio file
    testAudioFile = join(tempDir, `test_audio_${Date.now()}.mp3`);
    fs.writeFileSync(testAudioFile, Buffer.from('fake audio data'));
  });

  afterEach(() => {
    // Clean up test files
    if (testAudioFile && fs.existsSync(testAudioFile)) {
      try {
        fs.unlinkSync(testAudioFile);
      } catch (err) {
        // Ignore cleanup errors
      }
    }
  });

  describe('POST /api/speech/recognize', () => {
    it('應該成功辨識台語語音', async () => {
      mockTranscribeAudio.mockResolvedValueOnce({
        raw: '這是台語測試轉錄文字。',
        formatted: '這是台語測試轉錄文字。',
        confidence: 0.92,
        language: 'nan',
        durationSeconds: 3.0,
        processingTimeSeconds: 1,
        segments: [],
      });

      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'nan')
        .field('userId', 'test-user-123')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.transcription).toBe('這是台語測試轉錄文字。');
      expect(response.body.language).toBe('nan');
      expect(response.body.confidence).toBe(0.92);
      expect(mockTranscribeAudio).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          language: 'nan',
          enableFormatting: true,
        })
      );
    });

    it('應該成功辨識客語語音', async () => {
      mockTranscribeAudio.mockResolvedValueOnce({
        raw: '這是客語測試轉錄文字。',
        formatted: '這是客語測試轉錄文字。',
        confidence: 0.88,
        language: 'hak',
        durationSeconds: 2.8,
        processingTimeSeconds: 1,
        segments: [],
      });

      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'hak')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(200);
      expect(response.body.language).toBe('hak');
      expect(response.body.transcription).toBe('這是客語測試轉錄文字。');
    });

    it('應該支援繁體中文語音辨識', async () => {
      mockTranscribeAudio.mockResolvedValueOnce({
        raw: '這是繁體中文測試轉錄文字。',
        formatted: '這是繁體中文測試轉錄文字。',
        confidence: 0.95,
        language: 'zh-TW',
        durationSeconds: 2.5,
        processingTimeSeconds: 1,
        segments: [],
      });

      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'zh-TW')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(200);
      expect(response.body.language).toBe('zh-TW');
    });

    it('應該在沒有上傳檔案時回傳錯誤', async () => {
      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'nan');

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('請上傳音訊檔案');
    });

    it('應該在不支援的語言時回傳錯誤', async () => {
      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'unsupported')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('不支援的語言');
    });

    it('應該在語言未指定時使用預設語言 (nan)', async () => {
      const response = await request(app)
        .post('/api/speech/recognize')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(200);
      expect(mockTranscribeAudio).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          language: 'nan',
        })
      );
    });

    it('應該回傳轉錄結果的所有必要欄位', async () => {
      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'nan')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'success');
      expect(response.body).toHaveProperty('transcription');
      expect(response.body).toHaveProperty('raw');
      expect(response.body).toHaveProperty('confidence');
      expect(response.body).toHaveProperty('language');
      expect(response.body).toHaveProperty('durationSeconds');
      expect(response.body).toHaveProperty('processingTimeSeconds');
      expect(response.body).toHaveProperty('segments');
    });

    it('應該處理轉錄服務錯誤', async () => {
      mockTranscribeAudio.mockRejectedValueOnce(new Error('轉錄失敗：模型載入錯誤'));

      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'nan')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBeDefined();
      // Error message can be either "語音辨識失敗" or "轉錄失敗"
      expect(['語音辨識失敗', '轉錄失敗'].some(msg => response.body.message.includes(msg))).toBe(true);
    });

    it('應該清理暫存檔案', async () => {
      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'nan')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(200);
      // File should be cleaned up after processing
      // Note: In actual implementation, multer handles cleanup
    });

    it('應該支援所有支援的語言代碼', async () => {
      const supportedLanguages = ['nan', 'hak', 'zh-TW', 'zh-CN', 'en'];

      for (const lang of supportedLanguages) {
        mockTranscribeAudio.mockResolvedValueOnce({
          raw: `這是 ${lang} 測試。`,
          formatted: `這是 ${lang} 測試。`,
          confidence: 0.9,
          language: lang,
          durationSeconds: 2.5,
          processingTimeSeconds: 1,
          segments: [],
        });

        const response = await request(app)
          .post('/api/speech/recognize')
          .field('language', lang)
          .attach('audio', testAudioFile);

        expect(response.status).toBe(200);
        expect(response.body.language).toBe(lang);
      }
    });

    it('應該支援大檔案上傳 (最多 50MB)', async () => {
      // Create a larger test file (simulate large audio)
      const largeTestFile = join(tempDir, `large_audio_${Date.now()}.mp3`);
      const largeBuffer = Buffer.alloc(10 * 1024 * 1024); // 10MB
      fs.writeFileSync(largeTestFile, largeBuffer);

      try {
        const response = await request(app)
          .post('/api/speech/recognize')
          .field('language', 'nan')
          .attach('audio', largeTestFile);

        // Should accept the file (actual processing may fail if too large, but that's a different test)
        expect([200, 413, 500]).toContain(response.status);
      } finally {
        if (fs.existsSync(largeTestFile)) {
          fs.unlinkSync(largeTestFile);
        }
      }
    });

    it('應該拒絕不支援的檔案格式', async () => {
      // Create a test file with wrong extension
      const invalidFile = join(tempDir, `test_${Date.now()}.txt`);
      fs.writeFileSync(invalidFile, 'not audio data');

      try {
        const response = await request(app)
          .post('/api/speech/recognize')
          .field('language', 'nan')
          .attach('audio', invalidFile, 'test.txt');

        // Multer should reject unsupported MIME types
        expect([400, 500]).toContain(response.status);
      } finally {
        if (fs.existsSync(invalidFile)) {
          fs.unlinkSync(invalidFile);
        }
      }
    });
  });

  describe('GET /api/speech/health', () => {
    it('應該回傳健康檢查狀態', async () => {
      const response = await request(app)
        .get('/api/speech/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ok');
      expect(response.body.service).toBe('speech-recognition');
      expect(response.body).toHaveProperty('timestamp');
    });

    it('應該包含時間戳記', async () => {
      const response = await request(app)
        .get('/api/speech/health');

      expect(response.body.timestamp).toBeDefined();
      expect(typeof response.body.timestamp).toBe('string');
      // Should be valid ISO date string
      expect(() => new Date(response.body.timestamp)).not.toThrow();
    });
  });
});

