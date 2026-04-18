/**
 * Mediation Route Integration Tests
 * Tests for Sprint 3, Task 3.1: Neutral Mediation - API Routes
 * @module tests/routes/mediation.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock mediation service
const mockAnalyzeMediationRequest = jest.fn();
const mockCompareMedicalOptions = jest.fn();

await jest.unstable_mockModule(resolve(rootDir, 'src/services/mediationService.js'), () => ({
  __esModule: true,
  analyzeMediationRequest: mockAnalyzeMediationRequest,
  compareMedicalOptions: mockCompareMedicalOptions,
}));

// Mock database
const mockDatabase = {
  prepare: jest.fn(),
};

const mockStmt = {
  run: jest.fn(),
  all: jest.fn().mockReturnValue([]),
};

mockDatabase.prepare.mockReturnValue(mockStmt);

await jest.unstable_mockModule(resolve(rootDir, 'src/database/db.js'), () => ({
  __esModule: true,
  getDatabase: jest.fn(() => mockDatabase),
}));

// Mock ID generator
const mockGenerateId = jest.fn((prefix) => `${prefix}_12345`);

await jest.unstable_mockModule(resolve(rootDir, 'src/utils/idGenerator.js'), () => ({
  __esModule: true,
  generateId: mockGenerateId,
}));

describe('Mediation API Routes', () => {
  let app;

  beforeAll(async () => {
    app = express();
    app.use(express.json());

    const module = await import('../../src/routes/mediation.js');
    app.use('/api/mediation', module.default);
  });

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup default mocks
    mockAnalyzeMediationRequest.mockResolvedValue({
      hasConflict: true,
      confidence: 0.8,
      userId: 'user123',
      optionsComparison: {
        options: [],
        comparison: {},
      },
    });

    mockCompareMedicalOptions.mockReturnValue({
      options: [
        { id: 'life_sustaining', name: '維持生命治療' },
      ],
      comparison: {
        dimensions: ['舒適度'],
        options: {},
      },
    });
  });

  describe('POST /api/mediation/analyze', () => {
    it('should analyze mediation request successfully', async () => {
      const response = await request(app)
        .post('/api/mediation/analyze')
        .send({
          userId: 'user123',
          message: '我們意見分歧',
        })
        .expect(200);

      expect(response.body).toHaveProperty('hasConflict');
      expect(response.body).toHaveProperty('userId', 'user123');
      expect(mockAnalyzeMediationRequest).toHaveBeenCalledWith(
        'user123',
        '我們意見分歧',
        null,
        null
      );
    });

    it('should accept optional patientId', async () => {
      await request(app)
        .post('/api/mediation/analyze')
        .send({
          userId: 'user123',
          message: '意見分歧',
          patientId: 'patient123',
        })
        .expect(200);

      expect(mockAnalyzeMediationRequest).toHaveBeenCalledWith(
        'user123',
        '意見分歧',
        'patient123',
        null
      );
    });

    it('should return 400 for missing userId', async () => {
      const response = await request(app)
        .post('/api/mediation/analyze')
        .send({
          message: '意見分歧',
        })
        .expect(400);

      expect(response.body.error).toContain('必要參數');
      expect(mockAnalyzeMediationRequest).not.toHaveBeenCalled();
    });

    it('should return 400 for missing message', async () => {
      const response = await request(app)
        .post('/api/mediation/analyze')
        .send({
          userId: 'user123',
        })
        .expect(400);

      expect(response.body.error).toContain('必要參數');
      expect(mockAnalyzeMediationRequest).not.toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockAnalyzeMediationRequest.mockRejectedValueOnce(new Error('Service error'));

      const response = await request(app)
        .post('/api/mediation/analyze')
        .send({
          userId: 'user123',
          message: '意見分歧',
        })
        .expect(500);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('發生錯誤');
    });
  });

  describe('POST /api/mediation/compare-options', () => {
    it('should compare medical options successfully', async () => {
      mockCompareMedicalOptions.mockReturnValueOnce({
        options: [
          { id: 'life_sustaining', name: '維持生命治療' },
          { id: 'palliative_care', name: '緩和醫療' },
        ],
        comparison: {
          dimensions: ['舒適度', '預期壽命'],
          options: {},
        },
      });

      const response = await request(app)
        .post('/api/mediation/compare-options')
        .send({
          options: ['life_sustaining', 'palliative_care'],
        })
        .expect(200);

      expect(response.body).toHaveProperty('comparison');
      expect(response.body).toHaveProperty('options');
      expect(mockCompareMedicalOptions).toHaveBeenCalledWith([
        'life_sustaining',
        'palliative_care',
      ]);
    });

    it('should return 400 for missing options', async () => {
      const response = await request(app)
        .post('/api/mediation/compare-options')
        .send({})
        .expect(400);

      expect(response.body.error).toContain('必要參數');
      expect(mockCompareMedicalOptions).not.toHaveBeenCalled();
    });

    it('should return 400 for empty options array', async () => {
      const response = await request(app)
        .post('/api/mediation/compare-options')
        .send({
          options: [],
        })
        .expect(400);

      expect(response.body.error).toContain('非空陣列');
    });

    it('should handle service errors', async () => {
      mockCompareMedicalOptions.mockImplementationOnce(() => {
        throw new Error('Comparison error');
      });

      const response = await request(app)
        .post('/api/mediation/compare-options')
        .send({
          options: ['life_sustaining'],
        })
        .expect(500);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('發生錯誤');
    });
  });

  describe('POST /api/mediation/log', () => {
    it('should log mediation session successfully', async () => {
      const response = await request(app)
        .post('/api/mediation/log')
        .send({
          mediationId: 'mediation123',
          userId: 'user123',
          userSelection: 'palliative_care',
          contactedSocialWorker: true,
        })
        .expect(200);

      expect(response.body).toHaveProperty('status', 'success');
      expect(response.body).toHaveProperty('logId');
      expect(mockStmt.run).toHaveBeenCalled();
    });

    it('should return 400 for missing mediationId', async () => {
      const response = await request(app)
        .post('/api/mediation/log')
        .send({
          userId: 'user123',
        })
        .expect(400);

      expect(response.body.error).toContain('mediationId');
    });

    it('should handle database errors', async () => {
      mockStmt.run.mockImplementationOnce(() => {
        throw new Error('Database error');
      });

      const response = await request(app)
        .post('/api/mediation/log')
        .send({
          mediationId: 'mediation123',
          userId: 'user123',
        })
        .expect(500);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('發生錯誤');
    });

    it('should handle optional fields', async () => {
      await request(app)
        .post('/api/mediation/log')
        .send({
          mediationId: 'mediation123',
        })
        .expect(200);

      expect(mockStmt.run).toHaveBeenCalled();
    });
  });

  describe('GET /api/mediation/logs', () => {
    it('should return mediation logs for user', async () => {
      mockStmt.all.mockReturnValueOnce([
        {
          id: 'log1',
          user_id: 'user123',
          created_at: new Date().toISOString(),
        },
      ]);

      const response = await request(app)
        .get('/api/mediation/logs')
        .query({ userId: 'user123' })
        .expect(200);

      expect(response.body).toHaveProperty('logs');
      expect(Array.isArray(response.body.logs)).toBe(true);
    });

    it('should return 400 for missing userId', async () => {
      const response = await request(app)
        .get('/api/mediation/logs')
        .expect(400);

      expect(response.body.error).toContain('userId');
    });

    it('should handle empty logs', async () => {
      mockStmt.all.mockReturnValueOnce([]);

      const response = await request(app)
        .get('/api/mediation/logs')
        .query({ userId: 'user123' })
        .expect(200);

      expect(response.body.logs).toEqual([]);
    });

    it('should handle database errors when fetching logs', async () => {
      mockStmt.all.mockImplementationOnce(() => {
        throw new Error('Database query failed');
      });

      const response = await request(app)
        .get('/api/mediation/logs')
        .query({ userId: 'user123' })
        .expect(500);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('發生錯誤');
    });
  });
});

