/**
 * Cultural Consultation API Routes
 * Handles API endpoints for cultural consultation resources and profiles
 * @module routes/cultural
 */

import express from 'express';
import {
  getCulturalProfile,
  upsertCulturalProfile,
  getCulturalResources,
  getCulturalResourceById,
  createCulturalResource,
  createConsultationLog,
  getCulturalSuggestions,
  checkCulturalSensitivity,
} from '../services/culturalService.js';
import { isValidCulturalBackground } from '../models/culturalProfile.js';
import { isValidResourceType, isValidConsultationType } from '../models/culturalResource.js';

const router = express.Router();

/**
 * GET /api/cultural/resources
 * Get cultural resources list with optional filters
 */
router.get('/resources', async (req, res) => {
  try {
    const { targetCulture, resourceType, language } = req.query;
    
    const filter = {};
    if (targetCulture) filter.targetCulture = targetCulture;
    if (resourceType) filter.resourceType = resourceType;
    if (language) filter.language = language;
    
    const resources = getCulturalResources(filter);
    
    res.json({
      status: 'success',
      resources,
      count: resources.length,
    });
  } catch (error) {
    console.error('Error getting cultural resources:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得文化資源時發生錯誤',
    });
  }
});

/**
 * GET /api/cultural/resources/:id
 * Get specific cultural resource by ID
 */
router.get('/resources/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resource = getCulturalResourceById(id);
    
    if (!resource) {
      return res.status(404).json({
        status: 'error',
        message: '找不到指定的文化資源',
      });
    }
    
    res.json({
      status: 'success',
      resource,
    });
  } catch (error) {
    console.error('Error getting cultural resource:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得文化資源時發生錯誤',
    });
  }
});

/**
 * POST /api/cultural/profile
 * Create or update cultural profile
 */
router.post('/profile', async (req, res) => {
  try {
    const { userId, culturalBackground, ethnicity, languages, religiousBelief, culturalPreferences } = req.body;
    
    // Validation
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：userId',
      });
    }
    
    if (!culturalBackground || !isValidCulturalBackground(culturalBackground)) {
      return res.status(400).json({
        status: 'error',
        message: '缺少或無效的文化背景：culturalBackground',
      });
    }
    
    const profile = upsertCulturalProfile(userId, {
      culturalBackground,
      ethnicity,
      languages: languages || [],
      religiousBelief,
      culturalPreferences: culturalPreferences || {},
    });
    
    res.json({
      status: 'success',
      profile,
    });
  } catch (error) {
    console.error('Error upserting cultural profile:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '儲存文化檔案時發生錯誤',
    });
  }
});

/**
 * GET /api/cultural/profile
 * Get user cultural profile
 */
router.get('/profile', async (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：userId',
      });
    }
    
    const profile = getCulturalProfile(userId);
    
    if (!profile) {
      return res.status(404).json({
        status: 'error',
        message: '找不到用戶文化檔案',
      });
    }
    
    res.json({
      status: 'success',
      profile,
    });
  } catch (error) {
    console.error('Error getting cultural profile:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得文化檔案時發生錯誤',
    });
  }
});

/**
 * POST /api/cultural/referral
 * Create cultural consultation referral
 */
router.post('/referral', async (req, res) => {
  try {
    const { userId, resourceId, notes } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：userId',
      });
    }
    
    if (!resourceId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：resourceId',
      });
    }
    
    // Verify resource exists
    const resource = getCulturalResourceById(resourceId);
    if (!resource) {
      return res.status(404).json({
        status: 'error',
        message: '找不到指定的文化資源',
      });
    }
    
    const log = createConsultationLog(userId, {
      resourceId,
      consultationType: 'referral',
      notes,
    });
    
    res.json({
      status: 'success',
      referralId: log.id,
      message: '轉介已建立',
    });
  } catch (error) {
    console.error('Error creating referral:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '建立轉介時發生錯誤',
    });
  }
});

/**
 * GET /api/cultural/suggestions
 * Get cultural-sensitive care suggestions
 */
router.get('/suggestions', async (req, res) => {
  try {
    const { userId, context } = req.query;
    
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：userId',
      });
    }
    
    const validContexts = ['palliative-care', 'end-of-life', 'bereavement'];
    const suggestionContext = validContexts.includes(context) ? context : 'palliative-care';
    
    const result = getCulturalSuggestions(userId, suggestionContext);
    
    res.json({
      status: 'success',
      context: suggestionContext,
      ...result,
    });
  } catch (error) {
    console.error('Error getting cultural suggestions:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得文化建議時發生錯誤',
    });
  }
});

/**
 * POST /api/cultural/sensitivity-check
 * Check cultural sensitivity of a recommendation
 */
router.post('/sensitivity-check', async (req, res) => {
  try {
    const { userId, recommendation } = req.body;
    
    if (!userId || !recommendation) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：userId, recommendation',
      });
    }
    
    const result = checkCulturalSensitivity(userId, recommendation);
    
    res.json({
      status: 'success',
      ...result,
    });
  } catch (error) {
    console.error('Error checking cultural sensitivity:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '檢查文化敏感度時發生錯誤',
    });
  }
});

/**
 * POST /api/cultural/resources
 * Create new cultural resource (admin/management endpoint)
 */
router.post('/resources', async (req, res) => {
  try {
    const { resourceType, targetCulture, title, description, contactInfo, resourceUrl, language } = req.body;
    
    if (!resourceType || !isValidResourceType(resourceType)) {
      return res.status(400).json({
        status: 'error',
        message: '缺少或無效的資源類型：resourceType',
      });
    }
    
    if (!title) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：title',
      });
    }
    
    const resource = createCulturalResource({
      resourceType,
      targetCulture,
      title,
      description,
      contactInfo,
      resourceUrl,
      language,
    });
    
    res.status(201).json({
      status: 'success',
      resource,
    });
  } catch (error) {
    console.error('Error creating cultural resource:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '建立文化資源時發生錯誤',
    });
  }
});

export default router;

