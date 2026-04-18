import express from 'express';
import {
  issueChannelAccessToken,
  getTokenInfo,
  revokeChannelAccessToken,
  getChannelAccessToken,
} from '../services/tokenService.js';
import { errorHandler } from '../middleware/errorHandler.js';

const router = express.Router();

/**
 * POST /token/issue
 * Issue a new channel access token v2.1
 */
router.post('/issue', async (req, res, next) => {
  try {
    const result = await issueChannelAccessToken();
    res.json({
      success: true,
      data: {
        access_token: result.access_token,
        key_id: result.key_id,
        expires_in: result.expires_in,
      },
      message: 'Channel access token v2.1 issued successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /token/info
 * Get current token information (without exposing the actual token)
 */
router.get('/info', async (req, res, next) => {
  try {
    const info = getTokenInfo();
    res.json({
      success: true,
      data: info,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /token/refresh
 * Refresh the channel access token (issue a new one)
 */
router.post('/refresh', async (req, res, next) => {
  try {
    const result = await issueChannelAccessToken();
    res.json({
      success: true,
      data: {
        access_token: result.access_token,
        key_id: result.key_id,
        expires_in: result.expires_in,
      },
      message: 'Channel access token refreshed successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /token/revoke
 * Revoke the current channel access token
 */
router.post('/revoke', async (req, res, next) => {
  try {
    const info = getTokenInfo();
    if (!info.keyId) {
      return res.status(400).json({
        success: false,
        message: 'No active token to revoke',
      });
    }

    // Note: We need the actual token to revoke, but we only store it internally
    // This endpoint would need to be called with the token if you want to revoke externally
    // For now, we'll just clear the stored token
    res.status(501).json({
      success: false,
      message: 'Token revocation requires the actual token. Use the token service directly.',
    });
  } catch (error) {
    next(error);
  }
});

export default router;



