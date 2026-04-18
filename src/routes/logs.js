/**
 * Logs API Routes
 * Phase 2.4: Handle error logging for FHIR authorization
 * @module routes/logs
 */

import express from 'express';
import { logError } from '../utils/logger.js';

const router = express.Router();

/**
 * POST /api/logs/fhir-auth-error
 * Log FHIR authorization errors for analysis
 * Body: { errorType: string, errorMessage: string, timestamp: string, userAgent?: string, url?: string }
 */
router.post('/fhir-auth-error', async (req, res, next) => {
  try {
    const { errorType, errorMessage, timestamp, userAgent, url } = req.body;
    
    // Validate required fields - convert to string if needed
    const errorTypeStr = errorType ? String(errorType) : null;
    const errorMessageStr = errorMessage ? String(errorMessage) : null;
    
    if (!errorTypeStr || !errorMessageStr) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'errorType and errorMessage are required',
      });
    }
    
    // Log error using existing logger
    const error = new Error(errorMessageStr);
    error.name = errorTypeStr;
    
    logError(error, {
      context: 'fhir_auth_error',
      errorType: errorTypeStr,
      timestamp: timestamp || new Date().toISOString(),
      userAgent,
      url,
    });
    
    // Return success (non-blocking logging)
    res.json({
      success: true,
      message: 'Error logged successfully',
    });
  } catch (error) {
    // Don't fail if logging fails
    console.error('Failed to log FHIR auth error:', error);
    res.status(500).json({
      error: 'Logging failed',
      message: 'Error could not be logged, but this is non-critical',
    });
  }
});

export default router;

