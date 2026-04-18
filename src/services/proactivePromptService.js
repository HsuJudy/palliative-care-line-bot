/**
 * Proactive Prompt Service
 * Handles proactive prompting logic for ethnic funeral customs
 * @module services/proactivePromptService
 */

import { getUserProfile, hasUserProfile } from './userProfileService.js';
import { getCustomsForProfile } from './ethnicCustomsService.js';
import { createPromptId } from '../models/ethnicProfile.js';
import { getDatabase } from '../database/db.js';

// Track prompt history (in-memory, can be upgraded to database)
const promptHistory = new Map();

// 喪葬相關關鍵字列表
const FUNERAL_KEYWORDS = [
  '告別式', '喪葬', '習俗', '傳統', '禮儀', '喪禮', '葬禮',
  '身後事', '後事', '喪事', '祭拜', '祭祀', '靈堂', '入殮', '出殯',
  '頭七', '做七', '百日', '對年', '三年', '做功德'
];

// 遺願清單相關功能關鍵字
const LEGACY_LIST_KEYWORDS = [
  '遺願清單', '告別式風格', '數位遺產', '遺言', '錄製遺言',
  '回憶錄', '道別', '永恆', '身後', '遺產'
];

/**
 * Check if conversation contains funeral-related keywords
 * @param {string} userId - LINE User ID
 * @param {string} messageText - Message text to check
 * @returns {boolean} Whether message contains funeral-related keywords
 */
export function checkConversationKeywords(userId, messageText) {
  if (!messageText) {
    return false;
  }
  
  const normalizedText = messageText.toLowerCase();
  return FUNERAL_KEYWORDS.some(keyword => normalizedText.includes(keyword));
}

/**
 * Check if user is using legacy list related features
 * @param {string} userId - LINE User ID
 * @param {string} featureName - Feature name or message text
 * @returns {boolean} Whether user is using legacy list features
 */
export function checkFeatureUsage(userId, featureName) {
  if (!featureName) {
    return false;
  }
  
  const normalizedFeature = featureName.toLowerCase();
  return LEGACY_LIST_KEYWORDS.some(keyword => normalizedFeature.includes(keyword));
}

/**
 * Get conversation turn count for a user
 * @param {string} userId - LINE User ID
 * @returns {Promise<number>} Conversation turn count
 */
export async function getConversationTurnCount(userId) {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT turn_count FROM conversation_turn_count WHERE user_id = ?
    `);
    const row = stmt.get(userId);
    return row ? row.turn_count : 0;
  } catch (error) {
    console.error('Error getting conversation turn count:', error);
    return 0;
  }
}

/**
 * Increment conversation turn count for a user
 * @param {string} userId - LINE User ID
 * @returns {Promise<number>} Updated turn count
 */
export async function incrementConversationTurnCount(userId) {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO conversation_turn_count (user_id, turn_count, last_message_at, updated_at)
      VALUES (?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET
        turn_count = turn_count + 1,
        last_message_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    `);
    stmt.run(userId);
    return await getConversationTurnCount(userId);
  } catch (error) {
    console.error('Error incrementing conversation turn count:', error);
    return 0;
  }
}

/**
 * Check if user has permanently dismissed the ethnic prompt
 * @param {string} userId - LINE User ID
 * @returns {Promise<boolean>} Whether user has permanently dismissed
 */
