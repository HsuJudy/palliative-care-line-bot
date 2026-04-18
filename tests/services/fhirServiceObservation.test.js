/**
 * FHIR Service Observation Query Tests
 * Tests for FHIR Observation query functions
 * @module tests/services/fhirServiceObservation.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import {
  getObservations,
  getPainObservations,
  getMoodObservations,
} from '../../src/services/fhirService.js';

describe('FHIR Service - Observation Queries', () => {
  let mockFhirClient;

  beforeEach(() => {
    mockFhirClient = {
      request: jest.fn(),
    };
    jest.clearAllMocks();
  });

  describe('getObservations', () => {
    const sampleObservationBundle = {
      resourceType: 'Bundle',
      type: 'searchset',
      entry: [
        {
          resource: {
            resourceType: 'Observation',
            id: 'obs-001',
            status: 'final',
            subject: { reference: 'Patient/patient-001' },
            effectiveDateTime: '2024-12-15T14:30:00+08:00',
          },
        },
        {
          resource: {
            resourceType: 'Observation',
            id: 'obs-002',
            status: 'final',
            subject: { reference: 'Patient/patient-001' },
            effectiveDateTime: '2024-12-16T14:30:00+08:00',
          },
        },
      ],
    };

    it('should query observations with basic parameters', async () => {
      mockFhirClient.request.mockResolvedValue(sampleObservationBundle);

      const observations = await getObservations(
        mockFhirClient,
        'patient-001',
        {}
      );

      expect(Array.isArray(observations)).toBe(true);
      expect(observations.length).toBe(2);
      expect(mockFhirClient.request).toHaveBeenCalled();
    });

    it('should include category filter in query', async () => {
      mockFhirClient.request.mockResolvedValue(sampleObservationBundle);

      await getObservations(mockFhirClient, 'patient-001', {
        category: 'vital-signs',
      });

      const requestUrl = mockFhirClient.request.mock.calls[0][0];
      expect(requestUrl).toContain('category=vital-signs');
    });

    it('should include code filter in query', async () => {
      mockFhirClient.request.mockResolvedValue(sampleObservationBundle);

      await getObservations(mockFhirClient, 'patient-001', {
        code: '72514-3',
      });

      const requestUrl = mockFhirClient.request.mock.calls[0][0];
      expect(requestUrl).toContain('code=72514-3');
    });

    it('should include date range filters', async () => {
      mockFhirClient.request.mockResolvedValue(sampleObservationBundle);

      const startDate = new Date('2024-12-15');
      const endDate = new Date('2024-12-21');

      await getObservations(mockFhirClient, 'patient-001', {
        startDate,
        endDate,
      });

      const requestUrl = mockFhirClient.request.mock.calls[0][0];
      expect(requestUrl).toContain('date=ge2024-12-15');
      expect(requestUrl).toContain('date=le2024-12-21');
    });

    it('should handle empty bundle response', async () => {
      mockFhirClient.request.mockResolvedValue({});

      const observations = await getObservations(
        mockFhirClient,
        'patient-001',
        {}
      );

      expect(Array.isArray(observations)).toBe(true);
      expect(observations.length).toBe(0);
    });

    it('should handle bundle without entry', async () => {
      mockFhirClient.request.mockResolvedValue({ entry: null });

      const observations = await getObservations(
        mockFhirClient,
        'patient-001',
        {}
      );

      expect(Array.isArray(observations)).toBe(true);
      expect(observations.length).toBe(0);
    });

    it('should handle query errors', async () => {
      mockFhirClient.request.mockRejectedValue(new Error('FHIR query failed'));

      await expect(
        getObservations(mockFhirClient, 'patient-001', {})
      ).rejects.toThrow('無法取得觀察資料');
    });
  });

  describe('getPainObservations', () => {
    const samplePainObservationBundle = {
      resourceType: 'Bundle',
      type: 'searchset',
      entry: [
        {
          resource: {
            resourceType: 'Observation',
            id: 'pain-001',
            status: 'final',
            subject: { reference: 'Patient/patient-001' },
            code: {
              coding: [
                {
                  system: 'http://loinc.org',
                  code: '72514-3',
                  display: 'Pain severity',
                },
              ],
            },
            valueQuantity: {
              value: 6,
            },
            effectiveDateTime: '2024-12-15T14:30:00+08:00',
          },
        },
      ],
    };

    it('should query pain observations with correct LOINC code', async () => {
      mockFhirClient.request.mockResolvedValue(samplePainObservationBundle);

      const startDate = new Date('2024-12-15');
      const endDate = new Date('2024-12-21');

      await getPainObservations(
        mockFhirClient,
        'patient-001',
        startDate,
        endDate
      );

      const requestUrl = mockFhirClient.request.mock.calls[0][0];
      expect(requestUrl).toContain('code=72514-3');
    });

    it('should return array of pain observations', async () => {
      mockFhirClient.request.mockResolvedValue(samplePainObservationBundle);

      const observations = await getPainObservations(
        mockFhirClient,
        'patient-001',
        new Date('2024-12-15'),
        new Date('2024-12-21')
      );

      expect(Array.isArray(observations)).toBe(true);
      expect(observations.length).toBe(1);
      expect(observations[0].code.coding[0].code).toBe('72514-3');
    });
  });

  describe('getMoodObservations', () => {
    const sampleMoodObservationBundle = {
      entry: [
        {
          resource: {
            resourceType: 'Observation',
            id: 'mood-001',
            code: {
              coding: [
                {
                  system: 'http://loinc.org',
                  code: '76513-1',
                  display: 'Mood',
                },
              ],
            },
            valueCodeableConcept: {
              coding: [
                {
                  code: '225746001',
                  display: 'Calm',
                },
              ],
            },
            effectiveDateTime: '2024-12-15T10:00:00+08:00',
          },
        },
      ],
    };

    it('should query mood observations by code', async () => {
      mockFhirClient.request
        .mockResolvedValueOnce(sampleMoodObservationBundle) // Code query
        .mockResolvedValueOnce({ entry: [] }); // Category query

      const startDate = new Date('2024-12-15');
      const endDate = new Date('2024-12-21');

      await getMoodObservations(
        mockFhirClient,
        'patient-001',
        startDate,
        endDate
      );

      expect(mockFhirClient.request).toHaveBeenCalled();
      const codeQueryUrl = mockFhirClient.request.mock.calls[0][0];
      expect(codeQueryUrl).toContain('code=76513-1');
    });

    it('should query mood observations by category', async () => {
      mockFhirClient.request
        .mockResolvedValueOnce({ entry: [] }) // Code query
        .mockResolvedValueOnce(sampleMoodObservationBundle); // Category query

      const startDate = new Date('2024-12-15');
      const endDate = new Date('2024-12-21');

      await getMoodObservations(
        mockFhirClient,
        'patient-001',
        startDate,
        endDate
      );

      const categoryQueryUrl = mockFhirClient.request.mock.calls[1][0];
      expect(categoryQueryUrl).toContain('category=survey');
    });

    it('should deduplicate observations from both queries', async () => {
      const duplicateBundle = {
        entry: [
          {
            resource: {
              ...sampleMoodObservationBundle.entry[0].resource,
              id: 'mood-001',
            },
          },
        ],
      };

      mockFhirClient.request
        .mockResolvedValueOnce(duplicateBundle)
        .mockResolvedValueOnce(duplicateBundle);

      const observations = await getMoodObservations(
        mockFhirClient,
        'patient-001',
        new Date('2024-12-15'),
        new Date('2024-12-21')
      );

      // Should deduplicate by ID
      const uniqueIds = new Set(observations.map(obs => obs.id));
      expect(observations.length).toBe(uniqueIds.size);
    });

    it('should handle query errors gracefully', async () => {
      mockFhirClient.request
        .mockRejectedValueOnce(new Error('Code query failed'))
        .mockResolvedValueOnce({ entry: [] });

      const observations = await getMoodObservations(
        mockFhirClient,
        'patient-001',
        new Date('2024-12-15'),
        new Date('2024-12-21')
      );

      // Should return empty array instead of throwing
      expect(Array.isArray(observations)).toBe(true);
    });
  });
});

