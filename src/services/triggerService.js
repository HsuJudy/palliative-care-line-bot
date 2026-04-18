/**
 * Trigger Service - Handles scheduled legacy message triggers
 * @module services/triggerService
 */

import { getDatabase } from '../database/db.js';
import { getClient } from './lineService.js';
import { createLegacyNotificationMessage } from '../utils/flexMessages.js';
import { createTriggerId, validateTriggerRequest } from '../models/legacyTrigger.js';
import { logTriggerHistory } from './reminderService.js';
import { decryptFileForSending, cleanupTemporaryFile } from './fileStorageService.js';
import { authorizeAndLog } from './accessControlService.js';
import { join } from 'path';
import { existsSync } from 'fs';
import { unlink } from 'fs/promises';

/**
 * Create a new trigger
 * @param {string} userId - LINE User ID
 * @param {Object} request - Trigger request
 * @param {string} request.recordingId - Recording ID
 * @param {string} request.triggerDate - ISO 8601 date string
 * @param {Array} request.recipients - Array of recipient objects [{userId, role, name?}]
 * @param {string} [request.gatekeeperId] - Gatekeeper LINE User ID
 * @param {boolean} [request.enableReminders=true] - Enable reminders
 * @returns {Promise<Object>} Created trigger
 */
export async function createTrigger(userId, request) {
  const validation = validateTriggerRequest(request);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const db = getDatabase();
  const triggerId = createTriggerId(userId, request.recordingId);
  const triggerDate = new Date(request.triggerDate);
  
  // Support both old format (recipientIds array) and new format (recipients array)
  let recipients = request.recipients || [];
  if (request.recipientIds && Array.isArray(request.recipientIds)) {
    // Convert old format to new format
    recipients = request.recipientIds.map(id => ({
      userId: id,
      role: 'family'
    }));
  }
  
  // Ensure recipients is an array
  if (!Array.isArray(recipients) || recipients.length === 0) {
    throw new Error('至少需要一個收件人');
  }
  
  // Extract recipient IDs for backward compatibility
  const recipientIds = recipients.map(r => typeof r === 'string' ? r : r.userId);
  const recipientIdsJson = JSON.stringify(recipients);
  const recipientIdsText = JSON.stringify(recipientIds); // Keep old format for compatibility

  const stmt = db.prepare(`
    INSERT INTO legacy_triggers 
    (id, recording_id, user_id, trigger_date, recipient_ids, recipient_ids_json, gatekeeper_id, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
  `);

  stmt.run(
    triggerId,
    request.recordingId,
    userId,
    triggerDate.toISOString(),
    recipientIdsText,
    recipientIdsJson,
    request.gatekeeperId || null
  );

  // Record trigger creation in history
  await logTriggerHistory({
    triggerId,
    action: 'created',
    status: 'success',
    messageContent: `觸發設定已建立，將發送給 ${recipients.length} 位收件人`
  });

  return {
    triggerId,
    recordingId: request.recordingId,
    userId,
    triggerDate: request.triggerDate,
    recipients: recipients,
    recipientIds: recipientIds,
    gatekeeperId: request.gatekeeperId,
    status: 'pending'
  };
}

/**
 * Get triggers for a user
 * @param {string} userId - LINE User ID
 * @param {string} [status] - Optional status filter
 * @returns {Promise<Object[]>} Array of triggers
 */
export async function getUserTriggers(userId, status = null) {
  const db = getDatabase();
  
  let query = 'SELECT * FROM legacy_triggers WHERE user_id = ?';
  const params = [userId];
  
  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }
  
  query += ' ORDER BY trigger_date DESC';
  
  const stmt = db.prepare(query);
  const rows = stmt.all(...params);
  
  return rows.map(row => {
    const recipientIds = row.recipient_ids ? JSON.parse(row.recipient_ids) : [];
    const recipientIdsJson = row.recipient_ids_json ? JSON.parse(row.recipient_ids_json) : null;
    
    return {
      triggerId: row.id,
      recordingId: row.recording_id,
      userId: row.user_id,
      triggerDate: row.trigger_date,
      recipientIds: recipientIds,
      recipients: recipientIdsJson || recipientIds.map(id => ({ userId: id, role: 'family' })),
      gatekeeperId: row.gatekeeper_id,
      reminderSent7d: row.reminder_sent_7d === 1,
      reminderSent3d: row.reminder_sent_3d === 1,
      reminderSent1d: row.reminder_sent_1d === 1,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      sentAt: row.sent_at,
      cancelledAt: row.cancelled_at,
      cancelledBy: row.cancelled_by,
      errorMessage: row.error_message
    };
  });
}

