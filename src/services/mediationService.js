/**
 * Mediation Service
 * Main service for neutral third-party mediation
 * 
 * Integration Points:
 * - Sprint 1 → Sprint 3: Queries legal documents via RAG service when legal keywords detected
 * - Sprint 3 Internal: Uses weekly report data for context
 * - Sprint 3 Internal: Uses FHIR Condition resources for clinical context
 * 
 * @module services/mediationService
 */

import { detectConflict } from './conflictDetectionService.js';
import { getObservations, getConditions, getPainObservations, getMoodObservations, getVitalSigns } from './fhirService.js';
import { getDefaultComparison, compareOptions } from './optionsComparisonService.js';
import { queryVectorDB } from './ragService.js';
import { generateId } from '../utils/idGenerator.js';
import { getFamilyMembers } from './weeklyReportService.js';
import { 
  extractPainValue, 
  calculatePainStatistics,
  generateMoodSummary,
  getWeekRange
} from '../utils/weeklyReportHelpers.js';

/**
 * Generate prognosis data summary from FHIR resources
 * Uses shared weekly report helper functions for consistency
 * @param {Array} observations - FHIR Observation resources
 * @param {Array} conditions - FHIR Condition resources
 * @param {Object} [weeklyReportData] - Optional weekly report data for context
 * @returns {string} Summary text
 */
function generatePrognosisSummary(observations, conditions, weeklyReportData = null) {
  const summaries = [];

  // Summarize conditions
  if (conditions && conditions.length > 0) {
    const conditionNames = conditions
      .slice(0, 3)
      .map(c => {
        if (c.code && c.code.coding && c.code.coding.length > 0) {
          return c.code.coding[0].display || c.code.text || '未知診斷';
        }
        return '未知診斷';
      })
      .filter(Boolean);
    
    if (conditionNames.length > 0) {
      summaries.push(`主要診斷：${conditionNames.join('、')}`);
    }
  }

  // Use shared helper functions to process pain observations
  const painObs = observations.filter(obs => {
    if (!obs.code || !obs.code.coding) return false;
    return obs.code.coding.some(c => 
      c.code?.includes('38208-5') || 
      c.code?.includes('72514-3') ||
      c.display?.toLowerCase().includes('pain') ||
      c.display?.toLowerCase().includes('疼痛')
    );
  });

  if (painObs.length > 0) {
    // Use extractPainValue and calculatePainStatistics from weekly report helpers
    const painObservationsWithValues = painObs
      .map(obs => {
        const value = extractPainValue(obs);
        if (value === null) return null;
        return {
          id: obs.id,
          effectiveDateTime: obs.effectiveDateTime || obs.issued || obs.meta?.lastUpdated,
          value
        };
      })
      .filter(obs => obs !== null);

    if (painObservationsWithValues.length > 0) {
      const painStats = calculatePainStatistics(painObservationsWithValues);
      const trendText = painStats.trend === 'increasing' ? '上升' : 
                       painStats.trend === 'decreasing' ? '下降' : '穩定';
      summaries.push(`疼痛評估：平均 ${painStats.avg.toFixed(1)} 分（範圍 ${painStats.min}-${painStats.max}），趨勢 ${trendText}`);
    } else {
      // Fallback to simple display if extraction fails
      const latestPain = painObs[0];
      const painValue = latestPain.valueQuantity?.value || 
                       latestPain.valueCodeableConcept?.coding?.[0]?.display ||
                       '無法評估';
      summaries.push(`疼痛評估：${painValue}`);
    }
  }

  // Add weekly report context if available
  if (weeklyReportData && weeklyReportData.hasRecentData) {
    const painCount = weeklyReportData.painObservations?.length || 0;
    const moodCount = weeklyReportData.moodObservations?.length || 0;
    if (painCount > 0 || moodCount > 0) {
      summaries.push(`📊 本週觀察：${painCount} 筆疼痛評估，${moodCount} 筆心情評估`);
    }
  }

  // Summarize vital signs
  const vitalSigns = observations.filter(obs => {
    if (!obs.category || !obs.category[0]) return false;
    return obs.category[0].coding?.some(c => c.code === 'vital-signs');
  });

  if (vitalSigns.length > 0) {
    summaries.push(`生命徵象：已記錄 ${vitalSigns.length} 筆資料`);
  }

  if (summaries.length === 0) {
    return '目前無法取得詳細的醫療預後數據，建議直接諮詢醫療團隊。';
  }

  return summaries.join('\n');
}

