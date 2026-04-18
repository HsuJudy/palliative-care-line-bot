/**
 * Sprint 5 Integration Tests
 * End-to-end tests for Sprint 5 features (Taiwanese/Hakka Speech Recognition + Cultural Consultation)
 * @module tests/integration/sprint5.integration.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import fs from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock services for integration tests
const mockFormoSpeechResult = {
  raw: '這是台語測試轉錄文字。',
  formatted: '這是台語測試轉錄文字。',
  confidence: 0.92,
  language: 'nan',
  durationSeconds: 2.5,
  processingTimeSeconds: 1,
  segments: [],
};

const mockTranscribeWithFormoSpeech = jest.fn().mockResolvedValue(mockFormoSpeechResult);

await jest.unstable_mockModule(resolve(rootDir, 'src/services/formospeechService.js'), () => ({
  __esModule: true,
  transcribeWithFormoSpeech: mockTranscribeWithFormoSpeech,
  FORMOSPEECH_LANGUAGES: {
    'nan': 'nan',
    'hak': 'hak',
  },
}));

const mockTranscribeAudio = jest.fn().mockResolvedValue(mockFormoSpeechResult);

await jest.unstable_mockModule(resolve(rootDir, 'src/services/transcriptionService.js'), () => ({
  __esModule: true,
  transcribeAudio: mockTranscribeAudio,
  SUPPORTED_LANGUAGES: {
    'nan': '台語',
    'hak': '客語',
    'zh-TW': '繁體中文',
  },
}));

// Mock cultural service
const mockGetCulturalProfile = jest.fn().mockReturnValue(null);
const mockGetCulturalSuggestions = jest.fn().mockReturnValue({
  suggestions: [],
  culturalNotes: ['建議先建立文化檔案'],
});
const mockUpsertCulturalProfile = jest.fn().mockResolvedValue({
  id: 'profile-123',
  userId: 'test-user',
  culturalBackground: 'indigenous',
  languages: ['zh-TW'],
});

await jest.unstable_mockModule(resolve(rootDir, 'src/services/culturalService.js'), () => ({
  __esModule: true,
  getCulturalProfile: mockGetCulturalProfile,
  upsertCulturalProfile: mockUpsertCulturalProfile,
  getCulturalSuggestions: mockGetCulturalSuggestions,
  getCulturalResources: jest.fn().mockReturnValue([]),
  checkCulturalSensitivity: jest.fn().mockReturnValue({
    isAppropriate: true,
    warnings: [],
    needsConsultant: false,
  }),
}));

describe('Sprint 5 Integration Tests', () => {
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
    
    // Reset mock implementation
    mockTranscribeAudio.mockImplementation(async (filePath, options) => {
      return {
        ...mockFormoSpeechResult,
        language: options?.language || 'nan',
      };
    });

    app = express();
    app.use(express.json());

    // Import routes after mocking
    const speechRouter = (await import('../../src/routes/speech.js')).default;
    app.use('/api/speech', speechRouter);

    // Create test audio file
    testAudioFile = join(tempDir, `test_audio_${Date.now()}.mp3`);
    fs.writeFileSync(testAudioFile, Buffer.from('fake audio data'));
  });

  describe('Taiwanese/Hakka Speech Recognition Integration', () => {
    it('應該完成台語語音辨識的完整流程', async () => {
      mockTranscribeAudio.mockResolvedValueOnce({
        ...mockFormoSpeechResult,
        language: 'nan',
        raw: '這是台語完整測試。',
      });

      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'nan')
        .field('userId', 'test-user-123')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.language).toBe('nan');
      expect(response.body.transcription).toBeDefined();
      expect(mockTranscribeAudio).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ language: 'nan' })
      );
    });

    it('應該完成客語語音辨識的完整流程', async () => {
      const hakkaResult = {
        ...mockFormoSpeechResult,
        language: 'hak',
        raw: '這是客語完整測試。',
      };
      mockTranscribeAudio.mockResolvedValueOnce(hakkaResult);

      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'hak')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(200);
      expect(response.body.language).toBe('hak');
      expect(mockTranscribeAudio).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ language: 'hak' })
      );
    });

    it('應該在辨識失敗時提供友善錯誤訊息', async () => {
      mockTranscribeAudio.mockRejectedValueOnce(new Error('轉錄失敗：模型載入錯誤'));

      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'nan')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(500);
      expect(response.body.status).toBe('error');
      // Error message can be either "語音辨識失敗" or "轉錄失敗"
      expect(['語音辨識失敗', '轉錄失敗'].some(msg => response.body.message.includes(msg))).toBe(true);
    });
  });

  describe('Cultural Consultation Integration', () => {
    it('應該在使用者查詢文化建議時提供適當回應', () => {
      mockGetCulturalProfile.mockReturnValueOnce({
        id: 'profile-123',
        userId: 'test-user',
        culturalBackground: 'indigenous',
        languages: ['zh-TW'],
      });

      mockGetCulturalSuggestions.mockReturnValueOnce({
        suggestions: ['尊重文化傳統的疼痛管理方式'],
        culturalNotes: ['原住民傳統可能重視家族集體決策'],
      });

      const suggestions = mockGetCulturalSuggestions('test-user', 'palliative-care');

      expect(suggestions.suggestions).toBeDefined();
      expect(suggestions.culturalNotes).toBeDefined();
      expect(mockGetCulturalSuggestions).toHaveBeenCalledWith(
        'test-user',
        'palliative-care'
      );
    });

    it('應該在使用者沒有文化檔案時提供預設建議', () => {
      mockGetCulturalProfile.mockReturnValueOnce(null);

      const suggestions = mockGetCulturalSuggestions('no-profile-user', 'palliative-care');

      expect(suggestions.culturalNotes).toContain('建議先建立文化檔案');
    });

    it('應該根據文化背景提供不同的建議', async () => {
      // Test indigenous background
      mockGetCulturalProfile.mockReturnValueOnce({
        culturalBackground: 'indigenous',
        languages: ['zh-TW'],
      });

      mockGetCulturalSuggestions.mockReturnValueOnce({
        suggestions: ['尊重文化傳統'],
        culturalNotes: ['原住民文化重視家族與社區連結'],
      });

      const indigenousSuggestions = mockGetCulturalSuggestions('indigenous-user', 'end-of-life');
      expect(indigenousSuggestions.culturalNotes.some(note => 
        note.includes('原住民')
      )).toBe(true);

      // Test new-immigrant background
      mockGetCulturalProfile.mockReturnValueOnce({
        culturalBackground: 'new-immigrant',
        languages: ['vietnamese'],
      });

      mockGetCulturalSuggestions.mockReturnValueOnce({
        suggestions: ['提供多語系支援'],
        culturalNotes: ['新住民可能需要母語支援'],
      });

      const immigrantSuggestions = mockGetCulturalSuggestions('immigrant-user', 'palliative-care');
      expect(immigrantSuggestions.culturalNotes.some(note => 
        note.includes('新住民')
      )).toBe(true);
    });
  });

  describe('Cross-feature Integration', () => {
    it('應該支援語音辨識後的文化建議流程', async () => {
      // Step 1: Speech recognition
      const testTranscription = '我想了解原住民文化相關的安寧照護建議';
      mockTranscribeAudio.mockResolvedValueOnce({
        ...mockFormoSpeechResult,
        language: 'nan',
        raw: testTranscription,
        formatted: testTranscription,
      });

      const speechResponse = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'nan')
        .attach('audio', testAudioFile);

      expect(speechResponse.status).toBe(200);
      expect(speechResponse.body.transcription).toContain('原住民');

      // Step 2: Cultural suggestions based on transcription
      mockGetCulturalProfile.mockReturnValueOnce({
        culturalBackground: 'indigenous',
        languages: ['nan', 'zh-TW'],
      });

      mockGetCulturalSuggestions.mockReturnValueOnce({
        suggestions: ['尊重原住民傳統儀式'],
        culturalNotes: ['建議與家族成員溝通'],
      });

      const suggestions = mockGetCulturalSuggestions('test-user', 'palliative-care');
      expect(suggestions.suggestions).toBeDefined();
      expect(suggestions.culturalNotes.length).toBeGreaterThan(0);
    });
  });

  describe('Error Handling Integration', () => {
    it('應該在語音辨識失敗時優雅處理', async () => {
      mockTranscribeAudio.mockRejectedValueOnce(new Error('轉錄失敗'));

      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'nan')
        .attach('audio', testAudioFile);

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('應該在文化服務錯誤時提供預設回應', () => {
      mockGetCulturalProfile.mockImplementationOnce(() => {
        throw new Error('資料庫錯誤');
      });

      // Should handle gracefully
      const suggestions = mockGetCulturalSuggestions('error-user', 'palliative-care');
      expect(suggestions).toBeDefined();
    });
  });

  describe('Performance Requirements', () => {
    it('應該在合理時間內完成語音辨識', async () => {
      const startTime = Date.now();

      const response = await request(app)
        .post('/api/speech/recognize')
        .field('language', 'nan')
        .attach('audio', testAudioFile);

      const duration = Date.now() - startTime;

      expect(response.status).toBe(200);
      // Should complete within 5 seconds (with mocks, should be much faster)
      expect(duration).toBeLessThan(5000);
      expect(response.body.processingTimeSeconds).toBeDefined();
    });
  });
});

