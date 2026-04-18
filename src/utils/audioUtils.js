/**
 * Audio Utilities
 * Audio format conversion, quality analysis, and helper functions
 * @module utils/audioUtils
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

let ffmpeg = null;
// Lazy load ffmpeg to handle cases where it's not installed
async function getFFmpeg() {
  if (!ffmpeg) {
    try {
      const ffmpegModule = await import('fluent-ffmpeg');
      ffmpeg = ffmpegModule.default;
    } catch (error) {
      throw new Error('fluent-ffmpeg 未安裝。請執行: npm install fluent-ffmpeg');
    }
  }
  return ffmpeg;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Supported audio formats
 */
export const SUPPORTED_FORMATS = {
  input: ['mp3', 'wav', 'm4a', 'webm', 'ogg'],
  output: ['mp3', 'wav'],
};

/**
 * Get audio file format from MIME type
 * @param {string} mimeType - MIME type
 * @returns {string|null} File format extension or null
 */
export function getFormatFromMimeType(mimeType) {
  const mimeMap = {
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/wav': 'wav',
    'audio/wave': 'wav',
    'audio/x-wav': 'wav',
    'audio/mp4': 'm4a',
    'audio/x-m4a': 'm4a',
    'audio/webm': 'webm',
    'audio/ogg': 'ogg',
    'video/webm': 'webm', // Video files may contain audio
    'video/mp4': 'm4a',
  };

  return mimeMap[mimeType?.toLowerCase()] || null;
}

/**
 * Check if format is supported for processing
 * @param {string} format - File format
 * @returns {boolean} True if supported
 */
export function isFormatSupported(format) {
  return SUPPORTED_FORMATS.input.includes(format?.toLowerCase());
}

/**
 * Convert audio buffer to WAV format (required for processing)
 * @param {Buffer} audioBuffer - Input audio buffer
 * @param {string} inputFormat - Input format (mp3, wav, m4a, etc.)
 * @param {string} outputPath - Output file path
 * @returns {Promise<string>} Path to converted file
 */
export async function convertToWav(audioBuffer, inputFormat, outputPath) {
  const ffmpeg = await getFFmpeg();
  return new Promise((resolve, reject) => {
    // Ensure output directory exists
    const outputDir = dirname(outputPath);
    if (!existsSync(outputDir)) {
      mkdirSync(outputDir, { recursive: true });
    }

    // Write input buffer to temporary file
    const tempInputPath = outputPath.replace('.wav', `_temp.${inputFormat}`);
    writeFileSync(tempInputPath, audioBuffer);

    // Convert using ffmpeg
    ffmpeg(tempInputPath)
      .toFormat('wav')
      .audioCodec('pcm_s16le')
      .audioFrequency(44100)
      .audioChannels(1) // Convert to mono for processing
      .on('end', () => {
        // Clean up temp file
        try {
          if (existsSync(tempInputPath)) {
            unlinkSync(tempInputPath);
          }
        } catch (err) {
          console.warn('Failed to cleanup temp file:', err);
        }
        resolve(outputPath);
      })
      .on('error', (err) => {
        // Clean up temp file
        try {
          if (existsSync(tempInputPath)) {
            unlinkSync(tempInputPath);
          }
        } catch (cleanupErr) {
          console.warn('Failed to cleanup temp file:', cleanupErr);
        }
        reject(new Error(`音訊格式轉換失敗: ${err.message}`));
      })
      .save(outputPath);
  });
}

/**
 * Convert audio to MP3 format (for storage)
 * @param {string} inputPath - Input file path
 * @param {string} outputPath - Output file path
 * @param {number} bitrate - Bitrate in kbps (default: 192)
 * @returns {Promise<string>} Path to converted file
 */
