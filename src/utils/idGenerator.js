/**
 * ID Generator Utilities
 * @module utils/idGenerator
 */

/**
 * Generate a unique reminder log ID
 * @param {string} triggerId - Trigger ID
 * @param {string} recipientId - Recipient ID
 * @param {string} reminderType - Reminder type (7d, 3d, 1d, trigger)
 * @returns {string} Unique reminder log ID
 */
export function createReminderLogId(triggerId, recipientId, reminderType) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `reminder_${triggerId}_${recipientId}_${reminderType}_${timestamp}_${random}`;
}

/**
 * Generate a unique trigger history ID
 * @param {string} triggerId - Trigger ID
 * @param {string} action - Action type
 * @returns {string} Unique trigger history ID
 */
export function createTriggerHistoryId(triggerId, action) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `history_${triggerId}_${action}_${timestamp}_${random}`;
}

/**
 * Generate a unique ID with prefix
 * @param {string} prefix - ID prefix (e.g., 'mediation', 'log')
 * @returns {string} Unique ID
 */
export function generateId(prefix = 'id') {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 9);
  return `${prefix}_${timestamp}_${random}`;
}

