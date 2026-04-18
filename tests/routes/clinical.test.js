/**
 * Clinical Routes API Tests
 * Tests for Sprint 1, Task 1.2: Clinical Conditions API Endpoints
 * @module tests/routes/clinical.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock clinical condition service
const mockGetAllConditionsList = jest.fn();
const mockQueryCondition = jest.fn();
const mockSearchConditionsByKeyword = jest.fn();

await jest.unstable_mockModule(resolve(rootDir, 'src/services/clinicalConditionService.js'), () => ({
  __esModule: true,
  getAllConditionsList: mockGetAllConditionsList,
  queryCondition: mockQueryCondition,
  searchConditionsByKeyword: mockSearchConditionsByKeyword,
}));

describe('Clinical Routes API', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();

    // Create Express app
    app = express();
    app.use(express.json());

    // Mock successful responses
    mockGetAllConditionsList.mockReturnValue({
      conditions: [
        {
          id: 'terminal',
          displayName: '末期病人',
          description: '測試描述',
        },
      ],
    });

    mockQueryCondition.mockResolvedValue({
      condition: {
        id: 'terminal',
        displayName: '末期病人',
        description: '測試描述',
        legalBasis: '病人自主權利法第 14 條第 1 款',
        decisionRights: {},
        examples: [],
      },
      flexMessage: {
        type: 'flex',
        altText: '臨床條件查詢結果',
      },
      legalResults: null,
    });

    mockSearchConditionsByKeyword.mockReturnValue({
      conditions: [
        {
          id: 'terminal',
          displayName: '末期病人',
          description: '測試描述',
        },
      ],
      keyword: '末期',
    });

    // Import and use router
    import('../../src/routes/clinical.js').then(module => {
      app.use('/api/clinical', module.default);
    });
  });

  describe('GET /api/clinical/conditions', () => {
    it('should return all conditions list', async () => {
      const response = await request(app)
        .get('/api/clinical/conditions')
        .expect(200);

      expect(response.body).toHaveProperty('conditions');
      expect(response.body.conditions).toBeInstanceOf(Array);
      expect(mockGetAllConditionsList).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockGetAllConditionsList.mockImplementationOnce(() => {
        throw new Error('Service error');
      });

      const response = await request(app)
        .get('/api/clinical/conditions')
        .expect(500);

      expect(response.body).toHaveProperty('error');
      expect(response.body.message).toContain('無法取得臨床條件列表');
    });
  });

  describe('POST /api/clinical/query', () => {
    it('should query condition by ID successfully', async () => {
      const response = await request(app)
        .post('/api/clinical/query')
        .send({
          conditionId: 'terminal',
          patientId: 'patient-123',
          includeLegalQuery: false,
        })
        .expect(200);

      expect(response.body).toHaveProperty('condition');
      expect(response.body).toHaveProperty('flexMessage');
      expect(response.body.condition.id).toBe('terminal');
      expect(mockQueryCondition).toHaveBeenCalledWith(
        'terminal',
        'patient-123',
        false
      );
    });

    it('should reject request without conditionId', async () => {
      const response = await request(app)
        .post('/api/clinical/query')
        .send({
          patientId: 'patient-123',
        })
        .expect(400);

      expect(response.body.message).toContain('缺少必要參數：conditionId');
      expect(mockQueryCondition).not.toHaveBeenCalled();
    });

    it('should handle condition not found error', async () => {
      mockQueryCondition.mockRejectedValueOnce(new Error('Clinical condition not found: invalid'));

      const response = await request(app)
        .post('/api/clinical/query')
        .send({
          conditionId: 'invalid',
        })
        .expect(400);

      expect(response.body.error).toBe('Not found');
      expect(response.body.message).toContain('not found');
    });

    it('should use default values for optional parameters', async () => {
      await request(app)
        .post('/api/clinical/query')
        .send({
          conditionId: 'terminal',
        })
        .expect(200);

      expect(mockQueryCondition).toHaveBeenCalledWith(
        'terminal',
        expect.any(Object), // Accept null or undefined
        false
      );
      // Verify it's null or undefined
      const callArgs = mockQueryCondition.mock.calls[0];
      expect(callArgs[1] === null || callArgs[1] === undefined).toBe(true);
    });

    it('should include legal query when requested', async () => {
      await request(app)
        .post('/api/clinical/query')
        .send({
          conditionId: 'terminal',
          includeLegalQuery: true,
        })
        .expect(200);

      expect(mockQueryCondition).toHaveBeenCalledWith(
        'terminal',
        expect.any(Object), // Accept null or undefined
        true
      );
      // Verify it's null or undefined
      const callArgs = mockQueryCondition.mock.calls[0];
      expect(callArgs[1] === null || callArgs[1] === undefined).toBe(true);
    });

    it('should handle service errors', async () => {
      mockQueryCondition.mockRejectedValueOnce(new Error('Internal error'));

      const response = await request(app)
        .post('/api/clinical/query')
        .send({
          conditionId: 'terminal',
        })
        .expect(500);

      expect(response.body.message).toContain('無法查詢臨床條件');
    });
  });

  describe('POST /api/clinical/search', () => {
    it('should search conditions by keyword', async () => {
      const response = await request(app)
        .post('/api/clinical/search')
        .send({
          keyword: '末期',
        })
        .expect(200);

      expect(response.body).toHaveProperty('conditions');
      expect(response.body).toHaveProperty('keyword');
      expect(response.body.keyword).toBe('末期');
      expect(mockSearchConditionsByKeyword).toHaveBeenCalledWith('末期');
    });

    it('should reject request without keyword', async () => {
      const response = await request(app)
        .post('/api/clinical/search')
        .send({})
        .expect(400);

      expect(response.body.message).toContain('缺少必要參數：keyword');
      expect(mockSearchConditionsByKeyword).not.toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockSearchConditionsByKeyword.mockImplementationOnce(() => {
        throw new Error('Search error');
      });

      const response = await request(app)
        .post('/api/clinical/search')
        .send({
          keyword: '末期',
        })
        .expect(500);

      expect(response.body.message).toContain('無法搜尋臨床條件');
    });
  });
});
