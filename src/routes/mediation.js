/**
 * Mediation API Routes
 * @module routes/mediation
 */

import express from 'express';
import { analyzeMediationRequest, compareMedicalOptions } from '../services/mediationService.js';
import { getDatabase } from '../database/db.js';
import { generateId } from '../utils/idGenerator.js';

const router = express.Router();

/**
 * POST /api/mediation/analyze
 * Analyze user message and detect conflict, return mediation result
 */
router.post('/analyze', async (req, res) => {
  try {
    const { userId, message, patientId } = req.body;

    if (!userId || !message) {
      return res.status(400).json({
        error: '缺少必要參數：userId 和 message 為必填',
      });
    }

    // Note: FHIR client should be passed from authenticated session
    // For now, we'll analyze without FHIR data if client is not available
    const fhirClient = req.fhirClient || null;

    const result = await analyzeMediationRequest(
      userId,
      message,
      patientId || null,
      fhirClient
    );

    res.json(result);
  } catch (error) {
    console.error('Error analyzing mediation request:', error);
    res.status(500).json({
      error: '分析調解請求時發生錯誤',
      message: error.message,
    });
  }
});

/**
 * POST /api/mediation/compare-options
 * Generate comparison of palliative care options
 */
router.post('/compare-options', async (req, res) => {
  try {
    const { patientId, options } = req.body;

    if (!options || !Array.isArray(options) || options.length === 0) {
      return res.status(400).json({
        error: '缺少必要參數：options 必須為非空陣列',
      });
    }

    const comparison = compareMedicalOptions(options);

    res.json({
      comparison: comparison.comparison,
      options: comparison.options,
    });
  } catch (error) {
    console.error('Error comparing options:', error);
    res.status(500).json({
      error: '生成選項對比時發生錯誤',
      message: error.message,
    });
  }
});

/**
 * POST /api/mediation/log
 * Log mediation session for social worker reference
 */
router.post('/log', async (req, res) => {
  try {
    const { mediationId, userSelection, contactedSocialWorker } = req.body;

    if (!mediationId) {
      return res.status(400).json({
        error: '缺少必要參數：mediationId 為必填',
      });
    }

    const db = getDatabase();
    const logId = generateId('log');

    // Note: In a real implementation, we would retrieve the mediation session data
    // For now, we'll store what's provided in the request
    const insertLog = db.prepare(`
      INSERT INTO mediation_logs (
        id, user_id, patient_id, trigger_context,
        fhir_observations, options_presented, user_selection,
        contacted_social_worker, triggered_by, weekly_report_reference, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    insertLog.run(
      logId,
      req.body.userId || 'unknown', // Should come from authenticated session
      req.body.patientId || null,
      JSON.stringify(req.body.triggerContext || {}),
      JSON.stringify(req.body.fhirObservations || {}),
      JSON.stringify(req.body.optionsPresented || {}),
      userSelection || null,
      contactedSocialWorker || false,
      req.body.triggeredBy || null, // 'weekly_report', 'user_request', 'keyword_detection'
      req.body.weeklyReportReference || null // Format: patientId-weekStartDate
    );

    res.json({
      status: 'success',
      logId,
    });
  } catch (error) {
    console.error('Error logging mediation session:', error);
    res.status(500).json({
      error: '記錄調解歷程時發生錯誤',
      message: error.message,
    });
  }
});

/**
 * GET /api/mediation/logs
 * Get mediation logs for a user (for social worker reference)
 */
router.get('/logs', async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({
        error: '缺少必要參數：userId 為必填',
      });
    }

    const db = getDatabase();
    const getLogs = db.prepare(`
      SELECT * FROM mediation_logs
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 50
    `);

    const logs = getLogs.all(userId);

    res.json({
      logs: logs.map(log => ({
        ...log,
        trigger_context: JSON.parse(log.trigger_context || '{}'),
        fhir_observations: JSON.parse(log.fhir_observations || '[]'),
        options_presented: JSON.parse(log.options_presented || '{}'),
      })),
    });
  } catch (error) {
    console.error('Error fetching mediation logs:', error);
    res.status(500).json({
      error: '取得調解歷程時發生錯誤',
      message: error.message,
    });
  }
});

export default router;

