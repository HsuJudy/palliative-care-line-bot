/**
 * Audio Processing Service
 * Main service for audio denoising and enhancement processing
 * @module services/audioProcessingService
 */

import * as audioUtils from '../utils/audioUtils.js';
import { processAudioWithAI } from './aiAudioService.js';
import { readFileSync, existsSync } from 'fs';

/**
 * Process audio file with denoising and enhancement
 * @param {Object} request - Audio processing request
 * @param {string} request.recordingId - Recording identifier
 * @param {Buffer} request.audioFile - Audio file buffer
 * @param {string} request.mimeType - Original MIME type
 * @param {Object} request.options - Processing options
 * @param {boolean} request.options.enableDenoising - Enable AI denoising
 * @param {boolean} request.options.enableEnhancement - Enable audio enhancement
 * @param {'low'|'medium'|'high'} request.options.qualityLevel - Quality level
 * @param {boolean} request.options.preserveOriginal - Preserve original file
 * @returns {Promise<Object>} Processing result
 */
export async function processAudioFile(request) {
  const startTime = Date.now();
  const { recordingId, audioFile, mimeType, options } = request;

  // Validate inputs
  if (!recordingId) {
    throw new Error('錄製 ID 為必填項目');
  }

  if (!Buffer.isBuffer(audioFile)) {
    throw new Error('音訊檔案必須為 Buffer 格式');
  }

  const inputFormat = audioUtils.getFormatFromMimeType(mimeType);
  if (!inputFormat) {
    throw new Error(`不支援的 MIME 類型: ${mimeType}`);
  }

  if (!audioUtils.isFormatSupported(inputFormat)) {
    throw new Error(`不支援的音訊格式: ${inputFormat}`);
  }

  // Get default options
  const processingOptions = {
    enableDenoising: options?.enableDenoising !== false,
    enableEnhancement: options?.enableEnhancement !== false,
    qualityLevel: options?.qualityLevel || 'high',
    preserveOriginal: options?.preserveOriginal !== false,
  };

  const tempFiles = [];
  let originalWavPath = null;
  let processedWavPath = null;
  let processedMp3Path = null;

  try {
    // Step 1: Convert to WAV format for processing
    originalWavPath = audioUtils.getTempFilePath(recordingId, 'original', 'wav');
    tempFiles.push(originalWavPath);

    console.log(`[Audio Processing] Converting ${inputFormat} to WAV: ${recordingId}`);
    await audioUtils.convertToWav(audioFile, inputFormat, originalWavPath);

    // Step 2: Get original audio metadata
    const originalMetadata = await audioUtils.getAudioMetadata(originalWavPath);
    const originalDuration = originalMetadata.duration || 0;

    // Step 3: Estimate original noise level
    const originalAudioBuffer = readFileSync(originalWavPath);
    const originalNoiseLevel = audioUtils.estimateNoiseLevel(originalAudioBuffer);

    // Step 4: Process with AI enhancement (if enabled)
    let aiResult = null;
    let processedAudioBuffer = null;

    if (processingOptions.enableDenoising || processingOptions.enableEnhancement) {
      console.log(`[Audio Processing] Processing with AI: ${recordingId}`);
      
      // Use local enhancement for now (can be switched to AI provider)
      processedWavPath = audioUtils.getTempFilePath(recordingId, 'processed', 'wav');
      tempFiles.push(processedWavPath);

      aiResult = await processAudioWithAI(
        originalWavPath,
        mimeType,
        {
          ...processingOptions,
          provider: 'local', // Use local enhancement
        },
        processedWavPath
      );

      // Read processed audio buffer
      if (existsSync(processedWavPath)) {
        processedAudioBuffer = readFileSync(processedWavPath);
      }
    } else {
      // No processing, use original
      processedAudioBuffer = originalAudioBuffer;
      processedWavPath = originalWavPath;
    }

    // Step 5: Convert processed audio to MP3 for storage
    if (!processedAudioBuffer) {
      throw new Error('處理後的音訊檔案不存在');
    }

    processedMp3Path = audioUtils.getTempFilePath(recordingId, 'processed', 'mp3');
    tempFiles.push(processedMp3Path);

    // If we have a processed WAV file, convert it to MP3
    if (processedWavPath && processedWavPath !== originalWavPath) {
      console.log(`[Audio Processing] Converting to MP3: ${recordingId}`);
      await audioUtils.convertToMp3(processedWavPath, processedMp3Path, 192);
    } else {
      // Convert original to MP3
      await audioUtils.convertToMp3(originalWavPath, processedMp3Path, 192);
    }

    // Step 6: Get processed audio metadata
    const processedMetadata = await audioUtils.getAudioMetadata(processedMp3Path);
    const processedDuration = processedMetadata.duration || originalDuration;

    // Step 7: Calculate processing metrics
    const processingTimeSeconds = Math.round((Date.now() - startTime) / 1000);
    
    const noiseReductionLevel = aiResult?.noiseReductionLevel || 0;
    const qualityImprovementScore = aiResult?.qualityImprovementScore || 0;
    
    // Estimate quality improvement based on noise reduction
    const estimatedQualityImprovement = processingOptions.enableDenoising
      ? Math.min(100, noiseReductionLevel * 1.2)
      : qualityImprovementScore;

    const metrics = {
      noiseReductionLevel: Math.round(noiseReductionLevel),
      qualityImprovementScore: Math.round(estimatedQualityImprovement),
      processingTimeSeconds: processingTimeSeconds,
      originalDurationSeconds: Math.round(originalDuration),
      processedDurationSeconds: Math.round(processedDuration),
      originalNoiseLevel: originalNoiseLevel,
      originalFormat: inputFormat,
      processedFormat: 'mp3',
    };

    // Step 8: Read processed file for return
    const finalProcessedBuffer = readFileSync(processedMp3Path);

    console.log(`[Audio Processing] Completed: ${recordingId}, Time: ${processingTimeSeconds}s, Noise Reduction: ${noiseReductionLevel}%`);

    // Note: In production, you would upload files to cloud storage here
    // and return signed URLs instead of buffers
    // For now, we return the processed buffer and file paths

    return {
      success: true,
      recordingId: recordingId,
      processedAudioBuffer: finalProcessedBuffer,
      processedFilePath: processedMp3Path,
      originalFilePath: originalWavPath,
      processingMetrics: metrics,
      metrics: metrics, // Alias for backward compatibility with tests
      status: 'completed',
    };
  } catch (error) {
    console.error(`[Audio Processing] Error processing ${recordingId}:`, error);
    
    // Cleanup temp files on error
    audioUtils.cleanupTempFiles(tempFiles);

    return {
      success: false,
      recordingId: recordingId,
      status: 'failed',
      errorMessage: error.message || '音訊處理失敗',
      processingMetrics: {
        processingTimeSeconds: Math.round((Date.now() - startTime) / 1000),
      },
    };
  }
}

