/**
 * Gatekeeper Routes
 * Handles gatekeeper registration, management, and authentication endpoints
 * @module routes/gatekeeper
 */

import express from 'express';
import {
  registerGatekeeper,
  getGatekeeperByLineUserId,
  getGatekeeperById,
  updateGatekeeper,
  deactivateGatekeeper,
  activateGatekeeper,
  listGatekeepersByPatientId
} from '../services/gatekeeperService.js';
import { getDatabase } from '../database/db.js';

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
 * POST /api/gatekeeper/register
 * Register a new gatekeeper
 * Body: { patientId: string, lineUserId: string, phoneNumber?: string }
 */
router.post('/register', async (req, res) => {
  try {
    const { patientId, lineUserId, phoneNumber } = req.body;

    if (!patientId || !lineUserId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：patientId, lineUserId'
      });
    }

    const result = await registerGatekeeper(patientId, lineUserId, phoneNumber);

    res.json({
      status: 'success',
      data: result
    });
  } catch (error) {
    console.error('守門人註冊失敗:', error);
    
    if (error.message === '守門人已註冊') {
      return res.status(409).json({
        status: 'error',
        message: error.message
      });
    }

    res.status(500).json({
      status: 'error',
      message: error.message || '守門人註冊失敗'
    });
  }
});

/**
 * GET /api/gatekeeper/:gatekeeperId
 * Get gatekeeper information
 */
router.get('/:gatekeeperId', (req, res) => {
  try {
    const { gatekeeperId } = req.params;
    
    if (!gatekeeperId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：gatekeeperId'
      });
    }

    const gatekeeperIdNum = parseInt(gatekeeperId, 10);
    if (isNaN(gatekeeperIdNum)) {
      return res.status(400).json({
        status: 'error',
        message: '無效的守門人 ID'
      });
    }

    const gatekeeper = getGatekeeperById(gatekeeperIdNum);

    if (!gatekeeper) {
      return res.status(404).json({
        status: 'error',
        message: '守門人不存在'
      });
    }

    // Don't return sensitive information (TOTP secret, phone number)
    res.json({
      status: 'success',
      data: {
        id: gatekeeper.id,
        lineUserId: gatekeeper.line_user_id || gatekeeper.user_id,
        patientId: gatekeeper.patient_id,
        isActive: gatekeeper.is_active === 1,
        createdAt: gatekeeper.created_at,
        updatedAt: gatekeeper.updated_at
      }
    });
  } catch (error) {
    console.error('查詢守門人失敗:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '查詢守門人失敗'
    });
  }
});

/**
 * GET /api/gatekeeper/by-line-user/:lineUserId
 * Get gatekeeper by LINE User ID
 */
router.get('/by-line-user/:lineUserId', (req, res) => {
  try {
    const { lineUserId } = req.params;
    
    if (!lineUserId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：lineUserId'
      });
    }

    const gatekeeper = getGatekeeperByLineUserId(lineUserId);

    if (!gatekeeper) {
      return res.status(404).json({
        status: 'error',
        message: '守門人不存在'
      });
    }

    res.json({
      status: 'success',
      data: {
        id: gatekeeper.id,
        lineUserId: gatekeeper.line_user_id || gatekeeper.user_id,
        patientId: gatekeeper.patient_id,
        isActive: gatekeeper.is_active === 1,
        createdAt: gatekeeper.created_at,
        updatedAt: gatekeeper.updated_at
      }
    });
  } catch (error) {
    console.error('查詢守門人失敗:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '查詢守門人失敗'
    });
  }
});

/**
 * GET /api/gatekeeper/patient/:patientId
 * List gatekeepers for a patient
 */
router.get('/patient/:patientId', (req, res) => {
  try {
    const { patientId } = req.params;
    
    if (!patientId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：patientId'
      });
    }

    const gatekeepers = listGatekeepersByPatientId(patientId);

    res.json({
      status: 'success',
      data: gatekeepers.map(gk => ({
        id: gk.id,
        lineUserId: gk.line_user_id || gk.user_id,
        patientId: gk.patient_id,
        isActive: gk.is_active === 1,
        createdAt: gk.created_at,
        updatedAt: gk.updated_at
      }))
    });
  } catch (error) {
    console.error('查詢守門人列表失敗:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '查詢守門人列表失敗'
    });
  }
});

