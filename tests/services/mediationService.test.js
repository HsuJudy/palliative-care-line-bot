/**
 * Mediation Service Unit Tests
 * Tests for Sprint 3, Task 3.1: Neutral Third-Party Mediation
 * @module tests/services/mediationService.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock dependencies
const mockDetectConflict = jest.fn();
const mockGetObservations = jest.fn().mockResolvedValue([]);
const mockGetConditions = jest.fn().mockResolvedValue([]);
const mockGetPainObservations = jest.fn().mockResolvedValue([]);
const mockGetMoodObservations = jest.fn().mockResolvedValue([]);
const mockGetVitalSigns = jest.fn().mockResolvedValue([]);
const mockGetDefaultComparison = jest.fn();
const mockCompareOptions = jest.fn();
const mockQueryVectorDB = jest.fn().mockResolvedValue([]);
const mockGetFamilyMembers = jest.fn().mockResolvedValue([]);

await jest.unstable_mockModule(resolve(rootDir, 'src/services/conflictDetectionService.js'), () => ({
  __esModule: true,
  detectConflict: mockDetectConflict,
}));

await jest.unstable_mockModule(resolve(rootDir, 'src/services/fhirService.js'), () => ({
  __esModule: true,
  getObservations: mockGetObservations,
  getConditions: mockGetConditions,
  getPainObservations: mockGetPainObservations,
  getMoodObservations: mockGetMoodObservations,
  getVitalSigns: mockGetVitalSigns,
}));

await jest.unstable_mockModule(resolve(rootDir, 'src/services/optionsComparisonService.js'), () => ({
  __esModule: true,
  getDefaultComparison: mockGetDefaultComparison,
  compareOptions: mockCompareOptions,
}));

await jest.unstable_mockModule(resolve(rootDir, 'src/services/ragService.js'), () => ({
  __esModule: true,
  queryVectorDB: mockQueryVectorDB,
}));

await jest.unstable_mockModule(resolve(rootDir, 'src/services/weeklyReportService.js'), () => ({
  __esModule: true,
  getFamilyMembers: mockGetFamilyMembers,
}));

describe('Mediation Service', () => {
  let mediationService;

  beforeEach(async () => {
    jest.clearAllMocks();
    
    // Setup default mocks
    mockDetectConflict.mockReturnValue({
      hasConflict: true,
      confidence: 0.8,
      keywords: ['意見分歧'],
      userId: 'user123',
    });

    mockGetDefaultComparison.mockReturnValue({
      options: [
        { id: 'life_sustaining', name: '維持生命治療' },
        { id: 'palliative_care', name: '緩和醫療' },
      ],
      comparison: {
        dimensions: ['舒適度', '預期壽命'],
        options: {},
      },
    });

    const module = await import('../../src/services/mediationService.js');
    mediationService = module;
  });

  describe('analyzeMediationRequest', () => {
    it('should analyze mediation request successfully', async () => {
      const message = '我們家人意見分歧，不知道該怎麼辦';
      const userId = 'user123';
      
      const result = await mediationService.analyzeMediationRequest(userId, message);
      
      expect(result).toHaveProperty('status');
      expect(result.status).toBe('conflict_detected');
      expect(result).toHaveProperty('hasConflict');
      expect(result.hasConflict).toBe(true);
      expect(result).toHaveProperty('mediationId');
      expect(result).toHaveProperty('userId', userId);
      expect(mockDetectConflict).toHaveBeenCalledWith(message, userId);
    });

    it('should include prognosis data when patientId provided', async () => {
      const message = '意見不同';
      const userId = 'user123';
      const patientId = 'patient123';
      
      // Create a mock FHIR client
      const mockFhirClient = { id: 'mock-client' };
      
      const result = await mediationService.analyzeMediationRequest(
        userId,
        message,
        patientId,
        mockFhirClient
      );
      
      expect(mockGetConditions).toHaveBeenCalled();
      expect(mockGetObservations).toHaveBeenCalled();
    });

    it('should include options comparison', async () => {
      const message = '我們意見分歧';
      const userId = 'user123';
      
      const result = await mediationService.analyzeMediationRequest(userId, message);
      
      expect(result).toHaveProperty('optionsComparison');
      expect(result.optionsComparison).toHaveProperty('options');
      expect(result.optionsComparison).toHaveProperty('comparison');
      expect(result).toHaveProperty('mediationResult');
      expect(result.mediationResult).toHaveProperty('optionsComparison');
      expect(mockGetDefaultComparison).toHaveBeenCalled();
    });

    it('should include medical guidelines when conflict detected', async () => {
      const message = '意見分歧';
      const userId = 'user123';
      
      await mediationService.analyzeMediationRequest(userId, message);
      
      expect(mockQueryVectorDB).toHaveBeenCalled();
    });

    it('should handle non-conflict messages', async () => {
      mockDetectConflict.mockReturnValueOnce({
        hasConflict: false,
        confidence: 0.2,
        keywords: [],
        userId: 'user123',
      });

      const message = '一切都很好';
      const userId = 'user123';
      
      const result = await mediationService.analyzeMediationRequest(userId, message);
      
      expect(result.status).toBe('no_conflict');
      expect(result.hasConflict).toBe(false);
      expect(result).toHaveProperty('userId', userId);
    });

    it('should include family members when available', async () => {
      mockGetFamilyMembers.mockResolvedValueOnce([
        { userId: 'family1', name: '家人1', relationship: 'spouse', lineUserId: 'line123' },
      ]);

      const message = '意見分歧';
      const userId = 'user123';
      const patientId = 'patient123';
      
      // Create a mock FHIR client
      const mockFhirClient = { id: 'mock-client' };
      
      const result = await mediationService.analyzeMediationRequest(
        userId,
        message,
        patientId,
        mockFhirClient
      );
      
      expect(result).toHaveProperty('familyMembers');
      expect(Array.isArray(result.familyMembers)).toBe(true);
      expect(result).toHaveProperty('mediationResult');
      expect(result.mediationResult).toHaveProperty('familyMembers');
    });

    it('should handle FHIR client errors gracefully', async () => {
      mockGetConditions.mockRejectedValueOnce(new Error('FHIR error'));

      const message = '意見分歧';
      const userId = 'user123';
      const patientId = 'patient123';
      
      // Should not throw, but handle error gracefully
      const result = await mediationService.analyzeMediationRequest(
        userId,
        message,
        patientId
      );
      
      expect(result).toBeDefined();
    });
  });
});

