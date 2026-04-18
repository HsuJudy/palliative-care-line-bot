/**
 * Audio Processing Log Service
 * Service for logging audio processing operations
 * @module services/audioProcessingLogService
 */

import { getDatabase } from '../database/db.js';

/**
 * Create a new audio processing log entry
 * @param {Object} logData - Log data
 * @param {string} logData.recordingId - Recording ID
 * @param {string} logData.originalFilePath - Original file path
 * @param {string} [logData.processedFilePath] - Processed file path
 * @param {string} [logData.processingStatus] - Processing status (default: 'pending')
 * @returns {Promise<string>} Log entry ID
 */
export async function createProcessingLog(logData) {
  const db = getDatabase();
  const logId = `log_${logData.recordingId}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

  const stmt = db.prepare(`
    INSERT INTO audio_processing_log (
      id, recording_id, original_file_path, processed_file_path,
      processing_status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `);

  stmt.run(
    logId,
    logData.recordingId,
    logData.originalFilePath,
    logData.processedFilePath || null,
    logData.processingStatus || 'pending'
  );

  return logId;
}

/**
 * Update audio processing log
 * @param {string} logId - Log entry ID
 * @param {Object} updateData - Update data
 * @param {string} [updateData.processedFilePath] - Processed file path
 * @param {string} [updateData.processingStatus] - Processing status
 * @param {number} [updateData.noiseReductionLevel] - Noise reduction level
 * @param {number} [updateData.qualityImprovementScore] - Quality improvement score
 * @param {number} [updateData.processingTimeSeconds] - Processing time in seconds
 * @param {string} [updateData.errorMessage] - Error message
 */
export async function updateProcessingLog(logId, updateData) {
  const db = getDatabase();

  const fields = [];
  const values = [];

  if (updateData.processedFilePath !== undefined) {
    fields.push('processed_file_path = ?');
    values.push(updateData.processedFilePath);
  }

  if (updateData.processingStatus !== undefined) {
    fields.push('processing_status = ?');
    values.push(updateData.processingStatus);
  }

  if (updateData.noiseReductionLevel !== undefined) {
    fields.push('noise_reduction_level = ?');
    values.push(updateData.noiseReductionLevel);
  }

  if (updateData.qualityImprovementScore !== undefined) {
    fields.push('quality_improvement_score = ?');
    values.push(updateData.qualityImprovementScore);
  }

  if (updateData.processingTimeSeconds !== undefined) {
    fields.push('processing_time_seconds = ?');
    values.push(updateData.processingTimeSeconds);
  }

  if (updateData.errorMessage !== undefined) {
    fields.push('error_message = ?');
    values.push(updateData.errorMessage);
  }

  if (fields.length === 0) {
    return; // No fields to update
  }

  fields.push('updated_at = CURRENT_TIMESTAMP');
  values.push(logId);

  const stmt = db.prepare(`
    UPDATE audio_processing_log
    SET ${fields.join(', ')}
    WHERE id = ?
  `);

  stmt.run(...values);
}

/**
 * Get processing log by recording ID
 * @param {string} recordingId - Recording ID
 * @returns {Object|null} Processing log entry or null
 */
export async function getProcessingLogByRecordingId(recordingId) {
  const db = getDatabase();

  const stmt = db.prepare(`
    SELECT * FROM audio_processing_log
    WHERE recording_id = ?
    ORDER BY created_at DESC
    LIMIT 1
  `);

  const log = stmt.get(recordingId);
  return log || null;
}

/**
 * Get processing log by ID
 * @param {string} logId - Log entry ID
 * @returns {Object|null} Processing log entry or null
 */
export async function getProcessingLogById(logId) {
  const db = getDatabase();

  const stmt = db.prepare(`
    SELECT * FROM audio_processing_log
    WHERE id = ?
  `);

  const log = stmt.get(logId);
  return log || null;
}



