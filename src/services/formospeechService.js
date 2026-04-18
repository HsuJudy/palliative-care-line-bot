/**
 * FormoSpeech Service
 * Handles speech-to-text transcription using FormoSpeech Whisper-large-v3-taiwanese-hakka model
 * @module services/formospeechService
 */

import { pipeline } from '@xenova/transformers';
import fs from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Model configuration
const MODEL_ID = 'formospeech/whisper-large-v3-taiwanese-hakka';
const CACHE_DIR = process.env.TRANSFORMERS_CACHE_DIR || join(__dirname, '..', '..', '.cache', 'transformers');

// Model instance cache (singleton pattern)
let asrPipeline = null;
let modelLoadingPromise = null;

/**
 * Language code mapping for FormoSpeech
 */
export const FORMOSPEECH_LANGUAGES = {
  'nan': 'nan', // Taiwanese (Minnan)
  'hak': 'hak', // Hakka
  'zh-TW': 'zh', // Traditional Chinese (fallback)
  'zh-CN': 'zh', // Simplified Chinese (fallback)
};

/**
 * Initialize and load the FormoSpeech model
 * @returns {Promise<Object>} ASR pipeline instance
 */
async function loadModel() {
  // Return existing pipeline if already loaded
  if (asrPipeline) {
    return asrPipeline;
  }

  // If model is currently loading, wait for it
  if (modelLoadingPromise) {
    return modelLoadingPromise;
  }

  // Start loading the model
  modelLoadingPromise = (async () => {
    try {
      console.log('🔄 Loading FormoSpeech model...');
      const startTime = Date.now();

      // Create ASR pipeline with FormoSpeech model
      asrPipeline = await pipeline(
        'automatic-speech-recognition',
        MODEL_ID,
        {
          cache_dir: CACHE_DIR,
          // Use CPU by default (can be overridden with environment variable)
          device: process.env.FORMOSPEECH_DEVICE || 'cpu',
          // Reduce memory usage
          low_cpu_mem_usage: true,
        }
      );

      const loadTime = Date.now() - startTime;
      console.log(`✅ FormoSpeech model loaded in ${Math.floor(loadTime / 1000)}s`);

      return asrPipeline;
    } catch (error) {
      console.error('❌ Failed to load FormoSpeech model:', error);
      modelLoadingPromise = null; // Reset so we can retry
      throw new Error(`無法載入 FormoSpeech 模型：${error.message}`);
    }
  })();

  return modelLoadingPromise;
}

/**
 * Convert audio buffer to file path (temporary file)
 * @param {Buffer} audioBuffer - Audio file buffer
 * @param {string} [extension='mp3'] - File extension
 * @returns {Promise<string>} Temporary file path
 */
async function bufferToFile(audioBuffer, extension = 'mp3') {
  const tempDir = join(__dirname, '..', '..', 'storage', 'temp');
  
  // Ensure temp directory exists
  if (!fs.existsSync(tempDir)) {
    await fs.promises.mkdir(tempDir, { recursive: true });
  }

  const tempPath = join(tempDir, `formospeech_${Date.now()}_${Math.random().toString(36).substring(7)}.${extension}`);
  await fs.promises.writeFile(tempPath, audioBuffer);
  
  return tempPath;
}

/**
 * Transcribe audio using FormoSpeech model
 * @param {Buffer|string} audioFile - Audio file buffer or file path
 * @param {Object} options - Transcription options
 * @param {string} [options.language='nan'] - Language code (nan, hak, zh)
 * @param {boolean} [options.returnTimestamps=true] - Return timestamps
 * @returns {Promise<Object>} Transcription result
 */
export async function transcribeWithFormoSpeech(audioFile, options = {}) {
  const {
    language = 'nan',
    returnTimestamps = true,
  } = options;

  try {
    // Validate language
    if (!FORMOSPEECH_LANGUAGES[language]) {
      throw new Error(`FormoSpeech 不支援的語言：${language}`);
    }

    // Load model if not already loaded
    const pipeline = await loadModel();

    // Prepare audio file path
    let audioPath;
    let isTempFile = false;

    if (Buffer.isBuffer(audioFile)) {
      // Convert buffer to temporary file
      audioPath = await bufferToFile(audioFile, 'mp3');
      isTempFile = true;
    } else if (typeof audioFile === 'string') {
      // Use provided file path
      if (!fs.existsSync(audioFile)) {
        throw new Error(`音訊檔案不存在：${audioFile}`);
      }
      audioPath = audioFile;
    } else {
      throw new Error('無效的音訊檔案格式');
    }

    try {
      const startTime = Date.now();

      // Map language code for FormoSpeech
      const formospeechLanguage = FORMOSPEECH_LANGUAGES[language] || 'nan';

      // Configure transcription options
      const generateKwargs = {
        language: formospeechLanguage,
        return_timestamps: returnTimestamps,
      };

      // Perform transcription using the loaded pipeline
      const result = await pipeline(audioPath, {
        return_timestamps: returnTimestamps,
        chunk_length_s: 30, // Process in 30-second chunks
        stride_length_s: 5, // Overlap between chunks
        language: formospeechLanguage,
      });

      const processingTime = Date.now() - startTime;

      // Extract transcription data
      const rawText = result.text || '';
      
      // Process segments if timestamps are available
      let segments = [];
      if (returnTimestamps && result.chunks) {
        segments = result.chunks.map((chunk, index) => ({
          id: index,
          start: chunk.timestamp[0] || 0,
          end: chunk.timestamp[1] || 0,
          text: chunk.text || '',
        }));
      } else if (returnTimestamps && result.timestamps) {
        // Alternative format
        segments = result.timestamps.map((ts, index) => ({
          id: index,
          start: ts[0] || 0,
          end: ts[1] || 0,
          text: rawText.split(' ')[index] || '',
        }));
      }

      // Calculate confidence (if available)
      const confidence = result.confidence || 0.85; // Default confidence for FormoSpeech

      // Calculate duration from segments or use default
      const durationSeconds = segments.length > 0
        ? segments[segments.length - 1].end || 0
        : 0;

      return {
        raw: rawText,
        formatted: rawText, // FormoSpeech output is already formatted
        confidence: Math.max(0, Math.min(1, confidence)),
        language: language,
        durationSeconds: durationSeconds,
        segments: segments,
        processingTimeSeconds: Math.floor(processingTime / 1000),
        model: 'formospeech-whisper-large-v3-taiwanese-hakka',
      };
    } finally {
      // Clean up temporary file if created
      if (isTempFile && audioPath && fs.existsSync(audioPath)) {
        try {
          await fs.promises.unlink(audioPath);
        } catch (err) {
          // Ignore cleanup errors
          console.warn(`Failed to cleanup temp file ${audioPath}:`, err);
        }
      }
    }
  } catch (error) {
    console.error('FormoSpeech transcription error:', error);
    throw new Error(`FormoSpeech 轉錄失敗：${error.message || '未知錯誤'}`);
  }
}

/**
 * Check if FormoSpeech model is loaded
 * @returns {boolean} True if model is loaded
 */
export function isModelLoaded() {
  return asrPipeline !== null;
}

/**
 * Get model information
 * @returns {Object} Model information
 */
export function getModelInfo() {
  return {
    modelId: MODEL_ID,
    isLoaded: isModelLoaded(),
    cacheDir: CACHE_DIR,
    supportedLanguages: Object.keys(FORMOSPEECH_LANGUAGES),
  };
}
