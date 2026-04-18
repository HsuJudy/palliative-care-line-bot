/**
 * Cron Service - Handles scheduled tasks
 * @module services/cronService
 */

import cron from 'node-cron';
import { processPendingTriggers } from './triggerService.js';
import { processPendingReminders } from './reminderService.js';
import { cleanupExpiredTemporaryFiles } from './fileStorageService.js';
import { sendWeeklyReportsToAllPatients } from './weeklyReportSchedulerService.js';
import { cleanupExpiredSessions } from './userSessionService.js';
import { cleanupOldAccessLogs } from './accessControlService.js';
import { getUsersNeedingReminder, recordPromptShown } from './proactivePromptService.js';
import { createEthnicBackgroundSelectionMessage } from '../utils/flexMessages.js';
import { getClient } from './lineService.js';

let triggerCronJob = null;
let reminderCronJob = null;
let cleanupCronJob = null;
let weeklyReportCronJob = null;
let sessionCleanupCronJob = null;
let accessLogCleanupCronJob = null;
let ethnicPromptReminderCronJob = null;

/**
 * Start the cron job to process pending triggers and reminders
 * - Triggers: Runs every minute to check for triggers that should be sent
 * - Reminders: Runs every hour to check for reminders that should be sent (7d, 3d, 1d before trigger)
 */
