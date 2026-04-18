/**
 * Weekly Report Service
 * Handles generation of weekly reports for patient mood and pain
 * 
 * Integration Points:
 * - Sprint 1 → Sprint 3: Includes clinical conditions from FHIR Condition resources
 * - Sprint 2 → Sprint 3: Includes legacy emotion data from transcription_analysis
 * - Sprint 3 Internal: Integrates with mediation service for conflict detection
 * 
 * @module services/weeklyReportService
 */

import {
  getPainObservations,
  getMoodObservations,
  getRelatedPersons,
  getCareTeam,
  getPatient,
  formatPatientName,
  getConditions,
} from './fhirService.js';
import { TW_CORE_EXTENSIONS, TW_CORE_IDENTIFIER_SYSTEMS } from '../utils/twCoreIgConstants.js';
import {
  calculatePainStatistics,
  generateMoodSummary,
  generateRecommendations,
  extractPainValue,
  extractMoodValue,
  getWeekRange,
} from '../utils/weeklyReportHelpers.js';
import { getEmotionAnalysisByDateRange } from './legacyEmotionQueryService.js';
import { getAllConditions } from '../models/clinicalCondition.js';

/**
 * Generate weekly report for a patient
 * @param {Object} fhirClient - Initialized FHIR client
 * @param {string} patientId - Patient ID
 * @param {string} [weekStartDate] - Week start date (ISO 8601 format, optional, defaults to current week)
 * @returns {Promise<Object>} Weekly report object
 */
export async function generateWeeklyReport(fhirClient, patientId, weekStartDate = null) {
  try {
    // Get week range
    const weekRange = weekStartDate 
      ? { weekStartDate, weekEndDate: new Date(new Date(weekStartDate).getTime() + 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] }
      : getWeekRange();
    
    const startDate = new Date(weekRange.weekStartDate);
    const endDate = new Date(weekRange.weekEndDate);
    
    // Fetch patient information
    const patient = await getPatient(fhirClient, patientId);
    const patientName = formatPatientName(patient.name || []);
    
    // Fetch observations and legacy emotion data
    const [painObsRaw, moodObsRaw, legacyEmotions, fhirConditions] = await Promise.all([
      getPainObservations(fhirClient, patientId, startDate, endDate).catch(() => []),
      getMoodObservations(fhirClient, patientId, startDate, endDate).catch(() => []),
      getEmotionAnalysisByDateRange(patientId, startDate, endDate).catch(() => []),
      getConditions(fhirClient, patientId, 10).catch(() => []),
    ]);
    
    // Process pain observations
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
    
    // Process mood observations
    let moodObservations = moodObsRaw
      .map(obs => {
        const moodValue = extractMoodValue(obs);
        if (!moodValue) return null;
        
        return {
          id: obs.id,
          effectiveDateTime: obs.effectiveDateTime || obs.issued || obs.meta?.lastUpdated,
          valueCodeableConcept: moodValue,
          note: obs.note?.[0]?.text,
          source: 'fhir',
        };
      })
      .filter(obs => obs !== null);

    // Integrate legacy emotion data into mood observations
    if (legacyEmotions && legacyEmotions.length > 0) {
      const legacyMoodObs = legacyEmotions.map(emotion => ({
        id: `legacy-${emotion.recordingId}`,
        effectiveDateTime: emotion.effectiveDateTime,
        valueCodeableConcept: emotion.valueCodeableConcept,
        note: emotion.note?.[0]?.text || emotion.note || `來自遺言錄製：${emotion.valueCodeableConcept?.coding?.[0]?.display || ''}`,
        source: 'legacy_recording',
        emotionTimeline: emotion.emotionTimeline,
        keyMoments: emotion.keyMoments,
      }));
      
      // Combine FHIR and legacy mood observations, sort by date
      moodObservations = [...moodObservations, ...legacyMoodObs].sort((a, b) => {
        const dateA = new Date(a.effectiveDateTime || 0);
        const dateB = new Date(b.effectiveDateTime || 0);
        return dateB - dateA; // Most recent first
      });
    }
    
    // Process clinical conditions
    const conditionKnowledgeBase = getAllConditions();
    const clinicalConditions = fhirConditions.map(fhirCondition => {
      // Extract condition code and display
      const conditionCode = fhirCondition.code?.coding?.[0]?.code || '';
      const conditionDisplay = fhirCondition.code?.coding?.[0]?.display || 
                               fhirCondition.code?.text || 
                               '未知診斷';
      
      // Match with knowledge base
      const matchedCondition = conditionKnowledgeBase.find(kb => 
        conditionDisplay.includes(kb.displayName) || 
        conditionCode.includes(kb.id) ||
        kb.displayName.includes(conditionDisplay)
      );
      
      return {
        type: matchedCondition?.id || 'other',
        display: conditionDisplay,
        severity: fhirCondition.severity?.coding?.[0]?.display || 
                 fhirCondition.severity?.text || 
                 '未指定',
        fhirCondition: fhirCondition,
        decisionRights: matchedCondition?.decisionRights || null,
      };
    });

    // Calculate statistics
    const painStats = calculatePainStatistics(painObservations);
    const moodSummary = generateMoodSummary(moodObservations);
    
    // Generate recommendations considering clinical conditions
    const conditionTypes = clinicalConditions.map(c => c.type);
    const recommendations = generateRecommendations(painStats, moodObservations, conditionTypes);
    
    // Build report
    const report = {
      patientId,
      patientName,
      weekStartDate: weekRange.weekStartDate,
      weekEndDate: weekRange.weekEndDate,
      painObservations,
      moodObservations,
      clinicalConditions,
      summary: {
        avgPain: painStats.avg,
        maxPain: painStats.max,
        minPain: painStats.min,
        painTrend: painStats.trend,
        moodSummary,
        recommendations,
      },
      generatedAt: new Date(),
    };
    
    // Check if mediation is suggested (for cross-reference integration)
    const mediationTriggers = checkMediationNeeded(report);
    if (mediationTriggers.length > 0) {
      report.mediationSuggestions = mediationTriggers;
    }
    
    return report;
  } catch (error) {
    console.error('Error generating weekly report:', error);
    throw new Error(`無法生成週報：${error.message}`);
  }
}

