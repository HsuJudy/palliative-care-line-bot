/**
 * Memoir Routes
 * Handles API endpoints for life memoir functionality
 */

import express from 'express';
import {
  startMemoirFlow,
  submitMemoirAnswer,
  getMemoirById,
  getUserMemoirs,
  updateMemoir,
  generateMemoirContent
} from '../services/memoirService.js';

const router = express.Router();

/**
 * POST /api/memoir/start
 * Start a memoir flow for a user
 */
router.post('/start', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少用戶 ID'
      });
    }

    const result = await startMemoirFlow(userId);
    
    res.json({
      status: 'success',
      memoirId: result.memoirId,
      firstQuestion: result.firstQuestion
    });
  } catch (error) {
    console.error('Error starting memoir flow:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '啟動回憶錄流程失敗'
    });
  }
});

/**
 * POST /api/memoir/answer
 * Submit an answer to a memoir question
 */
router.post('/answer', async (req, res) => {
  try {
    const { userId, memoirId, questionId, answerText, audioUrl } = req.body;
    
    if (!userId || !memoirId || !questionId || !answerText) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數'
      });
    }

    const result = await submitMemoirAnswer(userId, memoirId, questionId, answerText, audioUrl || null);
    
    res.json({
      status: 'success',
      ...result
    });
  } catch (error) {
    console.error('Error submitting memoir answer:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '提交答案失敗'
    });
  }
});

/**
 * GET /api/memoir/:id
 * Get memoir by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const memoir = await getMemoirById(id);
    
    if (!memoir) {
      return res.status(404).json({
        status: 'error',
        message: '找不到指定的回憶錄'
      });
    }
    
    res.json({
      status: 'success',
      memoir
    });
  } catch (error) {
    console.error('Error getting memoir:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得回憶錄失敗'
    });
  }
});

/**
 * GET /api/memoir/user/:userId
 * Get all memoirs for a user
 */
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const memoirs = await getUserMemoirs(userId);
    
    res.json({
      status: 'success',
      memoirs
    });
  } catch (error) {
    console.error('Error getting user memoirs:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得回憶錄列表失敗'
    });
  }
});

/**
 * PUT /api/memoir/:id
 * Update memoir
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const memoir = await updateMemoir(id, updates);
    
    res.json({
      status: 'success',
      memoir
    });
  } catch (error) {
    console.error('Error updating memoir:', error);
    
    // Return 400 for validation errors
    if (error.message === '沒有可更新的欄位') {
      return res.status(400).json({
        status: 'error',
        message: error.message || '沒有可更新的欄位'
      });
    }
    
    res.status(500).json({
      status: 'error',
      message: error.message || '更新回憶錄失敗'
    });
  }
});

/**
 * POST /api/memoir/:id/generate
 * Manually trigger memoir content generation
 */
router.post('/:id/generate', async (req, res) => {
  try {
    const { id } = req.params;
    const content = await generateMemoirContent(id);
    
    res.json({
      status: 'success',
      content
    });
  } catch (error) {
    console.error('Error generating memoir content:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '生成回憶錄內容失敗'
    });
  }
});

export default router;

