/**
 * Life Memoir Data Models
 * @module models/lifeMemoir
 */

/**
 * @typedef {Object} LifeMemoir
 * @property {string} id - Unique memoir identifier
 * @property {string} userId - LINE User ID
 * @property {string|null} title - Memoir title
 * @property {string} content - Memoir content in Markdown format
 * @property {'draft'|'completed'|'archived'} status - Memoir status
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 */

/**
 * @typedef {Object} MemoirQuestion
 * @property {string} id - Unique question identifier
 * @property {string} memoirId - Associated memoir ID
 * @property {string} questionText - Question text
 * @property {string|null} answerText - Answer text
 * @property {string|null} answerAudioUrl - URL to audio answer file
 * @property {number} questionOrder - Question order (0-based)
 * @property {Date} createdAt - Creation timestamp
 */

/**
 * Generate a unique memoir ID
 * @param {string} userId - User ID
 * @returns {string} Unique memoir ID
 */
export function createMemoirId(userId) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `memoir_${userId}_${timestamp}_${random}`;
}

/**
 * Generate a unique question ID
 * @param {string} memoirId - Memoir ID
 * @param {number} order - Question order
 * @returns {string} Unique question ID
 */
export function createQuestionId(memoirId, order) {
  return `question_${memoirId}_${order}_${Date.now()}`;
}

/**
 * Validate memoir data
 * @param {Partial<LifeMemoir>} memoir - Memoir data
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateMemoir(memoir) {
  if (!memoir.userId || typeof memoir.userId !== 'string') {
    return { valid: false, error: 'Invalid userId' };
  }
  if (memoir.status && !['draft', 'completed', 'archived'].includes(memoir.status)) {
    return { valid: false, error: 'Invalid status' };
  }
  return { valid: true };
}

/**
 * Validate question data
 * @param {Partial<MemoirQuestion>} question - Question data
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateQuestion(question) {
  if (!question.memoirId || typeof question.memoirId !== 'string') {
    return { valid: false, error: 'Invalid memoirId' };
  }
  if (!question.questionText || typeof question.questionText !== 'string') {
    return { valid: false, error: 'Invalid questionText' };
  }
  if (typeof question.questionOrder !== 'number' || question.questionOrder < 0) {
    return { valid: false, error: 'Invalid questionOrder' };
  }
  return { valid: true };
}

