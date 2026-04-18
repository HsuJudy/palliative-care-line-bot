/**
 * Emotion Analysis Utilities
 * Utilities for emotion analysis processing
 * @module utils/emotionUtils
 */

/**
 * Get top emotions from emotion scores
 * @param {Array} emotions - Array of emotion scores
 * @param {number} [topN=3] - Number of top emotions to return
 * @returns {Array} Top N emotions
 */
export function getTopEmotions(emotions, topN = 3) {
  if (!emotions || emotions.length === 0) {
    return [];
  }

  return emotions
    .filter(e => e.score > 0.1) // Filter out very low scores
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);
}

/**
 * Get dominant emotion
 * @param {Array} emotions - Array of emotion scores
 * @returns {Object|null} Dominant emotion or null
 */
export function getDominantEmotion(emotions) {
  const top = getTopEmotions(emotions, 1);
  return top.length > 0 ? top[0] : null;
}

/**
 * Format emotion score for display
 * @param {number} score - Emotion score (0-1)
 * @returns {string} Formatted score percentage
 */
export function formatEmotionScore(score) {
  return `${Math.round(score * 100)}%`;
}

/**
 * Get emotion category color (for UI)
 * @param {string} category - Emotion category
 * @returns {string} Color code
 */
export function getEmotionCategoryColor(category) {
  const colorMap = {
    'positive': '#4CAF50', // Green
    'neutral': '#9E9E9E', // Grey
    'caring': '#E91E63', // Pink
  };
  return colorMap[category] || '#666666';
}

/**
 * Get emotion emoji
 * @param {string} label - Emotion label
 * @returns {string} Emoji
 */
export function getEmotionEmoji(label) {
  const emojiMap = {
    'calm': '😌',
    'grateful': '🙏',
    'love': '❤️',
    'hope': '✨',
    'nostalgia': '💭',
    'peaceful': '🕊️',
  };
  return emojiMap[label] || '🤍';
}

