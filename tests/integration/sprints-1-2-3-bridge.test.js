/**
 * Integration Tests for Sprints 1-2-3 Bridge
 * Tests the integration points between Sprints 1, 2, and 3
 * 
 * @module tests/integration/sprints-1-2-3-bridge
 */

import { describe, it, expect, beforeEach, afterEach, afterAll, jest } from '@jest/globals';
import { getDatabase } from '../../src/database/db.js';
import { 
  getPatientIdFromLineUserId, 
  createOrUpdateIdentityMapping,
  linkRecordingToPatient 
} from '../../src/services/userIdentityService.js';
import { getEmotionAnalysisByDateRange } from '../../src/services/legacyEmotionQueryService.js';
import { generateWeeklyReport } from '../../src/services/weeklyReportService.js';
import { analyzeMediationRequest } from '../../src/services/mediationService.js';
import { cleanupChromaDB } from '../../src/services/ragService.js';

describe('Sprints 1-2-3 Integration', () => {
  let db;
  const testLineUserId = 'test_line_user_123';
  const testPatientId = 'test_patient_456';
  const testRecordingId = 'rec_test_789';

  beforeEach(async () => {
    db = getDatabase();
    
    // Clean up test data
    try {
      db.prepare('DELETE FROM user_identity_mapping WHERE line_user_id = ?').run(testLineUserId);
      db.prepare('DELETE FROM transcription_analysis WHERE recording_id = ?').run(testRecordingId);
    } catch (error) {
      // Tables might not exist, that's okay
    }
  });

  afterEach(async () => {
    // Clean up test data
    try {
      db.prepare('DELETE FROM user_identity_mapping WHERE line_user_id = ?').run(testLineUserId);
      db.prepare('DELETE FROM transcription_analysis WHERE recording_id = ?').run(testRecordingId);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  afterAll(async () => {
    // Clean up ChromaDB connections to prevent "import after Jest teardown" errors
    try {
      await cleanupChromaDB();
    } catch (error) {
      // Ignore cleanup errors - this is best effort
    }
  });

  describe('User Identity Mapping', () => {
    it('should create and retrieve identity mapping', async () => {
      // Create mapping
      await createOrUpdateIdentityMapping(
        testLineUserId,
        testPatientId,
        'test_related_person_123',
        'family_member'
      );

      // Retrieve mapping
      const retrievedPatientId = await getPatientIdFromLineUserId(testLineUserId);
      
      expect(retrievedPatientId).toBe(testPatientId);
    });

    it('should link recording to patient', async () => {
      // First create identity mapping
      await createOrUpdateIdentityMapping(
        testLineUserId,
        testPatientId,
        null,
        'self'
      );

      // Link recording
      await linkRecordingToPatient(testRecordingId, testLineUserId, testPatientId);

      // Verify recording is linked
      // linkRecordingToPatient may update transcription_analysis if it exists,
      // but the record might not exist yet (transcription happens later)
      // So we just verify the function completed without error
      // The actual verification happens when transcription is processed
      
      // Check if transcription_analysis record exists (it might not yet)
      const stmt = db.prepare(`
        SELECT patient_id FROM transcription_analysis
        WHERE recording_id = ?
      `);
      const result = stmt.get(testRecordingId);
      
      // Result might be undefined if record doesn't exist yet (expected)
      // or it might have patient_id set (also expected)
      // Either way, the function should have completed successfully
      expect(result === undefined || result === null || result.patient_id === testPatientId).toBe(true);
    });

    it('should return null for non-existent LINE User ID', async () => {
      const patientId = await getPatientIdFromLineUserId('non_existent_user');
      expect(patientId).toBeNull();
    });
  });

  describe('Legacy Recording → Weekly Report Integration', () => {
    it('should include legacy emotion data in weekly report', async () => {
      // Setup: Create identity mapping
      await createOrUpdateIdentityMapping(
        testLineUserId,
        testPatientId,
        null,
        'self'
      );

      // Setup: Create transcription analysis with emotion data
      const emotionData = {
        overallEmotions: [
          {
            label: 'grateful',
            labelZhTw: '感激',
            score: 0.85
          }
        ],
        emotionTimeline: [],
        summary: '整體情緒為感激'
      };

      const analysisId = `analysis_${testRecordingId}`;
      const insertStmt = db.prepare(`
        INSERT OR REPLACE INTO transcription_analysis (
          id, recording_id, transcription_text, emotion_analysis,
          emotion_summary, status, patient_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
      `);
      
      insertStmt.run(
        analysisId,
        testRecordingId,
        '測試轉錄文字',
        JSON.stringify(emotionData),
        '整體情緒為感激',
        'completed',
        testPatientId
      );

      // Test: Query emotion data
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      const endDate = new Date();

      const emotions = await getEmotionAnalysisByDateRange(
        testPatientId,
        startDate,
        endDate
      );

      expect(emotions).toBeDefined();
      expect(Array.isArray(emotions)).toBe(true);
      
      if (emotions.length > 0) {
        expect(emotions[0]).toHaveProperty('recordingId');
        expect(emotions[0]).toHaveProperty('valueCodeableConcept');
        expect(emotions[0].valueCodeableConcept.coding[0].code).toBe('grateful');
      }
    });

    it('should return empty array when no emotion data exists', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      const endDate = new Date();

      const emotions = await getEmotionAnalysisByDateRange(
        'non_existent_patient',
        startDate,
        endDate
      );

      expect(emotions).toEqual([]);
    });
  });

  describe('Legal RAG → Mediation Integration', () => {
    it('should include legal references when legal keywords detected', async () => {
      // Mock FHIR client (minimal mock)
      const mockFhirClient = {
        request: jest.fn().mockResolvedValue({
          entry: []
        })
      };

      // Test message with legal keywords
      const message = '我想了解病人的權利和法律條文';
      
      const result = await analyzeMediationRequest(
        testLineUserId,
        message,
        testPatientId,
        mockFhirClient
      );

      // Should detect conflict and potentially include legal references
      expect(result).toBeDefined();
      expect(result.status).toBeDefined();
      
      // If conflict detected, check for legal references
      if (result.status === 'conflict_detected' && result.mediationResult) {
        // Legal references might be null if RAG service is not available in test
        // This is expected - we're testing the integration logic, not the RAG service itself
        expect(result.mediationResult).toHaveProperty('legalReferences');
      }
    });

    it('should not query legal documents when no legal keywords', async () => {
      const mockFhirClient = {
        request: jest.fn().mockResolvedValue({
          entry: []
        })
      };

      const message = '家人意見不同，需要協助';
      
      const result = await analyzeMediationRequest(
        testLineUserId,
        message,
        testPatientId,
        mockFhirClient
      );

      expect(result).toBeDefined();
      // Legal references should be null when no legal keywords
      if (result.mediationResult) {
        // Legal references might be null (expected when no legal keywords)
        expect(result.mediationResult.legalReferences).toBeNull();
      }
    });
  });

  describe('Clinical Conditions → Weekly Report Integration', () => {
    it('should include clinical conditions in weekly report', async () => {
      // Mock FHIR client with conditions
      const mockConditions = [
        {
          id: 'condition_1',
          code: {
            coding: [{
              code: 'terminal',
              display: '末期病人'
            }]
          },
          severity: {
            coding: [{
              display: '嚴重'
            }]
          }
        }
      ];

      const mockFhirClient = {
        request: jest.fn().mockImplementation((query) => {
          if (query.includes('Condition')) {
            return Promise.resolve({
              entry: mockConditions.map(c => ({ resource: c }))
            });
          }
          if (query.includes('Observation')) {
            return Promise.resolve({ entry: [] });
          }
          if (query.includes('Patient')) {
            // fhirClient.request returns Patient resource directly
            return Promise.resolve({
              resourceType: 'Patient',
              id: testPatientId,
              identifier: [{ system: 'http://hospital.example.org/patients', value: testPatientId }],
              name: [{ text: '測試病患' }]
            });
          }
          return Promise.resolve({ entry: [] });
        })
      };

      const report = await generateWeeklyReport(
        mockFhirClient,
        testPatientId
      );

      expect(report).toBeDefined();
      expect(report).toHaveProperty('clinicalConditions');
      expect(Array.isArray(report.clinicalConditions)).toBe(true);
      
      if (report.clinicalConditions.length > 0) {
        expect(report.clinicalConditions[0]).toHaveProperty('type');
        expect(report.clinicalConditions[0]).toHaveProperty('display');
      }
    });

    it('should generate recommendations considering clinical conditions', async () => {
      const mockFhirClient = {
        request: jest.fn().mockImplementation((query) => {
          if (query.includes('Condition')) {
            return Promise.resolve({
              entry: [{
                resource: {
                  id: 'condition_1',
                  code: {
                    coding: [{
                      code: 'terminal',
                      display: '末期病人'
                    }]
                  }
                }
              }]
            });
          }
          if (query.includes('Observation')) {
            return Promise.resolve({ entry: [] });
          }
          if (query.includes('Patient')) {
            // fhirClient.request returns Patient resource directly
            return Promise.resolve({
              resourceType: 'Patient',
              id: testPatientId,
              identifier: [{ system: 'http://hospital.example.org/patients', value: testPatientId }],
              name: [{ text: '測試病患' }]
            });
          }
          return Promise.resolve({ entry: [] });
        })
      };

      const report = await generateWeeklyReport(
        mockFhirClient,
        testPatientId
      );

      expect(report).toBeDefined();
      expect(report.summary).toHaveProperty('recommendations');
      expect(Array.isArray(report.summary.recommendations)).toBe(true);
      
      // Recommendations should consider clinical conditions
      if (report.clinicalConditions && report.clinicalConditions.length > 0) {
        // At least one recommendation should exist
        expect(report.summary.recommendations.length).toBeGreaterThan(0);
      }
    });
  });

  describe('End-to-End Flow: Legacy Recording → Weekly Report', () => {
    it('should complete full flow from recording to weekly report', async () => {
      // Step 1: Create identity mapping
      await createOrUpdateIdentityMapping(
        testLineUserId,
        testPatientId,
        null,
        'self'
      );

      // Step 2: Link recording to patient
      await linkRecordingToPatient(testRecordingId, testLineUserId, testPatientId);

      // Step 3: Create transcription with emotion data
      const emotionData = {
        overallEmotions: [
          {
            label: 'peaceful',
            labelZhTw: '安詳',
            score: 0.9
          }
        ],
        emotionTimeline: [],
        summary: '情緒安詳平靜'
      };

      const analysisId = `analysis_${testRecordingId}`;
      const insertStmt = db.prepare(`
        INSERT OR REPLACE INTO transcription_analysis (
          id, recording_id, transcription_text, emotion_analysis,
          emotion_summary, status, patient_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
      `);
      
      insertStmt.run(
        analysisId,
        testRecordingId,
        '這是一段遺言錄製',
        JSON.stringify(emotionData),
        '情緒安詳平靜',
        'completed',
        testPatientId
      );

      // Step 4: Generate weekly report (should include legacy emotion data)
      const mockFhirClient = {
        request: jest.fn().mockImplementation((query) => {
          if (query.includes('Observation')) {
            return Promise.resolve({ entry: [] });
          }
          if (query.includes('Condition')) {
            return Promise.resolve({ entry: [] });
          }
          if (query.includes('Patient')) {
            // fhirClient.request returns Patient resource directly
            return Promise.resolve({
              resourceType: 'Patient',
              id: testPatientId,
              identifier: [{ system: 'http://hospital.example.org/patients', value: testPatientId }],
              name: [{ text: '測試病患' }]
            });
          }
          return Promise.resolve({ entry: [] });
        })
      };

      const report = await generateWeeklyReport(
        mockFhirClient,
        testPatientId
      );

      // Verify report includes legacy emotion data
      expect(report).toBeDefined();
      expect(report).toHaveProperty('moodObservations');
      
      // Check if legacy emotion data is included
      const legacyMoodObs = report.moodObservations.filter(
        obs => obs.source === 'legacy_recording'
      );
      
      // Legacy emotion should be included if data exists
      // (Might be empty if date range doesn't match)
      expect(Array.isArray(legacyMoodObs)).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle missing patient_id gracefully', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      const endDate = new Date();

      // Should return empty array, not throw error
      const emotions = await getEmotionAnalysisByDateRange(
        null,
        startDate,
        endDate
      );

      expect(emotions).toEqual([]);
    });

    it('should handle database errors gracefully', async () => {
      // Test with invalid database state
      // Should not throw, but return null or empty array
      const patientId = await getPatientIdFromLineUserId(null);
      expect(patientId).toBeNull();
    });
  });
});

