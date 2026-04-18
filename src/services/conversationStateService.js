/**
 * Conversation State Management Service
 * Implements state machine pattern for managing multi-step conversation flows
 * @module services/conversationStateService
 */

import { getDatabase } from '../database/db.js';
import { FlowTypes, ConversationStates, validateConversationState } from '../models/conversationState.js';

/**
 * Get conversation state for a user and flow type
 * @param {string} userId - LINE User ID
 * @param {string} flowType - Flow type
 * @returns {Promise<Object|null>} Conversation state or null if not found
 */
export async function getConversationState(userId, flowType) {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT user_id as userId, flow_type as flowType, current_step as currentStep,
           state_data as stateData, status, updated_at as updatedAt, created_at as createdAt
    FROM conversation_states
    WHERE user_id = ? AND flow_type = ?
  `);
  
  const row = stmt.get(userId, flowType);
  
  if (!row) {
    return null;
  }
  
  // Parse state_data JSON
  try {
    row.stateData = typeof row.stateData === 'string' 
      ? JSON.parse(row.stateData) 
      : row.stateData;
  } catch (error) {
    console.error('Error parsing state_data:', error);
    row.stateData = {};
  }
  
  return row;
}

/**
 * Save conversation state
 * @param {string} userId - LINE User ID
 * @param {string} flowType - Flow type
 * @param {number} step - Current step
 * @param {Object} stateData - State data object
 * @param {string} [status='active'] - State status
 * @returns {Promise<Object>} Saved state
 */
export async function saveConversationState(userId, flowType, step, stateData = {}, status = 'active') {
  const db = getDatabase();
  
  const state = {
    userId,
    flowType,
    currentStep: step,
    stateData,
    status,
  };
  
  const validation = validateConversationState(state);
  if (!validation.valid) {
    throw new Error(`Invalid conversation state: ${validation.error}`);
  }
  
  const stmt = db.prepare(`
    INSERT INTO conversation_states (user_id, flow_type, current_step, state_data, status, updated_at)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, flow_type) DO UPDATE SET
      current_step = ?,
      state_data = ?,
      status = ?,
      updated_at = CURRENT_TIMESTAMP
  `);
  
  const stateDataJson = JSON.stringify(stateData);
  stmt.run(userId, flowType, step, stateDataJson, status, step, stateDataJson, status);
  
  return {
    ...state,
    updatedAt: new Date(),
  };
}

/**
 * Update conversation state data
 * @param {string} userId - LINE User ID
 * @param {string} flowType - Flow type
 * @param {Object} updates - Partial state data updates
 * @returns {Promise<Object>} Updated state
 */
export async function updateConversationStateData(userId, flowType, updates) {
  const currentState = await getConversationState(userId, flowType);
  
  if (!currentState) {
    throw new Error(`No conversation state found for user ${userId}, flow ${flowType}`);
  }
  
  const updatedData = {
    ...currentState.stateData,
    ...updates,
  };
  
  return await saveConversationState(
    userId,
    flowType,
    currentState.currentStep,
    updatedData,
    currentState.status
  );
}

/**
 * Move to next step in conversation flow
 * @param {string} userId - LINE User ID
 * @param {string} flowType - Flow type
 * @param {number} [nextStep] - Next step number (if not provided, increments current step)
 * @returns {Promise<Object>} Updated state
 */
export async function moveToNextStep(userId, flowType, nextStep = null) {
  const currentState = await getConversationState(userId, flowType);
  
  if (!currentState) {
    throw new Error(`No conversation state found for user ${userId}, flow ${flowType}`);
  }
  
  const newStep = nextStep !== null ? nextStep : currentState.currentStep + 1;
  
  return await saveConversationState(
    userId,
    flowType,
    newStep,
    currentState.stateData,
    currentState.status
  );
}

/**
 * Complete conversation flow
 * @param {string} userId - LINE User ID
 * @param {string} flowType - Flow type
 * @returns {Promise<Object>} Completed state
 */
export async function completeConversationFlow(userId, flowType) {
  const currentState = await getConversationState(userId, flowType);
  
  if (!currentState) {
    throw new Error(`No conversation state found for user ${userId}, flow ${flowType}`);
  }
  
  return await saveConversationState(
    userId,
    flowType,
    currentState.currentStep,
    currentState.stateData,
    'completed'
  );
}

/**
 * Pause conversation flow
 * @param {string} userId - LINE User ID
 * @param {string} flowType - Flow type
 * @returns {Promise<Object>} Paused state
 */
export async function pauseConversationFlow(userId, flowType) {
  const currentState = await getConversationState(userId, flowType);
  
  if (!currentState) {
    throw new Error(`No conversation state found for user ${userId}, flow ${flowType}`);
  }
  
  return await saveConversationState(
    userId,
    flowType,
    currentState.currentStep,
    currentState.stateData,
    'paused'
  );
}

/**
 * Resume paused conversation flow
 * @param {string} userId - LINE User ID
 * @param {string} flowType - Flow type
 * @returns {Promise<Object>} Resumed state
 */
export async function resumeConversationFlow(userId, flowType) {
  const currentState = await getConversationState(userId, flowType);
  
  if (!currentState) {
    throw new Error(`No conversation state found for user ${userId}, flow ${flowType}`);
  }
  
  if (currentState.status !== 'paused') {
    throw new Error(`Conversation flow is not paused (current status: ${currentState.status})`);
  }
  
  return await saveConversationState(
    userId,
    flowType,
    currentState.currentStep,
    currentState.stateData,
    'active'
  );
}

/**
 * Cancel conversation flow
 * @param {string} userId - LINE User ID
 * @param {string} flowType - Flow type
 * @returns {Promise<Object>} Cancelled state
 */
export async function cancelConversationFlow(userId, flowType) {
  const currentState = await getConversationState(userId, flowType);
  
  if (!currentState) {
    throw new Error(`No conversation state found for user ${userId}, flow ${flowType}`);
  }
  
  return await saveConversationState(
    userId,
    flowType,
    currentState.currentStep,
    currentState.stateData,
    'cancelled'
  );
}

/**
 * Clear conversation state (delete)
 * @param {string} userId - LINE User ID
 * @param {string} flowType - Flow type
 * @returns {Promise<boolean>} Success
 */
export async function clearConversationState(userId, flowType) {
  const db = getDatabase();
  const stmt = db.prepare(`
    DELETE FROM conversation_states
    WHERE user_id = ? AND flow_type = ?
  `);
  
  const result = stmt.run(userId, flowType);
  return result.changes > 0;
}

/**
 * Get all active conversation states for a user
 * @param {string} userId - LINE User ID
 * @returns {Promise<Array<Object>>} Array of conversation states
 */
export async function getUserActiveConversationStates(userId) {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT user_id as userId, flow_type as flowType, current_step as currentStep,
           state_data as stateData, status, updated_at as updatedAt, created_at as createdAt
    FROM conversation_states
    WHERE user_id = ? AND status IN ('active', 'paused')
    ORDER BY updated_at DESC
  `);
  
  const rows = stmt.all(userId);
  
  return rows.map(row => {
    try {
      row.stateData = typeof row.stateData === 'string' 
        ? JSON.parse(row.stateData) 
        : row.stateData;
    } catch (error) {
      console.error('Error parsing state_data:', error);
      row.stateData = {};
    }
    return row;
  });
}

/**
 * Clean up old completed/cancelled conversation states (older than 30 days)
 * @returns {Promise<number>} Number of deleted states
 */
export async function cleanupOldConversationStates() {
  const db = getDatabase();
  const stmt = db.prepare(`
    DELETE FROM conversation_states
    WHERE status IN ('completed', 'cancelled')
      AND updated_at < datetime('now', '-30 days')
  `);
  
  const result = stmt.run();
  return result.changes;
}

