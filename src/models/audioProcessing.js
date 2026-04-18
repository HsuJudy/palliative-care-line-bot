/**
 * Audio Processing Data Models
 * @module models/audioProcessing
 */

/**
 * @typedef {Object} AudioProcessingOptions
 * @property {boolean} enableDenoising - Enable AI denoising
 * @property {boolean} enableEnhancement - Enable audio enhancement
 * @property {'low'|'medium'|'high'} qualityLevel - Processing quality level
 * @property {boolean} preserveOriginal - Whether to preserve original file
 */

/**
 * @typedef {Object} AudioProcessingRequest
 * @property {string} recordingId - Recording identifier
 * @property {Buffer} audioFile - Audio file buffer
 * @property {string} mimeType - Original MIME type
 * @property {AudioProcessingOptions} options - Processing options
 */

/**
 * @typedef {Object} AudioProcessingMetrics
 * @property {number} noiseReductionLevel - Noise reduction level (0-100)
 * @property {number} qualityImprovementScore - Quality improvement score (0-100)
 * @property {number} processingTimeSeconds - Processing time in seconds
 * @property {number} originalDurationSeconds - Original audio duration
 * @property {number} processedDurationSeconds - Processed audio duration
 */

/**
 * @typedef {Object} AudioProcessingResult
 * @property {string} recordingId - Recording identifier
 * @property {string} originalFileUrl - URL to original file
 * @property {string} processedFileUrl - URL to processed file
 * @property {AudioProcessingMetrics} processingMetrics - Processing metrics
 * @property {'completed'|'failed'} status - Processing status
 * @property {string} [errorMessage] - Error message if failed
 */

/**
 * @typedef {Object} AudioQualityMetrics
 * @property {number} snr - Signal-to-noise ratio (dB)
 * @property {number} duration - Audio duration in seconds
 * @property {number} sampleRate - Sample rate (Hz)
 * @property {number} bitrate - Bitrate (kbps)
 * @property {number} channels - Number of audio channels
 * @property {number} estimatedNoiseLevel - Estimated noise level (0-100)
 */

/**
 * Generate a unique processing job ID
 * @param {string} recordingId - Recording ID
 * @returns {string} Unique processing job ID
 */
export function createProcessingId(recordingId) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `audio_${recordingId}_${timestamp}_${random}`;
}

/**
 * Validate audio processing options
 * @param {AudioProcessingOptions} options - Processing options
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateProcessingOptions(options) {
  if (!options || typeof options !== 'object') {
    return { valid: false, error: '處理選項無效' };
  }

  if (typeof options.enableDenoising !== 'boolean') {
    return { valid: false, error: '降噪選項必須為布林值' };
  }

  if (typeof options.enableEnhancement !== 'boolean') {
    return { valid: false, error: '增強選項必須為布林值' };
  }

  if (!['low', 'medium', 'high'].includes(options.qualityLevel)) {
    return { valid: false, error: '品質等級必須為 low、medium 或 high' };
  }

  if (typeof options.preserveOriginal !== 'boolean') {
    return { valid: false, error: '保留原始檔案選項必須為布林值' };
  }

  return { valid: true };
}

/**
 * Get default processing options
 * @returns {AudioProcessingOptions} Default options
 */
export function getDefaultProcessingOptions() {
  return {
    enableDenoising: true,
    enableEnhancement: true,
    qualityLevel: 'high',
    preserveOriginal: true,
  };
}



