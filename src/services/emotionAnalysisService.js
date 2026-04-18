/**
 * Emotion Analysis Service
 * Analyzes emotions from transcribed text using NLP
 * @module services/emotionAnalysisService
 */

import OpenAI from 'openai';
import { pipeline } from '@xenova/transformers';

// Initialize OpenAI client (allow undefined API key for testing)
const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null;

/**
 * Emotion labels for palliative care context
 */
export const EMOTION_LABELS = [
  {
    label: 'calm',
    labelZhTw: '平靜',
    category: 'neutral',
    description: '平靜、安詳的情緒',
  },
  {
    label: 'grateful',
    labelZhTw: '感激',
    category: 'positive',
    description: '感謝、感恩的情緒',
  },
  {
    label: 'love',
    labelZhTw: '愛',
    category: 'caring',
    description: '愛、關懷的情緒',
  },
  {
    label: 'hope',
    labelZhTw: '希望',
    category: 'positive',
    description: '希望、期待的情緒',
  },
  {
    label: 'nostalgia',
    labelZhTw: '不捨',
    category: 'caring',
    description: '不捨、懷念的情緒',
  },
  {
    label: 'peaceful',
    labelZhTw: '安詳',
    category: 'neutral',
    description: '安詳、寧靜的情緒',
  },
];

/**
 * Analyze emotions from transcribed text
 * @param {string} text - Transcribed text
 * @param {Array} segments - Transcription segments with timestamps (optional)
 * @param {Object} options - Analysis options
 * @param {boolean} [options.enableTimeline=true] - Generate emotion timeline
 * @param {boolean} [options.enableKeyMoments=true] - Identify key emotional moments
 * @returns {Promise<Object>} Emotion analysis result
 */
export async function analyzeEmotions(text, segments = [], options = {}) {
  const {
    enableTimeline = true,
    enableKeyMoments = true,
  } = options;

  if (!text || text.trim().length === 0) {
    throw new Error('轉錄文字為空，無法進行情緒分析');
  }

  try {
    // Use OpenAI GPT-4 for emotion analysis
    if (!openai) {
      throw new Error('OpenAI client not initialized. Please set OPENAI_API_KEY environment variable.');
    }
    
    const analysisPrompt = createEmotionAnalysisPrompt(text, EMOTION_LABELS);
    
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // Using mini for cost efficiency
      messages: [
        {
          role: 'system',
          content: '你是一個專業的情緒分析專家，專門分析安寧照護情境下的情緒表達。請以溫暖、同理的態度分析文字中的情緒。',
        },
        {
          role: 'user',
          content: analysisPrompt,
        },
      ],
      temperature: 0.3, // Lower temperature for more consistent analysis
      response_format: { type: 'json_object' },
    });

    const analysisResult = JSON.parse(response.choices[0].message.content);

    // Process overall emotions
    const overallEmotions = processEmotionScores(analysisResult.overall_emotions || []);

    // Generate emotion timeline if enabled and segments available
    const emotionTimeline = enableTimeline && segments.length > 0
      ? generateEmotionTimeline(text, segments, overallEmotions)
      : [];

    // Identify key moments if enabled
    const keyMoments = enableKeyMoments
      ? identifyKeyMoments(text, segments, overallEmotions)
      : [];

    // Generate summary
    const summary = generateEmotionSummary(overallEmotions, text);

    return {
      overallEmotions,
      emotionTimeline,
      summary,
      keyMoments,
    };
  } catch (error) {
    console.error('Emotion analysis error:', error);
    // Fallback to basic analysis if API fails
    return generateFallbackAnalysis(text);
  }
}

/**
 * Create emotion analysis prompt for GPT-4
 * @param {string} text - Text to analyze
 * @param {Array} emotionLabels - Available emotion labels
 * @returns {string} Analysis prompt
 */
