/**
 * Transcription Analysis Service
 * Orchestrates transcription and emotion analysis workflow
 * @module services/transcriptionAnalysisService
 */

import { transcribeAudio } from './transcriptionService.js';
import { analyzeEmotions } from './emotionAnalysisService.js';
import { getDatabase } from '../database/db.js';
import {
  createTranscriptionAnalysisId,
  formatForDatabase,
  parseFromDatabase,
} from '../models/transcriptionAnalysis.js';
import { 
  storeEncryptedData, 
  retrieveEncryptedData, 
  encryptedFileExists,
  retrieveEncryptedFile 
} from './fileStorageService.js';
import { getClient } from './lineService.js';
import { createTranscriptionCompleteMessage } from '../utils/flexMessages.js';
import fs from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Process transcription and emotion analysis for a recording
 * @param {string} recordingId - Recording ID
 * @param {Buffer|string} audioFile - Audio file buffer or path
 * @param {Object} options - Processing options
 * @param {string} [options.language='zh-TW'] - Language code
 * @param {boolean} [options.enableEmotionAnalysis=true] - Enable emotion analysis
 * @param {boolean} [options.enableKeyMoments=true] - Enable key moments detection
 * @param {boolean} [options.formatOutput=true] - Format transcription text
 * @returns {Promise<Object>} Transcription and emotion analysis result
 */
export async function processTranscriptionAndEmotion(recordingId, audioFile, options = {}) {
  const {
    language = 'zh-TW',
    enableEmotionAnalysis = true,
    enableKeyMoments = true,
    formatOutput = true,
  } = options;

  const db = getDatabase();
  const analysisId = createTranscriptionAnalysisId(recordingId);

  try {
    // Update status to processing
    updateTranscriptionStatus(db, recordingId, 'processing');

    // Step 1: Transcribe audio
    const transcriptionResult = await transcribeAudio(audioFile, {
      language,
      enableFormatting: formatOutput,
    });

    // Step 2: Analyze emotions (if enabled)
    let emotionAnalysis = null;
    if (enableEmotionAnalysis) {
      emotionAnalysis = await analyzeEmotions(
        transcriptionResult.formatted || transcriptionResult.raw,
        transcriptionResult.segments || [],
        {
          enableTimeline: true,
          enableKeyMoments,
        }
      );
    } else {
      // Empty emotion analysis
      emotionAnalysis = {
        overallEmotions: [],
        emotionTimeline: [],
        summary: '',
        keyMoments: [],
      };
    }

    // Step 3: Combine results
    const result = {
      recordingId,
      transcription: {
        raw: transcriptionResult.raw,
        formatted: transcriptionResult.formatted,
        confidence: transcriptionResult.confidence,
        language: transcriptionResult.language,
        durationSeconds: transcriptionResult.durationSeconds,
      },
      emotionAnalysis,
      processingTimeSeconds: transcriptionResult.processingTimeSeconds,
      status: 'completed',
    };

    // Step 4: Encrypt transcription results before saving to database
    // (Encryption happens in encryptTranscriptionResults, but we also save to DB for quick access)
    const dbRecord = formatForDatabase(result);
    saveTranscriptionAnalysis(db, dbRecord);

    // Step 5: Encrypt and store transcription results
    await encryptTranscriptionResults(recordingId, result);

    // Update status to completed
    updateTranscriptionStatus(db, recordingId, 'completed');

    return result;
  } catch (error) {
    console.error('Transcription and emotion analysis error:', error);
    
    // Update status to failed
    updateTranscriptionStatus(db, recordingId, 'failed', error.message);

    throw error;
  }
}

/**
 * Get transcription analysis by recording ID
 * @param {string} recordingId - Recording ID
 * @returns {Promise<Object|null>} Transcription analysis result or null
 */