export async function hasPermanentlyDismissed(userId) {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT dismissed_permanently FROM ethnic_prompt_history
      WHERE user_id = ? AND dismissed_permanently = 1
      ORDER BY updated_at DESC
      LIMIT 1
    `);
    const row = stmt.get(userId);
    return row ? Boolean(row.dismissed_permanently) : false;
  } catch (error) {
    console.error('Error checking permanently dismissed:', error);
    return false;
  }
}

/**
 * Determine if a proactive prompt should be shown
 * Phase 3.1: Updated logic to check keywords, feature usage, and conversation turn count
 * @param {string} userId - LINE User ID
 * @param {string} triggerContext - Trigger context (e.g., "first_use", "legacy_setting", "funeral_query")
 * @param {string} [messageText] - Optional message text for keyword detection
 * @returns {Promise<boolean>} Whether prompt should be shown
 */
export async function shouldShowPrompt(userId, triggerContext, messageText = null) {
  // Check if user has permanently dismissed
  if (await hasPermanentlyDismissed(userId)) {
    return false;
  }
  
  // Don't show if user already has a profile and opted out
  const profile = getUserProfile(userId);
  if (profile?.optedOut) {
    return false;
  }
  
  // Handle specific trigger contexts that should show prompt regardless of profile status
  // These contexts should be checked early, before the "user has profile" check
  if (triggerContext === 'legacy_setting' || triggerContext === 'funeral_query') {
    // Check if we've shown this prompt before
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT COUNT(*) as count FROM ethnic_prompt_history
      WHERE user_id = ? AND prompt_status IN ('shown', 'skipped')
    `);
    const row = stmt.get(userId);
    // Show prompt if we haven't shown it before
    return !row || row.count === 0;
  }
  
  // Check keyword trigger (Phase 3.1) - should trigger even if user has profile when keywords detected
  if (messageText && checkConversationKeywords(userId, messageText)) {
    // If keyword detected, show prompt regardless of profile status
    // But if user has profile and opted out, don't show
    const profile = getUserProfile(userId);
    if (!profile || !profile.optedOut) {
      return true;
    }
  }
  
  // Check feature usage trigger (Phase 3.1)
  if (messageText && checkFeatureUsage(userId, messageText)) {
    return true;
  }
  
  // If user already has a profile, we don't need to ask again (unless keywords/features triggered above)
  if (hasUserProfile(userId)) {
    return false;
  }
  
  // Check conversation turn count trigger (Phase 3.1: 第 5-10 輪)
  const turnCount = await getConversationTurnCount(userId);
  if (turnCount >= 5 && turnCount <= 10) {
    // Only show once in this range - check if we've already shown
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT COUNT(*) as count FROM ethnic_prompt_history
      WHERE user_id = ? AND prompt_status IN ('shown', 'skipped')
    `);
    const row = stmt.get(userId);
    if (row && row.count === 0) {
      return true;
    }
  }
  
  // Legacy contexts (for backward compatibility)
  if (triggerContext === 'first_use' && !hasUserProfile(userId)) {
    // Only if we haven't shown before
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT COUNT(*) as count FROM ethnic_prompt_history
      WHERE user_id = ? AND prompt_status IN ('shown', 'skipped')
    `);
    const row = stmt.get(userId);
    return row && row.count === 0;
  }
  
  return false;
}

/**
 * Generate proactive prompt content
 * @param {string} userId - LINE User ID
 * @param {string} promptType - Prompt type ('ethnic_custom' | 'religious_guideline')
 * @param {string} triggerContext - Trigger context
 * @returns {Object|null} Prompt data or null if no prompt needed
 */
