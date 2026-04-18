/**
 * User State Service
 * Manages user state tracking and transitions with database persistence
 * @module services/userStateService
 */

import { getDatabase } from '../database/db.js';
import {
  UserState,
  canTransition,
  getPendingActionsForState,
  isValidState,
} from '../models/userState.js';

/**
 * Get user's current state
 * @param {string} userId - LINE User ID
 * @returns {Promise<Object|null>} User state object or null if not found
 */
export async function getUserState(userId) {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT user_id as userId, current_state as currentState, previous_state as previousState,
           state_data as stateData, created_at as createdAt, updated_at as updatedAt
    FROM user_states
    WHERE user_id = ?
  `);

  const row = stmt.get(userId);

  if (!row) {
    return null;
  }

  // Parse state_data JSON
  try {
    row.stateData = row.stateData
      ? (typeof row.stateData === 'string' ? JSON.parse(row.stateData) : row.stateData)
      : {};
  } catch (error) {
    console.error('Error parsing state_data:', error);
    row.stateData = {};
  }

  return row;
}

/**
 * Set user state (with transition validation)
 * @param {string} userId - LINE User ID
 * @param {string} newState - New state to set
 * @param {Object} [data={}] - Optional state data to store
 * @param {boolean} [skipValidation=false] - Skip transition validation (use with caution)
 * @returns {Promise<Object>} Updated state object
 * @throws {Error} If transition is invalid
 */
export async function setUserState(userId, newState, data = {}, skipValidation = false) {
  // Validate state
  if (!isValidState(newState)) {
    throw new Error(`Invalid state: ${newState}`);
  }

  const db = getDatabase();

  // Get current state
  const currentStateObj = await getUserState(userId);
  const currentState = currentStateObj?.currentState || null;

  // Validate transition (unless skipped)
  if (!skipValidation && currentState && !canTransition(currentState, newState)) {
    throw new Error(
      `Invalid state transition from ${currentState} to ${newState}`
    );
  }

  // Use transaction to ensure atomicity
  const transaction = db.transaction(() => {
    const stateDataJson = JSON.stringify(data);

    // If updating, we need to set previous_state to current_state first
    if (currentStateObj) {
      // Update previous_state to current_state before updating
      const updateStmt = db.prepare(`
        UPDATE user_states
        SET previous_state = current_state,
            current_state = ?,
            state_data = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
      `);
      updateStmt.run(newState, stateDataJson, userId);
    } else {
      // Insert new user state
      const insertStmt = db.prepare(`
        INSERT INTO user_states (user_id, current_state, previous_state, state_data, created_at, updated_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `);
      insertStmt.run(userId, newState, currentState, stateDataJson);
    }

    // Record state change history
    const historyStmt = db.prepare(`
      INSERT INTO user_state_history (user_id, previous_state, new_state, state_data, created_at)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    historyStmt.run(userId, currentState, newState, stateDataJson);

    return {
      userId,
      currentState: newState,
      previousState: currentState,
      stateData: data,
      createdAt: currentStateObj?.createdAt || new Date(),
      updatedAt: new Date(),
    };
  });

  return transaction();
}

/**
 * Initialize user state for a new user
 * @param {string} userId - LINE User ID
 * @param {Object} [data={}] - Optional initial state data
 * @returns {Promise<Object>} Initialized state object
 */
export async function initializeUserState(userId, data = {}) {
  return await setUserState(userId, UserState.NEW_USER, data, true);
}

/**
 * Get pending actions for a user
 * @param {string} userId - LINE User ID
 * @returns {Promise<string[]>} Array of pending action identifiers
 */
export async function getPendingActions(userId) {
  const stateObj = await getUserState(userId);

  if (!stateObj) {
    // New user, should select role
    return ['select_role'];
  }

  return getPendingActionsForState(stateObj.currentState);
}

/**
 * Get state history for a user
 * @param {string} userId - LINE User ID
 * @param {number} [limit=10] - Maximum number of history records to return
 * @returns {Promise<Object[]>} Array of state history records
 */
export async function getStateHistory(userId, limit = 10) {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, user_id as userId, previous_state as previousState,
           new_state as newState, state_data as stateData, created_at as createdAt
    FROM user_state_history
    WHERE user_id = ?
    ORDER BY id DESC
    LIMIT ?
  `);

  const rows = stmt.all(userId, limit);

  // Parse state_data JSON for each record
  return rows.map((row) => {
    try {
      row.stateData = row.stateData
        ? (typeof row.stateData === 'string' ? JSON.parse(row.stateData) : row.stateData)
        : {};
    } catch (error) {
      console.error('Error parsing state_data in history:', error);
      row.stateData = {};
    }
    return row;
  });
}

/**
 * Check if user has a specific state
 * @param {string} userId - LINE User ID
 * @param {string} state - State to check
 * @returns {Promise<boolean>} Whether user has the specified state
 */
export async function hasState(userId, state) {
  const stateObj = await getUserState(userId);
  return stateObj?.currentState === state;
}

/**
 * Update state data without changing state
 * @param {string} userId - LINE User ID
 * @param {Object} data - Data to update (will be merged with existing data)
 * @returns {Promise<Object>} Updated state object
 * @throws {Error} If user state not found
 */
export async function updateStateData(userId, data) {
  const currentStateObj = await getUserState(userId);

  if (!currentStateObj) {
    throw new Error(`User state not found for userId: ${userId}`);
  }

  const updatedData = {
    ...currentStateObj.stateData,
    ...data,
  };

  return await setUserState(
    userId,
    currentStateObj.currentState,
    updatedData,
    true // Skip validation since we're not changing state
  );
}

/**
 * Reset user state (for testing or admin purposes)
 * @param {string} userId - LINE User ID
 * @returns {Promise<Object>} Reset state object
 */
export async function resetUserState(userId) {
  return await setUserState(userId, UserState.NEW_USER, {}, true);
}

