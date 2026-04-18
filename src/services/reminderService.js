/**
 * Reminder Service - Handles reminder notifications for legacy triggers
 * @module services/reminderService
 */

import { getDatabase } from '../database/db.js';
import { getClient } from './lineService.js';
import { createReminderMessage } from '../utils/flexMessages.js';
import { createReminderLogId, createTriggerHistoryId } from '../utils/idGenerator.js';

/**
 * Get triggers that need reminders sent
 * @param {string} reminderType - '7d', '3d', or '1d'
 * @returns {Promise<Object[]>} Array of triggers needing reminders
 */
export async function getTriggersNeedingReminders(reminderType) {
  const db = getDatabase();
  const days = parseInt(reminderType);
  
  if (![7, 3, 1].includes(days)) {
    throw new Error('Invalid reminder type. Must be 7d, 3d, or 1d');
  }
  
  const now = new Date();
  
  // Calculate target date range: triggers that are scheduled for approximately 'days' days from now
  // Example: If today is Dec 18 and days=7, we want triggers scheduled for Dec 25
  // We allow a 1-hour window for processing
  const targetDate = new Date(now);
  targetDate.setDate(targetDate.getDate() + days);
  
  const startDate = new Date(targetDate);
  startDate.setHours(startDate.getHours() - 1);
  const endDate = new Date(targetDate);
  endDate.setHours(endDate.getHours() + 1);
  
  // Build query with correct column name based on days
  let reminderField;
  if (days === 7) {
    reminderField = 'reminder_sent_7d';
  } else if (days === 3) {
    reminderField = 'reminder_sent_3d';
  } else if (days === 1) {
    reminderField = 'reminder_sent_1d';
  } else {
    throw new Error('Invalid reminder type. Must be 7d, 3d, or 1d');
  }
  
  const stmt = db.prepare(`
    SELECT * FROM legacy_triggers
    WHERE trigger_date >= ? 
      AND trigger_date <= ?
      AND status = 'pending'
      AND ${reminderField} = 0
    ORDER BY trigger_date ASC
  `);
  
  const rows = stmt.all(
    startDate.toISOString(),
    endDate.toISOString()
  );
  
  return rows.map(row => ({
    triggerId: row.id,
    recordingId: row.recording_id,
    userId: row.user_id,
    triggerDate: row.trigger_date,
    recipients: row.recipient_ids_json ? JSON.parse(row.recipient_ids_json) : JSON.parse(row.recipient_ids || '[]'),
    gatekeeperId: row.gatekeeper_id,
    status: row.status,
    reminderSent7d: row.reminder_sent_7d === 1,
    reminderSent3d: row.reminder_sent_3d === 1,
    reminderSent1d: row.reminder_sent_1d === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }));
}

/**
 * Send reminder for a specific trigger
 * @param {Object} trigger - Trigger object
 * @param {string} reminderType - '7d', '3d', or '1d'
 * @returns {Promise<boolean>} Success status
 */
export async function sendReminder(trigger, reminderType) {
  const days = parseInt(reminderType);
  
  if (![7, 3, 1].includes(days)) {
    throw new Error('Invalid reminder type. Must be 7d, 3d, or 1d');
  }
  
  const db = getDatabase();
  const client = await getClient();
  
  try {
    // Get recipients list (including gatekeeper if exists)
    const recipients = [];
    
    // Add gatekeeper if exists
    if (trigger.gatekeeperId) {
      recipients.push({
        userId: trigger.gatekeeperId,
        role: 'gatekeeper'
      });
    }
    
    // Add family recipients
    if (Array.isArray(trigger.recipients)) {
      trigger.recipients.forEach(recipient => {
        if (typeof recipient === 'string') {
          // Legacy format: just user ID
          recipients.push({
            userId: recipient,
            role: 'family'
          });
        } else if (recipient.userId) {
          // New format: object with userId and role
          recipients.push({
            userId: recipient.userId,
            role: recipient.role || 'family',
            name: recipient.name
          });
        }
      });
    }
    
    // Send reminder to each recipient
    const sendPromises = recipients.map(async (recipient) => {
      try {
        const message = createReminderMessage({
          triggerDate: trigger.triggerDate,
          reminderType: reminderType,
          recordingId: trigger.recordingId,
          recipientRole: recipient.role,
          recipientName: recipient.name
        });
        
        await client.pushMessage(recipient.userId, message);
        
        // Log reminder sent
        await logReminderSent({
          triggerId: trigger.triggerId,
          reminderType: reminderType,
          recipientId: recipient.userId,
          recipientRole: recipient.role,
          success: true
        });
        
        return { success: true, recipientId: recipient.userId };
      } catch (error) {
        console.error(`Failed to send reminder to ${recipient.userId}:`, error);
        
        // Log reminder failure
        await logReminderSent({
          triggerId: trigger.triggerId,
          reminderType: reminderType,
          recipientId: recipient.userId,
          recipientRole: recipient.role,
          success: false,
          errorMessage: error.message
        });
        
        return { success: false, recipientId: recipient.userId, error: error.message };
      }
    });
    
    const results = await Promise.all(sendPromises);
    const allSuccess = results.every(r => r.success);
    
    if (allSuccess) {
      // Update reminder sent flag
      let reminderField;
      if (days === 7) {
        reminderField = 'reminder_sent_7d';
      } else if (days === 3) {
        reminderField = 'reminder_sent_3d';
      } else if (days === 1) {
        reminderField = 'reminder_sent_1d';
      } else {
        throw new Error('Invalid reminder type. Must be 7d, 3d, or 1d');
      }
      
      const updateStmt = db.prepare(`
        UPDATE legacy_triggers
        SET ${reminderField} = 1,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `);
      updateStmt.run(trigger.triggerId);
      
      // Log to trigger history
      await logTriggerHistory({
        triggerId: trigger.triggerId,
        action: 'reminder_sent',
        status: 'success',
        messageContent: `${reminderType} 提醒已發送給 ${recipients.length} 位收件人`
      });
    }
    
    return allSuccess;
  } catch (error) {
    console.error('Error sending reminder:', error);
    
    // Log to trigger history
    await logTriggerHistory({
      triggerId: trigger.triggerId,
      action: 'reminder_sent',
      status: 'failed',
      errorMessage: error.message
    });
    
    return false;
  }
}

