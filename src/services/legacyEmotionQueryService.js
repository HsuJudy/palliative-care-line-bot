/**
 * Legacy Emotion Query Service
 * Queries emotion analysis data from legacy recordings by patient ID and date range
 * 
 * Integration Point: Sprint 2 → Sprint 3
 * - Sprint 2: Emotion analysis data stored in transcription_analysis table
 * - Sprint 3: Weekly report service queries this data to include in moodObservations
 * 
 * This service bridges the gap between legacy recording emotions and weekly reports,
 * allowing weekly reports to include emotion data from legacy recordings alongside
 * FHIR mood observations.
 * 
 * @module services/legacyEmotionQueryService
 */

import { getDatabase } from '../database/db.js';

/**
 * Get emotion analysis data from legacy recordings by patient ID and date range
 * @param {string} patientId - FHIR Patient ID
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @returns {Promise<Array>} Array of emotion data compatible with FHIR Observation format
 */
export async function getEmotionAnalysisByDateRange(patientId, startDate, endDate) {
  if (!patientId) {
    return [];
  }

  const db = getDatabase();

  try {
    // Query transcription_analysis table for completed analyses with patient_id
    const stmt = db.prepare(`
      SELECT 
        recording_id,
        emotion_analysis,
        emotion_summary,
        created_at
      FROM transcription_analysis
      WHERE patient_id = ?
        AND created_at >= ?
        AND created_at <= ?
        AND status = 'completed'
      ORDER BY created_at DESC
    `);

    const startDateStr = startDate instanceof Date ? startDate.toISOString() : startDate;
    const endDateStr = endDate instanceof Date ? endDate.toISOString() : endDate;

    const records = stmt.all(patientId, startDateStr, endDateStr);

    // Transform to FHIR Observation-compatible format
    const emotions = [];

    for (const record of records) {
      try {
        // Parse emotion_analysis JSON
        const emotionData = record.emotion_analysis 
          ? JSON.parse(record.emotion_analysis) 
          : { overallEmotions: [], emotionTimeline: [] };

        // Get primary emotion (first in overallEmotions array)
        const primaryEmotion = emotionData.overallEmotions?.[0] || {};
        const emotionLabel = primaryEmotion.label || 'unknown';
        const emotionLabelZhTw = primaryEmotion.labelZhTw || primaryEmotion.label || '未知';
        const emotionScore = primaryEmotion.score || 0;

        // Create FHIR Observation-compatible object
        const emotionObservation = {
          recordingId: record.recording_id,
          effectiveDateTime: record.created_at,
          valueCodeableConcept: {
            coding: [{
              code: emotionLabel,
              display: emotionLabelZhTw,
              system: 'http://hl7.org.tw/fhir/CodeSystem/emotion-labels'
            }],
            text: emotionLabelZhTw
          },
          valueQuantity: {
            value: emotionScore,
            unit: 'score',
            system: 'http://unitsofmeasure.org'
          },
          note: [
            {
              text: record.emotion_summary || `來自遺言錄製：${emotionLabelZhTw}`
            }
          ],
          source: 'legacy_recording',
          emotionTimeline: emotionData.emotionTimeline || [],
          keyMoments: emotionData.keyMoments || []
        };

        emotions.push(emotionObservation);
      } catch (parseError) {
        console.warn(`Error parsing emotion data for recording ${record.recording_id}:`, parseError);
        // Still include the record with basic info
        emotions.push({
          recordingId: record.recording_id,
          effectiveDateTime: record.created_at,
          valueCodeableConcept: {
            coding: [{
              code: 'unknown',
              display: '未知'
            }]
          },
          note: [{ text: record.emotion_summary || '來自遺言錄製' }],
          source: 'legacy_recording'
        });
      }
    }

    return emotions;
  } catch (error) {
    console.error('Error querying emotion analysis by date range:', error);
    // Return empty array on error (graceful degradation)
    return [];
  }
}

/**
 * Get latest emotion analysis for a patient
 * @param {string} patientId - FHIR Patient ID
 * @param {number} [limit=5] - Maximum number of results
 * @returns {Promise<Array>} Array of latest emotion data
 */
export async function getLatestEmotionAnalysis(patientId, limit = 5) {
  if (!patientId) {
    return [];
  }

  const db = getDatabase();

  try {
    const stmt = db.prepare(`
      SELECT 
        recording_id,
        emotion_analysis,
        emotion_summary,
        created_at
      FROM transcription_analysis
      WHERE patient_id = ?
        AND status = 'completed'
      ORDER BY created_at DESC
      LIMIT ?
    `);

    const records = stmt.all(patientId, limit);

    // Transform to same format as getEmotionAnalysisByDateRange
    const emotions = [];

    for (const record of records) {
      try {
        const emotionData = record.emotion_analysis 
          ? JSON.parse(record.emotion_analysis) 
          : { overallEmotions: [] };

        const primaryEmotion = emotionData.overallEmotions?.[0] || {};
        const emotionLabel = primaryEmotion.label || 'unknown';
        const emotionLabelZhTw = primaryEmotion.labelZhTw || primaryEmotion.label || '未知';

        emotions.push({
          recordingId: record.recording_id,
          effectiveDateTime: record.created_at,
          valueCodeableConcept: {
            coding: [{
              code: emotionLabel,
              display: emotionLabelZhTw
            }]
          },
          note: [{ text: record.emotion_summary || `來自遺言錄製：${emotionLabelZhTw}` }],
          source: 'legacy_recording'
        });
      } catch (parseError) {
        console.warn(`Error parsing emotion data for recording ${record.recording_id}:`, parseError);
      }
    }

    return emotions;
  } catch (error) {
    console.error('Error querying latest emotion analysis:', error);
    return [];
  }
}