/**
 * Get trigger by ID
 * @param {string} triggerId - Trigger ID
 * @returns {Promise<Object|null>} Trigger object or null
 */
export async function getTriggerById(triggerId) {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM legacy_triggers WHERE id = ?');
  const row = stmt.get(triggerId);
  
  if (!row) {
    return null;
  }
  
  const recipientIds = row.recipient_ids ? JSON.parse(row.recipient_ids) : [];
  const recipientIdsJson = row.recipient_ids_json ? JSON.parse(row.recipient_ids_json) : null;
  
  return {
    triggerId: row.id,
    recordingId: row.recording_id,
    userId: row.user_id,
    triggerDate: row.trigger_date,
    recipientIds: recipientIds,
    recipients: recipientIdsJson || recipientIds.map(id => ({ userId: id, role: 'family' })),
    gatekeeperId: row.gatekeeper_id,
    reminderSent7d: row.reminder_sent_7d === 1,
    reminderSent3d: row.reminder_sent_3d === 1,
    reminderSent1d: row.reminder_sent_1d === 1,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    sentAt: row.sent_at,
    cancelledAt: row.cancelled_at,
    cancelledBy: row.cancelled_by,
    errorMessage: row.error_message
  };
}

/**
 * Cancel a trigger
 * @param {string} triggerId - Trigger ID
 * @param {string} userId - User ID (for authorization check)
 * @returns {Promise<Object>} Updated trigger
 */
export async function cancelTrigger(triggerId, userId) {
  const db = getDatabase();
  
  // Check if trigger exists
  const trigger = await getTriggerById(triggerId);
  if (!trigger) {
    throw new Error('觸發設定不存在');
  }
  
  // Check authorization: only recorder (userId) or gatekeeper can cancel
  const isRecorder = trigger.userId === userId;
  const isGatekeeper = trigger.gatekeeperId === userId;
  
  if (!isRecorder && !isGatekeeper) {
    throw new Error('無權限取消此觸發設定（僅錄製者或守門人可取消）');
  }
  
  if (trigger.status !== 'pending') {
    throw new Error('只能取消待發送的觸發設定');
  }
  
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    UPDATE legacy_triggers 
    SET status = 'cancelled', 
        cancelled_at = ?,
        cancelled_by = ?,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);
  
  stmt.run(now, userId, triggerId);
  
  // Record in trigger history
  await logTriggerHistory({
    triggerId,
    action: 'cancelled',
    recipientId: userId,
    status: 'success',
    messageContent: `觸發設定已由${isRecorder ? '錄製者' : '守門人'}取消`
  });
  
  return {
    ...trigger,
    status: 'cancelled',
    cancelledAt: now,
    cancelledBy: userId
  };
}

/**
 * Get pending triggers that should be sent now
 * @returns {Promise<Object[]>} Array of triggers to send
 */
export async function getPendingTriggers() {
  const db = getDatabase();
  const now = new Date().toISOString();
  
  const stmt = db.prepare(`
    SELECT * FROM legacy_triggers 
    WHERE trigger_date <= ? AND status = 'pending'
    ORDER BY trigger_date ASC
  `);
  
  const rows = stmt.all(now);
  
  return rows.map(row => {
    const recipientIds = row.recipient_ids ? JSON.parse(row.recipient_ids) : [];
    const recipientIdsJson = row.recipient_ids_json ? JSON.parse(row.recipient_ids_json) : null;
    
    return {
      triggerId: row.id,
      recordingId: row.recording_id,
      userId: row.user_id,
      triggerDate: row.trigger_date,
      recipientIds: recipientIds,
      recipients: recipientIdsJson || recipientIds.map(id => ({ userId: id, role: 'family' })),
      gatekeeperId: row.gatekeeper_id,
      reminderSent7d: row.reminder_sent_7d === 1,
      reminderSent3d: row.reminder_sent_3d === 1,
      reminderSent1d: row.reminder_sent_1d === 1,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      sentAt: row.sent_at,
      cancelledAt: row.cancelled_at,
      cancelledBy: row.cancelled_by,
      errorMessage: row.error_message
    };
  });
}

/**
 * Send legacy message to recipients
 * @param {Object} trigger - Trigger object
 * @returns {Promise<boolean>} Success status
 */