export function generateProactivePrompt(userId, promptType, triggerContext) {
  const profile = getUserProfile(userId);
  
  if (!profile) {
    // First-time user - ask about ethnic background
    return {
      userId,
      promptType: 'ethnic_custom',
      promptId: createPromptId(userId, 'ethnic_custom'),
      content: '為了提供更符合您文化背景的服務，我們想了解您的族群背景。這將幫助我們在適當時機提供相關的喪葬習俗建議。',
      actionType: 'ask_ethnic_background',
      dismissed: false,
      createdAt: new Date(),
    };
  }
  
  // User has profile - generate specific prompt
  const customsData = getCustomsForProfile(profile);
  
  if (!customsData.hasData) {
    return null;
  }
  
  let content = '';
  const actionType = 'show_customs';
  
  if (promptType === 'ethnic_custom' && customsData.ethnicGroup) {
    const group = customsData.ethnicGroup;
    const highImportanceCustoms = group.customs.filter(c => c.importance === 'high');
    
    if (highImportanceCustoms.length > 0) {
      const custom = highImportanceCustoms[0];
      content = `根據${group.name}的傳統，${custom.custom}：${custom.description}`;
      
      if (custom.timing) {
        content += `\n\n⏰ 時機：${custom.timing}`;
      }
      
      if (custom.examples && custom.examples.length > 0) {
        content += `\n\n📋 重要提醒：\n${custom.examples.slice(0, 2).map(ex => `• ${ex}`).join('\n')}`;
      }
    }
  }
  
  if (promptType === 'religious_guideline' && customsData.religiousGuideline) {
    const guideline = customsData.religiousGuideline;
    content = `根據${guideline.name}的傳統：\n\n`;
    content += `⏰ 大體停放時間：${guideline.bodyStorageTime}\n\n`;
    
    if (guideline.specificRequirements && guideline.specificRequirements.length > 0) {
      content += `📋 重要事項：\n${guideline.specificRequirements.slice(0, 3).map(req => `• ${req}`).join('\n')}`;
    }
  }
  
  if (!content) {
    return null;
  }
  
  const promptId = createPromptId(userId, promptType);
  
  // Record prompt in history
  const promptKey = `${userId}_${promptType}_${triggerContext}`;
  promptHistory.set(promptKey, {
    promptId,
    createdAt: new Date(),
    dismissed: false,
  });
  
  return {
    userId,
    promptType,
    promptId,
    content,
    actionType,
    dismissed: false,
    createdAt: new Date(),
  };
}

/**
 * Mark prompt as dismissed
 * @param {string} userId - LINE User ID
 * @param {string} promptId - Prompt ID
 * @returns {boolean} Whether prompt was found and dismissed
 */
export function dismissPrompt(userId, promptId) {
  // Find and update prompt in history
  for (const [key, prompt] of promptHistory.entries()) {
    if (prompt.promptId === promptId && key.startsWith(userId)) {
      prompt.dismissed = true;
      return true;
    }
  }
  
  return false;
}

/**
 * Get prompt history for user
 * @param {string} userId - LINE User ID
 * @returns {Object[]} Array of prompts
 */
export function getPromptHistory(userId) {
  const prompts = [];
  for (const [key, prompt] of promptHistory.entries()) {
    if (key.startsWith(userId)) {
      prompts.push(prompt);
    }
  }
  return prompts;
}

/**
 * Check if user has seen a specific type of prompt
 * @param {string} userId - LINE User ID
 * @param {string} promptType - Prompt type
 * @param {string} triggerContext - Trigger context
 * @returns {boolean} Whether user has seen this prompt
 */
export function hasSeenPrompt(userId, promptType, triggerContext) {
  const promptKey = `${userId}_${promptType}_${triggerContext}`;
  return promptHistory.has(promptKey);
}

/**
 * Handle ethnic prompt skipped (稍後再說)
 * Phase 3.3: Record skip and schedule reminder after 24 hours
 * @param {string} userId - LINE User ID
 * @returns {Promise<Object>} Result with scheduled reminder time
 */
export async function handleEthnicPromptSkipped(userId) {
  try {
    const db = getDatabase();
    const reminderTime = new Date();
    reminderTime.setHours(reminderTime.getHours() + 24); // 24 hours later
    
    // Record skip in database
    const stmt = db.prepare(`
      INSERT INTO ethnic_prompt_history (
        user_id, prompt_type, prompt_status, skipped_at, reminder_scheduled_at
      ) VALUES (?, ?, ?, CURRENT_TIMESTAMP, ?)
    `);
    stmt.run(userId, 'ethnic_background', 'skipped', reminderTime.toISOString());
    
    return {
      success: true,
      reminderScheduledAt: reminderTime,
    };
  } catch (error) {
    console.error('Error handling ethnic prompt skip:', error);
    throw error;
  }
}

