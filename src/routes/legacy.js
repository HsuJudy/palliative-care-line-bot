/**
 * Legacy Recording Routes
 * Handles API endpoints for legacy recording functionality
 */

import express from 'express';
import multer from 'multer';
import { getAllThemes, getThemeById } from '../services/themeService.js';
import { uploadLegacyRecording, saveDraft } from '../services/legacyRecordingService.js';
import {
  processTranscriptionAndEmotion,
  getTranscriptionAnalysis,
} from '../services/transcriptionAnalysisService.js';
import { validateTranscriptionRequest } from '../models/transcriptionAnalysis.js';
import {
  createTrigger,
  getUserTriggers,
  getTriggerById,
  cancelTrigger,
  sendTriggerNow,
} from '../services/triggerService.js';
import { formatTriggerDate } from '../models/legacyTrigger.js';
import {
  startFuneralFlow,
  saveFuneralPreference,
  getFuneralPreference,
  startDigitalLegacyFlow,
  saveDigitalLegacyAccount,
  getUserDigitalLegacyAccounts,
  getDigitalLegacyDelegationTemplate
} from '../services/legacyAssistantService.js';
import fs from 'fs';
import { resolve, normalize, dirname, join } from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();

// Configure multer for file uploads (with fallback if multer is not installed)
let upload;
try {
  const storage = multer.memoryStorage();
  upload = multer({
    storage: storage,
    limits: {
      fileSize: 100 * 1024 * 1024, // 100MB limit
    },
    fileFilter: (req, file, cb) => {
      const allowedMimes = [
        'audio/webm',
        'video/webm',
        'audio/ogg',
        'video/ogg',
        'audio/mp4',
        'video/mp4',
        'audio/mpeg',
      ];
      
      if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('不支援的檔案格式。請使用音訊或視訊檔案。'));
      }
    },
  }).single('file');
} catch (error) {
  console.warn('Multer not available, using alternative upload method');
  // Fallback: handle raw body parsing
  upload = (req, res, next) => {
    // Express.json() middleware should handle this
    next();
  };
}

/**
 * GET /api/legacy/themes
 * Get all available themes with guide questions
 */
router.get('/themes', async (req, res) => {
  try {
    const themes = getAllThemes();
    
    res.json({
      status: 'success',
      themes: themes,
    });
  } catch (error) {
    console.error('Error getting themes:', error);
    res.status(500).json({
      status: 'error',
      message: '取得主題列表失敗：' + (error.message || '未知錯誤'),
    });
  }
});

/**
 * GET /api/legacy/themes/:themeId
 * Get specific theme by ID
 */
router.get('/themes/:themeId', async (req, res) => {
  try {
    const { themeId } = req.params;
    const theme = getThemeById(themeId);
    
    if (!theme) {
      return res.status(404).json({
        status: 'error',
        message: '找不到指定的主題',
      });
    }
    
    res.json({
      status: 'success',
      theme: theme,
    });
  } catch (error) {
    console.error('Error getting theme:', error);
    res.status(500).json({
      status: 'error',
      message: '取得主題失敗：' + (error.message || '未知錯誤'),
    });
  }
});

/**
 * POST /api/legacy/upload
 * Upload legacy recording file (with optional audio processing)
 */
router.post('/upload', async (req, res, next) => {
  try {
    // Use multer middleware if available
    if (upload && typeof upload === 'function') {
      upload(req, res, async (err) => {
        if (err) {
          return res.status(400).json({
            status: 'error',
            message: err.message || '上傳失敗：未知錯誤',
          });
        }
        
        try {
          const result = await uploadLegacyRecording(req, res);
          
          // Include processing status in response
          res.json({
            ...result,
            processingApplied: !!result.processingMetrics,
          });
        } catch (error) {
          console.error('Error uploading recording:', error);
          res.status(400).json({
            status: 'error',
            message: error.message || '上傳失敗：未知錯誤',
          });
        }
      });
    } else {
      // Fallback: try to process without multer
      try {
        const result = await uploadLegacyRecording(req, res);
        res.json({
          ...result,
          processingApplied: !!result.processingMetrics,
        });
      } catch (error) {
        console.error('Error uploading recording:', error);
        res.status(400).json({
          status: 'error',
          message: error.message || '上傳失敗：未知錯誤',
        });
      }
    }
  } catch (error) {
    console.error('Upload route error:', error);
    res.status(500).json({
      status: 'error',
      message: '上傳失敗：' + (error.message || '未知錯誤'),
    });
  }
});

/**
 * POST /api/legacy/audio/process
 * Process audio file with denoising and enhancement
 */