/**
 * Get family members (RelatedPerson) for a patient
 * @param {Object} fhirClient - Initialized FHIR client
 * @param {string} patientId - Patient ID
 * @returns {Promise<Array>} Array of family member objects with LINE User ID mapping
 */
export async function getFamilyMembers(fhirClient, patientId) {
  try {
    const [relatedPersons, careTeam] = await Promise.all([
      getRelatedPersons(fhirClient, patientId).catch(() => []),
      getCareTeam(fhirClient, patientId).catch(() => []),
    ]);
    
    const familyMembers = [];
    
    // Process RelatedPerson resources
    relatedPersons.forEach(rp => {
      // Extract LINE User ID from extension or identifier
      let lineUserId = null;
      
      // Check for LINE User ID in extensions (TW Core IG extension)
      // Using verified TW Core IG extension URL from constants
      if (rp.extension) {
        const lineUserIdExt = rp.extension.find(
          ext => ext.url === TW_CORE_EXTENSIONS.LINE_USER_ID
        );
        if (lineUserIdExt?.valueString) {
          lineUserId = lineUserIdExt.valueString;
        }
      }
      
      // Check identifiers for LINE User ID
      // Using verified TW Core IG identifier system from constants
      if (!lineUserId && rp.identifier) {
        const lineIdentifier = rp.identifier.find(
          id => id.system === TW_CORE_IDENTIFIER_SYSTEMS.LINE_USER_ID ||
                id.type?.coding?.[0]?.code === 'LINE-USER-ID'
        );
        if (lineIdentifier?.value) {
          lineUserId = lineIdentifier.value;
        }
      }
      
      if (!lineUserId) {
        // Skip if no LINE User ID found
        return;
      }
      
      // Extract name
      const name = rp.name?.[0]?.text || 
                   (rp.name?.[0]?.family && rp.name?.[0]?.given 
                     ? `${rp.name[0].family} ${rp.name[0].given.join(' ')}`.trim()
                     : '家屬');
      
      // Extract relationship
      const relationship = rp.relationship?.[0]?.coding?.[0]?.code || 
                          rp.relationship?.[0]?.coding?.[0]?.display ||
                          'family';
      
      familyMembers.push({
        relatedPersonId: rp.id,
        lineUserId,
        relationship,
        name,
      });
    });
    
    // Process CareTeam members (family members can be part of care team)
    careTeam.forEach(ct => {
      if (!ct.member) return;
      
      ct.member.forEach(member => {
        if (member.member?.reference?.startsWith('RelatedPerson/')) {
          const relatedPersonId = member.member.reference.replace('RelatedPerson/', '');
          const relatedPerson = relatedPersons.find(rp => rp.id === relatedPersonId);
          
          if (relatedPerson) {
            // LINE User ID should already be extracted above
            // Just verify it's not a duplicate
            const existing = familyMembers.find(fm => fm.relatedPersonId === relatedPersonId);
            if (!existing) {
              // Try to extract LINE User ID again if missed
              // (Same logic as above, but we'll skip for now to avoid duplication)
            }
          }
        }
      });
    });
    
    return familyMembers;
  } catch (error) {
    console.error('Error fetching family members:', error);
    throw new Error(`無法取得家屬資料：${error.message}`);
  }
}

