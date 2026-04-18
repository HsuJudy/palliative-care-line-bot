/**
 * Ethnic Customs API Routes
 * Handles API endpoints for ethnic funeral customs
 * @module routes/ethnic
 */

import express from 'express';
import { upsertUserProfile, getUserProfile, updateOptedOutStatus } from '../services/userProfileService.js';
import { getCustomsForProfile, getEthnicGroupById, getReligiousGuidelineByReligion, searchEthnicGroups } from '../services/ethnicCustomsService.js';
import { generateProactivePrompt, dismissPrompt } from '../services/proactivePromptService.js';
import { isValidEthnicCategory, isValidReligion } from '../models/ethnicProfile.js';

const router = express.Router();

/**
 * POST /api/ethnic/profile
 * Set user ethnic profile
 */
router.post('/profile', async (req, res) => {
  try {
    const { userId, ethnicGroup, ethnicSubgroup, religion } = req.body;
    
    // Validation
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：userId',
      });
    }
    
    if (!ethnicGroup || !isValidEthnicCategory(ethnicGroup)) {
      return res.status(400).json({
        status: 'error',
        message: '缺少或無效的族群類別：ethnicGroup',
      });
    }
    
    if (religion && !isValidReligion(religion)) {
      return res.status(400).json({
        status: 'error',
        message: '無效的宗教信仰：religion',
      });
    }
    
    // Create or update profile
    const profile = upsertUserProfile(userId, {
      ethnicGroup,
      ethnicSubgroup,
      religion,
    });
    
    // Generate proactive prompts
    const prompts = [];
    const ethnicPrompt = generateProactivePrompt(userId, 'ethnic_custom', 'profile_setup');
    if (ethnicPrompt) {
      prompts.push(ethnicPrompt);
    }
    
    const religiousPrompt = religion 
      ? generateProactivePrompt(userId, 'religious_guideline', 'profile_setup')
      : null;
    if (religiousPrompt) {
      prompts.push(religiousPrompt);
    }
    
    res.json({
      status: 'success',
      profileId: profile.id,
      profile,
      prompts,
    });
  } catch (error) {
    console.error('Error setting ethnic profile:', error);
    res.status(500).json({
      status: 'error',
      message: '設定族群背景時發生錯誤',
    });
  }
});

/**
 * GET /api/ethnic/profile/:userId
 * Get user ethnic profile
 */
router.get('/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const profile = getUserProfile(userId);
    
    if (!profile) {
      return res.status(404).json({
        status: 'error',
        message: '找不到用戶族群背景資料',
      });
    }
    
    res.json({
      status: 'success',
      profile,
    });
  } catch (error) {
    console.error('Error getting ethnic profile:', error);
    res.status(500).json({
      status: 'error',
      message: '取得族群背景時發生錯誤',
    });
  }
});

/**
 * GET /api/ethnic/customs
 * Query customs for specific ethnic group and religion
 */
router.get('/customs', async (req, res) => {
  try {
    const { ethnicGroup, ethnicSubgroup, religion } = req.query;
    
    if (!ethnicGroup) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：ethnicGroup',
      });
    }
    
    const ethnicGroupId = ethnicSubgroup 
      ? `${ethnicGroup}_${ethnicSubgroup}`
      : null;
    
    let ethnicGroupData = null;
    if (ethnicGroupId) {
      ethnicGroupData = getEthnicGroupById(ethnicGroupId);
    }
    
    const religiousGuideline = religion 
      ? getReligiousGuidelineByReligion(religion)
      : null;
    
    res.json({
      status: 'success',
      ethnicGroup: ethnicGroupData,
      religiousGuideline,
    });
  } catch (error) {
    console.error('Error querying customs:', error);
    res.status(500).json({
      status: 'error',
      message: '查詢習俗時發生錯誤',
    });
  }
});

/**
 * GET /api/ethnic/customs/profile/:userId
 * Get customs for user's profile
 */
router.get('/customs/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const profile = getUserProfile(userId);
    
    if (!profile) {
      return res.status(404).json({
        status: 'error',
        message: '找不到用戶族群背景資料',
      });
    }
    
    const customsData = getCustomsForProfile(profile);
    
    res.json({
      status: 'success',
      profile,
      ...customsData,
    });
  } catch (error) {
    console.error('Error getting customs for profile:', error);
    res.status(500).json({
      status: 'error',
      message: '取得習俗資料時發生錯誤',
    });
  }
});

/**
 * POST /api/ethnic/prompt/dismiss
 * Dismiss a proactive prompt
 */
router.post('/prompt/dismiss', async (req, res) => {
  try {
    const { promptId, userId } = req.body;
    
    if (!promptId || !userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：promptId, userId',
      });
    }
    
    const dismissed = dismissPrompt(userId, promptId);
    
    if (!dismissed) {
      return res.status(404).json({
        status: 'error',
        message: '找不到指定的提示',
      });
    }
    
    res.json({
      status: 'success',
      message: '提示已關閉',
    });
  } catch (error) {
    console.error('Error dismissing prompt:', error);
    res.status(500).json({
      status: 'error',
      message: '關閉提示時發生錯誤',
    });
  }
});

/**
 * POST /api/ethnic/profile/opt-out
 * Update user's opt-out status
 */
router.post('/profile/opt-out', async (req, res) => {
  try {
    const { userId, optedOut } = req.body;
    
    if (!userId || typeof optedOut !== 'boolean') {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：userId, optedOut (boolean)',
      });
    }
    
    const profile = updateOptedOutStatus(userId, optedOut);
    
    if (!profile) {
      return res.status(404).json({
        status: 'error',
        message: '找不到用戶族群背景資料',
      });
    }
    
    res.json({
      status: 'success',
      profile,
      message: optedOut ? '已停止接收提示' : '已重新啟用提示',
    });
  } catch (error) {
    console.error('Error updating opt-out status:', error);
    res.status(500).json({
      status: 'error',
      message: '更新設定時發生錯誤',
    });
  }
});

/**
 * GET /api/ethnic/search
 * Search ethnic groups by keyword
 */
router.get('/search', async (req, res) => {
  try {
    const { keyword } = req.query;
    
    if (!keyword) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：keyword',
      });
    }
    
    const results = searchEthnicGroups(keyword);
    
    res.json({
      status: 'success',
      results,
      count: results.length,
    });
  } catch (error) {
    console.error('Error searching ethnic groups:', error);
    res.status(500).json({
      status: 'error',
      message: '搜尋族群時發生錯誤',
    });
  }
});

export default router;