router.post('/audio/process', async (req, res, next) => {
  try {
    // Use multer middleware if available
    if (upload && typeof upload === 'function') {
      upload(req, res, async (err) => {
        if (err) {
          return res.status(400).json({
            status: 'error',
            message: err.message || '上傳失敗：未知錯誤',
          });
        }

        try {
          if (!req.file) {
            return res.status(400).json({
              status: 'error',
              message: '未提供音訊檔案',
            });
          }

          const { recordingId, enableDenoising, enableEnhancement, qualityLevel } = req.body;

          if (!recordingId) {
            return res.status(400).json({
              status: 'error',
              message: '錄製 ID 為必填項目',
            });
          }

          const { processAudioFile } = await import('../services/audioProcessingService.js');
          
          const result = await processAudioFile({
            recordingId: recordingId,
            audioFile: req.file.buffer,
            mimeType: req.file.mimetype,
            options: {
              enableDenoising: enableDenoising !== 'false' && enableDenoising !== false,
              enableEnhancement: enableEnhancement !== 'false' && enableEnhancement !== false,
              qualityLevel: qualityLevel || 'high',
              preserveOriginal: true,
            },
          });

          if (result.success) {
            res.json({
              status: 'success',
              recordingId: result.recordingId,
              processingMetrics: result.processingMetrics,
            });
          } else {
            res.status(500).json({
              status: 'error',
              message: result.errorMessage || '音訊處理失敗',
              recordingId: result.recordingId,
            });
          }
        } catch (error) {
          console.error('Error processing audio:', error);
          res.status(500).json({
            status: 'error',
            message: error.message || '音訊處理失敗：未知錯誤',
          });
        }
      });
    } else {
      res.status(500).json({
        status: 'error',
        message: '檔案上傳功能不可用',
      });
    }
  } catch (error) {
    console.error('Error processing audio:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '音訊處理失敗：未知錯誤',
    });
  }
});

/**
 * POST /api/legacy/draft/save
 * Save recording draft metadata
 */
router.post('/draft/save', async (req, res) => {
  try {
    const draftData = req.body;
    const result = await saveDraft(draftData);
    
    res.json({
      status: 'success',
      draftId: result.draftId,
    });
  } catch (error) {
    console.error('Error saving draft:', error);
    res.status(400).json({
      status: 'error',
      message: error.message || '儲存草稿失敗：未知錯誤',
    });
  }
});

/**
 * POST /api/legacy/transcribe
 * Execute transcription and emotion analysis for a recording
 */
router.post('/transcribe', async (req, res) => {
  try {
    const { recordingId, language, options } = req.body;

    // Validate request
    const validation = validateTranscriptionRequest({
      recordingId,
      audioFileUrl: req.body.audioFileUrl || '', // Will be handled by file upload
      language,
    });

    if (!validation.valid) {
      return res.status(400).json({
        status: 'error',
        message: validation.error,
      });
    }

    // Get audio file from request (if uploaded)
    let audioFile = null;
    if (req.file) {
      audioFile = req.file.buffer;
    } else if (req.body.audioFileUrl) {
      // SECURITY: Validate and sanitize file path to prevent path traversal
      // Define allowed storage directories
      const __filename = fileURLToPath(import.meta.url);
      const __dirname = dirname(__filename);
      const allowedBaseDir = resolve(__dirname, '..', '..', 'storage');
      
      // Normalize and resolve the provided path
      const requestedPath = normalize(req.body.audioFileUrl);
      const resolvedPath = resolve(allowedBaseDir, requestedPath);
      const resolvedBase = resolve(allowedBaseDir);
      
      // Security check: ensure resolved path is within allowed directory
      if (!resolvedPath.startsWith(resolvedBase)) {
        return res.status(403).json({
          status: 'error',
          message: '無權限存取該檔案路徑',
        });
      }
      
      // Check if file exists
      if (fs.existsSync(resolvedPath)) {
        audioFile = fs.readFileSync(resolvedPath);
      } else {
        return res.status(400).json({
          status: 'error',
          message: '音訊檔案不存在',
        });
      }
    } else {
      return res.status(400).json({
        status: 'error',
        message: '請提供音訊檔案或檔案 URL',
      });
    }

    // Process transcription and emotion analysis
    const result = await processTranscriptionAndEmotion(
      recordingId,
      audioFile,
      {
        language: language || 'zh-TW',
        enableEmotionAnalysis: options?.enableEmotionAnalysis !== false,
        enableKeyMoments: options?.enableKeyMoments !== false,
        formatOutput: options?.formatOutput !== false,
      }
    );

    res.json({
      status: 'success',
      ...result,
    });
  } catch (error) {
    console.error('Error processing transcription:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '轉錄處理失敗：未知錯誤',
    });
  }
});

/**
 * GET /api/legacy/:recordingId/transcription
 * Get transcription and emotion analysis result for a recording
 */
