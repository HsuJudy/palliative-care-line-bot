/**
 * Clinical Condition API Routes
 * Handles clinical condition queries and decision rights explanations
 */

import express from 'express';
import {
  getAllConditionsList,
  queryCondition,
  searchConditionsByKeyword,
} from '../services/clinicalConditionService.js';

const router = express.Router();

/**
 * GET /api/clinical/conditions
 * Get all clinical conditions list
 */
router.get('/conditions', async (req, res) => {
  try {
    const result = getAllConditionsList();
    res.json(result);
  } catch (error) {
    console.error('Error getting conditions list:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: '無法取得臨床條件列表',
    });
  }
});

/**
 * POST /api/clinical/query
 * Query specific condition by ID
 * Body: { conditionId: string, patientId?: string, includeLegalQuery?: boolean }
 */
router.post('/query', async (req, res) => {
  try {
    const { conditionId, patientId, includeLegalQuery = false } = req.body;

    if (!conditionId) {
      return res.status(400).json({
        error: 'Bad request',
        message: '缺少必要參數：conditionId',
      });
    }

    // Convert undefined to null for consistency with tests
    const normalizedPatientId = patientId === undefined ? null : patientId;
    const result = await queryCondition(conditionId, normalizedPatientId, includeLegalQuery);
    res.json(result);
  } catch (error) {
    console.error('Error querying condition:', error);
    
    if (error.message.includes('not found')) {
      return res.status(400).json({
        error: 'Not found',
        message: error.message,
      });
    }

    res.status(500).json({
      error: 'Internal server error',
      message: '無法查詢臨床條件',
    });
  }
});

/**
 * POST /api/clinical/search
 * Search conditions by keyword
 * Body: { keyword: string }
 */
router.post('/search', async (req, res) => {
  try {
    const { keyword } = req.body;

    if (!keyword) {
      return res.status(400).json({
        error: 'Bad request',
        message: '缺少必要參數：keyword',
      });
    }

    const result = searchConditionsByKeyword(keyword);
    res.json(result);
  } catch (error) {
    console.error('Error searching conditions:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: '無法搜尋臨床條件',
    });
  }
});

export default router;