function createEmotionAnalysisPrompt(text, emotionLabels) {
  const labelsList = emotionLabels.map(label => 
    `- ${label.labelZhTw} (${label.label}): ${label.description}`
  ).join('\n');

  return `請分析以下文字的情緒，這是安寧照護情境下的遺言錄製內容。

可用情緒標籤：
${labelsList}

請以 JSON 格式回覆，包含以下欄位：
1. overall_emotions: 整體情緒分佈（每個情緒標籤的分數 0-1）
2. dominant_emotion: 主要情緒（標籤名稱）
3. emotional_tone: 整體情緒基調（簡短描述）

文字內容：
${text}

請確保回覆是有效的 JSON 格式。`;
}

/**
 * Process emotion scores from API response
 * @param {Array} rawScores - Raw emotion scores from API
 * @returns {Array<Object>} Processed emotion scores
 */
function processEmotionScores(rawScores) {
  const processed = EMOTION_LABELS.map(label => {
    const rawScore = rawScores.find(s => s.label === label.label || s.label === label.labelZhTw);
    const score = rawScore?.score || 0;
    
    return {
      label: label.label,
      labelZhTw: label.labelZhTw,
      score: Math.max(0, Math.min(1, score)), // Ensure 0-1 range
      category: label.category,
    };
  });

  // Sort by score (descending)
  return processed.sort((a, b) => b.score - a.score);
}

/**
 * Generate emotion timeline from segments
 * @param {string} text - Full transcribed text
 * @param {Array} segments - Transcription segments
 * @param {Array} overallEmotions - Overall emotion scores
 * @returns {Array<Object>} Emotion timeline entries
 */
function generateEmotionTimeline(text, segments, overallEmotions) {
  if (!segments || segments.length === 0) {
    return [];
  }

  // Analyze each segment for emotions (simplified approach)
  // In production, you might want to analyze each segment separately
  const timeline = segments.map(segment => {
    const segmentText = segment.text || '';
    const timestamp = segment.start || 0;

    // Use overall emotions as baseline, adjust based on segment keywords
    const segmentEmotions = analyzeSegmentEmotions(segmentText, overallEmotions);

    return {
      timestamp: Math.floor(timestamp),
      emotions: segmentEmotions,
      text: segmentText.trim(),
    };
  });

  return timeline;
}

/**
 * Analyze emotions for a single segment
 * @param {string} segmentText - Segment text
 * @param {Array} overallEmotions - Overall emotion scores
 * @returns {Array<Object>} Segment emotion scores
 */
function analyzeSegmentEmotions(segmentText, overallEmotions) {
  // Keyword-based emotion detection (simplified)
  const keywordMap = {
    'grateful': ['感謝', '感恩', '謝謝', '感激'],
    'love': ['愛', '愛你', '愛你們', '關愛', '疼愛'],
    'hope': ['希望', '期待', '願', '願望'],
    'nostalgia': ['不捨', '懷念', '想念', '回憶', '記得'],
    'calm': ['平靜', '安詳', '寧靜', '安心'],
    'peaceful': ['安詳', '平靜', '寧靜', '祥和'],
  };

  const emotions = overallEmotions.map(emotion => {
    const keywords = keywordMap[emotion.label] || [];
    const hasKeyword = keywords.some(keyword => segmentText.includes(keyword));
    
    // Boost score if keyword found, otherwise use overall score
    const adjustedScore = hasKeyword
      ? Math.min(1, emotion.score + 0.2)
      : emotion.score * 0.8;

    return {
      ...emotion,
      score: adjustedScore,
    };
  });

  // Normalize scores
  const maxScore = Math.max(...emotions.map(e => e.score));
  if (maxScore > 0) {
    return emotions.map(e => ({
      ...e,
      score: e.score / maxScore,
    }));
  }

  return emotions;
}

/**
 * Identify key emotional moments
 * @param {string} text - Full transcribed text
 * @param {Array} segments - Transcription segments
 * @param {Array} overallEmotions - Overall emotion scores
 * @returns {Array<Object>} Key moments
 */