router.get('/:recordingId/transcription', async (req, res) => {
  try {
    const { recordingId } = req.params;

    const result = await getTranscriptionAnalysis(recordingId);

    if (!result) {
      return res.status(404).json({
        status: 'error',
        message: '找不到轉錄分析結果',
      });
    }

    res.json({
      status: 'success',
      ...result,
    });
  } catch (error) {
    console.error('Error getting transcription:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得轉錄結果失敗：未知錯誤',
    });
  }
});

/**
 * POST /api/legacy/:recordingId/trigger
 * Create or update trigger for a recording
 */
router.post('/:recordingId/trigger', async (req, res) => {
  try {
    const { recordingId } = req.params;
    const userId = req.body.userId || req.headers['x-user-id'];
    
    if (!userId) {
      return res.status(401).json({
        status: 'error',
        message: '需要用戶身份驗證',
      });
    }

    const triggerRequest = {
      recordingId,
      triggerDate: req.body.triggerDate,
      recipients: req.body.recipients || req.body.recipientIds,
      gatekeeperId: req.body.gatekeeperId,
      enableReminders: req.body.enableReminders !== false,
    };

    const trigger = await createTrigger(userId, triggerRequest);

    // Calculate reminder dates
    const triggerDate = new Date(trigger.triggerDate);
    const reminders = [
      {
        type: '7d',
        date: new Date(triggerDate.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        type: '3d',
        date: new Date(triggerDate.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        type: '1d',
        date: new Date(triggerDate.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ];

    res.json({
      status: 'success',
      triggerId: trigger.triggerId,
      triggerDate: trigger.triggerDate,
      reminders: reminders,
    });
  } catch (error) {
    console.error('Error creating trigger:', error);
    res.status(400).json({
      status: 'error',
      message: error.message || '建立觸發設定失敗：未知錯誤',
    });
  }
});

/**
 * POST /api/legacy/:recordingId/trigger/now
 * Send trigger immediately (for testing)
 */
router.post('/:recordingId/trigger/now', async (req, res) => {
  try {
    const { recordingId } = req.params;
    const userId = req.body.userId || req.headers['x-user-id'];
    
    if (!userId) {
      return res.status(401).json({
        status: 'error',
        message: '需要用戶身份驗證',
      });
    }

    // Get trigger for this recording
    const userTriggers = await getUserTriggers(userId, 'pending');
    const trigger = userTriggers.find(t => t.recordingId === recordingId);

    if (!trigger) {
      return res.status(404).json({
        status: 'error',
        message: '找不到待發送的觸發設定',
      });
    }

    const result = await sendTriggerNow(trigger.triggerId, userId);

    res.json({
      status: 'success',
      triggerId: result.triggerId,
      sentAt: new Date().toISOString(),
      recipients: result.recipients || result.recipientIds,
    });
  } catch (error) {
    console.error('Error sending trigger now:', error);
    res.status(400).json({
      status: 'error',
      message: error.message || '立即發送失敗：未知錯誤',
    });
  }
});

/**
 * DELETE /api/legacy/:recordingId/trigger
 * Cancel a trigger
 */
router.delete('/:recordingId/trigger', async (req, res) => {
  try {
    const { recordingId } = req.params;
    const userId = req.body.userId || req.headers['x-user-id'];
    
    if (!userId) {
      return res.status(401).json({
        status: 'error',
        message: '需要用戶身份驗證',
      });
    }

    // Get trigger for this recording
    const userTriggers = await getUserTriggers(userId);
    const trigger = userTriggers.find(t => t.recordingId === recordingId && t.status === 'pending');

    if (!trigger) {
      return res.status(404).json({
        status: 'error',
        message: '找不到待發送的觸發設定',
      });
    }

    const result = await cancelTrigger(trigger.triggerId, userId);

    res.json({
      status: 'success',
      triggerId: result.triggerId,
      cancelledAt: result.cancelledAt,
      cancelledBy: result.cancelledBy,
    });
  } catch (error) {
    console.error('Error cancelling trigger:', error);
    res.status(400).json({
      status: 'error',
      message: error.message || '取消觸發設定失敗：未知錯誤',
    });
  }
});

/**
 * GET /api/legacy/:recordingId/trigger
 * Get trigger configuration for a recording
 */
router.get('/:recordingId/trigger', async (req, res) => {
  try {
    const { recordingId } = req.params;
    const userId = req.query.userId || req.headers['x-user-id'];
    
    if (!userId) {
      return res.status(401).json({
        status: 'error',
        message: '需要用戶身份驗證',
      });
    }

    // Get trigger for this recording
    const userTriggers = await getUserTriggers(userId);
    const trigger = userTriggers.find(t => t.recordingId === recordingId);

    if (!trigger) {
      return res.status(404).json({
        status: 'error',
        message: '找不到觸發設定',
      });
    }

    res.json({
      triggerId: trigger.triggerId,
      triggerDate: trigger.triggerDate,
      recipients: trigger.recipients || trigger.recipientIds,
      gatekeeperId: trigger.gatekeeperId,
      reminderSent7d: trigger.reminderSent7d,
      reminderSent3d: trigger.reminderSent3d,
      reminderSent1d: trigger.reminderSent1d,
      status: trigger.status,
    });
  } catch (error) {
    console.error('Error getting trigger:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得觸發設定失敗：未知錯誤',
    });
  }
});

/**
 * GET /api/legacy/audio/process/:recordingId/status
 * Get audio processing status
 */
router.get('/audio/process/:recordingId/status', async (req, res) => {
  try {
    const { recordingId } = req.params;
    const { getProcessingLogByRecordingId } = await import('../services/audioProcessingLogService.js');
    
    const log = await getProcessingLogByRecordingId(recordingId);
    
    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: '找不到處理記錄',
      });
    }
    
    // Calculate progress based on status
    function calculateProgress(status) {
      const progressMap = {
        'pending': 0,
        'processing': 50,
        'completed': 100,
        'failed': 0,
      };
      return progressMap[status] || 0;
    }
    
    const progress = calculateProgress(log.processing_status);
    
    res.json({
      status: 'success',
      recordingId: recordingId,
      processingStatus: log.processing_status,
      progress: progress,
      metrics: {
        noiseReductionLevel: log.noise_reduction_level,
        qualityImprovementScore: log.quality_improvement_score,
        processingTimeSeconds: log.processing_time_seconds,
      },
      errorMessage: log.error_message || null,
    });
  } catch (error) {
    console.error('Error getting processing status:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得處理狀態失敗',
    });
  }
});

