/**
 * Security Routes
 * Handles TOTP 2FA setup, verification, and management
 * @module routes/security
 */

import express from 'express';
import { getDatabase } from '../database/db.js';
import {
  generateSecret,
  generateQRCode,
  verifyToken,
  encryptSecret,
  decryptSecret,
  formatEncryptedSecretForStorage,
  parseEncryptedSecretFromStorage
} from '../services/totpService.js';
import crypto from 'crypto';

const router = express.Router();

/**
 * Get client IP address from request
 * @param {Object} req - Express request object
 * @returns {string} IP address
 */
function getClientIp(req) {
  return req.ip || 
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.connection?.remoteAddress ||
    'unknown';
}

/**
 * Log gatekeeper authentication attempt
 * @param {number} gatekeeperId - Gatekeeper database ID
 * @param {string} recordingId - Recording ID (optional)
 * @param {string} action - Action type (e.g., 'unlock', 'setup', 'verify')
 * @param {boolean} success - Whether authentication was successful
 * @param {string} ipAddress - IP address
 * @param {string} errorMessage - Error message (if failed)
 */
function logGatekeeperAuth(gatekeeperId, recordingId, action, success, ipAddress, errorMessage = null) {
  // Skip logging if gatekeeperId is null (gatekeeper not found)
  // as the database constraint requires a valid gatekeeper_id
  if (gatekeeperId === null) {
    return;
  }
  
  const db = getDatabase();
  const insertStmt = db.prepare(`
    INSERT INTO gatekeeper_auth_logs (
      gatekeeper_id, recording_id, action, ip_address, success, error_message
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  insertStmt.run(
    gatekeeperId,
    recordingId || null,
    action,
    ipAddress || null,
    success ? 1 : 0,
    errorMessage || null
  );
}

/**
 * POST /api/security/totp/setup
 * Initialize TOTP for a gatekeeper (generate secret and QR Code)
 * Body: { userId: string }
 */
router.post('/totp/setup', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：userId'
      });
    }
    
    const db = getDatabase();
    
    // Check if gatekeeper already has TOTP setup
    const existing = db.prepare(`
      SELECT id, totp_secret, is_active FROM gatekeepers WHERE user_id = ?
    `).get(userId);
    
    if (existing && existing.is_active === 1) {
      // Gatekeeper already has active TOTP, return existing setup info
      // For security, we don't return the secret again, but we can generate a new QR code if needed
      return res.status(400).json({
        status: 'error',
        message: '此守門人已設定 TOTP。如需重新設定，請先停用現有設定。'
      });
    }
    
    // Generate new TOTP secret
    const secret = generateSecret();
    
    // Encrypt secret for storage
    const encrypted = await encryptSecret(secret);
    const encryptedSecretString = formatEncryptedSecretForStorage(encrypted);
    
    // Generate QR Code
    const qrCodeDataUrl = await generateQRCode(secret, userId);
    
    // Store in database (upsert)
    if (existing) {
      // Update existing record
      const updateStmt = db.prepare(`
        UPDATE gatekeepers 
        SET totp_secret = ?, is_active = 1, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
      `);
      updateStmt.run(encryptedSecretString, userId);
      
      // Log setup action
      logGatekeeperAuth(existing.id, null, 'setup', true, getClientIp(req));
      
      return res.json({
        status: 'success',
        qrCode: qrCodeDataUrl,
        secret: secret, // Return plain secret only during setup for QR code scanning
        message: 'TOTP 設定已更新'
      });
    } else {
      // Insert new record
      const insertStmt = db.prepare(`
        INSERT INTO gatekeepers (user_id, totp_secret, is_active)
        VALUES (?, ?, 1)
      `);
      const result = insertStmt.run(userId, encryptedSecretString);
      
      // Log setup action
      logGatekeeperAuth(result.lastInsertRowid, null, 'setup', true, getClientIp(req));
      
      return res.json({
        status: 'success',
        qrCode: qrCodeDataUrl,
        secret: secret, // Return plain secret only during setup for QR code scanning
        message: 'TOTP 設定已建立'
      });
    }
  } catch (error) {
    console.error('TOTP setup error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'TOTP 設定失敗'
    });
  }
});

/**
 * POST /api/security/totp/verify
 * Verify TOTP token (for testing setup or authentication)
 * Body: { userId: string, token: string, recordingId?: string }
 */
router.post('/totp/verify', async (req, res) => {
  try {
    const { userId, token, recordingId } = req.body;
    
    if (!userId || !token) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：userId, token'
      });
    }
    
    const db = getDatabase();
    
    // Get gatekeeper record
    const gatekeeper = db.prepare(`
      SELECT id, totp_secret, is_active FROM gatekeepers WHERE user_id = ?
    `).get(userId);
    
    if (!gatekeeper) {
      logGatekeeperAuth(null, recordingId || null, 'verify', false, getClientIp(req), '守門人未設定 TOTP');
      return res.status(404).json({
        status: 'error',
        message: '此守門人尚未設定 TOTP'
      });
    }
    
    if (gatekeeper.is_active !== 1) {
      logGatekeeperAuth(gatekeeper.id, recordingId || null, 'verify', false, getClientIp(req), 'TOTP 已停用');
      return res.status(400).json({
        status: 'error',
        message: 'TOTP 已停用'
      });
    }
    
    // Decrypt secret
    const encryptedParts = parseEncryptedSecretFromStorage(gatekeeper.totp_secret);
    const secret = await decryptSecret(
      encryptedParts.encryptedData,
      encryptedParts.iv,
      encryptedParts.tag,
      encryptedParts.checksum
    );
    
    // Verify token
    const isValid = verifyToken(secret, token);
    
    // Log verification attempt
    logGatekeeperAuth(
      gatekeeper.id,
      recordingId || null,
      recordingId ? 'unlock' : 'verify',
      isValid,
      getClientIp(req),
      isValid ? null : 'TOTP token 驗證失敗'
    );
    
    if (!isValid) {
      return res.status(401).json({
        status: 'error',
        message: 'TOTP token 驗證失敗，請檢查您的驗證碼是否正確'
      });
    }
    
    return res.json({
      status: 'success',
      verified: true,
      message: 'TOTP token 驗證成功'
    });
  } catch (error) {
    console.error('TOTP verify error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'TOTP 驗證失敗'
    });
  }
});

/**
 * POST /api/security/totp/disable
 * Disable TOTP for a gatekeeper
 * Body: { userId: string }
 */
router.post('/totp/disable', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：userId'
      });
    }
    
    const db = getDatabase();
    
    // Get gatekeeper record
    const gatekeeper = db.prepare(`
      SELECT id, is_active FROM gatekeepers WHERE user_id = ?
    `).get(userId);
    
    if (!gatekeeper) {
      return res.status(404).json({
        status: 'error',
        message: '此守門人尚未設定 TOTP'
      });
    }
    
    // Disable TOTP (soft delete by setting is_active = 0)
    const updateStmt = db.prepare(`
      UPDATE gatekeepers 
      SET is_active = 0, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `);
    updateStmt.run(userId);
    
    // Log disable action
    logGatekeeperAuth(gatekeeper.id, null, 'disable', true, getClientIp(req));
    
    return res.json({
      status: 'success',
      message: 'TOTP 已停用'
    });
  } catch (error) {
    console.error('TOTP disable error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'TOTP 停用失敗'
    });
  }
});

/**
 * GET /api/security/totp/status
 * Check TOTP setup status for a gatekeeper
 * Query: ?userId=string
 */
router.get('/totp/status', (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：userId'
      });
    }
    
    const db = getDatabase();
    
    const gatekeeper = db.prepare(`
      SELECT id, is_active, created_at, updated_at 
      FROM gatekeepers 
      WHERE user_id = ?
    `).get(userId);
    
    if (!gatekeeper) {
      return res.json({
        status: 'success',
        isSetup: false,
        isActive: false
      });
    }
    
    return res.json({
      status: 'success',
      isSetup: true,
      isActive: gatekeeper.is_active === 1,
      createdAt: gatekeeper.created_at,
      updatedAt: gatekeeper.updated_at
    });
  } catch (error) {
    console.error('TOTP status error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '查詢 TOTP 狀態失敗'
    });
  }
});

export default router;