/**
 * Query medical guidelines from RAG system
 * @param {string} query - Query text
 * @returns {Promise<string>} Summary of medical guidelines
 */
async function queryMedicalGuidelines(query) {
  try {
    const results = await queryVectorDB(query, { topK: 3 });
    if (results && results.length > 0) {
      const summaries = results
        .slice(0, 2)
        .map(r => {
          const articleRef = r.articleReference || '相關條文';
          const text = r.chunk?.chunkText || '';
          return `${articleRef}：${text.substring(0, 100)}...`;
        });
      return summaries.join('\n\n');
    }
    return null;
  } catch (error) {
    console.error('Error querying medical guidelines:', error);
    return null;
  }
}

/**
 * Analyze user message and generate mediation result
 * @param {string} userId - User ID (de-identified)
 * @param {string} message - User message
 * @param {string} [patientId] - FHIR Patient ID (optional)
 * @param {Object} [fhirClient] - FHIR client (optional, for querying medical data)
 * @returns {Promise<Object>} Mediation result
 */
export async function analyzeMediationRequest(userId, message, patientId = null, fhirClient = null) {
  // Detect conflict
  const conflictResult = detectConflict(message, userId);
  
  if (!conflictResult.hasConflict) {
    return {
      status: 'no_conflict',
      hasConflict: false, // Explicitly include hasConflict for test compatibility
      confidence: conflictResult.confidence,
      userId, // Include userId for test compatibility
      message: '未偵測到意見分歧情境。如需協助，請直接聯繫醫療團隊。',
    };
  }

  const mediationId = generateId('mediation');

  // Query medical data if FHIR client is available
  let observations = [];
  let conditions = [];
  let prognosisSummary = '目前無法取得詳細的醫療預後數據，建議直接諮詢醫療團隊。';
  let familyMembers = [];
  let weeklyReportData = null;

  if (fhirClient && patientId) {
    try {
      // Query family members (for mediation context)
      try {
        familyMembers = await getFamilyMembers(fhirClient, patientId);
      } catch (error) {
        console.warn('Error fetching family members for mediation:', error);
        // Continue without family member data
      }

      // Query recent weekly report data for context
      try {
        const weekRange = getWeekRange();
        const [painObs, moodObs] = await Promise.all([
          getPainObservations(fhirClient, patientId, new Date(weekRange.weekStartDate), new Date(weekRange.weekEndDate)).catch(() => []),
          getMoodObservations(fhirClient, patientId, new Date(weekRange.weekStartDate), new Date(weekRange.weekEndDate)).catch(() => [])
        ]);
        
        if (painObs.length > 0 || moodObs.length > 0) {
          weeklyReportData = {
            hasRecentData: true,
            painObservations: painObs.slice(0, 5),
            moodObservations: moodObs.slice(0, 5),
            weekStartDate: weekRange.weekStartDate,
            weekEndDate: weekRange.weekEndDate,
          };
        }
      } catch (error) {
        console.warn('Error fetching weekly report data for mediation:', error);
        // Continue without weekly report data
      }

      // Query observations (pain, vital signs)
      observations = await getObservations(fhirClient, patientId, { count: 10 });
      
      // Query conditions
      conditions = await getConditions(fhirClient, patientId, 10);
      
      // Generate summary with weekly report context
      prognosisSummary = generatePrognosisSummary(observations, conditions, weeklyReportData);
    } catch (error) {
      console.error('Error querying FHIR data:', error);
      // Continue without FHIR data
    }
  }

  // Detect if message involves legal questions
  const legalKeywords = ['權利', '法律', '條文', '法規', '義務', '責任', '病人自主權利法', '安寧緩和醫療條例'];
  const hasLegalQuestion = legalKeywords.some(keyword => message.includes(keyword));
  
  // Query legal documents if legal keywords detected
  let legalReferences = null;
  if (hasLegalQuestion) {
    try {
      const legalResults = await queryVectorDB(message, {
        lawFilter: 'all',
        topK: 3,
        minSimilarity: 0.7
      });
      
      if (legalResults && legalResults.length > 0) {
        legalReferences = legalResults.map(result => ({
          lawName: result.chunk?.metadata?.law_name || 
                   result.metadata?.lawName || 
                   '未知',
          articleNumber: result.chunk?.metadata?.article_number || 
                        result.metadata?.articleNumber || 
                        '',
          excerpt: result.chunk?.chunkText || 
                  result.chunkText || 
                  '',
          similarity: result.similarity || 
                     (result.distance ? 1 - result.distance : 0) || 
                     0,
          articleReference: result.articleReference || 
                            `${result.chunk?.metadata?.law_name || ''} 第 ${result.chunk?.metadata?.article_number || ''} 條`
        }));
      }
    } catch (error) {
      console.error('Error querying legal documents for mediation:', error);
      // Don't fail mediation if legal query fails
    }
  }

  // Query medical guidelines from RAG
  let guidelineSummary = null;
  try {
    guidelineSummary = await queryMedicalGuidelines('緩和醫療 安寧照護 醫療決策');
  } catch (error) {
    console.error('Error querying medical guidelines:', error);
  }

  // Get options comparison
  const optionsComparison = getDefaultComparison();

  // Generate disclaimer
  const disclaimer = '⚠️ 重要提醒：此資訊僅供參考，不應取代專業醫療建議。所有醫療決策應與醫療團隊充分討論後做出。';

  // Social worker contact
  const socialWorkerContact = {
    available: true,
    contactUrl: process.env.SOCIAL_WORKER_LIFF_URL || 'tel:+886-2-1234-5678',
  };

  return {
    status: 'conflict_detected',
    hasConflict: true, // Explicitly include hasConflict for test compatibility
    confidence: conflictResult.confidence,
    mediationId,
    userId, // Include userId for test compatibility
    patientId, // Include patientId for cross-reference
    optionsComparison: {
      options: optionsComparison.options,
      comparison: optionsComparison.comparison,
    },
    familyMembers: familyMembers.map(fm => ({
      // De-identify family member data for logging
      relationship: fm.relationship,
      hasLineId: !!fm.lineUserId,
    })),
    mediationResult: {
      prognosisData: {
        observations: observations.slice(0, 5), // Limit to 5 for response size
        conditions: conditions.slice(0, 3), // Limit to 3
        summary: prognosisSummary,
        guidelineSummary, // Optional RAG query results
        weeklyReportData, // Weekly report context for cross-reference
      },
      legalReferences, // Legal document references if legal keywords detected
      optionsComparison: {
        options: optionsComparison.options,
        comparison: optionsComparison.comparison,
      },
      disclaimer,
      socialWorkerContact,
      familyMembers: familyMembers.map(fm => ({
        // De-identify family member data for logging
        relationship: fm.relationship,
        hasLineId: !!fm.lineUserId,
      })),
    },
    triggerContext: conflictResult.triggerContext,
  };
}

/**
 * Compare specific medical options
 * @param {string[]} optionIds - Option IDs to compare
 * @returns {Object} Comparison result
 */
export function compareMedicalOptions(optionIds) {
  try {
    return compareOptions(optionIds);
  } catch (error) {
    console.error('Error comparing options:', error);
    throw error;
  }
}

/**
 * Generate social worker contact URL
 * @param {string} userId - User ID
 * @returns {string} Contact URL
 */
export function generateSocialWorkerContactUrl(userId) {
  const baseUrl = process.env.SOCIAL_WORKER_LIFF_URL || process.env.APP_URL || 'https://taiwancares.com';
  return `${baseUrl}/contact?userId=${encodeURIComponent(userId)}`;
}