/**
 * Handle ethnic prompt permanently dismissed (不要再詢問)
 * Phase 3.3: Mark as permanently dismissed
 * @param {string} userId - LINE User ID
 * @returns {Promise<Object>} Result
 */
export async function handleEthnicPromptDismissed(userId) {
  try {
    const db = getDatabase();
    
    // Mark as permanently dismissed (insert new record)
    const stmt = db.prepare(`
      INSERT INTO ethnic_prompt_history (
        user_id, prompt_type, prompt_status, dismissed_permanently
      ) VALUES (?, ?, ?, 1)
    `);
    stmt.run(userId, 'ethnic_background', 'dismissed');
    
    // Update all existing records for this user to mark as dismissed
    const updateStmt = db.prepare(`
      UPDATE ethnic_prompt_history
      SET dismissed_permanently = 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ? AND dismissed_permanently = 0
    `);
    updateStmt.run(userId);
    
    return {
      success: true,
    };
  } catch (error) {
    console.error('Error handling ethnic prompt dismissal:', error);
    throw error;
  }
}

/**
 * Get users who need reminder (24 hours after skip)
 * Phase 3.3: Check for users who skipped and reminder time has passed
 * @returns {Promise<Array<{userId: string, historyId: number}>>} Array of users who need reminder with history IDs
 */
export async function getUsersNeedingReminder() {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT DISTINCT user_id, id FROM ethnic_prompt_history
      WHERE prompt_status = 'skipped'
        AND reminder_scheduled_at <= datetime('now')
        AND reminder_scheduled_at IS NOT NULL
        AND dismissed_permanently = 0
        AND (SELECT COUNT(*) FROM ethnic_prompt_history eph2 
             WHERE eph2.user_id = ethnic_prompt_history.user_id 
             AND eph2.prompt_status = 'completed') = 0
        AND (SELECT COUNT(*) FROM ethnic_prompt_history eph3
             WHERE eph3.user_id = ethnic_prompt_history.user_id
             AND eph3.id > ethnic_prompt_history.id
             AND eph3.prompt_status IN ('shown', 'completed')) = 0
    `);
    const rows = stmt.all();
    return rows.map(row => ({ userId: row.user_id, historyId: row.id }));
  } catch (error) {
    console.error('Error getting users needing reminder:', error);
    return [];
  }
}

/**
 * Mark reminder as sent (update skipped status to shown for reminder)
 * @param {string} userId - LINE User ID
 * @param {number} historyId - History record ID
 * @returns {Promise<void>}
 */
export async function markReminderSent(userId, historyId) {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      UPDATE ethnic_prompt_history
      SET prompt_status = 'shown',
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `);
    stmt.run(historyId, userId);
  } catch (error) {
    console.error('Error marking reminder as sent:', error);
  }
}

/**
 * Record that prompt was shown
 * @param {string} userId - LINE User ID
 * @returns {Promise<void>}
 */
export async function recordPromptShown(userId) {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO ethnic_prompt_history (
        user_id, prompt_type, prompt_status
      ) VALUES (?, ?, ?)
    `);
    stmt.run(userId, 'ethnic_background', 'shown');
  } catch (error) {
    console.error('Error recording prompt shown:', error);
  }
}

/**
 * Record that user completed ethnic background selection
 * @param {string} userId - LINE User ID
 * @returns {Promise<void>}
 */
export async function recordEthnicBackgroundCompleted(userId) {
  try {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO ethnic_prompt_history (
        user_id, prompt_type, prompt_status
      ) VALUES (?, ?, ?)
    `);
    stmt.run(userId, 'ethnic_background', 'completed');
  } catch (error) {
    console.error('Error recording ethnic background completion:', error);
  }
}

