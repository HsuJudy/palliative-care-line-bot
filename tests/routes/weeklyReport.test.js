/**
 * Weekly Report API Routes Unit Tests
 * Tests for weekly report API endpoints
 * @module tests/routes/weeklyReport.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock weekly report service
const mockGenerateWeeklyReport = jest.fn();
const mockGetFamilyMembers = jest.fn();

await jest.unstable_mockModule(resolve(rootDir, 'src/services/weeklyReportService.js'), () => ({
  __esModule: true,
  generateWeeklyReport: mockGenerateWeeklyReport,
  getFamilyMembers: mockGetFamilyMembers,
}));

// Mock FHIR service
const mockInitializeFhirClient = jest.fn();

await jest.unstable_mockModule(resolve(rootDir, 'src/services/fhirService.js'), () => ({
  __esModule: true,
  initializeFhirClient: mockInitializeFhirClient,
}));

// Mock flex messages
const mockCreateWeeklyReportMessage = jest.fn();

await jest.unstable_mockModule(resolve(rootDir, 'src/utils/flexMessages.js'), () => ({
  __esModule: true,
  createWeeklyReportMessage: mockCreateWeeklyReportMessage,
}));

// Mock LINE service
const mockGetLineClient = jest.fn();

await jest.unstable_mockModule(resolve(rootDir, 'src/services/lineService.js'), () => ({
  __esModule: true,
  getClient: mockGetLineClient,
}));

describe('Weekly Report API Routes', () => {
  let app;
  let weeklyReportRouter;
  let errorHandler;

  beforeAll(async () => {
    // Import route and error handler after mocks are set up
    // Use dynamic import to avoid Jest module resolution issues
    const routerModule = await import('../../src/routes/weeklyReport.js');
    const errorHandlerModule = await import('../../src/middleware/errorHandler.js');
    weeklyReportRouter = routerModule.default;
    errorHandler = errorHandlerModule.errorHandler;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    
    app = express();
    app.use(express.json());
    app.use('/api/weekly-report', weeklyReportRouter);
    app.use(errorHandler);

    // Set environment variables
    process.env.FHIR_SERVER_URL = 'https://fhir.example.com';
    process.env.FHIR_CLIENT_ID = 'test-client-id';
    process.env.APP_URL = 'http://localhost:3000';

    jest.clearAllMocks();
  });

  describe('GET /api/weekly-report/:patientId', () => {
    const sampleReport = {
      patientId: 'patient-001',
      patientName: '王小明',
      weekStartDate: '2024-12-15',
      weekEndDate: '2024-12-21',
      painObservations: [],
      moodObservations: [],
      summary: {
        avgPain: 5.0,
        maxPain: 6,
        minPain: 4,
        painTrend: 'stable',
        moodSummary: '穩定',
        recommendations: [],
      },
    };

    const sampleFlexMessage = {
      type: 'flex',
      altText: '週報',
      contents: {
        type: 'carousel',
        contents: [],
      },
    };

    it('should return weekly report with Flex Message', async () => {
      const mockFhirClient = {};
      mockInitializeFhirClient.mockResolvedValue(mockFhirClient);
      mockGenerateWeeklyReport.mockResolvedValue(sampleReport);
      mockCreateWeeklyReportMessage.mockReturnValue(sampleFlexMessage);

      const response = await request(app)
        .get('/api/weekly-report/patient-001')
        .expect(200);

      expect(response.body).toHaveProperty('report');
      expect(response.body).toHaveProperty('flexMessage');
      expect(response.body.report.patientId).toBe('patient-001');
      expect(mockGenerateWeeklyReport).toHaveBeenCalled();
    });

    it('should accept optional weekStartDate query parameter', async () => {
      const mockFhirClient = {};
      mockInitializeFhirClient.mockResolvedValue(mockFhirClient);
      mockGenerateWeeklyReport.mockResolvedValue(sampleReport);
      mockCreateWeeklyReportMessage.mockReturnValue(sampleFlexMessage);

      await request(app)
        .get('/api/weekly-report/patient-001?weekStartDate=2024-12-15')
        .expect(200);

      expect(mockGenerateWeeklyReport).toHaveBeenCalledWith(
        mockFhirClient,
        'patient-001',
        '2024-12-15'
      );
    });

    it('should return 500 when FHIR configuration missing', async () => {
      delete process.env.FHIR_SERVER_URL;

      const response = await request(app)
        .get('/api/weekly-report/patient-001')
        .expect(500);

      expect(response.body.error).toBe('FHIR server configuration missing');
    });
  });

  describe('POST /api/weekly-report/generate', () => {
    const sampleReport = {
      patientId: 'patient-001',
      patientName: '王小明',
      weekStartDate: '2024-12-15',
      weekEndDate: '2024-12-21',
      painObservations: [],
      moodObservations: [],
      summary: {
        avgPain: 5.0,
        maxPain: 6,
        minPain: 4,
        painTrend: 'stable',
        moodSummary: '穩定',
        recommendations: [],
      },
    };

    it('should generate weekly report', async () => {
      const mockFhirClient = {};
      mockInitializeFhirClient.mockResolvedValue(mockFhirClient);
      mockGenerateWeeklyReport.mockResolvedValue(sampleReport);

      const response = await request(app)
        .post('/api/weekly-report/generate')
        .send({ patientId: 'patient-001' })
        .expect(200);

      expect(response.body).toHaveProperty('status', 'success');
      expect(response.body).toHaveProperty('reportId');
      expect(response.body).toHaveProperty('report');
      expect(mockGenerateWeeklyReport).toHaveBeenCalled();
    });

    it('should accept optional weekStartDate', async () => {
      const mockFhirClient = {};
      mockInitializeFhirClient.mockResolvedValue(mockFhirClient);
      mockGenerateWeeklyReport.mockResolvedValue(sampleReport);

      await request(app)
        .post('/api/weekly-report/generate')
        .send({
          patientId: 'patient-001',
          weekStartDate: '2024-12-15',
        })
        .expect(200);

      expect(mockGenerateWeeklyReport).toHaveBeenCalledWith(
        mockFhirClient,
        'patient-001',
        '2024-12-15'
      );
    });

    it('should return 400 when patientId is missing', async () => {
      const response = await request(app)
        .post('/api/weekly-report/generate')
        .send({})
        .expect(400);

      expect(response.body.error).toBe('Missing required parameter');
    });
  });

  describe('POST /api/weekly-report/send', () => {
    const sampleReport = {
      patientId: 'patient-001',
      patientName: '王小明',
      weekStartDate: '2024-12-15',
      weekEndDate: '2024-12-21',
      painObservations: [],
      moodObservations: [],
      summary: {
        avgPain: 5.0,
        maxPain: 6,
        minPain: 4,
        painTrend: 'stable',
        moodSummary: '穩定',
        recommendations: [],
      },
    };

    const sampleFamilyMembers = [
      {
        relatedPersonId: 'rp-001',
        lineUserId: 'U1234567890abcdef',
        relationship: 'mother',
        name: '王媽媽',
      },
    ];

    const sampleFlexMessage = {
      type: 'flex',
      altText: '週報',
      contents: {
        type: 'carousel',
        contents: [],
      },
    };

    it('should send report to family members', async () => {
      const mockFhirClient = {};
      const mockLineClient = {
        pushMessage: jest.fn().mockResolvedValue({}),
      };

      mockInitializeFhirClient.mockResolvedValue(mockFhirClient);
      mockGenerateWeeklyReport.mockResolvedValue(sampleReport);
      mockGetFamilyMembers.mockResolvedValue(sampleFamilyMembers);
      mockCreateWeeklyReportMessage.mockReturnValue(sampleFlexMessage);
      mockGetLineClient.mockResolvedValue(mockLineClient);

      const response = await request(app)
        .post('/api/weekly-report/send')
        .send({ patientId: 'patient-001' })
        .expect(200);

      expect(response.body).toHaveProperty('status', 'success');
      expect(response.body).toHaveProperty('sentTo');
      expect(Array.isArray(response.body.sentTo)).toBe(true);
      expect(mockLineClient.pushMessage).toHaveBeenCalled();
    });

    it('should return success when no family members found', async () => {
      const mockFhirClient = {};
      mockInitializeFhirClient.mockResolvedValue(mockFhirClient);
      mockGenerateWeeklyReport.mockResolvedValue(sampleReport);
      mockGetFamilyMembers.mockResolvedValue([]);

      const response = await request(app)
        .post('/api/weekly-report/send')
        .send({ patientId: 'patient-001' })
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.sentTo.length).toBe(0);
    });

    it('should handle LINE send failures', async () => {
      const mockFhirClient = {};
      const mockLineClient = {
        pushMessage: jest.fn().mockRejectedValue(new Error('LINE API error')),
      };

      mockInitializeFhirClient.mockResolvedValue(mockFhirClient);
      mockGenerateWeeklyReport.mockResolvedValue(sampleReport);
      mockGetFamilyMembers.mockResolvedValue(sampleFamilyMembers);
      mockCreateWeeklyReportMessage.mockReturnValue(sampleFlexMessage);
      mockGetLineClient.mockResolvedValue(mockLineClient);

      const response = await request(app)
        .post('/api/weekly-report/send')
        .send({ patientId: 'patient-001' })
        .expect(200);

      expect(response.body.failed.length).toBeGreaterThan(0);
    });

    it('should return 400 when patientId is missing', async () => {
      const response = await request(app)
        .post('/api/weekly-report/send')
        .send({})
        .expect(400);

      expect(response.body.error).toBe('Missing required parameter');
    });
  });
});