/**
 * Check if mediation is suggested based on weekly report data
 * @param {Object} report - Weekly report object
 * @returns {Array} Array of mediation trigger objects
 */
export function checkMediationNeeded(report) {
  const triggers = [];
  
  if (!report || !report.summary) {
    return triggers;
  }
  
  const { avgPain, painTrend, moodSummary } = report.summary;
  
  // Pain increase trigger
  if (painTrend === 'increasing' && avgPain >= 7) {
    triggers.push({
      type: 'high_pain_increase',
      message: '本週疼痛評估有上升趨勢，建議與家人討論治療選項',
      severity: 'high',
      priority: 1,
    });
  } else if (painTrend === 'increasing' && avgPain >= 5) {
    triggers.push({
      type: 'pain_increase',
      message: '本週疼痛評估呈現上升，建議關注並與醫療團隊討論',
      severity: 'medium',
      priority: 2,
    });
  }
  
  // High pain level trigger
  if (avgPain >= 8) {
    triggers.push({
      type: 'high_pain_level',
      message: '疼痛指數偏高，建議與家人討論疼痛管理方案',
      severity: 'high',
      priority: 1,
    });
  }
  
  // Negative mood trigger
  if (moodSummary) {
    const negativeKeywords = ['負面', '低落', '不佳', '焦慮', '不安', '需要關注'];
    const hasNegativeMood = negativeKeywords.some(keyword => moodSummary.includes(keyword));
    
    if (hasNegativeMood) {
      triggers.push({
        type: 'negative_mood',
        message: '病患心情狀態需要關注，建議與醫療團隊討論',
        severity: 'medium',
        priority: 2,
      });
    }
  }
  
  // Sort by priority (lower number = higher priority)
  return triggers.sort((a, b) => a.priority - b.priority);
}

/**
 * Get all active patients (for scheduled report generation)
 * Note: This is a placeholder - actual implementation depends on FHIR server capabilities
 * @param {Object} fhirClient - Initialized FHIR client
 * @returns {Promise<Array>} Array of patient IDs
 */
export async function getActivePatients(fhirClient) {
  try {
    // Query for patients with recent encounters (last 30 days)
    // This is a simplified approach - adjust based on actual FHIR server capabilities
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const dateStr = thirtyDaysAgo.toISOString().split('T')[0];
    
    const encounters = await fhirClient.request(
      `Encounter?date=ge${dateStr}&_count=100&_elements=subject`
    ).catch(() => ({ entry: [] }));
    
    // Extract unique patient IDs
    const patientIds = new Set();
    if (encounters.entry) {
      encounters.entry.forEach(entry => {
        if (entry.resource?.subject?.reference) {
          const patientRef = entry.resource.subject.reference;
          if (patientRef.startsWith('Patient/')) {
            patientIds.add(patientRef.replace('Patient/', ''));
          }
        }
      });
    }
    
    return Array.from(patientIds);
  } catch (error) {
    console.error('Error fetching active patients:', error);
    // Return empty array on error - don't fail completely
    return [];
  }
}

