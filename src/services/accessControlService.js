/**
 * Access Control Service
 * Handles user authorization, access logging, and rate limiting
 * Complies with Taiwan PDPA requirements
 * @module services/accessControlService
 */

import { getDatabase } from '../database/db.js';
import crypto from 'crypto';
import {
  verifyToken,
  decryptSecret,
  parseEncryptedSecretFromStorage
} from './totpService.js';

/**
 * Initialize access control tables in database
 */
export function initializeAccessControl() {
  const db = getDatabase();
  
  // Create access_logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS access_logs (
      id VARCHAR(255) PRIMARY KEY,
      recording_id VARCHAR(255) NOT NULL,
      user_id VARCHAR(255) NOT NULL,
      action VARCHAR(20) NOT NULL CHECK(action IN ('encrypt', 'decrypt', 'view', 'delete')),
      file_type VARCHAR(50) NOT NULL CHECK(file_type IN ('audio', 'transcription', 'emotion_analysis')),
      ip_address VARCHAR(45),
      user_agent TEXT,
      success BOOLEAN DEFAULT TRUE,
      error_message TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_access_logs_recording_id ON access_logs(recording_id);
    CREATE INDEX IF NOT EXISTS idx_access_logs_user_id ON access_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_access_logs_created_at ON access_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_access_logs_action ON access_logs(action);
  `);
}

/**
 * Check if user is an administrator
 * @param {string} userId - LINE User ID
 * @returns {boolean} Whether user is an administrator
 */
function isAdministrator(userId) {
  if (!userId) {
    return false;
  }
  
  // Check against environment variable for admin user IDs
  // Format: ADMIN_USER_IDS=userId1,userId2,userId3
  const adminUserIds = process.env.ADMIN_USER_IDS;
  if (!adminUserIds) {
    return false;
  }
  
  const adminList = adminUserIds.split(',').map(id => id.trim());
  return adminList.includes(userId);
}

/**
 * Check if user has permission to access recording
 * @param {string} userId - LINE User ID
 * @param {string} recordingId - Recording ID
 * @returns {Promise<boolean>} Whether user has permission
 */
export async function checkAccessPermission(userId, recordingId) {
  if (!userId || !recordingId) {
    return false;
  }
  
  const db = getDatabase();
  
  // 1. System administrators have full access
  if (isAdministrator(userId)) {
    return true;
  }
  
  // 2. Check if user is the recorder (who created a trigger for this recording)
  // The recorder is the user_id in legacy_triggers table
  const recorderCheck = db.prepare(`
    SELECT user_id FROM legacy_triggers 
    WHERE recording_id = ? AND user_id = ?
    LIMIT 1
  `).get(recordingId, userId);
  
  if (recorderCheck) {
    return true;
  }
  
  // 3. Check if user is a gatekeeper for this recording
  const gatekeeperCheck = db.prepare(`
    SELECT gatekeeper_id FROM legacy_triggers 
    WHERE recording_id = ? AND gatekeeper_id = ?
    LIMIT 1
  `).get(recordingId, userId);
  
  if (gatekeeperCheck) {
    return true;
  }
  
  // 4. Check if user is in the recipient list (family members)
  const triggerRecords = db.prepare(`
    SELECT recipient_ids_json, recipient_ids 
    FROM legacy_triggers 
    WHERE recording_id = ?
  `).all(recordingId);
  
  for (const record of triggerRecords) {
    try {
      // Try new format first (JSON with roles)
      if (record.recipient_ids_json) {
        const recipients = JSON.parse(record.recipient_ids_json);
        if (Array.isArray(recipients)) {
          for (const recipient of recipients) {
            const recipientId = typeof recipient === 'string' ? recipient : recipient.userId;
            if (recipientId === userId) {
              return true;
            }
          }
        }
      }
      
      // Fallback to old format (simple array)
      if (record.recipient_ids) {
        const recipientIds = JSON.parse(record.recipient_ids);
        if (Array.isArray(recipientIds) && recipientIds.includes(userId)) {
          return true;
        }
      }
    } catch (parseError) {
      // Invalid JSON, skip this record
      console.warn(`Failed to parse recipient IDs for recording ${recordingId}:`, parseError);
    }
  }
  
  // 5. Check if recording was created by this user (via encrypted_files access log)
  // If user encrypted the file, they should have access
  const encryptLog = db.prepare(`
    SELECT user_id FROM access_logs 
    WHERE recording_id = ? AND user_id = ? AND action = 'encrypt'
    LIMIT 1
  `).get(recordingId, userId);
  
  if (encryptLog) {
    return true;
  }
  
  // No permission found
  return false;
}

/**
 * Log access attempt
 * @param {Object} logData - Access log data
 * @returns {Promise<string>} Log ID
 */
export async function logAccess(logData) {
  const {
    recordingId,
    userId,
    action,
    fileType,
    ipAddress = null,
    userAgent = null,
    success = true,
    errorMessage = null
  } = logData;
  
  if (!recordingId || !userId || !action || !fileType) {
    throw new Error('缺少必要的日誌資料');
  }
  
  if (!['encrypt', 'decrypt', 'view', 'delete'].includes(action)) {
    throw new Error(`無效的操作類型：${action}`);
  }
  
  if (!['audio', 'transcription', 'emotion_analysis'].includes(fileType)) {
    throw new Error(`無效的檔案類型：${fileType}`);
  }
  
  const db = getDatabase();
  const logId = `log_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  
  const insertStmt = db.prepare(`
    INSERT INTO access_logs (
      id, recording_id, user_id, action, file_type,
      ip_address, user_agent, success, error_message
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  insertStmt.run(
    logId,
    recordingId,
    userId,
    action,
    fileType,
    ipAddress,
    userAgent,
    success ? 1 : 0,
    errorMessage
  );
  
  return logId;
}

/**
 * Get access logs for a recording
 * @param {string} recordingId - Recording ID
 * @param {Object} options - Query options
 * @returns {Promise<Array>} Array of access logs
 */
export function getAccessLogs(recordingId, options = {}) {
  const {
    limit = 100,
    offset = 0,
    action = null,
    userId = null
  } = options;
  
  const db = getDatabase();
  
  let query = 'SELECT * FROM access_logs WHERE recording_id = ?';
  const params = [recordingId];
  
  if (action) {
    query += ' AND action = ?';
    params.push(action);
  }
  
  if (userId) {
    query += ' AND user_id = ?';
    params.push(userId);
  }
  
  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  
  const logs = db.prepare(query).all(...params);
  
  return logs.map(log => ({
    id: log.id,
    recordingId: log.recording_id,
    userId: log.user_id,
    action: log.action,
    fileType: log.file_type,
    ipAddress: log.ip_address,
    userAgent: log.user_agent,
    success: log.success === 1,
    errorMessage: log.error_message,
    createdAt: log.created_at
  }));
}

/**
 * Get access logs for a user
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Array>} Array of access logs
 */
export function getUserAccessLogs(userId, options = {}) {
  const {
    limit = 100,
    offset = 0,
    action = null
  } = options;
  
  const db = getDatabase();
  
  let query = 'SELECT * FROM access_logs WHERE user_id = ?';
  const params = [userId];
  
  if (action) {
    query += ' AND action = ?';
    params.push(action);
  }
  
  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  
  const logs = db.prepare(query).all(...params);
  
  return logs.map(log => ({
    id: log.id,
    recordingId: log.recording_id,
    userId: log.user_id,
    action: log.action,
    fileType: log.file_type,
    ipAddress: log.ip_address,
    userAgent: log.user_agent,
    success: log.success === 1,
    errorMessage: log.error_message,
    createdAt: log.created_at
  }));
}

/**
 * Check rate limit for user actions (simple in-memory implementation)
 * For production, use Redis or similar
 * @param {string} userId - User ID
 * @param {string} action - Action type
 * @param {number} maxRequests - Maximum requests per window
 * @param {number} windowMs - Time window in milliseconds
 * @returns {Promise<boolean>} Whether request is allowed
 */
const rateLimitStore = new Map();

export async function checkRateLimit(userId, action, maxRequests = 100, windowMs = 60000) {
  const key = `${userId}:${action}`;
  const now = Date.now();
  
  // Clean up expired entries
  for (const [k, v] of rateLimitStore.entries()) {
    if (now - v.windowStart > windowMs) {
      rateLimitStore.delete(k);
    }
  }
  
  const entry = rateLimitStore.get(key);
  
  if (!entry || now - entry.windowStart > windowMs) {
    // New window
    rateLimitStore.set(key, {
      windowStart: now,
      count: 1
    });
    return true;
  }
  
  if (entry.count >= maxRequests) {
    return false;
  }
  
  entry.count++;
  return true;
}

/**
 * Clean up old access logs based on retention policy
 * @param {number} retentionDays - Number of days to retain logs (default: 90 days)
 * @returns {number} Number of logs deleted
 */
export function cleanupOldAccessLogs(retentionDays = 90) {
  const db = getDatabase();
  
  // Calculate cutoff date
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
  const cutoffTimestamp = cutoffDate.toISOString();
  
  // Delete logs older than retention period
  const result = db.prepare(`
    DELETE FROM access_logs 
    WHERE created_at < ?
  `).run(cutoffTimestamp);
  
  return result.changes;
}

/**
 * Check if gatekeeper has TOTP setup and is active
 * @param {string} userId - LINE User ID
 * @returns {Object|null} Gatekeeper record with TOTP setup status
 */
export function getGatekeeperTOTPStatus(userId) {
  const db = getDatabase();
  const gatekeeper = db.prepare(`
    SELECT id, totp_secret, is_active 
    FROM gatekeepers 
    WHERE user_id = ? AND is_active = 1
  `).get(userId);
  
  return gatekeeper || null;
}

/**
 * Verify TOTP token for gatekeeper
 * @param {string} userId - LINE User ID
 * @param {string} token - TOTP token
 * @returns {Promise<boolean>} Whether token is valid
 */
export async function verifyGatekeeperTOTP(userId, token) {
  const gatekeeper = getGatekeeperTOTPStatus(userId);
  
  if (!gatekeeper) {
    return false; // No TOTP setup, cannot verify
  }
  
  try {
    // Decrypt secret
    const encryptedParts = parseEncryptedSecretFromStorage(gatekeeper.totp_secret);
    const secret = await decryptSecret(
      encryptedParts.encryptedData,
      encryptedParts.iv,
      encryptedParts.tag,
      encryptedParts.checksum
    );
    
    // Verify token
    return verifyToken(secret, token);
  } catch (error) {
    console.error('TOTP verification error:', error);
    return false;
  }
}

/**
 * Check if user is a gatekeeper and requires TOTP verification
 * @param {string} userId - User ID
 * @param {string} recordingId - Recording ID
 * @returns {boolean} Whether TOTP verification is required
 */
export function requiresTOTPVerification(userId, recordingId) {
  // Check if user is a gatekeeper for this recording
  const db = getDatabase();
  const gatekeeperCheck = db.prepare(`
    SELECT gatekeeper_id FROM legacy_triggers 
    WHERE recording_id = ? AND gatekeeper_id = ?
    LIMIT 1
  `).get(recordingId, userId);
  
  if (!gatekeeperCheck) {
    return false; // User is not a gatekeeper for this recording
  }
  
  // Check if gatekeeper has TOTP setup
  const totpStatus = getGatekeeperTOTPStatus(userId);
  return totpStatus !== null; // TOTP required if gatekeeper has it set up
}

/**
 * Authorize and log access attempt
 * @param {string} userId - User ID
 * @param {string} recordingId - Recording ID
 * @param {string} action - Action type
 * @param {string} fileType - File type
 * @param {Object} requestInfo - Request information (ip, userAgent)
 * @param {string} [totpToken] - TOTP token (required if gatekeeper has TOTP setup)
 * @returns {Promise<boolean>} Whether access is authorized
 */
export async function authorizeAndLog(userId, recordingId, action, fileType, requestInfo = {}, totpToken = null) {
  // Validate inputs
  if (!userId || !recordingId || !action || !fileType) {
    await logAccess({
      recordingId: recordingId || 'unknown',
      userId: (userId && userId.trim()) ? userId : 'unknown',
      action: action || 'unknown',
      fileType: fileType || 'unknown',
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
      success: false,
      errorMessage: 'Missing required parameters'
    });
    return false;
  }
  
  // Check rate limit
  const rateLimitAllowed = await checkRateLimit(userId, action);
  if (!rateLimitAllowed) {
    await logAccess({
      recordingId,
      userId,
      action,
      fileType,
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
      success: false,
      errorMessage: 'Rate limit exceeded'
    });
    return false;
  }
  
  // Check permission
  const hasPermission = await checkAccessPermission(userId, recordingId);
  if (!hasPermission) {
    await logAccess({
      recordingId,
      userId,
      action,
      fileType,
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
      success: false,
      errorMessage: 'Access denied: insufficient permissions'
    });
    return false;
  }
  
  // Check if TOTP verification is required (for gatekeepers)
  if (requiresTOTPVerification(userId, recordingId)) {
    if (!totpToken) {
      // Log failed attempt (TOTP required but not provided)
      const db = getDatabase();
      const gatekeeper = db.prepare(`
        SELECT id FROM gatekeepers WHERE user_id = ? AND is_active = 1
      `).get(userId);
      
      if (gatekeeper) {
        // Log to gatekeeper_auth_logs
        const logStmt = db.prepare(`
          INSERT INTO gatekeeper_auth_logs (
            gatekeeper_id, recording_id, action, ip_address, success, error_message
          ) VALUES (?, ?, ?, ?, 0, ?)
        `);
        logStmt.run(
          gatekeeper.id,
          recordingId,
          'unlock',
          requestInfo.ipAddress || null,
          'TOTP token 未提供'
        );
      }
      
      await logAccess({
        recordingId,
        userId,
        action,
        fileType,
        ipAddress: requestInfo.ipAddress,
        userAgent: requestInfo.userAgent,
        success: false,
        errorMessage: 'Access denied: TOTP token required'
      });
      return false;
    }
    
    // Verify TOTP token
    const totpValid = await verifyGatekeeperTOTP(userId, totpToken);
    if (!totpValid) {
      // Log failed TOTP verification
      const db = getDatabase();
      const gatekeeper = db.prepare(`
        SELECT id FROM gatekeepers WHERE user_id = ? AND is_active = 1
      `).get(userId);
      
      if (gatekeeper) {
        const logStmt = db.prepare(`
          INSERT INTO gatekeeper_auth_logs (
            gatekeeper_id, recording_id, action, ip_address, success, error_message
          ) VALUES (?, ?, ?, ?, 0, ?)
        `);
        logStmt.run(
          gatekeeper.id,
          recordingId,
          'unlock',
          requestInfo.ipAddress || null,
          'TOTP token 驗證失敗'
        );
      }
      
      await logAccess({
        recordingId,
        userId,
        action,
        fileType,
        ipAddress: requestInfo.ipAddress,
        userAgent: requestInfo.userAgent,
        success: false,
        errorMessage: 'Access denied: TOTP token verification failed'
      });
      return false;
    }
    
    // Log successful TOTP verification
    const db = getDatabase();
    const gatekeeper = db.prepare(`
      SELECT id FROM gatekeepers WHERE user_id = ? AND is_active = 1
    `).get(userId);
    
    if (gatekeeper) {
      const logStmt = db.prepare(`
        INSERT INTO gatekeeper_auth_logs (
          gatekeeper_id, recording_id, action, ip_address, success, error_message
        ) VALUES (?, ?, ?, ?, 1, NULL)
      `);
      logStmt.run(
        gatekeeper.id,
        recordingId,
        'unlock',
        requestInfo.ipAddress || null
      );
    }
  }
  
  // Log successful authorization
  await logAccess({
    recordingId,
    userId,
    action,
    fileType,
    ipAddress: requestInfo.ipAddress,
    userAgent: requestInfo.userAgent,
    success: true
  });
  
  return true;
}

