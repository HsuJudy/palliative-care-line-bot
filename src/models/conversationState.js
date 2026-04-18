/**
 * Conversation State Data Models
 * @module models/conversationState
 */

/**
 * @typedef {Object} ConversationState
 * @property {string} userId - LINE User ID
 * @property {string} flowType - Type of conversation flow ('memoir', 'funeral', 'trigger_setup', 'mediation', etc.)
 * @property {number} currentStep - Current step in the flow (0-based)
 * @property {Object} stateData - Additional state data (answers, context, etc.)
 * @property {'active'|'paused'|'completed'|'cancelled'} status - State status
 * @property {Date} updatedAt - Last update timestamp
 * @property {Date} createdAt - Creation timestamp
 */

/**
 * @typedef {Object} ConversationFlow
 * @property {string} id - Flow identifier
 * @property {string} name - Flow name
 * @property {Array<ConversationStep>} steps - Array of steps in the flow
 * @property {Object} initialState - Initial state data
 */

/**
 * @typedef {Object} ConversationStep
 * @property {number} order - Step order (0-based)
 * @property {string} id - Step identifier
 * @property {string} question - Question text
 * @property {'open'|'multiple_choice'|'yes_no'} type - Question type
 * @property {boolean} skipable - Whether step can be skipped
 * @property {Array<{label: string, value: string}>} [options] - Options for multiple choice
 * @property {Function} [validate] - Validation function
 * @property {Function} [nextStep] - Function to determine next step based on answer
 */

/**
 * Conversation flow types
 */
export const FlowTypes = {
  MEMOIR: 'memoir',
  FUNERAL: 'funeral',
  DIGITAL_LEGACY: 'digital_legacy',
  TRIGGER_SETUP: 'trigger_setup',
  MEDIATION: 'mediation',
  ETHNIC_PROFILE: 'ethnic_profile',
  LEGACY_RECORDING: 'legacy_recording',
  GATEKEEPER_REGISTRATION: 'gatekeeper_registration',
  GATEKEEPER_AUTHENTICATION: 'gatekeeper_authentication',
};

/**
 * Conversation states
 */
export const ConversationStates = {
  IDLE: 'idle',
  ACTIVE: 'active',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

/**
 * Generate a conversation state key
 * @param {string} userId - User ID
 * @param {string} flowType - Flow type
 * @returns {string} State key
 */
export function getStateKey(userId, flowType) {
  return `${userId}:${flowType}`;
}

/**
 * Parse state key back to userId and flowType
 * @param {string} stateKey - State key
 * @returns {{userId: string, flowType: string}} Parsed key
 */
export function parseStateKey(stateKey) {
  const [userId, ...flowParts] = stateKey.split(':');
  const flowType = flowParts.join(':');
  return { userId, flowType };
}

/**
 * Validate conversation state
 * @param {ConversationState} state - Conversation state
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateConversationState(state) {
  if (!state.userId || typeof state.userId !== 'string') {
    return { valid: false, error: 'Invalid userId' };
  }
  if (!state.flowType || typeof state.flowType !== 'string') {
    return { valid: false, error: 'Invalid flowType' };
  }
  if (typeof state.currentStep !== 'number' || state.currentStep < 0) {
    return { valid: false, error: 'Invalid currentStep' };
  }
  if (!state.stateData || typeof state.stateData !== 'object') {
    return { valid: false, error: 'Invalid stateData' };
  }
  const validStatuses = ['active', 'paused', 'completed', 'cancelled'];
  if (!validStatuses.includes(state.status)) {
    return { valid: false, error: 'Invalid status' };
  }
  return { valid: true };
}