/**
 * PUT /api/gatekeeper/:gatekeeperId
 * Update gatekeeper information
 * Body: { patientId?: string, phoneNumber?: string, isActive?: boolean }
 */
router.put('/:gatekeeperId', async (req, res) => {
  try {
    const { gatekeeperId } = req.params;
    const { patientId, phoneNumber, isActive } = req.body;
    
    if (!gatekeeperId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：gatekeeperId'
      });
    }

    const gatekeeperIdNum = parseInt(gatekeeperId, 10);
    if (isNaN(gatekeeperIdNum)) {
      return res.status(400).json({
        status: 'error',
        message: '無效的守門人 ID'
      });
    }

    const updates = {};
    if (patientId !== undefined) updates.patientId = patientId;
    if (phoneNumber !== undefined) updates.phoneNumber = phoneNumber;
    if (isActive !== undefined) updates.isActive = isActive;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        status: 'error',
        message: '至少需要提供一個要更新的欄位'
      });
    }

    const updated = await updateGatekeeper(gatekeeperIdNum, updates);

    const responseData = {
      id: updated.id,
      lineUserId: updated.line_user_id || updated.user_id,
      patientId: updated.patient_id,
      isActive: updated.is_active === 1,
      createdAt: updated.created_at,
      updatedAt: updated.updated_at
    };

    // Include phoneNumber if it was updated (decrypt if needed)
    if (updates.phoneNumber !== undefined) {
      responseData.phoneNumber = updates.phoneNumber;
    }

    res.json({
      status: 'success',
      data: responseData
    });
  } catch (error) {
    console.error('更新守門人失敗:', error);
    
    if (error.message === '守門人不存在') {
      return res.status(404).json({
        status: 'error',
        message: error.message
      });
    }

    res.status(500).json({
      status: 'error',
      message: error.message || '更新守門人失敗'
    });
  }
});

/**
 * POST /api/gatekeeper/:gatekeeperId/deactivate
 * Deactivate gatekeeper
 */
router.post('/:gatekeeperId/deactivate', async (req, res) => {
  try {
    const { gatekeeperId } = req.params;
    
    if (!gatekeeperId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：gatekeeperId'
      });
    }

    const gatekeeperIdNum = parseInt(gatekeeperId, 10);
    if (isNaN(gatekeeperIdNum)) {
      return res.status(400).json({
        status: 'error',
        message: '無效的守門人 ID'
      });
    }

    const updated = await deactivateGatekeeper(gatekeeperIdNum);

    res.json({
      status: 'success',
      data: {
        id: updated.id,
        lineUserId: updated.line_user_id || updated.user_id,
        isActive: updated.is_active === 1
      }
    });
  } catch (error) {
    console.error('停用守門人失敗:', error);
    
    if (error.message === '守門人不存在') {
      return res.status(404).json({
        status: 'error',
        message: error.message
      });
    }

    res.status(500).json({
      status: 'error',
      message: error.message || '停用守門人失敗'
    });
  }
});

/**
 * POST /api/gatekeeper/:gatekeeperId/activate
 * Activate gatekeeper
 */
router.post('/:gatekeeperId/activate', async (req, res) => {
  try {
    const { gatekeeperId } = req.params;
    
    if (!gatekeeperId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少必要參數：gatekeeperId'
      });
    }

    const gatekeeperIdNum = parseInt(gatekeeperId, 10);
    if (isNaN(gatekeeperIdNum)) {
      return res.status(400).json({
        status: 'error',
        message: '無效的守門人 ID'
      });
    }

    const updated = await activateGatekeeper(gatekeeperIdNum);

    res.json({
      status: 'success',
      data: {
        id: updated.id,
        lineUserId: updated.line_user_id || updated.user_id,
        isActive: updated.is_active === 1
      }
    });
  } catch (error) {
    console.error('啟用守門人失敗:', error);
    
    if (error.message === '守門人不存在') {
      return res.status(404).json({
        status: 'error',
        message: error.message
      });
    }

    res.status(500).json({
      status: 'error',
      message: error.message || '啟用守門人失敗'
    });
  }
});

export default router;
