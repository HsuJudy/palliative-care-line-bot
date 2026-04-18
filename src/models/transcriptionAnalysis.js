/**
 * Transcription Analysis Data Models
 * @module models/transcriptionAnalysis
 */

/**
 * @typedef {Object} TranscriptionRequest
 * @property {string} recordingId - Recording identifier
 * @property {string} audioFileUrl - URL or path to audio file
 * @property {string} [language='zh-TW'] - Language code
 * @property {Object} options - Processing options
 * @property {boolean} [options.enableEmotionAnalysis=true] - Enable emotion analysis
 * @property {boolean} [options.enableKeyMoments=true] - Enable key moments detection
 * @property {boolean} [options.formatOutput=true] - Format transcription text
 */

/**
 * @typedef {Object} TranscriptionResult
 * @property {string} recordingId - Recording identifier
 * @property {Object} transcription - Transcription data
 * @property {string} transcription.raw - Raw transcription text
 * @property {string} transcription.formatted - Formatted transcription text
 * @property {number} transcription.confidence - Confidence score (0-1)
 * @property {string} transcription.language - Language code
 * @property {number} transcription.durationSeconds - Audio duration in seconds
 * @property {Object} emotionAnalysis - Emotion analysis data
 * @property {Array<EmotionScore>} emotionAnalysis.overallEmotions - Overall emotion scores
 * @property {Array<EmotionTimelineEntry>} emotionAnalysis.emotionTimeline - Emotion timeline
 * @property {string} emotionAnalysis.summary - Emotion summary text
 * @property {Array<KeyMoment>} emotionAnalysis.keyMoments - Key emotional moments
 * @property {number} processingTimeSeconds - Total processing time in seconds
 * @property {'completed'|'failed'} status - Processing status
 * @property {string} [errorMessage] - Error message if failed
 */

/**
 * @typedef {Object} EmotionScore
 * @property {string} label - Emotion label (English)
 * @property {string} labelZhTw - Emotion label (Traditional Chinese)
 * @property {number} score - Emotion score (0-1)
 * @property {'positive'|'neutral'|'caring'} category - Emotion category
 */

/**
 * @typedef {Object} EmotionTimelineEntry
 * @property {number} timestamp - Timestamp in seconds
 * @property {Array<EmotionScore>} emotions - Emotion scores at this timestamp
 * @property {string} text - Text segment
 */

/**
 * @typedef {Object} KeyMoment
 * @property {number} timestamp - Timestamp in seconds
 * @property {string} text - Text at this moment
 * @property {string} emotion - Dominant emotion label
 * @property {'high'|'medium'|'low'} significance - Significance level
 */

/**
 * Generate a unique transcription analysis ID
 * @param {string} recordingId - Recording ID
 * @returns {string} Unique transcription analysis ID
 */
export function createTranscriptionAnalysisId(recordingId) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `trans_${recordingId}_${timestamp}_${random}`;
}

/**
 * Validate transcription request
 * @param {TranscriptionRequest} request - Transcription request
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateTranscriptionRequest(request) {
  if (!request.recordingId || typeof request.recordingId !== 'string') {
    return { valid: false, error: '錄製 ID 為必填項目' };
  }

  if (!request.audioFileUrl || typeof request.audioFileUrl !== 'string') {
    return { valid: false, error: '音訊檔案 URL 為必填項目' };
  }

  const supportedLanguages = ['zh-TW', 'zh-CN', 'en', 'nan', 'hak'];
  if (request.language && !supportedLanguages.includes(request.language)) {
    return { valid: false, error: `不支援的語言：${request.language}` };
  }

  return { valid: true };
}

/**
 * Format transcription result for database storage
 * @param {TranscriptionResult} result - Transcription result
 * @returns {Object} Database record
 */
export function formatForDatabase(result) {
  return {
    id: createTranscriptionAnalysisId(result.recordingId),
    recording_id: result.recordingId,
    transcription_text: result.transcription.raw,
    transcription_formatted: result.transcription.formatted,
    language: result.transcription.language,
    confidence_score: result.transcription.confidence,
    processing_time_seconds: result.processingTimeSeconds,
    emotion_analysis: JSON.stringify(result.emotionAnalysis),
    emotion_summary: result.emotionAnalysis.summary,
    key_moments: JSON.stringify(result.emotionAnalysis.keyMoments),
    status: result.status,
    error_message: result.errorMessage || null,
  };
}

/**
 * Parse database record to TranscriptionResult
 * @param {Object} record - Database record
 * @returns {TranscriptionResult} Transcription result
 */
export function parseFromDatabase(record) {
  return {
    recordingId: record.recording_id,
    transcription: {
      raw: record.transcription_text,
      formatted: record.transcription_formatted || record.transcription_text,
      confidence: record.confidence_score || 0,
      language: record.language || 'zh-TW',
      durationSeconds: 0, // Not stored in DB, would need to calculate
    },
    emotionAnalysis: record.emotion_analysis
      ? JSON.parse(record.emotion_analysis)
      : {
          overallEmotions: [],
          emotionTimeline: [],
          summary: record.emotion_summary || '',
          keyMoments: [],
        },
    processingTimeSeconds: record.processing_time_seconds || 0,
    status: record.status || 'completed',
    errorMessage: record.error_message || undefined,
  };
}