/**
 * Process all pending reminders
 * @param {string} reminderType - '7d', '3d', or '1d'
 * @returns {Promise<number>} Number of reminders processed
 */
export async function processPendingReminders(reminderType) {
  const triggers = await getTriggersNeedingReminders(reminderType);
  let processedCount = 0;
  
  for (const trigger of triggers) {
    try {
      const success = await sendReminder(trigger, reminderType);
      if (success) {
        processedCount++;
        console.log(`✅ ${reminderType} reminder sent for trigger ${trigger.triggerId}`);
      } else {
        console.error(`❌ Failed to send ${reminderType} reminder for trigger ${trigger.triggerId}`);
      }
    } catch (error) {
      console.error(`❌ Error processing ${reminderType} reminder for trigger ${trigger.triggerId}:`, error);
    }
  }
  
  return processedCount;
}

/**
 * Log reminder sent event
 * @param {Object} params - Reminder log parameters
 * @param {string} params.triggerId - Trigger ID
 * @param {string} params.reminderType - '7d', '3d', '1d', or 'trigger'
 * @param {string} params.recipientId - Recipient LINE User ID
 * @param {string} params.recipientRole - 'gatekeeper', 'family', or 'recorder'
 * @param {boolean} params.success - Whether reminder was sent successfully
 * @param {string} [params.errorMessage] - Error message if failed
 */
async function logReminderSent({ triggerId, reminderType, recipientId, recipientRole, success, errorMessage }) {
  const db = getDatabase();
  const logId = createReminderLogId(triggerId, recipientId, reminderType);
  
  const stmt = db.prepare(`
    INSERT INTO reminder_logs 
    (id, trigger_id, reminder_type, recipient_id, recipient_role, message_sent, sent_at, error_message)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    logId,
    triggerId,
    reminderType,
    recipientId,
    recipientRole,
    success ? 1 : 0,
    success ? new Date().toISOString() : null,
    errorMessage || null
  );
}

/**
 * Log trigger history event
 * @param {Object} params - History log parameters
 * @param {string} params.triggerId - Trigger ID
 * @param {string} params.action - 'created', 'reminder_sent', 'triggered', 'cancelled', 'failed'
 * @param {string} params.status - 'success' or 'failed'
 * @param {string} [params.recipientId] - Recipient ID (optional)
 * @param {string} [params.messageContent] - Message content (optional)
 * @param {string} [params.errorMessage] - Error message (optional)
 */
async function logTriggerHistory({ triggerId, action, status, recipientId, messageContent, errorMessage }) {
  const db = getDatabase();
  const historyId = createTriggerHistoryId(triggerId, action);
  
  const stmt = db.prepare(`
    INSERT INTO trigger_history
    (id, trigger_id, action, recipient_id, message_content, status, error_message)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    historyId,
    triggerId,
    action,
    recipientId || null,
    messageContent || null,
    status,
    errorMessage || null
  );
}

// Export logTriggerHistory for use in triggerService
export { logTriggerHistory };
