/**
 * Legal document query API routes
 * @module routes/legal
 */

import express from 'express';
import { queryVectorDB, getCollectionStats } from '../services/ragService.js';
import { errorHandler } from '../middleware/errorHandler.js';

const router = express.Router();

/**
 * POST /api/legal/query
 * Query legal documents using semantic search
 */
router.post('/query', async (req, res, next) => {
  try {
    const { query, userId, lawFilter = 'all', topK = 5 } = req.body;
    
    // Validate input
    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return res.status(400).json({
        error: 'Invalid request',
        message: '查詢文字不能為空',
      });
    }
    
    if (query.length > 500) {
      return res.status(400).json({
        error: 'Invalid request',
        message: '查詢文字過長（最多500字）',
      });
    }
    
    // Validate lawFilter
    const validLawFilters = ['PatientAutonomyAct', 'HospicePalliativeCareAct', 'all'];
    if (!validLawFilters.includes(lawFilter)) {
      return res.status(400).json({
        error: 'Invalid request',
        message: `無效的法律篩選條件，必須為：${validLawFilters.join(', ')}`,
      });
    }
    
    // Validate topK
    const topKNum = parseInt(topK, 10);
    if (isNaN(topKNum) || topKNum < 1 || topKNum > 20) {
      return res.status(400).json({
        error: 'Invalid request',
        message: 'topK 必須為 1-20 之間的數字',
      });
    }
    
    // Record query start time
    const startTime = Date.now();
    
    // Perform semantic search
    // Note: Lower threshold (0.5) for local embedding model compatibility
    // Local models may produce different similarity scores than OpenAI
    const results = await queryVectorDB(query.trim(), {
      lawFilter,
      topK: topKNum,
      minSimilarity: 0.5, // Lowered from 0.7 for local model compatibility
    });
    
    const responseTime = ((Date.now() - startTime) / 1000).toFixed(2);
    
    // Generate query ID for logging (de-identified)
    const queryId = `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Log query (de-identified, PDPA compliant)
    if (userId) {
      // Hash or de-identify userId before logging
      console.log(`Legal query [${queryId}]: user query processed (de-identified)`);
    }
    
    res.json({
      results,
      responseTime: parseFloat(responseTime),
      queryId,
      query: query.trim(),
      totalResults: results.length,
    });
  } catch (error) {
    console.error('Error in legal query:', error);
    next(error);
  }
});

/**
 * GET /api/legal/stats
 * Get vector database collection statistics
 */
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await getCollectionStats();
    res.json({
      success: true,
      ...stats,
    });
  } catch (error) {
    console.error('Error getting legal stats:', error);
    next(error);
  }
});

export default router;

