/**
 * Legacy Recording Service
 * Handles legacy recording file uploads and management
 */

import { isValidThemeId } from './themeService.js';
import { processAudioFile } from './audioProcessingService.js';
import { createProcessingLog, updateProcessingLog } from './audioProcessingLogService.js';
import { storeEncryptedFile, initializeStorage } from './fileStorageService.js';
import { authorizeAndLog } from './accessControlService.js';
import { queueTranscriptionJob } from './transcriptionAnalysisService.js';
import { linkRecordingToPatient } from './userIdentityService.js';
import { createAudioProcessingCompleteMessage } from '../utils/flexMessages.js';
import { Client } from '@line/bot-sdk';
import { getChannelAccessToken } from './tokenService.js';
import { createBlockchainProofFromBuffer } from './blockchainService.js';
import { existsSync, mkdirSync } from 'fs';
import { promises as fs } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Upload legacy recording file
 * Handles multipart/form-data file upload
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise} Upload result
 */
export async function uploadLegacyRecording(req, res) {
  // Check if request has file (multer should have processed it)
  if (!req.file) {
    throw new Error('未提供錄製檔案');
  }
  
  // Get file from multer
  const fileBuffer = req.file.buffer;
  const mimetype = req.file.mimetype;
  const size = req.file.size;
  
  const { userId, theme, recordingMode, enableDenoising, enableEnhancement, qualityLevel, preserveOriginal } = req.body;
  
  // Validate inputs
  if (!userId) {
    throw new Error('缺少用戶 ID');
  }
  
  if (!theme || !isValidThemeId(theme)) {
    throw new Error('無效的主題 ID');
  }
  
  if (!recordingMode || !['audio', 'video'].includes(recordingMode)) {
    throw new Error('無效的錄製模式');
  }

  // Parse audio processing options (defaults to enabled)
  const processingOptions = {
    enableDenoising: enableDenoising !== 'false' && enableDenoising !== false,
    enableEnhancement: enableEnhancement !== 'false' && enableEnhancement !== false,
    qualityLevel: qualityLevel || 'high',
    preserveOriginal: preserveOriginal !== 'false' && preserveOriginal !== false,
  };
  
  // Validate file type
  const allowedMimes = [
    'audio/webm',
    'video/webm',
    'audio/ogg',
    'video/ogg',
    'audio/mp4',
    'video/mp4',
    'audio/mpeg',
  ];
  
  if (!allowedMimes.includes(mimetype)) {
    throw new Error('不支援的檔案格式。請使用音訊或視訊檔案。');
  }
  
  // Validate file size (100MB limit)
  const maxSize = 100 * 1024 * 1024; // 100MB
  if (size > maxSize) {
    throw new Error('檔案大小超過限制（最大 100MB）');
  }
  
  try {
    const recordingId = `rec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Initialize encrypted storage
    await initializeStorage();
    
    // Ensure temporary directory exists for unencrypted files before encryption
    const tempDir = join(__dirname, '..', '..', 'storage', 'temp');
    if (!existsSync(tempDir)) {
      mkdirSync(tempDir, { recursive: true });
    }

    // Store original file temporarily (will be encrypted and deleted)
    const tempOriginalFilePath = join(tempDir, `${recordingId}_original_${Date.now()}`);
    await fs.writeFile(tempOriginalFilePath, fileBuffer);
    
    // Step 1: Encrypt and store original file using encryption service
    const encryptionResult = await storeEncryptedFile(
      recordingId,
      'audio',
      tempOriginalFilePath
    );
    
    // Log encryption access
    try {
      await authorizeAndLog(
        userId,
        recordingId,
        'encrypt',
        'audio',
        {
          ipAddress: req?.ip || 'unknown',
          userAgent: req?.headers?.['user-agent'] || 'unknown'
        }
      );
    } catch (logError) {
      console.warn('Failed to log encryption access:', logError);
    }

    // Step 2: Process audio if it's audio mode and processing is enabled
    let processedFilePath = null;
    let processingMetrics = null;
    let processedFileUrl = null;

    if (recordingMode === 'audio' && (processingOptions.enableDenoising || processingOptions.enableEnhancement)) {
      try {
        // Create processing log
        const logId = await createProcessingLog({
          recordingId: recordingId,
          originalFilePath: tempOriginalFilePath,
          processingStatus: 'processing',
        });

        // Process audio
        const processingResult = await processAudioFile({
          recordingId: recordingId,
          audioFile: fileBuffer,
          mimeType: mimetype,
          options: processingOptions,
        });

        if (processingResult.success) {
          // Save processed audio temporarily before encryption
          const tempProcessedFilePath = join(tempDir, `${recordingId}_processed_${Date.now()}`);
          await fs.writeFile(tempProcessedFilePath, processingResult.processedAudioBuffer);
          
          // Encrypt and store processed audio using encryption service
          // Note: For processed audio, we could store it with a different fileType or as a separate recording
          // For now, we'll store it separately with a suffix in the recording ID
          const processedRecordingId = `${recordingId}_processed`;
          await storeEncryptedFile(
            processedRecordingId,
            'audio',
            tempProcessedFilePath
          );
          
          processedFilePath = processedRecordingId; // Store the ID reference
          processedFileUrl = `/api/legacy/recordings/${recordingId}/processed`;

          processingMetrics = processingResult.processingMetrics;

          // Update processing log
          await updateProcessingLog(logId, {
            processedFilePath: processedFilePath,
            processingStatus: 'completed',
            noiseReductionLevel: processingMetrics.noiseReductionLevel,
            qualityImprovementScore: processingMetrics.qualityImprovementScore,
            processingTimeSeconds: processingMetrics.processingTimeSeconds,
          });

          // Send processing complete notification via LINE (async, non-blocking)
          sendProcessingCompleteNotification(userId, recordingId, processingMetrics, processedFileUrl).catch(error => {
            console.error(`Failed to send processing notification for ${recordingId}:`, error);
          });
        } else {
          // Processing failed
          await updateProcessingLog(logId, {
            processingStatus: 'failed',
            errorMessage: processingResult.errorMessage,
            processingTimeSeconds: processingResult.processingMetrics?.processingTimeSeconds,
          });

          // Continue with original file if processing failed
          console.warn(`Audio processing failed for ${recordingId}: ${processingResult.errorMessage}`);
        }
      } catch (processingError) {
        console.error(`Audio processing error for ${recordingId}:`, processingError);
        // Continue with original file if processing fails
      }
    }

    // Step 3: Generate file URLs
    const originalFileUrl = `/api/legacy/recordings/${recordingId}/original`;
    
    // Get duration estimate (will be improved with actual metadata extraction)
    const durationEstimate = recordingMode === 'audio' 
      ? Math.floor(size / 10000) 
      : Math.floor(size / 50000);
    
    console.log(`Recording uploaded: ${recordingId}, Size: ${size}, Type: ${mimetype}, Theme: ${theme}, Mode: ${recordingMode}, Processed: ${!!processedFilePath}`);
    
    // Step 4: Create blockchain proof-of-existence (async, non-blocking)
    // This ensures the recording's integrity can be verified later
    createBlockchainProofFromBuffer(recordingId, fileBuffer).catch(error => {
      // Log error but don't fail the upload - blockchain proof is optional but recommended
      console.warn(`Failed to create blockchain proof for ${recordingId}:`, error);
    });
    
    // Step 5: Link recording to patient ID (for emotion data integration)
    // This allows the recording's emotion data to be included in weekly reports
    linkRecordingToPatient(recordingId, userId, null, null).catch(error => {
      // Log error but don't fail the upload - patient_id linking is optional
      console.warn(`Failed to link recording ${recordingId} to patient ID:`, error);
    });
    
    // Step 6: Auto-trigger transcription for audio recordings (async, non-blocking)
    if (recordingMode === 'audio') {
      // Queue transcription job asynchronously (don't wait for completion)
      // Pass userId so we can notify user when transcription completes
      queueTranscriptionJob({
        recordingId: recordingId,
        userId: userId, // Pass userId for notification
        audioFileUrl: processedFileUrl || originalFileUrl,
        language: 'zh-TW',
        options: {
          enableEmotionAnalysis: true,
          enableKeyMoments: true,
          formatOutput: true
        }
      }).catch(error => {
        // Log error but don't fail the upload
        console.error(`Failed to queue transcription for ${recordingId}:`, error);
      });
    }
    
    const result = {
      status: 'success',
      recordingId: recordingId,
      fileUrl: processedFileUrl || originalFileUrl,
      originalFileUrl: originalFileUrl,
      processedFileUrl: processedFileUrl || null,
      duration: durationEstimate,
      fileSize: size,
      mimeType: mimetype,
      processingMetrics: processingMetrics || null,
    };
    
    return result;
    
  } catch (error) {
    throw error;
  }
}

/**
 * Send audio processing complete notification via LINE
 * @param {string} userId - LINE user ID
 * @param {string} recordingId - Recording ID
 * @param {Object} processingMetrics - Processing metrics
 * @param {string} processedFileUrl - URL to processed audio file
 */
async function sendProcessingCompleteNotification(userId, recordingId, processingMetrics, processedFileUrl) {
  try {
    if (!userId) {
      console.warn('Cannot send processing notification: userId is missing');
      return;
    }

    // Get LINE client
    const accessToken = await getChannelAccessToken();
    const client = new Client({
      channelAccessToken: accessToken,
    });

    // Create notification message
    const message = createAudioProcessingCompleteMessage(
      recordingId,
      processingMetrics,
      processedFileUrl
    );

    // Send push message
    await client.pushMessage(userId, message);
    console.log(`Processing complete notification sent to user ${userId} for recording ${recordingId}`);
  } catch (error) {
    console.error('Error sending processing complete notification:', error);
    // Don't throw - notification failure shouldn't break the upload process
  }
}

/**
 * Save draft metadata
 * @param {Object} draftData - Draft data object
 * @returns {Promise<Object>} Saved draft result
 */
export async function saveDraft(draftData) {
  // Validate inputs
  const { userId, theme, recordingMode, metadata } = draftData;
  
  if (!userId) {
    throw new Error('缺少用戶 ID');
  }
  
  if (!theme || !isValidThemeId(theme)) {
    throw new Error('無效的主題 ID');
  }
  
  if (!recordingMode || !['audio', 'video'].includes(recordingMode)) {
    throw new Error('無效的錄製模式');
  }
  
  // In a real implementation, save to database
  const draftId = `draft_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // For now, return success
  return {
    status: 'success',
    draftId: draftId,
  };
}

/**
 * Get recording by ID
 * @param {string} recordingId - Recording ID
 * @returns {Promise<Object>} Recording object
 */
export async function getRecordingById(recordingId) {
  // In a real implementation, fetch from database and storage
  throw new Error('尚未實作：從資料庫取得錄製內容');
}

/**
 * Get recordings by user ID
 * @param {string} userId - User ID
 * @returns {Promise<Array>} Array of recording objects
 */
export async function getRecordingsByUserId(userId) {
  // In a real implementation, fetch from database
  throw new Error('尚未實作：從資料庫取得用戶錄製列表');
}