/**
 * POST /api/legacy/funeral/start
 * Start funeral preference flow
 */
router.post('/funeral/start', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少用戶 ID'
      });
    }

    const result = await startFuneralFlow(userId);
    
    res.json({
      status: 'success',
      ...result
    });
  } catch (error) {
    console.error('Error starting funeral flow:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '啟動告別式流程失敗'
    });
  }
});

/**
 * POST /api/legacy/funeral/preference
 * Save funeral preference
 */
router.post('/funeral/preference', async (req, res) => {
  try {
    const { userId, ...preference } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少用戶 ID'
      });
    }

    const result = await saveFuneralPreference(userId, preference);
    
    res.json({
      status: 'success',
      preference: result
    });
  } catch (error) {
    console.error('Error saving funeral preference:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '儲存告別式偏好失敗'
    });
  }
});

/**
 * GET /api/legacy/funeral/preference/:userId
 * Get funeral preference for a user
 */
router.get('/funeral/preference/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const preference = await getFuneralPreference(userId);
    
    if (!preference) {
      return res.status(404).json({
        status: 'error',
        message: '找不到告別式偏好設定'
      });
    }
    
    res.json({
      status: 'success',
      preference
    });
  } catch (error) {
    console.error('Error getting funeral preference:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得告別式偏好失敗'
    });
  }
});

/**
 * POST /api/legacy/digital-legacy/start
 * Start digital legacy flow
 */
router.post('/digital-legacy/start', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少用戶 ID'
      });
    }

    const result = await startDigitalLegacyFlow(userId);
    
    res.json({
      status: 'success',
      ...result
    });
  } catch (error) {
    console.error('Error starting digital legacy flow:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '啟動數位遺產流程失敗'
    });
  }
});

/**
 * POST /api/legacy/digital-legacy/account
 * Save digital legacy account
 */
router.post('/digital-legacy/account', async (req, res) => {
  try {
    const { userId, ...accountData } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: '缺少用戶 ID'
      });
    }

    const account = await saveDigitalLegacyAccount(userId, accountData);
    
    res.json({
      status: 'success',
      account
    });
  } catch (error) {
    console.error('Error saving digital legacy account:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '儲存數位遺產帳號失敗'
    });
  }
});

/**
 * GET /api/legacy/digital-legacy/accounts/:userId
 * Get all digital legacy accounts for a user
 */
router.get('/digital-legacy/accounts/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const accounts = await getUserDigitalLegacyAccounts(userId);
    
    res.json({
      status: 'success',
      accounts
    });
  } catch (error) {
    console.error('Error getting digital legacy accounts:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得數位遺產帳號列表失敗'
    });
  }
});

/**
 * GET /api/legacy/digital-legacy/delegation-template
 * Get digital legacy delegation template
 */
router.get('/digital-legacy/delegation-template', async (req, res) => {
  try {
    const template = await getDigitalLegacyDelegationTemplate();
    
    res.json({
      status: 'success',
      ...template
    });
  } catch (error) {
    console.error('Error getting delegation template:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得委託書範本失敗'
    });
  }
});

export default router;