export async function getTranscriptionAnalysis(recordingId) {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT * FROM transcription_analysis
    WHERE recording_id = ?
  `);
  
  const record = stmt.get(recordingId);
  
  if (!record) {
    return null;
  }
  
  const result = parseFromDatabase(record);
  
  // Decrypt transcription and emotion analysis if encrypted files exist
  try {
    // Try to get decrypted transcription text
    if (encryptedFileExists(recordingId, 'transcription')) {
      const decryptedText = await retrieveEncryptedData(recordingId, 'transcription', false);
      if (decryptedText && result.transcription) {
        result.transcription.formatted = decryptedText;
        result.transcription.raw = decryptedText; // Use formatted as raw if only formatted is stored
      }
    }
    
    // Try to get decrypted emotion analysis
    if (encryptedFileExists(recordingId, 'emotion_analysis')) {
      const decryptedEmotion = await retrieveEncryptedData(recordingId, 'emotion_analysis', true);
      if (decryptedEmotion && result.emotionAnalysis) {
        result.emotionAnalysis = decryptedEmotion;
      }
    }
  } catch (error) {
    console.warn(`Failed to decrypt transcription data for ${recordingId}, using database values:`, error);
    // Continue with database values if decryption fails
  }
  
  return result;
}

/**
 * Save transcription analysis to database
 * @param {Database} db - Database instance
 * @param {Object} record - Database record
 */
function saveTranscriptionAnalysis(db, record) {
  // First, try to get patient_id from user_identity_mapping if available
  let patientId = null;
  try {
    const mappingStmt = db.prepare(`
      SELECT fhir_patient_id FROM user_identity_mapping
      WHERE recording_id = ?
      LIMIT 1
    `);
    const mapping = mappingStmt.get(record.recording_id);
    if (mapping && mapping.fhir_patient_id) {
      patientId = mapping.fhir_patient_id;
    }
  } catch (error) {
    // Table might not exist or column might not exist, that's okay
    if (!error.message.includes('no such table') && !error.message.includes('no such column')) {
      console.warn('Error querying patient_id from user_identity_mapping:', error);
    }
  }

  // Check if patient_id column exists in transcription_analysis
  try {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO transcription_analysis (
        id, recording_id, transcription_text, transcription_formatted,
        language, confidence_score, processing_time_seconds,
        emotion_analysis, emotion_summary, key_moments,
        status, error_message, patient_id, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    
    stmt.run(
      record.id,
      record.recording_id,
      record.transcription_text,
      record.transcription_formatted,
      record.language,
      record.confidence_score,
      record.processing_time_seconds,
      record.emotion_analysis,
      record.emotion_summary,
      record.key_moments,
      record.status,
      record.error_message,
      patientId
    );
  } catch (error) {
    // If patient_id column doesn't exist, use the old schema
    if (error.message.includes('no such column: patient_id')) {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO transcription_analysis (
          id, recording_id, transcription_text, transcription_formatted,
          language, confidence_score, processing_time_seconds,
          emotion_analysis, emotion_summary, key_moments,
          status, error_message, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `);
      
      stmt.run(
        record.id,
        record.recording_id,
        record.transcription_text,
        record.transcription_formatted,
        record.language,
        record.confidence_score,
        record.processing_time_seconds,
        record.emotion_analysis,
        record.emotion_summary,
        record.key_moments,
        record.status,
        record.error_message
      );
    } else {
      throw error;
    }
  }
}

/**
 * Update transcription status (creates record if it doesn't exist)
 * @param {Database} db - Database instance
 * @param {string} recordingId - Recording ID
 * @param {string} status - New status
 * @param {string} [errorMessage] - Error message if failed
 */