/**
 * Analyze audio quality without processing
 * @param {Buffer} audioBuffer - Audio file buffer
 * @param {string} mimeType - Audio MIME type
 * @returns {Promise<Object>} Quality analysis result
 */
export async function analyzeAudioQuality(audioBuffer, mimeType) {
  const inputFormat = audioUtils.getFormatFromMimeType(mimeType);
  if (!inputFormat) {
    throw new Error(`不支援的 MIME 類型: ${mimeType}`);
  }

  let tempWavPath = null;

  try {
    // Convert to WAV for analysis
    tempWavPath = audioUtils.getTempFilePath(`analysis_${Date.now()}`, 'temp', 'wav');
    await audioUtils.convertToWav(audioBuffer, inputFormat, tempWavPath);

    // Get metadata
    const metadata = await audioUtils.getAudioMetadata(tempWavPath);
    const buffer = readFileSync(tempWavPath);
    const noiseLevel = audioUtils.estimateNoiseLevel(buffer);

    // Estimate SNR (simplified)
    const snr = Math.max(0, 100 - noiseLevel * 2); // Rough estimate

    const recommendation = noiseLevel > 60 
      ? '建議啟用降噪處理' 
      : noiseLevel > 40 
      ? '可選用降噪處理' 
      : '音訊品質良好';
    
    const recommendations = [];
    if (noiseLevel > 60) {
      recommendations.push('建議啟用降噪處理');
      recommendations.push('建議在安靜環境中錄製');
    } else if (noiseLevel > 40) {
      recommendations.push('可選用降噪處理');
    } else {
      recommendations.push('音訊品質良好');
    }
    
    // Calculate quality score (0-100, higher is better)
    const qualityScore = Math.max(0, Math.min(100, 100 - noiseLevel));
    
    return {
      duration: metadata.duration,
      sampleRate: metadata.sampleRate,
      bitrate: metadata.bitrate,
      channels: metadata.channels,
      estimatedNoiseLevel: noiseLevel,
      noiseLevel: noiseLevel, // Alias for test compatibility
      estimatedSNR: snr,
      qualityScore: qualityScore,
      format: metadata.format,
      codec: metadata.codec,
      recommendation: recommendation,
      recommendations: recommendations, // Array format for test compatibility
    };
  } catch (error) {
    throw new Error(`音訊品質分析失敗: ${error.message}`);
  } finally {
    // Cleanup temp file
    if (tempWavPath) {
      audioUtils.cleanupTempFiles([tempWavPath]);
    }
  }
}

