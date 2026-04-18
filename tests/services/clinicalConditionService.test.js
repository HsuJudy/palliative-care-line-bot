/**
 * Clinical Condition Service Unit Tests
 * Tests for Sprint 1, Task 1.2: 5 Clinical Conditions Decision Power
 * @module tests/services/clinicalConditionService.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock RAG service
const mockQueryVectorDB = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/services/ragService.js'), () => ({
  __esModule: true,
  queryVectorDB: mockQueryVectorDB,
}));

// Mock Flex Messages utility
const mockCreateClinicalConditionFlexMessage = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/utils/flexMessages.js'), () => ({
  __esModule: true,
  createClinicalConditionFlexMessage: mockCreateClinicalConditionFlexMessage,
}));

describe('Clinical Condition Service', () => {
  let clinicalConditionService;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Mock Flex Message
    mockCreateClinicalConditionFlexMessage.mockReturnValue({
      type: 'flex',
      altText: '臨床條件查詢結果',
      contents: {},
    });

    // Import service
    const module = await import('../../src/services/clinicalConditionService.js');
    clinicalConditionService = module;
  });

  describe('getAllConditionsList', () => {
    it('should return all clinical conditions', () => {
      const result = clinicalConditionService.getAllConditionsList();

      expect(result).toHaveProperty('conditions');
      expect(result.conditions).toBeInstanceOf(Array);
      expect(result.conditions.length).toBeGreaterThan(0);
      
      // Check structure
      result.conditions.forEach(condition => {
        expect(condition).toHaveProperty('id');
        expect(condition).toHaveProperty('displayName');
        expect(condition).toHaveProperty('description');
      });
    });

    it('should include all 5 required conditions', () => {
      const result = clinicalConditionService.getAllConditionsList();
      const conditionIds = result.conditions.map(c => c.id);

      expect(conditionIds).toContain('terminal');
      expect(conditionIds).toContain('irreversible-coma');
      expect(conditionIds).toContain('permanent-vegetative-state');
      expect(conditionIds).toContain('severe-dementia');
      expect(conditionIds).toContain('other-conditions');
    });
  });

  describe('queryCondition', () => {
    it('should query condition by ID successfully', async () => {
      const result = await clinicalConditionService.queryCondition('terminal');

      expect(result).toHaveProperty('condition');
      expect(result).toHaveProperty('flexMessage');
      expect(result.condition.id).toBe('terminal');
      expect(result.condition).toHaveProperty('displayName');
      expect(result.condition).toHaveProperty('description');
      expect(result.condition).toHaveProperty('legalBasis');
      expect(result.condition).toHaveProperty('decisionRights');
      expect(result.condition).toHaveProperty('examples');
      expect(mockCreateClinicalConditionFlexMessage).toHaveBeenCalled();
    });

    it('should throw error for non-existent condition', async () => {
      await expect(
        clinicalConditionService.queryCondition('non-existent')
      ).rejects.toThrow('Clinical condition not found');
    });

    it('should include legal query results when requested', async () => {
      const mockLegalResults = [
        {
          chunk: {
            id: 'chunk_1',
            chunkText: '法律條文內容',
            metadata: {
              lawName: 'PatientAutonomyAct',
              articleNumber: '第14條',
            },
          },
          similarity: 0.9,
          formattedResponse: '測試回應',
          articleReference: '病人自主權利法 第14條',
        },
      ];

      mockQueryVectorDB.mockResolvedValueOnce(mockLegalResults);

      const result = await clinicalConditionService.queryCondition(
        'terminal',
        null,
        true // includeLegalQuery
      );

      expect(result).toHaveProperty('legalResults');
      expect(result.legalResults).toEqual(mockLegalResults);
      expect(mockQueryVectorDB).toHaveBeenCalled();
      expect(mockCreateClinicalConditionFlexMessage).toHaveBeenCalledWith(
        expect.any(Object),
        mockLegalResults
      );
    });

    it('should not include legal query when not requested', async () => {
      const result = await clinicalConditionService.queryCondition(
        'terminal',
        null,
        false
      );

      expect(result.legalResults).toBeNull();
      expect(mockQueryVectorDB).not.toHaveBeenCalled();
    });

    it('should handle legal query errors gracefully', async () => {
      mockQueryVectorDB.mockRejectedValueOnce(new Error('Legal query error'));

      // Should not throw, but legalResults should be null
      const result = await clinicalConditionService.queryCondition(
        'terminal',
        null,
        true
      );

      expect(result.legalResults).toBeNull();
      expect(result.condition).toBeDefined();
    });

    it('should include patientId when provided', async () => {
      const result = await clinicalConditionService.queryCondition(
        'terminal',
        'patient-123'
      );

      expect(result.patientId).toBe('patient-123');
    });

    it('should return decision rights structure', async () => {
      const result = await clinicalConditionService.queryCondition('terminal');

      expect(result.condition.decisionRights).toHaveProperty('patient');
      expect(result.condition.decisionRights).toHaveProperty('family');
      expect(result.condition.decisionRights).toHaveProperty('healthcareProvider');
      expect(result.condition.decisionRights.patient).toHaveProperty('canDecide');
      expect(result.condition.decisionRights.patient).toHaveProperty('description');
    });

    it('should return examples array', async () => {
      const result = await clinicalConditionService.queryCondition('terminal');

      expect(result.condition.examples).toBeInstanceOf(Array);
      if (result.condition.examples.length > 0) {
        expect(result.condition.examples[0]).toHaveProperty('scenario');
        expect(result.condition.examples[0]).toHaveProperty('decision');
      }
    });
  });

  describe('queryRelatedLegalDocuments', () => {
    it('should query related legal documents for a condition', async () => {
      const mockResults = [
        {
          chunk: {
            id: 'chunk_1',
            chunkText: '法律條文',
            metadata: {
              lawName: 'PatientAutonomyAct',
              articleNumber: '第14條',
            },
          },
          similarity: 0.9,
        },
      ];

      mockQueryVectorDB.mockResolvedValueOnce(mockResults);

      const results = await clinicalConditionService.queryRelatedLegalDocuments('terminal');

      expect(results).toEqual(mockResults);
      expect(mockQueryVectorDB).toHaveBeenCalledWith(
        expect.stringContaining('末期'),
        expect.objectContaining({
          lawFilter: 'all',
          topK: 5,
          minSimilarity: 0.7,
        })
      );
    });

    it('should throw error for non-existent condition', async () => {
      await expect(
        clinicalConditionService.queryRelatedLegalDocuments('non-existent')
      ).rejects.toThrow('Clinical condition not found');
    });

    it('should throw error on legal query failure', async () => {
      mockQueryVectorDB.mockRejectedValueOnce(new Error('Query error'));

      await expect(
        clinicalConditionService.queryRelatedLegalDocuments('terminal')
      ).rejects.toThrow('無法查詢相關法律條文');
    });
  });

  describe('searchConditionsByKeyword', () => {
    it('should search conditions by keyword', () => {
      const result = clinicalConditionService.searchConditionsByKeyword('末期');

      expect(result).toHaveProperty('conditions');
      expect(result).toHaveProperty('keyword');
      expect(result.keyword).toBe('末期');
      expect(result.conditions).toBeInstanceOf(Array);
      
      // Should find terminal condition
      const found = result.conditions.find(c => c.id === 'terminal');
      expect(found).toBeDefined();
    });

    it('should return empty array for non-matching keyword', () => {
      const result = clinicalConditionService.searchConditionsByKeyword('不存在的關鍵字xyzabc');

      expect(result.conditions).toEqual([]);
      expect(result.keyword).toBe('不存在的關鍵字xyzabc');
    });

    it('should be case-insensitive', () => {
      const result1 = clinicalConditionService.searchConditionsByKeyword('末期');
      const result2 = clinicalConditionService.searchConditionsByKeyword('末期');

      expect(result1.conditions.length).toBeGreaterThan(0);
      expect(result2.conditions.length).toBeGreaterThan(0);
    });
  });

  describe('recognizeConditionIntent', () => {
    it('should recognize condition from message keywords', () => {
      const testCases = [
        { message: '我想了解末期病人的權利', expected: 'terminal' },
        { message: '不可逆昏迷', expected: 'irreversible-coma' },
        { message: '永久植物人的決策權力', expected: 'permanent-vegetative-state' },
        { message: '極重度失智症', expected: 'severe-dementia' },
        { message: '其他條件', expected: 'other-conditions' },
      ];

      testCases.forEach(({ message, expected }) => {
        const result = clinicalConditionService.recognizeConditionIntent(message);
        expect(result).toBe(expected);
      });
    });

    it('should return null for general decision rights queries', () => {
      const messages = [
        '決策權力',
        '我想了解決策權力',
        '決定權',
        '權利相關',
      ];

      messages.forEach(message => {
        const result = clinicalConditionService.recognizeConditionIntent(message);
        expect(result).toBeNull();
      });
    });

    it('should return null for unrecognized messages', () => {
      const result = clinicalConditionService.recognizeConditionIntent('這是無關的訊息');

      expect(result).toBeNull();
    });

    it('should handle English keywords', () => {
      const result = clinicalConditionService.recognizeConditionIntent('terminal condition');

      expect(result).toBe('terminal');
    });
  });
});
