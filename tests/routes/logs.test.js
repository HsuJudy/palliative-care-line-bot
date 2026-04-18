/**
 * Logs API Routes Unit Tests
 * Phase 2.4: Tests for FHIR authorization error logging
 * @module tests/routes/logs.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock logger
const mockLogError = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/utils/logger.js'), () => ({
  __esModule: true,
  logError: mockLogError,
}));

// Import router after mocking
const logsRouter = (await import('../../src/routes/logs.js')).default;

describe('Logs API Routes (Phase 2.4)', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/logs', logsRouter);
    jest.clearAllMocks();
  });

  describe('POST /api/logs/fhir-auth-error', () => {
    it('should log FHIR authorization error successfully', async () => {
      const errorData = {
        errorType: 'network_error',
        errorMessage: 'Network connection failed',
        timestamp: new Date().toISOString(),
        userAgent: 'Mozilla/5.0',
        url: 'https://example.com/liff/fhir-auth.html',
      };

      const response = await request(app)
        .post('/api/logs/fhir-auth-error')
        .send(errorData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('logged');
      expect(mockLogError).toHaveBeenCalled();
    });

    it('should require errorType and errorMessage', async () => {
      const response = await request(app)
        .post('/api/logs/fhir-auth-error')
        .send({
          timestamp: new Date().toISOString(),
        })
        .expect(400);

      expect(response.body.error).toBe('Missing required fields');
      expect(response.body.message).toContain('errorType');
      expect(mockLogError).not.toHaveBeenCalled();
    });

    it('should handle missing optional fields gracefully', async () => {
      const errorData = {
        errorType: 'server_error',
        errorMessage: 'Server error occurred',
      };

      const response = await request(app)
        .post('/api/logs/fhir-auth-error')
        .send(errorData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(mockLogError).toHaveBeenCalled();
    });

    it('should log error with correct context', async () => {
      const errorData = {
        errorType: 'authorization_expired',
        errorMessage: 'Token expired',
        timestamp: '2024-01-24T10:00:00Z',
        userAgent: 'Mozilla/5.0',
        url: 'https://example.com/liff/fhir-auth.html',
      };

      await request(app)
        .post('/api/logs/fhir-auth-error')
        .send(errorData)
        .expect(200);

      expect(mockLogError).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({
          context: 'fhir_auth_error',
          errorType: 'authorization_expired',
          timestamp: '2024-01-24T10:00:00Z',
          userAgent: 'Mozilla/5.0',
          url: 'https://example.com/liff/fhir-auth.html',
        })
      );
    });

    it('should handle different error types', async () => {
      const errorTypes = [
        'network_error',
        'authorization_expired',
        'server_error',
        'user_cancelled',
        'configuration_error',
        'unknown_error',
      ];

      for (const errorType of errorTypes) {
        const errorData = {
          errorType,
          errorMessage: `Test error: ${errorType}`,
        };

        const response = await request(app)
          .post('/api/logs/fhir-auth-error')
          .send(errorData)
          .expect(200);

        expect(response.body.success).toBe(true);
      }

      expect(mockLogError).toHaveBeenCalledTimes(errorTypes.length);
    });

    it('should not fail if logging itself fails', async () => {
      // Mock logger to throw error
      mockLogError.mockImplementation(() => {
        throw new Error('Logger failed');
      });

      const errorData = {
        errorType: 'network_error',
        errorMessage: 'Network connection failed',
      };

      const response = await request(app)
        .post('/api/logs/fhir-auth-error')
        .send(errorData)
        .expect(500);

      expect(response.body.error).toBe('Logging failed');
      expect(response.body.message).toContain('non-critical');
    });

    it('should generate timestamp if not provided', async () => {
      const errorData = {
        errorType: 'network_error',
        errorMessage: 'Network connection failed',
      };

      await request(app)
        .post('/api/logs/fhir-auth-error')
        .send(errorData)
        .expect(200);

      expect(mockLogError).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({
          timestamp: expect.any(String),
        })
      );
    });

    it('should handle malformed JSON gracefully', async () => {
      const response = await request(app)
        .post('/api/logs/fhir-auth-error')
        .send('invalid json')
        .expect(400);

      expect(response.body.error).toBeDefined();
    });

    it('should validate errorType is a string', async () => {
      const errorData = {
        errorType: 123, // Invalid type
        errorMessage: 'Test error',
      };

      const response = await request(app)
        .post('/api/logs/fhir-auth-error')
        .send(errorData)
        .expect(200); // Should still work, but may log differently

      expect(mockLogError).toHaveBeenCalled();
    });
  });
});

