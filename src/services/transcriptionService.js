/**
 * Transcription Service
 * Handles speech-to-text transcription using OpenAI Whisper API or FormoSpeech
 * @module services/transcriptionService
 */

import OpenAI from 'openai';
import fs from 'fs';
import { Readable } from 'stream';
import { transcribeWithFormoSpeech } from './formospeechService.js';

// Initialize OpenAI client (allow undefined API key for testing)
const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null;

// Use FormoSpeech for Taiwanese/Hakka, OpenAI for other languages
const USE_FORMOSPEECH_FOR = ['nan', 'hak'];

/**
 * Supported languages for transcription
 */
export const SUPPORTED_LANGUAGES = {
  'zh-TW': '繁體中文',
  'zh-CN': '簡體中文',
  'en': 'English',
  'nan': '台語', // Minnan/Taiwanese (Sprint 5)
  'hak': '客語', // Hakka (Sprint 5)
};

/**
 * Transcribe audio file to text
 * @param {Buffer|string} audioFile - Audio file buffer or file path
 * @param {Object} options - Transcription options
 * @param {string} [options.language='zh-TW'] - Language code (zh-TW, zh-CN, en, nan, hak)
 * @param {boolean} [options.enableFormatting=true] - Enable text formatting
 * @returns {Promise<Object>} Transcription result
 */
export async function transcribeAudio(audioFile, options = {}) {
  const {
    language = 'zh-TW',
    enableFormatting = true,
  } = options;

  try {
    // Validate language
    if (!SUPPORTED_LANGUAGES[language]) {
      throw new Error(`不支援的語言：${language}`);
    }

    // Use FormoSpeech for Taiwanese/Hakka, OpenAI for other languages
    if (USE_FORMOSPEECH_FOR.includes(language)) {
      // FormoSpeech path - doesn't need temp files
      try {
        // Use FormoSpeech for better accuracy with Taiwanese/Hakka
        console.log(`使用 FormoSpeech 進行 ${language} 語音辨識`);
        
        // Prepare audio buffer for FormoSpeech
        let audioBuffer;
        if (Buffer.isBuffer(audioFile)) {
          audioBuffer = audioFile;
        } else if (typeof audioFile === 'string') {
          audioBuffer = fs.readFileSync(audioFile);
        } else {
          throw new Error('無效的音訊檔案格式');
        }
        
        const result = await transcribeWithFormoSpeech(audioBuffer, {
          language,
          returnTimestamps: true,
        });
        
        // Apply formatting if enabled
        if (enableFormatting && result.raw) {
          result.formatted = formatTranscriptionText(result.raw, result.segments);
        }
        
        return result;
      } catch (error) {
        throw error;
      }
    } else {
      // OpenAI Whisper API path - needs file stream
      // Prepare audio file for OpenAI
      let fileStream;
      let tempPath = null;
      if (Buffer.isBuffer(audioFile)) {
        // Create a temporary file from buffer
        // Use project temp directory instead of /tmp for better compatibility
        const tempDir = process.cwd() + '/storage/temp';
        if (!fs.existsSync(tempDir)) {
          fs.mkdirSync(tempDir, { recursive: true });
        }
        tempPath = `${tempDir}/audio_${Date.now()}_${Math.random().toString(36).substring(7)}.mp3`;
        fs.writeFileSync(tempPath, audioFile);
        // Verify file exists and is readable before creating stream
        if (!fs.existsSync(tempPath)) {
          throw new Error(`無法建立暫存檔案：${tempPath}`);
        }
        // Check file is readable
        try {
          fs.accessSync(tempPath, fs.constants.R_OK);
        } catch (err) {
          throw new Error(`無法讀取暫存檔案：${tempPath}`);
        }
        fileStream = fs.createReadStream(tempPath);
        // Handle stream errors to prevent unhandled error events
        fileStream.on('error', (err) => {
          // Error is handled by the try-catch in the outer scope
          // This handler just prevents unhandled error events
        });
      } else if (typeof audioFile === 'string') {
        // Assume it's a file path
        if (!fs.existsSync(audioFile)) {
          throw new Error(`音訊檔案不存在：${audioFile}`);
        }
        fileStream = fs.createReadStream(audioFile);
        // Handle stream errors to prevent unhandled error events
        fileStream.on('error', (err) => {
          // Error is handled by the try-catch in the outer scope
          // This handler just prevents unhandled error events
        });
      } else {
        throw new Error('無效的音訊檔案格式');
      }

      try {
        if (!openai) {
          throw new Error('OpenAI client not initialized. Please set OPENAI_API_KEY environment variable.');
        }
        
        const startTime = Date.now();
        const transcription = await openai.audio.transcriptions.create({
          file: fileStream,
          model: 'whisper-1',
          language: language,
          response_format: 'verbose_json',
          timestamp_granularities: ['segment'],
        });

        const processingTime = Date.now() - startTime;

        // Extract transcription data
        const rawText = transcription.text || '';
        const confidence = transcription.segments?.length > 0
          ? transcription.segments.reduce((acc, seg) => acc + (seg.avg_logprob || 0), 0) / transcription.segments.length
          : 0.9; // Default confidence if not available

        // Format text if enabled
        const formattedText = enableFormatting
          ? formatTranscriptionText(rawText, transcription.segments)
          : rawText;

        return {
          raw: rawText,
          formatted: formattedText,
          confidence: Math.max(0, Math.min(1, confidence + 0.5)), // Normalize to 0-1 range
          language: language,
          durationSeconds: transcription.duration || 0,
          segments: transcription.segments || [],
          processingTimeSeconds: Math.floor(processingTime / 1000),
        };
      } finally {
        // Clean up temp file if created (ensure cleanup even on error)
        if (tempPath && fs.existsSync(tempPath)) {
          try {
            // Close stream before deleting file
            if (fileStream) {
              if (typeof fileStream.destroy === 'function') {
                fileStream.destroy();
              }
              if (typeof fileStream.close === 'function') {
                fileStream.close();
              }
            }
            fs.unlinkSync(tempPath);
          } catch (err) {
            // File may have already been deleted or doesn't exist
            // Ignore cleanup errors to avoid noise
          }
        }
      }
    }
  } catch (error) {
    console.error('Transcription error:', error);
    throw new Error(`轉錄失敗：${error.message || '未知錯誤'}`);
  }
}

