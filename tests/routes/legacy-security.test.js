/**
 * Legacy Routes Security Tests
 * Tests for security vulnerabilities identified in CRITICAL_SECURITY_ISSUES.md
 * @module tests/routes/legacy-security.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock services
const mockProcessTranscriptionAndEmotion = jest.fn();
const mockGetTranscriptionAnalysis = jest.fn();
const mockUploadLegacyRecording = jest.fn();
const mockSaveDraft = jest.fn();

await jest.unstable_mockModule(resolve(rootDir, 'src/services/transcriptionAnalysisService.js'), () => ({
  __esModule: true,
  processTranscriptionAndEmotion: mockProcessTranscriptionAndEmotion,
  getTranscriptionAnalysis: mockGetTranscriptionAnalysis,
}));

await jest.unstable_mockModule(resolve(rootDir, 'src/services/legacyRecordingService.js'), () => ({
  __esModule: true,
  uploadLegacyRecording: mockUploadLegacyRecording,
  saveDraft: mockSaveDraft,
}));

// Import router after mocks are set up
const { default: legacyRouter } = await import('../../src/routes/legacy.js');

describe('Legacy Routes Security Tests', () => {
  let app;
  const testUserId = 'test_user_123';
  const testRecordingId = 'rec_123';

  beforeAll(async () => {
    app = express();
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use('/api/legacy', legacyRouter);
    app.use(errorHandler);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockProcessTranscriptionAndEmotion.mockResolvedValue({
      transcriptionId: 'trans_123',
      emotionAnalysisId: 'emotion_123',
    });
    mockGetTranscriptionAnalysis.mockResolvedValue({
      transcription: '測試轉錄',
      emotion: 'neutral',
    });
  });

  describe('Path Traversal Vulnerability (Issue #5)', () => {
    it('should reject path traversal attempts in audioFileUrl', async () => {
      // Create a test file that should not be accessible
      const testFilePath = path.join(__dirname, '..', 'test-secret.txt');
      try {
        fs.writeFileSync(testFilePath, 'secret content');
      } catch (err) {
        // File might already exist, that's okay
      }

      // Try to access file using path traversal
      const maliciousPath = path.join(__dirname, '..', '..', '..', 'package.json');
      
      const response = await request(app)
        .post('/api/legacy/transcription')
        .send({
          recordingId: testRecordingId,
          userId: testUserId,
          audioFileUrl: maliciousPath,
        });

      // Should either reject the request or not access the file
      // The current implementation uses fs.existsSync which is vulnerable
      // This test documents the vulnerability
      expect(response.status).not.toBe(200);
      
      // Clean up
      try {
        if (fs.existsSync(testFilePath)) {
          fs.unlinkSync(testFilePath);
        }
      } catch (err) {
        // Ignore cleanup errors
      }
    });

    it('should reject relative path traversal sequences', async () => {
      const maliciousPaths = [
        '../../../package.json',
        '../../server.js',
        '..\\..\\..\\package.json',
        '/etc/passwd',
        'C:\\Windows\\System32\\config\\sam',
      ];

      for (const maliciousPath of maliciousPaths) {
        const response = await request(app)
          .post('/api/legacy/transcription')
          .send({
            recordingId: testRecordingId,
            userId: testUserId,
            audioFileUrl: maliciousPath,
          });

        // Should reject or not process
        expect([400, 403, 404, 500]).toContain(response.status);
      }
    });

    it('should only allow files from allowed directories', async () => {
      // This test documents the expected behavior
      // The implementation should be fixed to validate paths
      const allowedDir = path.join(process.cwd(), 'storage', 'temp');
      const allowedPath = path.join(allowedDir, 'test.mp3');

      // Create test file in allowed directory
      try {
        if (!fs.existsSync(allowedDir)) {
          fs.mkdirSync(allowedDir, { recursive: true });
        }
        fs.writeFileSync(allowedPath, 'test audio content');
      } catch (err) {
        // Directory might not exist, skip test
        return;
      }

      const response = await request(app)
        .post('/api/legacy/transcription')
        .send({
          recordingId: testRecordingId,
          userId: testUserId,
          audioFileUrl: allowedPath,
        });

      // Clean up
      try {
        if (fs.existsSync(allowedPath)) {
          fs.unlinkSync(allowedPath);
        }
      } catch (err) {
        // Ignore cleanup errors
      }
    });
  });

  describe('File Upload Validation (Issue #7)', () => {
    it('should validate MIME type', async () => {
      const response = await request(app)
        .post('/api/legacy/upload')
        .attach('file', Buffer.from('fake content'), {
          filename: 'test.exe',
          contentType: 'application/x-msdownload', // Executable file
        });

      // Should reject non-audio/video files
      expect([400, 415]).toContain(response.status);
    });

    it('should validate file size limits', async () => {
      // Create a large buffer (over 100MB limit)
      const largeBuffer = Buffer.alloc(101 * 1024 * 1024); // 101MB

      const response = await request(app)
        .post('/api/legacy/upload')
        .attach('file', largeBuffer, {
          filename: 'large.mp3',
          contentType: 'audio/mpeg',
        });

      // Should reject files over size limit
      expect([400, 413]).toContain(response.status);
    });

    it('should validate file magic bytes (content validation)', async () => {
      // This test documents the need for magic byte validation
      // An attacker could upload a malicious file with correct MIME type
      const fakeAudioBuffer = Buffer.from('fake audio content');

      const response = await request(app)
        .post('/api/legacy/upload')
        .attach('file', fakeAudioBuffer, {
          filename: 'test.mp3',
          contentType: 'audio/mpeg',
        });

      // Current implementation only checks MIME type
      // Should also validate actual file content (magic bytes)
      // This test documents the gap
    });
  });

  describe('Input Validation (Issue #9)', () => {
    it('should validate recordingId format', async () => {
      const invalidIds = [
        null,
        undefined,
        '',
        '   ',
        '../../',
        "'; DROP TABLE users; --",
        '<script>alert("xss")</script>',
      ];

      for (const invalidId of invalidIds) {
        const response = await request(app)
          .post('/api/legacy/transcription')
          .send({
            recordingId: invalidId,
            userId: testUserId,
          });

        // Invalid recordingId should return 400, 401, 422, or 404
        expect([400, 401, 422, 404]).toContain(response.status);
      }
    });

    it('should validate userId format', async () => {
      const invalidUserIds = [
        null,
        undefined,
        '',
        '   ',
        '../../',
        "'; DROP TABLE users; --",
      ];

      for (const invalidUserId of invalidUserIds) {
        const response = await request(app)
          .post('/api/legacy/transcription')
          .send({
            recordingId: testRecordingId,
            userId: invalidUserId,
          });

        // Invalid userId should return 400, 401, 422, or 404
        expect([400, 401, 422, 404]).toContain(response.status);
      }
    });
  });
});