export function startCronJob() {
  if (triggerCronJob || reminderCronJob || cleanupCronJob || sessionCleanupCronJob || accessLogCleanupCronJob) {
    console.log('⚠️  Cron jobs already running');
    return;
  }
  
  // Trigger cron job: Run every minute to check for triggers that should be sent
  triggerCronJob = cron.schedule('* * * * *', async () => {
    try {
      console.log('⏰ Checking for pending triggers...');
      const processedCount = await processPendingTriggers();
      if (processedCount > 0) {
        console.log(`✅ Processed ${processedCount} trigger(s)`);
      }
    } catch (error) {
      console.error('❌ Error processing pending triggers:', error);
    }
  }, {
    scheduled: true,
    timezone: 'Asia/Taipei'
  });
  
  // Reminder cron job: Run every hour to check for reminders (7d, 3d, 1d before trigger)
  reminderCronJob = cron.schedule('0 * * * *', async () => {
    try {
      console.log('📅 Checking for pending reminders...');
      
      // Check and process 7d, 3d, and 1d reminders
      const reminders7d = await processPendingReminders('7d');
      const reminders3d = await processPendingReminders('3d');
      const reminders1d = await processPendingReminders('1d');
      
      const totalReminders = reminders7d + reminders3d + reminders1d;
      if (totalReminders > 0) {
        console.log(`✅ Processed ${totalReminders} reminder(s) (7d: ${reminders7d}, 3d: ${reminders3d}, 1d: ${reminders1d})`);
      }
    } catch (error) {
      console.error('❌ Error processing pending reminders:', error);
    }
  }, {
    scheduled: true,
    timezone: 'Asia/Taipei'
  });
  
  // Cleanup cron job: Run every 6 hours to clean up expired temporary files
  cleanupCronJob = cron.schedule('0 */6 * * *', async () => {
    try {
      console.log('🧹 Cleaning up expired temporary files...');
      const cleanedCount = await cleanupExpiredTemporaryFiles(1); // Clean files older than 1 hour
      if (cleanedCount > 0) {
        console.log(`✅ Cleaned up ${cleanedCount} expired temporary file(s)`);
      }
    } catch (error) {
      console.error('❌ Error cleaning up temporary files:', error);
    }
  }, {
    scheduled: true,
    timezone: 'Asia/Taipei'
  });
  
  // Weekly report cron job: Run every Sunday at 8:00 PM (20:00) Taiwan time
  weeklyReportCronJob = cron.schedule('0 20 * * 0', async () => {
    try {
      console.log('📊 Starting weekly report generation and delivery...');
      const result = await sendWeeklyReportsToAllPatients();
      console.log(`✅ Weekly report job completed. Sent to ${result.totalSent} family member(s), ${result.totalFailed} failed, ${result.totalSkipped} skipped.`);
    } catch (error) {
      console.error('❌ Error sending weekly reports:', error);
    }
  }, {
    scheduled: true,
    timezone: 'Asia/Taipei'
  });
  
  // Session cleanup cron job: Run daily at 2:00 AM to clean up expired sessions (PDPA compliance)
  sessionCleanupCronJob = cron.schedule('0 2 * * *', async () => {
    try {
      console.log('🧹 Cleaning up expired user sessions...');
      const deletedCount = cleanupExpiredSessions();
      if (deletedCount > 0) {
        console.log(`✅ Cleaned up ${deletedCount} expired session(s)`);
      }
    } catch (error) {
      console.error('❌ Error cleaning up expired sessions:', error);
    }
  }, {
    scheduled: true,
    timezone: 'Asia/Taipei'
  });
  
  // Access log cleanup cron job: Run weekly on Sunday at 3:00 AM to clean up old access logs (PDPA compliance)
  // Retention policy: 90 days (configurable via environment variable)
  accessLogCleanupCronJob = cron.schedule('0 3 * * 0', async () => {
    try {
      console.log('🧹 Cleaning up old access logs...');
      const retentionDays = parseInt(process.env.ACCESS_LOG_RETENTION_DAYS || '90', 10);
      const deletedCount = cleanupOldAccessLogs(retentionDays);
      if (deletedCount > 0) {
        console.log(`✅ Cleaned up ${deletedCount} old access log(s) (retention: ${retentionDays} days)`);
      }
    } catch (error) {
      console.error('❌ Error cleaning up access logs:', error);
    }
  }, {
    scheduled: true,
    timezone: 'Asia/Taipei'
  });
  
  // Ethnic prompt reminder cron job: Run every hour to check for users who need reminders (Phase 3.3)
  ethnicPromptReminderCronJob = cron.schedule('0 * * * *', async () => {
    try {
      console.log('🤍 Checking for ethnic prompt reminders...');
      const { getUsersNeedingReminder, markReminderSent } = await import('./proactivePromptService.js');
      const users = await getUsersNeedingReminder();
      
      if (users.length > 0) {
        const client = await getClient();
        const message = createEthnicBackgroundSelectionMessage();
        
        for (const { userId, historyId } of users) {
          try {
            await client.pushMessage(userId, message);
            await markReminderSent(userId, historyId);
            await recordPromptShown(userId);
            console.log(`✅ Sent ethnic prompt reminder to user ${userId}`);
          } catch (error) {
            console.error(`❌ Error sending reminder to user ${userId}:`, error);
          }
        }
        
        console.log(`✅ Sent ethnic prompt reminders to ${users.length} user(s)`);
      }
    } catch (error) {
      console.error('❌ Error processing ethnic prompt reminders:', error);
    }
  }, {
    scheduled: true,
    timezone: 'Asia/Taipei'
  });
  
  console.log('✅ Cron jobs started:');
  console.log('   - Trigger check: every minute');
  console.log('   - Reminder check: every hour');
  console.log('   - Temporary file cleanup: every 6 hours');
  console.log('   - Session cleanup: daily at 2:00 AM');
  console.log('   - Access log cleanup: weekly on Sunday at 3:00 AM');
  console.log('   - Weekly report: every Sunday at 8:00 PM');
  console.log('   - Ethnic prompt reminder: every hour');
}

/**
 * Stop the cron jobs
 */
export function stopCronJob() {
  if (triggerCronJob) {
    triggerCronJob.stop();
    triggerCronJob = null;
  }
  
  if (reminderCronJob) {
    reminderCronJob.stop();
    reminderCronJob = null;
  }
  
  if (cleanupCronJob) {
    cleanupCronJob.stop();
    cleanupCronJob = null;
  }
  
  if (weeklyReportCronJob) {
    weeklyReportCronJob.stop();
    weeklyReportCronJob = null;
  }
  
  if (sessionCleanupCronJob) {
    sessionCleanupCronJob.stop();
    sessionCleanupCronJob = null;
  }
  
  if (accessLogCleanupCronJob) {
    accessLogCleanupCronJob.stop();
    accessLogCleanupCronJob = null;
  }
  
  if (ethnicPromptReminderCronJob) {
    ethnicPromptReminderCronJob.stop();
    ethnicPromptReminderCronJob = null;
  }
  
  console.log('🛑 Cron jobs stopped');
}