function updateTranscriptionStatus(db, recordingId, status, errorMessage = null) {
  // First, try to update existing record
  const updateStmt = db.prepare(`
    UPDATE transcription_analysis
    SET status = ?, error_message = ?, updated_at = CURRENT_TIMESTAMP
    WHERE recording_id = ?
  `);
  
  const result = updateStmt.run(status, errorMessage, recordingId);
  
  // If no record was updated, create a new one with pending status
  if (result.changes === 0 && status === 'processing') {
    const analysisId = createTranscriptionAnalysisId(recordingId);
    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO transcription_analysis (
        id, recording_id, status, error_message, created_at, updated_at
      ) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `);
    insertStmt.run(analysisId, recordingId, status, errorMessage);
  }
}

/**
 * Check if transcription analysis exists for recording
 * @param {string} recordingId - Recording ID
 * @returns {boolean} True if exists
 */
export async function hasTranscriptionAnalysis(recordingId) {
  const result = await getTranscriptionAnalysis(recordingId);
  return result !== null;
}

/**
 * Queue transcription job (async, non-blocking)
 * @param {Object} params - Transcription job parameters
 * @param {string} params.recordingId - Recording ID
 * @param {string} [params.userId] - User ID for notification (optional)
 * @param {string} params.audioFileUrl - Audio file URL or path
 * @param {string} [params.language='zh-TW'] - Language code
 * @param {Object} [params.options] - Processing options
 * @param {number} [params.options.maxRetries=2] - Maximum retry attempts for transcription
 * @returns {Promise<string>} Job ID
 */
export async function queueTranscriptionJob({ recordingId, userId, audioFileUrl, language = 'zh-TW', options = {} }) {
  // Process transcription asynchronously (fire and forget)
  setImmediate(async () => {
    const maxRetries = options.maxRetries || 2;
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (attempt > 0) {
          console.log(`🔄 Retrying transcription for recording ${recordingId} (attempt ${attempt + 1}/${maxRetries + 1})`);
          // Wait before retry (exponential backoff: 2s, 4s)
          await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
        } else {
          console.log(`📝 Starting transcription for recording ${recordingId}`);
        }
        
        // Step 1: Resolve audio file (prefer processed, fallback to original)
        const audioFile = await getAudioFileForTranscription(recordingId, audioFileUrl);
        
        if (!audioFile) {
          throw new Error(`無法找到音訊檔案：recordingId=${recordingId}`);
        }
        
        // Step 2: Process transcription and emotion analysis
        // (encryption happens inside processTranscriptionAndEmotion)
        const result = await processTranscriptionAndEmotion(recordingId, audioFile.path, {
          language,
          enableEmotionAnalysis: options.enableEmotionAnalysis !== false,
          enableKeyMoments: options.enableKeyMoments !== false,
          formatOutput: options.formatOutput !== false,
        });
        
        // Step 3: Clean up temporary audio file
        try {
          if (fs.existsSync(audioFile.path)) {
            await fs.promises.unlink(audioFile.path);
          }
        } catch (cleanupError) {
          console.warn(`Failed to cleanup temp audio file ${audioFile.path}:`, cleanupError);
        }
        
        // Step 4: Notify user that transcription is complete
        await notifyTranscriptionComplete(recordingId, result, userId);
        
        console.log(`✅ Transcription completed for recording ${recordingId}`);
        return; // Success, exit retry loop
      } catch (error) {
        lastError = error;
        
        // Check if error is retriable
        const isRetriable = 
          error.code === 'ECONNRESET' || 
          error.code === 'ETIMEDOUT' ||
          error.message?.includes('timeout') ||
          error.message?.includes('network') ||
          (error.status >= 500 && error.status < 600);
        
        // If not retriable or last attempt, fail
        if (!isRetriable || attempt >= maxRetries) {
          console.error(`❌ Transcription failed for recording ${recordingId}:`, error);
          // Update status to failed
          const db = getDatabase();
          updateTranscriptionStatus(db, recordingId, 'failed', error.message);
          break;
        }
        
        // Otherwise, will retry on next iteration
      }
    }
  });
  
  return `job_${recordingId}_${Date.now()}`;
}

/**
 * Get audio file for transcription (prefer processed, fallback to original)
 * @param {string} recordingId - Recording ID
 * @param {string} audioFileUrl - Audio file URL or path
 * @returns {Promise<Object|null>} Audio file info { path, type } or null
 */
async function getAudioFileForTranscription(recordingId, audioFileUrl) {
  // Ensure temp directory exists
  const tempDir = join(__dirname, '..', '..', 'storage', 'temp');
  if (!fs.existsSync(tempDir)) {
    await fs.promises.mkdir(tempDir, { recursive: true });
  }
  
  // Try to get processed audio first
  const processedRecordingId = `${recordingId}_processed`;
  if (encryptedFileExists(processedRecordingId, 'audio')) {
    // Decrypt processed audio to temporary file
    const tempPath = join(tempDir, `transcribe_${recordingId}_processed_${Date.now()}.tmp`);
    try {
      await retrieveEncryptedFile(processedRecordingId, 'audio', tempPath);
      return { path: tempPath, type: 'processed' };
    } catch (error) {
      console.warn(`Failed to retrieve processed audio for ${recordingId}, trying original:`, error);
    }
  }
  
  // Fallback to original audio
  if (encryptedFileExists(recordingId, 'audio')) {
    const tempPath = join(tempDir, `transcribe_${recordingId}_original_${Date.now()}.tmp`);
    try {
      await retrieveEncryptedFile(recordingId, 'audio', tempPath);
      return { path: tempPath, type: 'original' };
    } catch (error) {
      console.error(`Failed to retrieve original audio for ${recordingId}:`, error);
      return null;
    }
  }
  
  // If audioFileUrl is provided and is a local path, try that
  if (audioFileUrl && fs.existsSync(audioFileUrl)) {
    return { path: audioFileUrl, type: 'url' };
  }
  
  return null;
}

/**
 * Encrypt transcription results before storing
 * @param {string} recordingId - Recording ID
 * @param {Object} result - Transcription result
 */
async function encryptTranscriptionResults(recordingId, result) {
  try {
    // Encrypt transcription text
    if (result.transcription?.formatted) {
      await storeEncryptedData(recordingId, 'transcription', result.transcription.formatted);
    }
    
    // Encrypt emotion analysis JSON
    if (result.emotionAnalysis) {
      await storeEncryptedData(recordingId, 'emotion_analysis', result.emotionAnalysis);
    }
    
    console.log(`🔐 Encrypted transcription results for ${recordingId}`);
  } catch (error) {
    console.error(`Failed to encrypt transcription results for ${recordingId}:`, error);
    // Don't throw - transcription is already saved to DB, encryption is additional security
  }
}

/**
 * Notify user that transcription is complete
 * @param {string} recordingId - Recording ID
 * @param {Object} result - Transcription result
 * @param {string} [userId] - User ID to notify (optional, will try to find from access logs if not provided)
 */
async function notifyTranscriptionComplete(recordingId, result, userId = null) {
  try {
    // If userId not provided, try to get it from access logs (most recent encrypt action)
    if (!userId) {
      const db = getDatabase();
      const accessLog = db.prepare(`
        SELECT user_id FROM access_logs
        WHERE recording_id = ? AND action = 'encrypt'
        ORDER BY created_at DESC
        LIMIT 1
      `).get(recordingId);
      
      if (accessLog) {
        userId = accessLog.user_id;
      }
    }
    
    // If still no userId, log and skip notification
    if (!userId) {
      console.warn(`Cannot send transcription notification for ${recordingId}: userId not found`);
      return;
    }
    
    // Create notification message
    const message = createTranscriptionCompleteMessage(recordingId, result);
    
    // Send notification via LINE
    const client = await getClient();
    await client.pushMessage(userId, message);
    
    console.log(`📬 Transcription notification sent to user ${userId} for recording ${recordingId}`);
  } catch (error) {
    console.warn(`Failed to send transcription notification for ${recordingId}:`, error);
    // Don't throw - notification is not critical
  }
}

