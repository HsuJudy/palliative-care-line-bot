/**
 * Speech Recognition API Routes
 * Handles voice recording uploads and transcription
 * @module routes/speech
 */

import express from 'express';
import multer from 'multer';
import { transcribeAudio } from '../services/transcriptionService.js';
import { sendLoadingAnimation } from '../utils/lineHelpers.js';
import { logError } from '../utils/logger.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Configure multer for audio file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Store in temp directory (PDPA compliant - auto-delete after processing)
    const tempDir = path.join(process.cwd(), 'storage', 'temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    cb(null, tempDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname) || '.webm';
    cb(null, `speech_${uniqueSuffix}${ext}`);
  },
});

// File filter for audio files
const fileFilter = (req, file, cb) => {
  const allowedMimes = [
    'audio/webm',
    'audio/ogg',
    'audio/mp4',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'video/webm', // Some browsers send video/webm for audio-only recordings
  ];
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`不支援的檔案格式：${file.mimetype}。支援的格式：${allowedMimes.join(', ')}`), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max (supports up to 5 minutes of audio)
  },
});

/**
 * POST /api/speech/recognize
 * Transcribe audio file to text
 * 
 * @body {File} audio - Audio file (multipart/form-data)
 * @body {string} language - Language code (nan, hak, zh-TW)
 * @body {string} [userId] - LINE User ID (optional)
 * 
 * @returns {Object} Transcription result
 */
router.post('/recognize', upload.single('audio'), async (req, res) => {
  let tempFilePath = null;
  
  try {
    // Validate request
    if (!req.file) {
      return res.status(400).json({
        status: 'error',
        message: '請上傳音訊檔案',
      });
    }

    const { language = 'nan', userId } = req.body;
    
    // Validate language
    const supportedLanguages = ['nan', 'hak', 'zh-TW', 'zh-CN', 'en'];
    if (!supportedLanguages.includes(language)) {
      // Clean up temp file
      if (req.file.path) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({
        status: 'error',
        message: `不支援的語言：${language}。支援的語言：${supportedLanguages.join(', ')}`,
      });
    }

    tempFilePath = req.file.path;
    
    console.log(`開始語音辨識 (語言: ${language}, 檔案: ${req.file.filename})`);
    
    // Show loading animation for transcription (typically takes 3-8 seconds)
    // Only if userId is provided (LINE user context)
    if (userId) {
      try {
        await sendLoadingAnimation(userId);
      } catch (loadingError) {
        // Non-critical error, continue with transcription
        console.warn('Failed to send loading animation:', loadingError.message);
      }
    }
    
    // Perform transcription
    const result = await transcribeAudio(tempFilePath, {
      language,
      enableFormatting: true,
    });

    // Clean up temp file (PDPA compliance)
    try {
      if (tempFilePath && fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
        tempFilePath = null;
      }
    } catch (cleanupError) {
      console.error('清理暫存檔案失敗:', cleanupError);
      // Non-critical error, continue
    }

    console.log(`語音辨識完成 (準確度: ${Math.round(result.confidence * 100)}%)`);

    // Return result
    res.json({
      status: 'success',
      transcription: result.formatted || result.raw,
      raw: result.raw,
      confidence: result.confidence,
      language: result.language,
      durationSeconds: result.durationSeconds,
      processingTimeSeconds: result.processingTimeSeconds,
      segments: result.segments || [],
    });

  } catch (error) {
    console.error('Speech recognition error:', error);
    
    // Clean up temp file on error
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (cleanupError) {
        console.error('清理暫存檔案失敗:', cleanupError);
      }
    }

    logError(error, {
      context: 'speech_recognition',
      userId: req.body.userId,
      language: req.body.language,
    });

    res.status(500).json({
      status: 'error',
      message: error.message || '語音辨識失敗，請稍後再試',
    });
  }
});

/**
 * GET /api/speech/health
 * Health check endpoint for speech recognition service
 */
router.get('/health', async (req, res) => {
  try {
    // Check if FormoSpeech model can be loaded (optional check)
    // For now, just return OK
    res.json({
      status: 'ok',
      service: 'speech-recognition',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message || '服務檢查失敗',
    });
  }
});

export default router;

