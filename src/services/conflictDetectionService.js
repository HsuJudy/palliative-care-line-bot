/**
 * Conflict Detection Service
 * Detects opinion divergence situations in user messages
 * @module services/conflictDetectionService
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load conflict keywords
let conflictKeywords = null;

/**
 * Load conflict keywords from JSON file
 * @returns {Object} Conflict keywords configuration
 */
function loadConflictKeywords() {
  if (!conflictKeywords) {
    try {
      const keywordsPath = join(__dirname, '..', 'data', 'conflictKeywords.json');
      const keywordsData = readFileSync(keywordsPath, 'utf-8');
      conflictKeywords = JSON.parse(keywordsData);
    } catch (error) {
      console.error('Error loading conflict keywords:', error);
      // Fallback to default keywords
      conflictKeywords = {
        keywords: [
          '意見不同', '意見分歧', '爭執', '衝突', '無法決定',
          '不知道該怎麼辦', '家人不同意', '無法達成共識'
        ],
        phrases: ['家人對', '家屬對', '意見', '看法', '不知道', '怎麼辦']
      };
    }
  }
  return conflictKeywords;
}

/**
 * Detect conflict keywords in user message
 * @param {string} message - User message
 * @returns {Object} Detection result
 * @returns {string[]} result.keywords - Detected keywords
 * @returns {number} result.confidence - Confidence score (0-1)
 * @returns {boolean} result.hasConflict - Whether conflict is detected
 */
export function detectConflictKeywords(message) {
  if (!message || typeof message !== 'string') {
    return {
      keywords: [],
      confidence: 0,
      hasConflict: false,
    };
  }

  const keywords = loadConflictKeywords();
  const detectedKeywords = [];
  const lowerMessage = message.toLowerCase();

  // Check for exact keyword matches
  for (const keyword of keywords.keywords) {
    if (lowerMessage.includes(keyword.toLowerCase())) {
      detectedKeywords.push(keyword);
    }
  }

  // Check for phrase patterns
  let phraseMatches = 0;
  for (const phrase of keywords.phrases) {
    if (lowerMessage.includes(phrase.toLowerCase())) {
      phraseMatches++;
    }
  }

  // Calculate confidence score
  // Base score from keyword matches (0.5 per keyword, max 1.0)
  let confidence = Math.min(detectedKeywords.length * 0.3, 1.0);
  
  // Add phrase match bonus (0.1 per phrase, max 0.3)
  confidence += Math.min(phraseMatches * 0.1, 0.3);
  
  // Boost confidence if multiple indicators present
  if (detectedKeywords.length >= 2 || (detectedKeywords.length >= 1 && phraseMatches >= 2)) {
    confidence = Math.min(confidence + 0.2, 1.0);
  }

  const hasConflict = detectedKeywords.length > 0 || phraseMatches >= 2;

  return {
    keywords: detectedKeywords,
    confidence: Math.round(confidence * 100) / 100,
    hasConflict,
  };
}

/**
 * Analyze emotion in user message (simple sentiment analysis)
 * This is a basic implementation. For production, consider using a proper NLP model.
 * @param {string} message - User message
 * @returns {Object} Emotion analysis result
 * @returns {number} result.emotionScore - Emotion score (0-1, higher = more emotional)
 * @returns {string} result.emotionType - Emotion type ('negative', 'neutral', 'positive')
 */
export function analyzeEmotion(message) {
  if (!message || typeof message !== 'string') {
    return {
      emotionScore: 0,
      emotionType: 'neutral',
    };
  }

  // Simple emotion indicators
  const negativeIndicators = [
    '不知道', '無法', '不能', '不行', '困難', '痛苦', '擔心', '焦慮',
    '害怕', '恐懼', '難過', '傷心', '絕望', '無助', '困惑', '迷茫'
  ];
  
  const positiveIndicators = [
    '希望', '感謝', '感恩', '安心', '平靜', '理解', '清楚', '明白'
  ];

  const lowerMessage = message.toLowerCase();
  let negativeCount = 0;
  let positiveCount = 0;

  for (const indicator of negativeIndicators) {
    if (lowerMessage.includes(indicator)) {
      negativeCount++;
    }
  }

  for (const indicator of positiveIndicators) {
    if (lowerMessage.includes(indicator)) {
      positiveCount++;
    }
  }

  // Calculate emotion score (0-1)
  // Higher score indicates more emotional distress
  const totalIndicators = negativeCount + positiveCount;
  const emotionScore = totalIndicators > 0 
    ? Math.min(negativeCount / (totalIndicators + 1), 1.0)
    : 0.3; // Default to moderate emotion if no indicators

  let emotionType = 'neutral';
  if (negativeCount > positiveCount) {
    emotionType = 'negative';
  } else if (positiveCount > negativeCount) {
    emotionType = 'positive';
  }

  return {
    emotionScore: Math.round(emotionScore * 100) / 100,
    emotionType,
  };
}

/**
 * Detect conflict situation from user message
 * @param {string} message - User message
 * @param {string} userId - User ID
 * @returns {Object} Conflict detection result
 * @returns {boolean} result.hasConflict - Whether conflict is detected
 * @returns {number} result.confidence - Confidence score (0-1)
 * @returns {Object} result.triggerContext - Trigger context
 */
export function detectConflict(message, userId) {
  const keywordResult = detectConflictKeywords(message);
  const emotionResult = analyzeEmotion(message);

  // Combine results
  const hasConflict = keywordResult.hasConflict;
  const confidence = Math.max(
    keywordResult.confidence,
    emotionResult.emotionScore * 0.5 // Emotion contributes up to 50% of confidence
  );

  return {
    hasConflict,
    confidence: Math.round(confidence * 100) / 100,
    userId: userId || null,
    triggerContext: {
      keywords: keywordResult.keywords,
      emotionScore: emotionResult.emotionScore,
      emotionType: emotionResult.emotionType,
      userMessage: message,
    },
  };
}

/**
 * Check if user message indicates need for mediation
 * @param {string} message - User message
 * @returns {boolean} Whether mediation is needed
 */
export function needsMediation(message) {
  const result = detectConflict(message);
  return result.hasConflict && result.confidence >= 0.5;
}