function identifyKeyMoments(text, segments, overallEmotions) {
  if (!segments || segments.length === 0) {
    return [];
  }

  const keyMoments = [];
  const topEmotion = overallEmotions[0];

  segments.forEach((segment, index) => {
    const segmentText = segment.text || '';
    const timestamp = segment.start || 0;

    // Identify significant emotional expressions
    const significance = calculateSignificance(segmentText, topEmotion);

    if (significance > 0.6) {
      keyMoments.push({
        timestamp: Math.floor(timestamp),
        text: segmentText.trim(),
        emotion: topEmotion.labelZhTw,
        significance: significance > 0.8 ? 'high' : significance > 0.7 ? 'medium' : 'low',
      });
    }
  });

  // Sort by significance and limit to top 5
  return keyMoments
    .sort((a, b) => {
      const sigOrder = { high: 3, medium: 2, low: 1 };
      return sigOrder[b.significance] - sigOrder[a.significance];
    })
    .slice(0, 5);
}

/**
 * Calculate significance of a segment
 * @param {string} segmentText - Segment text
 * @param {Object} topEmotion - Top emotion object
 * @returns {number} Significance score (0-1)
 */
function calculateSignificance(segmentText, topEmotion) {
  // Check for emotional keywords
  const emotionalKeywords = {
    'grateful': ['感謝', '感恩', '謝謝', '感激', '多謝'],
    'love': ['愛', '愛你', '愛你們', '關愛', '疼愛', '最愛'],
    'hope': ['希望', '期待', '願', '願望', '盼望'],
    'nostalgia': ['不捨', '懷念', '想念', '回憶', '記得', '想起'],
  };

  const keywords = emotionalKeywords[topEmotion.label] || [];
  const keywordCount = keywords.filter(kw => segmentText.includes(kw)).length;
  
  // Longer segments with emotional keywords are more significant
  const lengthFactor = Math.min(1, segmentText.length / 50);
  const keywordFactor = Math.min(1, keywordCount / 2);
  
  return (lengthFactor * 0.5 + keywordFactor * 0.5);
}

/**
 * Generate emotion summary text
 * @param {Array} overallEmotions - Overall emotion scores
 * @param {string} text - Original text
 * @returns {string} Summary text
 */
function generateEmotionSummary(overallEmotions, text) {
  const topEmotions = overallEmotions
    .filter(e => e.score > 0.3)
    .slice(0, 3)
    .map(e => e.labelZhTw);

  if (topEmotions.length === 0) {
    return '整體情緒較為平靜，表達了內心的想法與感受。';
  }

  if (topEmotions.length === 1) {
    return `整體情緒以${topEmotions[0]}為主，表達了對家人的情感與想法。`;
  }

  if (topEmotions.length === 2) {
    return `整體情緒以${topEmotions[0]}與${topEmotions[1]}為主，表達了對家人的感謝與不捨。`;
  }

  return `整體情緒以${topEmotions[0]}、${topEmotions[1]}與${topEmotions[2]}為主，表達了對家人的深厚情感。`;
}

/**
 * Generate fallback emotion analysis if API fails
 * @param {string} text - Text to analyze
 * @returns {Object} Fallback analysis result
 */
function generateFallbackAnalysis(text) {
  // Simple keyword-based fallback
  const keywordMap = {
    'grateful': ['感謝', '感恩', '謝謝', '感激'],
    'love': ['愛', '愛你', '愛你們'],
    'hope': ['希望', '期待', '願'],
    'nostalgia': ['不捨', '懷念', '想念'],
  };

  const scores = EMOTION_LABELS.map(label => {
    const keywords = keywordMap[label.label] || [];
    const matches = keywords.filter(kw => text.includes(kw)).length;
    const score = Math.min(1, matches / 2);

    return {
      label: label.label,
      labelZhTw: label.labelZhTw,
      score,
      category: label.category,
    };
  });

  const sortedScores = scores.sort((a, b) => b.score - a.score);
  const topEmotion = sortedScores[0];

  return {
    overallEmotions: sortedScores,
    emotionTimeline: [],
    summary: topEmotion.score > 0.3
      ? `整體情緒以${topEmotion.labelZhTw}為主。`
      : '整體情緒較為平靜。',
    keyMoments: [],
  };
}

