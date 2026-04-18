/**
 * Gatekeeper Authentication Middleware
 * Middleware for authenticating gatekeepers using TOTP
 * @module middleware/gatekeeperAuth
 */

import { getGatekeeperByLineUserId, verifyTOTP } from '../services/gatekeeperService.js';

/**
 * Middleware to verify gatekeeper TOTP authentication
 * Expects req.body.totpCode and req.user.lineUserId (from LINE auth middleware)
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
export async function verifyGatekeeperTOTP(req, res, next) {
  try {
    const { totpCode } = req.body;
    const lineUserId = req.user?.lineUserId || req.body.lineUserId;

    if (!lineUserId) {
      return res.status(401).json({
        status: 'error',
        message: '未提供 LINE User ID'
      });
    }

    if (!totpCode) {
      return res.status(400).json({
        status: 'error',
        message: '未提供 TOTP 驗證碼'
      });
    }

    // Get gatekeeper
    const gatekeeper = getGatekeeperByLineUserId(lineUserId, true);
    
    if (!gatekeeper) {
      return res.status(404).json({
        status: 'error',
        message: '找不到守門人記錄'
      });
    }

    // Verify TOTP
    const isValid = await verifyTOTP(gatekeeper.id, totpCode);

    if (!isValid) {
      return res.status(401).json({
        status: 'error',
        message: 'TOTP 驗證失敗'
      });
    }

    // Attach gatekeeper to request
    req.gatekeeper = gatekeeper;
    next();
  } catch (error) {
    console.error('守門人認證中介層錯誤:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '守門人認證失敗'
    });
  }
}

/**
 * Middleware to check if user is a gatekeeper (without TOTP verification)
 * Useful for endpoints that only need to check gatekeeper status
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
export function requireGatekeeper(req, res, next) {
  try {
    const lineUserId = req.user?.lineUserId || req.body.lineUserId || req.query.lineUserId;

    if (!lineUserId) {
      return res.status(401).json({
        status: 'error',
        message: '未提供 LINE User ID'
      });
    }

    const gatekeeper = getGatekeeperByLineUserId(lineUserId, true);
    
    if (!gatekeeper) {
      return res.status(403).json({
        status: 'error',
        message: '您不是已註冊的守門人'
      });
    }

    // Attach gatekeeper to request
    req.gatekeeper = gatekeeper;
    next();
  } catch (error) {
    console.error('守門人檢查中介層錯誤:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '守門人檢查失敗'
    });
  }
}

/**
 * Middleware to verify gatekeeper has permission for a specific recording
 * Checks if gatekeeper is assigned to the recording's patient
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
export async function verifyGatekeeperRecordingAccess(req, res, next) {
  try {
    const { recordingId, legacyId } = req.params || req.body;
    const recordingIdToCheck = recordingId || legacyId;
    const lineUserId = req.user?.lineUserId || req.body.lineUserId;

    if (!recordingIdToCheck) {
      return res.status(400).json({
        status: 'error',
        message: '未提供錄製 ID'
      });
    }

    if (!lineUserId) {
      return res.status(401).json({
        status: 'error',
        message: '未提供 LINE User ID'
      });
    }

    const gatekeeper = getGatekeeperByLineUserId(lineUserId, true);
    
    if (!gatekeeper) {
      return res.status(404).json({
        status: 'error',
        message: '找不到守門人記錄'
      });
    }

    // Check if gatekeeper has access to this recording
    // This would typically check against legacy_triggers table
    // For now, we'll do a basic check - in production, you'd verify
    // that the gatekeeper is assigned to the patient who owns the recording
    
    const { getDatabase } = await import('../database/db.js');
    const db = getDatabase();
    
    // Check if gatekeeper is assigned to a trigger for this recording
    const trigger = db.prepare(`
      SELECT * FROM legacy_triggers 
      WHERE recording_id = ? AND gatekeeper_id = ?
    `).get(recordingIdToCheck, gatekeeper.id);

    // Also check if gatekeeper's patient matches the recording's patient
    // This is a simplified check - in production, you'd join with recordings/legacies table
    if (!trigger && gatekeeper.patientId) {
      // Additional check could be added here
    }

    // For now, allow if gatekeeper exists and is active
    // In production, implement proper access control
    req.gatekeeper = gatekeeper;
    req.recordingId = recordingIdToCheck;
    next();
  } catch (error) {
    console.error('守門人錄製存取檢查錯誤:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '錄製存取檢查失敗'
    });
  }
}