export async function convertToMp3(inputPath, outputPath, bitrate = 192) {
  const ffmpeg = await getFFmpeg();
  return new Promise((resolve, reject) => {
    // Ensure output directory exists
    const outputDir = dirname(outputPath);
    if (!existsSync(outputDir)) {
      mkdirSync(outputDir, { recursive: true });
    }

    ffmpeg(inputPath)
      .toFormat('mp3')
      .audioBitrate(bitrate)
      .audioCodec('libmp3lame')
      .on('end', () => {
        resolve(outputPath);
      })
      .on('error', (err) => {
        reject(new Error(`MP3 轉換失敗: ${err.message}`));
      })
      .save(outputPath);
  });
}

/**
 * Get audio file metadata
 * @param {string} filePath - Audio file path
 * @returns {Promise<Object>} Audio metadata
 */
export async function getAudioMetadata(filePath) {
  const ffmpeg = await getFFmpeg();
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        reject(new Error(`無法讀取音訊資訊: ${err.message}`));
        return;
      }

      const audioStream = metadata.streams.find(s => s.codec_type === 'audio');
      if (!audioStream) {
        reject(new Error('找不到音訊串流'));
        return;
      }

      resolve({
        duration: metadata.format.duration || 0,
        sampleRate: audioStream.sample_rate || 0,
        channels: audioStream.channels || 1,
        bitrate: metadata.format.bit_rate ? Math.floor(metadata.format.bit_rate / 1000) : 0,
        format: metadata.format.format_name?.split(',')[0] || 'unknown',
        codec: audioStream.codec_name || 'unknown',
      });
    });
  });
}

/**
 * Estimate noise level in audio (simple estimation)
 * @param {Buffer} audioBuffer - Audio buffer (WAV format)
 * @returns {number} Estimated noise level (0-100)
 */
export function estimateNoiseLevel(audioBuffer) {
  // This is a simplified estimation
  // In production, you would use more sophisticated audio analysis
  try {
    // Parse WAV header (assuming PCM)
    // For now, return a basic estimate based on buffer characteristics
    const sampleCount = Math.floor(audioBuffer.length / 2); // 16-bit samples
    if (sampleCount === 0) return 50;

    // Calculate variance as a simple noise indicator
    let sum = 0;
    let sumSquares = 0;
    const sampleSize = Math.min(44100, sampleCount); // Sample first second

    for (let i = 44; i < Math.min(44 + sampleSize * 2, audioBuffer.length - 1); i += 2) {
      const sample = audioBuffer.readInt16LE(i);
      sum += sample;
      sumSquares += sample * sample;
    }

    const mean = sum / (sampleSize * 2);
    const variance = (sumSquares / (sampleSize * 2)) - (mean * mean);
    const stdDev = Math.sqrt(Math.abs(variance));

    // Normalize to 0-100 scale (rough estimation)
    const normalized = Math.min(100, (stdDev / 32768) * 100);
    return Math.round(normalized);
  } catch (error) {
    console.warn('Failed to estimate noise level:', error);
    return 50; // Default moderate noise level
  }
}

/**
 * Get temporary file path for processing
 * @param {string} recordingId - Recording ID
 * @param {string} suffix - File suffix (e.g., 'original', 'processed')
 * @param {string} extension - File extension (e.g., 'wav', 'mp3')
 * @returns {string} Temporary file path
 */
export function getTempFilePath(recordingId, suffix, extension) {
  const tempDir = join(__dirname, '..', '..', 'temp', 'audio');
  if (!existsSync(tempDir)) {
    mkdirSync(tempDir, { recursive: true });
  }
  return join(tempDir, `${recordingId}_${suffix}.${extension}`);
}

/**
 * Clean up temporary files
 * @param {string[]} filePaths - Array of file paths to delete
 */
export function cleanupTempFiles(filePaths) {
  for (const filePath of filePaths) {
    try {
      if (existsSync(filePath)) {
        unlinkSync(filePath);
      }
    } catch (error) {
      console.warn(`Failed to cleanup temp file ${filePath}:`, error);
    }
  }
}

