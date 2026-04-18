/**
 * Input Validation Utilities
 * Validates and sanitizes user input to prevent security issues
 * @module utils/inputValidation
 */

import { resolve, normalize } from 'path';

/**
 * Validate recording ID format
 * Recording IDs should follow pattern: rec_<timestamp>_<random>
 * @param {string} recordingId - Recording ID to validate
 * @returns {boolean} Whether recording ID is valid
 */
export function validateRecordingId(recordingId) {
  if (!recordingId || typeof recordingId !== 'string') {
    return false;
  }
  
  // Recording ID format: rec_<timestamp>_<alphanumeric>
  const recordingIdPattern = /^rec_\d+_[a-zA-Z0-9]+$/;
  return recordingIdPattern.test(recordingId);
}

/**
 * Validate trigger ID format
 * @param {string} triggerId - Trigger ID to validate
 * @returns {boolean} Whether trigger ID is valid
 */
export function validateTriggerId(triggerId) {
  if (!triggerId || typeof triggerId !== 'string') {
    return false;
  }
  
  // Trigger ID format: trigger_<userId>_<recordingId> or similar
  // For now, allow alphanumeric, underscore, and hyphen
  const triggerIdPattern = /^[a-zA-Z0-9_-]+$/;
  return triggerIdPattern.test(triggerId) && triggerId.length <= 255;
}

/**
 * Validate patient ID format
 * @param {string} patientId - Patient ID to validate
 * @returns {boolean} Whether patient ID is valid
 */
export function validatePatientId(patientId) {
  if (!patientId || typeof patientId !== 'string') {
    return false;
  }
  
  // Patient ID can be alphanumeric, may include hyphens or underscores
  // Must be reasonable length (FHIR IDs typically < 64 chars, but allow up to 255 for safety)
  const patientIdPattern = /^[a-zA-Z0-9_-]+$/;
  return patientIdPattern.test(patientId) && patientId.length > 0 && patientId.length <= 255;
}

/**
 * Validate LINE User ID format
 * @param {string} userId - User ID to validate
 * @returns {boolean} Whether user ID is valid
 */
export function validateUserId(userId) {
  if (!userId || typeof userId !== 'string') {
    return false;
  }
  
  // LINE User IDs are typically alphanumeric, 33 characters
  // Allow broader validation for compatibility
  const userIdPattern = /^[a-zA-Z0-9]+$/;
  return userIdPattern.test(userId) && userId.length >= 33 && userId.length <= 64;
}

/**
 * Sanitize file path to prevent path traversal
 * @param {string} filePath - File path to sanitize
 * @param {string} baseDir - Base directory to restrict paths to
 * @returns {string|null} Sanitized path or null if invalid
 */
export function sanitizeFilePath(filePath, baseDir) {
  if (!filePath || typeof filePath !== 'string') {
    return null;
  }
  
  try {
    // Normalize the path
    const normalizedPath = normalize(filePath);
    
    // Resolve relative to base directory
    const resolvedPath = resolve(baseDir, normalizedPath);
    const resolvedBase = resolve(baseDir);
    
    // Check if resolved path is within base directory
    if (!resolvedPath.startsWith(resolvedBase)) {
      return null;
    }
    
    return resolvedPath;
  } catch (error) {
    console.error('Error sanitizing file path:', error);
    return null;
  }
}

/**
 * Validate file type
 * @param {string} fileType - File type to validate
 * @returns {boolean} Whether file type is valid
 */
export function validateFileType(fileType) {
  const allowedTypes = ['audio', 'transcription', 'emotion_analysis'];
  return allowedTypes.includes(fileType);
}

