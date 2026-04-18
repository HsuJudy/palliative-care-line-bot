/**
 * Legacy Trigger Data Models
 * @module models/legacyTrigger
 */

/**
 * @typedef {Object} LegacyTrigger
 * @property {string} id - Unique trigger identifier
 * @property {string} recordingId - Recording identifier
 * @property {string} userId - LINE User ID
 * @property {Date} triggerDate - Scheduled trigger date and time
 * @property {string[]} recipientIds - Array of LINE User IDs to receive the message
 * @property {'pending'|'sent'|'cancelled'|'failed'} status - Trigger status
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 * @property {Date|null} sentAt - When the trigger was sent (null if not sent)
 * @property {string|null} errorMessage - Error message if trigger failed
 */

/**
 * @typedef {Object} LegacyTriggerRequest
 * @property {string} recordingId - Recording identifier
 * @property {string} triggerDate - ISO 8601 format date string
 * @property {string[]} recipientIds - Array of LINE User IDs
 */

/**
 * @typedef {Object} LegacyTriggerResponse
 * @property {string} triggerId - Trigger identifier
 * @property {string} status - Trigger status
 * @property {string} triggerDate - ISO 8601 format date string
 * @property {string[]} recipientIds - Array of recipient LINE User IDs
 */

/**
 * Generate a unique trigger ID
 * @param {string} userId - User ID
 * @param {string} recordingId - Recording ID
 * @returns {string} Unique trigger ID
 */
export function createTriggerId(userId, recordingId) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `trigger_${userId}_${recordingId}_${timestamp}_${random}`;
}

/**
 * Validate trigger request
 * @param {LegacyTriggerRequest} request - Trigger request
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateTriggerRequest(request) {
  if (!request.recordingId || typeof request.recordingId !== 'string') {
    return { valid: false, error: '錄製 ID 為必填項目' };
  }

  if (!request.triggerDate || typeof request.triggerDate !== 'string') {
    return { valid: false, error: '觸發日期為必填項目' };
  }

  const triggerDate = new Date(request.triggerDate);
  if (isNaN(triggerDate.getTime())) {
    return { valid: false, error: '觸發日期格式無效' };
  }

  if (triggerDate < new Date()) {
    return { valid: false, error: '觸發日期不能是過去時間' };
  }

  // Support both old format (recipientIds) and new format (recipients)
  const recipients = request.recipients || [];
  const recipientIds = request.recipientIds || [];
  
  if (recipients.length === 0 && recipientIds.length === 0) {
    return { valid: false, error: '至少需要一個收件人' };
  }

  // Validate recipients array (new format)
  if (recipients.length > 0) {
    if (!Array.isArray(recipients)) {
      return { valid: false, error: '收件人格式無效' };
    }
    
    const invalidRecipient = recipients.find(r => {
      if (typeof r === 'string') {
        return r.length === 0;
      }
      return !r.userId || typeof r.userId !== 'string' || r.userId.length === 0;
    });
    
    if (invalidRecipient) {
      return { valid: false, error: '收件人 ID 格式無效' };
    }
  }

  // Validate recipientIds array (old format for backward compatibility)
  if (recipientIds.length > 0 && recipients.length === 0) {
    if (!Array.isArray(recipientIds)) {
      return { valid: false, error: '收件人 ID 格式無效' };
    }
    
    if (!recipientIds.every(id => typeof id === 'string' && id.length > 0)) {
      return { valid: false, error: '收件人 ID 格式無效' };
    }
  }

  return { valid: true };
}

/**
 * Format trigger date for display
 * @param {Date|string} date - Date to format
 * @returns {string} Formatted date string (Traditional Chinese)
 */
export function formatTriggerDate(date) {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  
  return `${year}年${month}月${day}日 ${hours}:${minutes}`;
}

/**
 * Get status display text in Traditional Chinese
 * @param {string} status - Trigger status
 * @returns {string} Status display text
 */
export function getStatusDisplayText(status) {
  const statusMap = {
    'pending': '待發送',
    'sent': '已發送',
    'cancelled': '已取消',
    'failed': '發送失敗'
  };
  return statusMap[status] || status;
}