export async function sendLegacyMessage(trigger) {
  let decryptedFile = null;
  
  try {
    // Get recipients list (support both formats)
    const recipients = trigger.recipients || [];
    const recipientIds = recipients.map(r => typeof r === 'string' ? r : r.userId);
    
    // If we only have recipientIds (legacy format), use that
    const idsToSend = recipientIds.length > 0 ? recipientIds : trigger.recipientIds || [];
    
    // Step 1: Decrypt recording file for sending (temporary decryption)
    try {
      decryptedFile = await decryptFileForSending(
        trigger.recordingId,
        'audio',
        idsToSend,
        3600 // Expires in 1 hour
      );
      
      console.log(`🔓 Decrypted file for sending: ${decryptedFile.temporaryFilePath}`);
    } catch (decryptError) {
      console.error(`Failed to decrypt file for ${trigger.recordingId}:`, decryptError);
      throw new Error(`無法解密錄製檔案：${decryptError.message}`);
    }
    
    // Step 2: Create message with decrypted file reference
    // Note: In production, you might want to upload the decrypted file to a temporary
    // storage service (like S3 with signed URLs) instead of using local file paths
    const message = createLegacyNotificationMessage(
      trigger.recordingId,
      trigger.userId,
      decryptedFile.temporaryFilePath // Pass file path for message creation
    );
    
    // Step 3: Send to all recipients
    const client = await getClient();
    const promises = idsToSend.map(recipientId => 
      client.pushMessage(recipientId, message).catch(error => {
        console.error(`Failed to send to ${recipientId}:`, error);
        throw error;
      })
    );
    
    await Promise.all(promises);
    
    // Step 4: Update trigger status
    const db = getDatabase();
    const stmt = db.prepare(`
      UPDATE legacy_triggers 
      SET status = 'sent', 
          sent_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP,
          error_message = NULL
      WHERE id = ?
    `);
    stmt.run(trigger.triggerId);
    
    // Step 5: Record in trigger history
    await logTriggerHistory({
      triggerId: trigger.triggerId,
      action: 'triggered',
      status: 'success',
      messageContent: `遺言訊息已發送給 ${idsToSend.length} 位收件人`
    });
    
    // Step 6: Clean up temporary decrypted file
    if (decryptedFile) {
      await cleanupTemporaryFile(decryptedFile.temporaryFilePath);
    }
    
    return true;
  } catch (error) {
    console.error('Error sending legacy message:', error);
    
    // Clean up temporary file on error
    if (decryptedFile && existsSync(decryptedFile.temporaryFilePath)) {
      try {
        await cleanupTemporaryFile(decryptedFile.temporaryFilePath);
      } catch (cleanupError) {
        console.error('Failed to cleanup temporary file:', cleanupError);
      }
    }
    
    // Update trigger status to failed
    const db = getDatabase();
    const stmt = db.prepare(`
      UPDATE legacy_triggers 
      SET status = 'failed',
          updated_at = CURRENT_TIMESTAMP,
          error_message = ?
      WHERE id = ?
    `);
    stmt.run(error.message || '發送失敗', trigger.triggerId);
    
    // Record in trigger history
    await logTriggerHistory({
      triggerId: trigger.triggerId,
      action: 'failed',
      status: 'failed',
      errorMessage: error.message || '發送失敗'
    });
    
    return false;
  }
}

/**
 * Process pending triggers (called by cron job)
 * @returns {Promise<number>} Number of triggers processed
 */
export async function processPendingTriggers() {
  const pendingTriggers = await getPendingTriggers();
  let processedCount = 0;
  
  for (const trigger of pendingTriggers) {
    try {
      const success = await sendLegacyMessage(trigger);
      if (success) {
        processedCount++;
        console.log(`✅ Trigger ${trigger.triggerId} sent successfully`);
      } else {
        console.error(`❌ Trigger ${trigger.triggerId} failed to send`);
      }
    } catch (error) {
      console.error(`❌ Error processing trigger ${trigger.triggerId}:`, error);
    }
  }
  
  return processedCount;
}

/**
 * Send trigger immediately (for testing)
 * @param {string} triggerId - Trigger ID
 * @param {string} userId - User ID (for authorization)
 * @returns {Promise<Object>} Updated trigger
 */
export async function sendTriggerNow(triggerId, userId) {
  const trigger = await getTriggerById(triggerId);
  
  if (!trigger) {
    throw new Error('觸發設定不存在');
  }
  
  if (trigger.userId !== userId) {
    throw new Error('無權限執行此操作');
  }
  
  if (trigger.status !== 'pending') {
    throw new Error('只能發送待發送的觸發設定');
  }
  
  const success = await sendLegacyMessage(trigger);
  
  if (!success) {
    throw new Error('發送失敗，請稍後再試');
  }
  
  return trigger;
}

