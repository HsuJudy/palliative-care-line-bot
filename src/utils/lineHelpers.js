/**
 * LINE Helpers Module
 * Provides utility functions for LINE Bot SDK operations
 * @module utils/lineHelpers
 */

import { messagingApi } from '@line/bot-sdk';
import { getChannelAccessToken } from '../services/tokenService.js';
import { logError } from './logger.js';

/**
 * Send loading animation to user
 * Shows a loading indicator in the LINE client while processing long-running operations
 * 
 * @param {string} userId - LINE user ID (chatId)
 * @param {number} [loadingSeconds=20] - Duration of loading animation in seconds (must be multiple of 5, max 60)
 * @returns {Promise<void>}
 * @throws {Error} If failed to send loading animation
 * 
 * @example
 * await sendLoadingAnimation(userId);
 */
export async function sendLoadingAnimation(userId, loadingSeconds = 20) {
  if (!userId || typeof userId !== 'string') {
    throw new Error('User ID is required and must be a string');
  }

  // LINE API requirements: loadingSeconds must be multiple of 5, max 60 seconds
  // Round to nearest multiple of 5
  let duration = Math.round(loadingSeconds / 5) * 5;
  duration = Math.min(Math.max(duration, 5), 60); // Clamp between 5 and 60

  try {
    const accessToken = await getChannelAccessToken();
    
    // Create MessagingApiClient instance
    const client = new messagingApi.MessagingApiClient({
      channelAccessToken: accessToken,
    });
    
    // Call showLoadingAnimation API
    await client.showLoadingAnimation({
      chatId: userId,
      loadingSeconds: duration,
    });
    
    console.log(`✅ Loading animation sent to user ${userId} (${duration}s)`);
  } catch (error) {
    // Log error but don't throw - loading animation failure shouldn't break main functionality
    logError(error, {
      context: 'send_loading_animation',
      userId,
      loadingSeconds: duration,
    });
    
    // Don't throw - loading animation is optional enhancement
    console.warn('⚠️  Failed to send loading animation, continuing without it:', error.message);
  }
}

/**
 * Stop loading animation (optional - usually stops automatically when sending reply message)
 * This function is provided for informational purposes
 * 
 * @param {string} userId - LINE user ID
 * @returns {Promise<void>}
 * 
 * @example
 * await stopLoadingAnimation(userId);
 * 
 * @note Loading animation automatically stops when you send a reply message.
 *       LINE API doesn't have an explicit "stop" method - it stops when you send any message.
 *       This function is mainly for documentation/logging purposes.
 */
export async function stopLoadingAnimation(userId) {
  if (!userId || typeof userId !== 'string') {
    throw new Error('User ID is required and must be a string');
  }

  // Note: LINE API doesn't provide an explicit "stop" method for loading animation
  // Loading animation stops automatically when you send any message (replyMessage, pushMessage, etc.)
  // So we just log here - the actual stopping happens when the service sends a reply message
  console.log(`ℹ️  Loading animation for user ${userId} will stop when next message is sent`);
}

/**
 * Execute a long-running operation with loading indicator
 * Wrapper function that automatically shows loading animation and handles errors
 * 
 * @param {string} userId - LINE user ID
 * @param {Function} operation - Async function to execute
 * @param {Object} [options] - Options
 * @param {number} [options.loadingSeconds=20] - Duration of loading animation
 * @returns {Promise<any>} Result of the operation
 * 
 * @example
 * const result = await withLoadingAnimation(userId, async () => {
 *   return await someLongRunningOperation();
 * });
 */
export async function withLoadingAnimation(userId, operation, options = {}) {
  const { loadingSeconds = 20 } = options;

  if (!userId || typeof userId !== 'string') {
    throw new Error('User ID is required and must be a string');
  }

  if (typeof operation !== 'function') {
    throw new Error('Operation must be a function');
  }

  try {
    // Start loading animation
    await sendLoadingAnimation(userId, loadingSeconds);

    // Execute the operation
    // Note: Loading animation will stop automatically when a reply message is sent
    // by the calling code after this function returns
    return await operation();
  } catch (error) {
    // Error handling is done by the caller
    // Loading animation will stop when error message is sent
    throw error;
  }
}

