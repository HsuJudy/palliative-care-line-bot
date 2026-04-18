/**
 * User Session Service
 * Handles storing and retrieving LINE User ID to Patient ID mappings
 * Used for authenticating users and mapping them to FHIR Patient resources
 * @module services/userSessionService
 */

import { getDatabase } from '../database/db.js';
import { randomUUID } from 'crypto';

// Initialize the user_sessions table
let isInitialized = false;

/**
 * Initialize user_sessions table in database
 */
function initializeTable() {
  if (isInitialized) return;
  
  const db = getDatabase();
  
  // Create user_sessions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_sessions (
      id VARCHAR(255) PRIMARY KEY,
      line_user_id VARCHAR(255) NOT NULL UNIQUE,
      patient_id VARCHAR(255) NOT NULL,
      fhir_server_url VARCHAR(500),
      last_accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      expires_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_user_sessions_line_user_id ON user_sessions(line_user_id);
    CREATE INDEX IF NOT EXISTS idx_user_sessions_patient_id ON user_sessions(patient_id);
    CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);
  `);
  
  isInitialized = true;
}

/**
 * Create or update user session (LINE User ID → Patient ID mapping)
 * @param {string} lineUserId - LINE User ID
 * @param {string} patientId - FHIR Patient ID
 * @param {Object} [options] - Additional options
 * @param {string} [options.fhirServerUrl] - FHIR server URL
 * @param {number} [options.expiresInDays] - Session expiration in days (default: 90 days)
 * @returns {Object} Session object
 */
export function createOrUpdateSession(lineUserId, patientId, options = {}) {
  initializeTable();
  
  const db = getDatabase();
  const { fhirServerUrl = null, expiresInDays = 90 } = options;
  
  // Calculate expiration date
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiresInDays);
  
  // Check if session already exists
  const existing = db.prepare('SELECT id FROM user_sessions WHERE line_user_id = ?').get(lineUserId);
  
  if (existing) {
    // Update existing session
    const updateStmt = db.prepare(`
      UPDATE user_sessions 
      SET patient_id = ?,
          fhir_server_url = ?,
          last_accessed_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP,
          expires_at = ?
      WHERE line_user_id = ?
    `);
    
    updateStmt.run(patientId, fhirServerUrl, expiresAt.toISOString(), lineUserId);
    
    // Return updated session
    return getSessionByLineUserId(lineUserId);
  } else {
    // Create new session
    const id = randomUUID();
    const insertStmt = db.prepare(`
      INSERT INTO user_sessions (
        id, line_user_id, patient_id, fhir_server_url, expires_at
      ) VALUES (?, ?, ?, ?, ?)
    `);
    
    insertStmt.run(id, lineUserId, patientId, fhirServerUrl, expiresAt.toISOString());
    
    return getSessionByLineUserId(lineUserId);
  }
}

/**
 * Get patient ID for a LINE User ID
 * @param {string} lineUserId - LINE User ID
 * @returns {string|null} Patient ID or null if not found or expired
 */
export function getPatientIdByLineUserId(lineUserId) {
  initializeTable();
  
  const db = getDatabase();
  const session = db.prepare(`
    SELECT patient_id, expires_at 
    FROM user_sessions 
    WHERE line_user_id = ? 
      AND (expires_at IS NULL OR expires_at > datetime('now'))
  `).get(lineUserId);
  
  if (!session) {
    return null;
  }
  
  // Update last accessed time
  db.prepare(`
    UPDATE user_sessions 
    SET last_accessed_at = CURRENT_TIMESTAMP 
    WHERE line_user_id = ?
  `).run(lineUserId);
  
  return session.patient_id;
}

/**
 * Get full session by LINE User ID
 * @param {string} lineUserId - LINE User ID
 * @returns {Object|null} Session object or null if not found
 */
export function getSessionByLineUserId(lineUserId) {
  initializeTable();
  
  const db = getDatabase();
  const session = db.prepare(`
    SELECT * FROM user_sessions 
    WHERE line_user_id = ? 
      AND (expires_at IS NULL OR expires_at > datetime('now'))
  `).get(lineUserId);
  
  return session || null;
}

/**
 * Get LINE User IDs for a Patient ID (for finding all family members)
 * @param {string} patientId - FHIR Patient ID
 * @returns {Array<string>} Array of LINE User IDs
 */
export function getLineUserIdsByPatientId(patientId) {
  initializeTable();
  
  const db = getDatabase();
  const sessions = db.prepare(`
    SELECT line_user_id 
    FROM user_sessions 
    WHERE patient_id = ? 
      AND (expires_at IS NULL OR expires_at > datetime('now'))
  `).all(patientId);
  
  return sessions.map(s => s.line_user_id);
}

/**
 * Delete user session (for logout or PDPA compliance)
 * @param {string} lineUserId - LINE User ID
 * @returns {boolean} Whether session was deleted
 */
export function deleteSession(lineUserId) {
  initializeTable();
  
  const db = getDatabase();
  const result = db.prepare('DELETE FROM user_sessions WHERE line_user_id = ?').run(lineUserId);
  
  return result.changes > 0;
}

/**
 * Clean up expired sessions (should be called periodically)
 * @returns {number} Number of sessions deleted
 */
export function cleanupExpiredSessions() {
  initializeTable();
  
  const db = getDatabase();
  const result = db.prepare(`
    DELETE FROM user_sessions 
    WHERE expires_at IS NOT NULL AND expires_at <= datetime('now')
  `).run();
  
  return result.changes;
}

/**
 * Check if user has an active session
 * @param {string} lineUserId - LINE User ID
 * @returns {boolean} Whether user has an active session
 */
export function hasActiveSession(lineUserId) {
  return getPatientIdByLineUserId(lineUserId) !== null;
}

