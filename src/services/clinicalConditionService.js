/**
 * Clinical Condition Service
 * Handles querying clinical conditions and generating Flex Messages
 */

import { getConditionById, getAllConditions, searchConditions } from '../models/clinicalCondition.js';
import { createClinicalConditionFlexMessage } from '../utils/flexMessages.js';
import { queryVectorDB } from './ragService.js';

/**
 * Get all clinical conditions (simplified list)
 * @returns {Object} Response with conditions list
 */
export function getAllConditionsList() {
  const conditions = getAllConditions();
  return {
    conditions: conditions.map(condition => ({
      id: condition.id,
      displayName: condition.displayName,
      description: condition.description
    }))
  };
}

/**
 * Query clinical condition by ID and generate Flex Message
 * @param {string} conditionId - Condition ID
 * @param {string} [patientId] - Optional FHIR Patient ID
 * @param {boolean} [includeLegalQuery=false] - Whether to include legal document query
 * @returns {Object} Response with condition data and Flex Message
 * @throws {Error} If condition not found
 */
export async function queryCondition(conditionId, patientId = null, includeLegalQuery = false) {
  const condition = getConditionById(conditionId);
  
  if (!condition) {
    throw new Error(`Clinical condition not found: ${conditionId}`);
  }
  
  // Optionally query related legal documents
  let legalResults = null;
  if (includeLegalQuery) {
    try {
      // Build query from condition information
      const queryText = `${condition.displayName} ${condition.legalBasis} 決策權力`;
      legalResults = await queryVectorDB(queryText, {
        lawFilter: 'all',
        topK: 3,
        minSimilarity: 0.7,
      });
    } catch (error) {
      console.error('Error querying legal documents for condition:', error);
      // Don't throw - legal query is optional
    }
  }
  
  // Generate Flex Message
  const flexMessage = createClinicalConditionFlexMessage(condition, legalResults);
  
  return {
    condition: {
      id: condition.id,
      displayName: condition.displayName,
      description: condition.description,
      legalBasis: condition.legalBasis,
      decisionRights: condition.decisionRights,
      examples: condition.examples,
      relatedArticles: condition.relatedArticles
    },
    flexMessage,
    legalResults, // Include legal query results if available
    patientId // Include if provided for future FHIR integration
  };
}

/**
 * Query related legal documents for a clinical condition
 * @param {string} conditionId - Condition ID
 * @returns {Promise<Array>} Array of legal query results
 */
export async function queryRelatedLegalDocuments(conditionId) {
  const condition = getConditionById(conditionId);
  
  if (!condition) {
    throw new Error(`Clinical condition not found: ${conditionId}`);
  }
  
  try {
    // Build query from condition information
    const queryText = `${condition.displayName} ${condition.legalBasis} 決策權力`;
    const results = await queryVectorDB(queryText, {
      lawFilter: 'all',
      topK: 5,
      minSimilarity: 0.7,
    });
    
    return results;
  } catch (error) {
    console.error('Error querying legal documents:', error);
    throw new Error(`無法查詢相關法律條文：${error.message}`);
  }
}

/**
 * Search conditions by keyword
 * @param {string} keyword - Search keyword
 * @returns {Object} Response with matching conditions
 */
export function searchConditionsByKeyword(keyword) {
  const conditions = searchConditions(keyword);
  return {
    conditions: conditions.map(condition => ({
      id: condition.id,
      displayName: condition.displayName,
      description: condition.description
    })),
    keyword
  };
}

/**
 * Get condition ID from user message (intent recognition)
 * @param {string} message - User message text
 * @returns {string|null} Condition ID or null if not found
 */
export function recognizeConditionIntent(message) {
  const lowerMessage = message.toLowerCase();
  
  // Keyword mapping
  const keywordMap = {
    'terminal': ['末期', '末期病人', 'terminal'],
    'irreversible-coma': ['不可逆昏迷', '昏迷', 'coma'],
    'permanent-vegetative-state': ['永久植物人', '植物人', 'vegetative'],
    'severe-dementia': ['極重度失智', '失智', 'dementia', '失智症'],
    'other-conditions': ['其他', '其他條件', 'other']
  };
  
  // Check for direct condition names
  for (const [conditionId, keywords] of Object.entries(keywordMap)) {
    if (keywords.some(keyword => lowerMessage.includes(keyword))) {
      return conditionId;
    }
  }
  
  // Check for decision rights keywords
  if (lowerMessage.includes('決策') || lowerMessage.includes('權力') || 
      lowerMessage.includes('決定') || lowerMessage.includes('權利')) {
    // Return null to trigger condition selection menu
    return null;
  }
  
  return null;
}

