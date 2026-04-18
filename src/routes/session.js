/**
 * User Session API Routes
 * Handles LINE User ID to Patient ID mapping
 * @module routes/session
 */

import express from 'express';
import {
  createOrUpdateSession,
  getPatientIdByLineUserId,
  getSessionByLineUserId,
  deleteSession,
  hasActiveSession,
} from '../services/userSessionService.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { trackFhirAuthCompleted } from '../services/analyticsService.js';
import { logError } from '../utils/logger.js';

const router = express.Router();

/**
 * POST /api/session
 * Create or update user session (called from LIFF app after SMART on FHIR authentication)
 * Body: { lineUserId: string, patientId: string, fhirServerUrl?: string }
 */
router.post('/', async (req, res, next) => {
  try {
    const { lineUserId, patientId, fhirServerUrl } = req.body;
    
    if (!lineUserId || !patientId) {
      return res.status(400).json({
        error: 'Missing required parameters',
        message: 'lineUserId and patientId are required',
      });
    }
    
    // Create or update session
    const session = createOrUpdateSession(lineUserId, patientId, {
      fhirServerUrl: fhirServerUrl || process.env.FHIR_SERVER_URL || null,
    });
    
    // Phase 4.1: 追蹤 FHIR 授權完成事件
    trackFhirAuthCompleted(lineUserId, { patientId }).catch(error => {
      logError(error, {
        userId: lineUserId,
        context: 'track_fhir_auth_completed',
        patientId,
      });
    });
    
    res.json({
      success: true,
      session: {
        id: session.id,
        lineUserId: session.line_user_id,
        patientId: session.patient_id,
        expiresAt: session.expires_at,
      },
      message: 'Session created/updated successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/session/:lineUserId
 * Get session information for a LINE User ID
 */
router.get('/:lineUserId', async (req, res, next) => {
  try {
    const { lineUserId } = req.params;
    
    const session = getSessionByLineUserId(lineUserId);
    
    if (!session) {
      return res.status(404).json({
        error: 'Session not found',
        message: 'No active session found for this LINE User ID',
      });
    }
    
    res.json({
      success: true,
      session: {
        id: session.id,
        lineUserId: session.line_user_id,
        patientId: session.patient_id,
        fhirServerUrl: session.fhir_server_url,
        lastAccessedAt: session.last_accessed_at,
        expiresAt: session.expires_at,
        createdAt: session.created_at,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/session/:lineUserId/patient-id
 * Get patient ID for a LINE User ID (simplified endpoint)
 */
router.get('/:lineUserId/patient-id', async (req, res, next) => {
  try {
    const { lineUserId } = req.params;
    
    const patientId = getPatientIdByLineUserId(lineUserId);
    
    if (!patientId) {
      return res.status(404).json({
        error: 'Session not found',
        message: 'No active session found for this LINE User ID',
      });
    }
    
    res.json({
      success: true,
      patientId,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/session/:lineUserId
 * Delete user session (logout)
 */
router.delete('/:lineUserId', async (req, res, next) => {
  try {
    const { lineUserId } = req.params;
    
    const deleted = deleteSession(lineUserId);
    
    if (!deleted) {
      return res.status(404).json({
        error: 'Session not found',
        message: 'No session found for this LINE User ID',
      });
    }
    
    res.json({
      success: true,
      message: 'Session deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/session/:lineUserId/check
 * Check if user has an active session
 */
router.get('/:lineUserId/check', async (req, res, next) => {
  try {
    const { lineUserId } = req.params;
    
    const hasSession = hasActiveSession(lineUserId);
    
    res.json({
      success: true,
      hasSession,
    });
  } catch (error) {
    next(error);
  }
});

export default router;