/**
 * Format transcription text with paragraphs and punctuation
 * @param {string} rawText - Raw transcription text
 * @param {Array} segments - Transcription segments with timestamps
 * @returns {string} Formatted text
 */
function formatTranscriptionText(rawText, segments = []) {
  if (!rawText) return '';

  let formatted = rawText;

  // Add paragraph breaks for long pauses (if segments available)
  if (segments && segments.length > 1) {
    const lines = [];
    let currentLine = '';
    
    segments.forEach((segment, index) => {
      const text = segment.text?.trim() || '';
      if (!text) return;

      // Check for pause (gap > 2 seconds)
      if (index > 0) {
        const prevEnd = segments[index - 1].end || 0;
        const currentStart = segment.start || 0;
        const gap = currentStart - prevEnd;
        
        if (gap > 2) {
          // Add current line and start new paragraph
          if (currentLine) {
            lines.push(currentLine.trim());
            currentLine = '';
          }
        }
      }

      currentLine += text + ' ';
    });

    if (currentLine) {
      lines.push(currentLine.trim());
    }

    if (lines.length > 0) {
      formatted = lines.join('\n\n');
    }
  }

  // Ensure proper punctuation at end
  if (formatted && !/[。！？.!?]$/.test(formatted.trim())) {
    formatted = formatted.trim() + '。';
  }

  return formatted.trim();
}

/**
 * Get transcription confidence score
 * @param {Object} transcriptionResult - Transcription result object
 * @returns {number} Confidence score (0-1)
 */
export function getTranscriptionConfidence(transcriptionResult) {
  return transcriptionResult?.confidence || 0;
}

/**
 * Validate audio file format
 * @param {Buffer|string} audioFile - Audio file buffer or path
 * @param {string} mimeType - MIME type
 * @returns {boolean} True if valid
 */
export function validateAudioFormat(audioFile, mimeType) {
  const allowedMimes = [
    'audio/webm',
    'audio/ogg',
    'audio/mp4',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
  ];

  return allowedMimes.includes(mimeType);
}

