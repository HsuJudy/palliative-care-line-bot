/**
 * Funeral Preference Data Models
 * @module models/funeralPreference
 */

/**
 * @typedef {Object} FuneralPreference
 * @property {string} id - Unique preference identifier
 * @property {string} userId - LINE User ID
 * @property {'simple'|'traditional'|'eco-friendly'|'custom'|null} style - Funeral style preference
 * @property {Date|null} preferredDate - Preferred funeral date
 * @property {string|null} location - Preferred location
 * @property {number|null} participantCount - Expected number of participants
 * @property {string|null} specialRequests - Special requests or notes
 * @property {string|null} notes - Additional notes
 * @property {'draft'|'completed'|'archived'} status - Preference status
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 */

/**
 * Generate a unique funeral preference ID
 * @param {string} userId - User ID
 * @returns {string} Unique preference ID
 */
export function createFuneralPreferenceId(userId) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `funeral_${userId}_${timestamp}_${random}`;
}

/**
 * Validate funeral preference data
 * @param {Partial<FuneralPreference>} preference - Preference data
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateFuneralPreference(preference) {
  if (!preference.userId || typeof preference.userId !== 'string') {
    return { valid: false, error: 'Invalid userId' };
  }
  if (preference.style && !['simple', 'traditional', 'eco-friendly', 'custom'].includes(preference.style)) {
    return { valid: false, error: 'Invalid style' };
  }
  if (preference.status && !['draft', 'completed', 'archived'].includes(preference.status)) {
    return { valid: false, error: 'Invalid status' };
  }
  if (preference.participantCount !== null && preference.participantCount !== undefined) {
    if (typeof preference.participantCount !== 'number' || preference.participantCount < 0) {
      return { valid: false, error: 'Invalid participantCount' };
    }
  }
  return { valid: true };
}

/**
 * Funeral style options in Traditional Chinese
 */
export const FuneralStyles = {
  SIMPLE: {
    value: 'simple',
    label: '簡約',
    description: '簡潔莊嚴的儀式，重點放在追思與道別'
  },
  TRADITIONAL: {
    value: 'traditional',
    label: '傳統',
    description: '遵循傳統習俗與儀式，包含宗教元素'
  },
  ECO_FRIENDLY: {
    value: 'eco-friendly',
    label: '環保',
    description: '注重環保，減少對環境的影響'
  },
  CUSTOM: {
    value: 'custom',
    label: '客製化',
    description: '根據個人意願客製化儀式內容'
  }
};

