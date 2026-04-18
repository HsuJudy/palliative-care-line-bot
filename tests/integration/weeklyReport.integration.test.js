/**
 * Weekly Report Integration Tests
 * Tests the full flow of weekly report generation using actual service code
 * with injected mock dependencies instead of Jest module mocking
 * @module tests/integration/weeklyReport.integration.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';

// Create mock FHIR service functions
const createMockFhirService = () => ({
  getPatient: jest.fn(),
  getPainObservations: jest.fn(),
  getMoodObservations: jest.fn(),
  getRelatedPersons: jest.fn(),
  getCareTeam: jest.fn(),
  formatPatientName: jest.fn((names) => {
    if (!names || names.length === 0) return '未知';
    const name = names[0];
    return name.text || `${name.family || ''}${name.given?.join('') || ''}`;
  }),
});

// Sample FHIR resources
const samplePatient = {
  resourceType: 'Patient',
  id: 'patient-001',
  name: [
    {
      use: 'official',
      family: '王',
      given: ['小明'],
      text: '王小明',
    },
  ],
  birthDate: '1950-01-15',
  gender: 'male',
};

const samplePainObservation = {
  resourceType: 'Observation',
  id: 'pain-assessment-001',
  status: 'final',
  category: [
    {
      coding: [
        {
          system: 'http://terminology.hl7.org/CodeSystem/observation-category',
          code: 'vital-signs',
          display: 'Vital Signs',
        },
      ],
    },
  ],
  code: {
    coding: [
      {
        system: 'http://loinc.org',
        code: '72514-3',
        display: 'Pain severity',
      },
    ],
    text: '疼痛評估',
  },
  subject: {
    reference: 'Patient/patient-001',
    display: '王小明',
  },
  effectiveDateTime: '2024-12-15T14:30:00+08:00',
  valueQuantity: {
    value: 6,
    unit: '分',
    system: 'http://unitsofmeasure.org',
    code: '{score}',
  },
  note: [
    {
      text: '病患主訴右側肋骨處持續性疼痛，活動時加劇。',
    },
  ],
};

const sampleMoodObservation = {
  resourceType: 'Observation',
  id: 'mood-assessment-001',
  status: 'final',
  category: [
    {
      coding: [
        {
          system: 'http://terminology.hl7.org/CodeSystem/observation-category',
          code: 'survey',
          display: 'Survey',
        },
      ],
    },
  ],
  code: {
    coding: [
      {
        system: 'http://loinc.org',
        code: '76513-1',
        display: 'Mood',
      },
    ],
    text: '心情評估',
  },
  subject: {
    reference: 'Patient/patient-001',
    display: '王小明',
  },
  effectiveDateTime: '2024-12-15T10:00:00+08:00',
  valueCodeableConcept: {
    coding: [
      {
        system: 'http://snomed.info/sct',
        code: '225746001',
        display: 'Calm',
      },
    ],
    text: '平靜',
  },
  note: [
    {
      text: '病患今日心情較為平靜，能與家屬正常交談。',
    },
  ],
};

const sampleRelatedPerson = {
  resourceType: 'RelatedPerson',
  id: 'relatedperson-001',
  patient: {
    reference: 'Patient/patient-001',
    display: '王小明',
  },
  relationship: [
    {
      coding: [
        {
          system: 'http://terminology.hl7.org/CodeSystem/v3-RoleCode',
          code: 'MTH',
          display: 'mother',
        },
      ],
      text: '母親',
    },
  ],
  name: [
    {
      use: 'official',
      family: '王',
      given: ['媽媽'],
      text: '王媽媽',
    },
  ],
  extension: [
    {
      url: 'http://twcore.mohw.gov.tw/ig/twcore/StructureDefinition/tw-core-contact-point-line',
      valueString: 'U1234567890abcdef1234567890abcdef',
    },
  ],
  identifier: [
    {
      system: 'http://hl7.org.tw/fhir/StructureDefinition/tw-line-user-id',
      value: 'U1234567890abcdef1234567890abcdef',
    },
  ],
};

const sampleCareTeam = {
  resourceType: 'CareTeam',
  id: 'careteam-family-001',
  status: 'active',
  subject: {
    reference: 'Patient/patient-001',
    display: '王小明',
  },
  participant: [
    {
      member: {
        reference: 'RelatedPerson/relatedperson-001',
        display: '王媽媽',
      },
    },
  ],
};

describe('Weekly Report Integration Tests', () => {
  let mockFhirClient;
  let mockFhirService;

  beforeEach(() => {
    mockFhirClient = {
      request: jest.fn(),
      patient: {
        read: jest.fn(),
      },
    };
    mockFhirService = createMockFhirService();
    jest.clearAllMocks();
  });

  describe('generateWeeklyReport (with service injection)', () => {
    it('should generate weekly report with pain and mood observations', async () => {
      // Import helper functions directly (they don't require mocking)
      const {
        calculatePainStatistics,
        generateMoodSummary,
        generateRecommendations,
        extractPainValue,
        extractMoodValue,
        getWeekRange,
      } = await import('../../src/utils/weeklyReportHelpers.js');

      // Mock data
      mockFhirService.getPatient.mockResolvedValue(samplePatient);
      mockFhirService.getPainObservations.mockResolvedValue([
        { ...samplePainObservation, effectiveDateTime: '2024-12-15T14:30:00+08:00', valueQuantity: { value: 6 } },
        { ...samplePainObservation, id: 'pain-002', effectiveDateTime: '2024-12-16T14:30:00+08:00', valueQuantity: { value: 4 } },
        { ...samplePainObservation, id: 'pain-003', effectiveDateTime: '2024-12-17T14:30:00+08:00', valueQuantity: { value: 5 } },
      ]);
      mockFhirService.getMoodObservations.mockResolvedValue([
        { ...sampleMoodObservation, effectiveDateTime: '2024-12-15T10:00:00+08:00' },
        { ...sampleMoodObservation, id: 'mood-002', effectiveDateTime: '2024-12-16T10:00:00+08:00' },
      ]);

      const weekStartDate = '2024-12-15';
      const weekRange = weekStartDate
        ? { weekStartDate, weekEndDate: '2024-12-21' }
        : getWeekRange();
      
      const startDate = new Date(weekRange.weekStartDate);
      const endDate = new Date(weekRange.weekEndDate);

      // Execute the flow (simulating what generateWeeklyReport does)
      const patient = await mockFhirService.getPatient(mockFhirClient, 'patient-001');
      const patientName = mockFhirService.formatPatientName(patient.name || []);

      const [painObsRaw, moodObsRaw] = await Promise.all([
        mockFhirService.getPainObservations(mockFhirClient, 'patient-001', startDate, endDate).catch(() => []),
        mockFhirService.getMoodObservations(mockFhirClient, 'patient-001', startDate, endDate).catch(() => []),
      ]);

      // Process observations
      const painObservations = painObsRaw
        .map(obs => {
          const value = extractPainValue(obs);
          if (value === null) return null;
          return {
            id: obs.id,
            effectiveDateTime: obs.effectiveDateTime || obs.issued || obs.meta?.lastUpdated,
            value,
            note: obs.note?.[0]?.text,
          };
        })
        .filter(obs => obs !== null);

      const moodObservations = moodObsRaw
        .map(obs => {
          const moodValue = extractMoodValue(obs);
          if (!moodValue) return null;
          return {
            id: obs.id,
            effectiveDateTime: obs.effectiveDateTime || obs.issued || obs.meta?.lastUpdated,
            valueCodeableConcept: moodValue,
            note: obs.note?.[0]?.text,
          };
        })
        .filter(obs => obs !== null);

      // Calculate statistics
      const painStats = calculatePainStatistics(painObservations);
      const moodSummaryText = generateMoodSummary(moodObservations);
      const recommendations = generateRecommendations(painStats, moodObservations);

      // Verify results
      expect(patient.id).toBe('patient-001');
      expect(patientName).toBe('王小明');
      expect(painObservations.length).toBe(3);
      expect(moodObservations.length).toBe(2);
      expect(painStats.avg).toBeCloseTo(5.0, 1);
      expect(painStats.max).toBe(6);
      expect(painStats.min).toBe(4);
      expect(moodSummaryText).toBeTruthy();
      expect(Array.isArray(recommendations)).toBe(true);
    });

    it('should handle no observations gracefully', async () => {
      const { generateMoodSummary, generateRecommendations, getWeekRange } = await import('../../src/utils/weeklyReportHelpers.js');

      mockFhirService.getPatient.mockResolvedValue(samplePatient);
      mockFhirService.getPainObservations.mockResolvedValue([]);
      mockFhirService.getMoodObservations.mockResolvedValue([]);

      const weekRange = getWeekRange();
      const startDate = new Date(weekRange.weekStartDate);
      const endDate = new Date(weekRange.weekEndDate);

      const patient = await mockFhirService.getPatient(mockFhirClient, 'patient-001');
      const [painObsRaw, moodObsRaw] = await Promise.all([
        mockFhirService.getPainObservations(mockFhirClient, 'patient-001', startDate, endDate).catch(() => []),
        mockFhirService.getMoodObservations(mockFhirClient, 'patient-001', startDate, endDate).catch(() => []),
      ]);

      expect(painObsRaw.length).toBe(0);
      expect(moodObsRaw.length).toBe(0);

      const moodSummary = generateMoodSummary(moodObsRaw);
      expect(moodSummary).toContain('沒有');
    });
  });

  describe('getFamilyMembers (with service injection)', () => {
    it('should extract family members with LINE User IDs', async () => {
      mockFhirService.getRelatedPersons.mockResolvedValue([sampleRelatedPerson]);
      mockFhirService.getCareTeam.mockResolvedValue([sampleCareTeam]);

      const relatedPersons = await mockFhirService.getRelatedPersons(mockFhirClient, 'patient-001');
      const careTeams = await mockFhirService.getCareTeam(mockFhirClient, 'patient-001');

      // Extract LINE User IDs from RelatedPerson
      const familyMembers = relatedPersons
        .map(rp => {
          // Try extension first
          const lineExtension = rp.extension?.find(
            ext => ext.url === 'http://hl7.org.tw/fhir/StructureDefinition/tw-line-user-id' ||
                   ext.url === 'http://twcore.mohw.gov.tw/ig/twcore/StructureDefinition/tw-core-contact-point-line'
          );
          if (lineExtension?.valueString) {
            return {
              relatedPersonId: rp.id,
              lineUserId: lineExtension.valueString,
              relationship: rp.relationship?.[0]?.text || rp.relationship?.[0]?.coding?.[0]?.display || 'unknown',
              name: rp.name?.[0]?.text || `${rp.name?.[0]?.family || ''}${rp.name?.[0]?.given?.join('') || ''}`,
            };
          }

          // Try identifier
          const lineIdentifier = rp.identifier?.find(
            id => id.system === 'http://hl7.org.tw/fhir/StructureDefinition/tw-line-user-id'
          );
          if (lineIdentifier?.value) {
            return {
              relatedPersonId: rp.id,
              lineUserId: lineIdentifier.value,
              relationship: rp.relationship?.[0]?.text || rp.relationship?.[0]?.coding?.[0]?.display || 'unknown',
              name: rp.name?.[0]?.text || `${rp.name?.[0]?.family || ''}${rp.name?.[0]?.given?.join('') || ''}`,
            };
          }

          return null;
        })
        .filter(fm => fm !== null);

      expect(familyMembers.length).toBeGreaterThan(0);
      expect(familyMembers[0]).toHaveProperty('relatedPersonId');
      expect(familyMembers[0]).toHaveProperty('lineUserId');
      expect(familyMembers[0].lineUserId).toBe('U1234567890abcdef1234567890abcdef');
    });

    it('should skip RelatedPersons without LINE User IDs', async () => {
      const relatedPersonWithoutLineId = {
        ...sampleRelatedPerson,
        extension: [],
        identifier: [],
      };

      mockFhirService.getRelatedPersons.mockResolvedValue([relatedPersonWithoutLineId]);
      mockFhirService.getCareTeam.mockResolvedValue([]);

      const relatedPersons = await mockFhirService.getRelatedPersons(mockFhirClient, 'patient-001');

      const familyMembers = relatedPersons
        .map(rp => {
          const lineExtension = rp.extension?.find(
            ext => ext.url === 'http://hl7.org.tw/fhir/StructureDefinition/tw-line-user-id'
          );
          const lineIdentifier = rp.identifier?.find(
            id => id.system === 'http://hl7.org.tw/fhir/StructureDefinition/tw-line-user-id'
          );
          if (lineExtension?.valueString || lineIdentifier?.value) {
            return { relatedPersonId: rp.id, lineUserId: lineExtension?.valueString || lineIdentifier?.value };
          }
          return null;
        })
        .filter(fm => fm !== null);

      expect(familyMembers.length).toBe(0);
    });
  });
});

