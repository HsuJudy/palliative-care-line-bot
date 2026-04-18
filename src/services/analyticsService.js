/**
 * Analytics Service - User Behavior Tracking
 * Phase 4.1: 用戶行為追蹤服務
 * 
 * 記錄用戶行為事件，用於分析用戶使用模式和系統表現
 * 所有事件記錄均符合 PDPA 隱私規範（數據匿名化處理）
 * 
 * @module services/analyticsService
 */

import { getDatabase } from '../database/db.js';
import crypto from 'crypto';
import { logError } from '../utils/logger.js';

/**
 * Event Names - 事件名稱常數
 */
export const EventNames = {
  USER_FOLLOWED: 'user_followed',
  USER_UNFOLLOWED: 'user_unfollowed',
  ROLE_SELECTED: 'role_selected',
  FHIR_AUTH_STARTED: 'fhir_auth_started',
  FHIR_AUTH_COMPLETED: 'fhir_auth_completed',
  FEATURE_USED: 'feature_used',
};

/**
 * Hash user ID for anonymization (符合 PDPA 規範)
 * 使用 SHA-256 hash 處理用戶 ID，確保匿名化
 * 
 * @param {string} userId - LINE User ID
 * @returns {string} Hashed user ID
 */
function hashUserId(userId) {
  if (!userId) return null;
  return crypto.createHash('sha256').update(userId).digest('hex').substring(0, 16);
}

/**
 * Track a user event (異步處理，不阻塞主要功能)
 * 記錄用戶行為事件
 * 
 * @param {string} userId - LINE User ID
 * @param {string} eventName - 事件名稱 (使用 EventNames 常數)
 * @param {Object} [properties={}] - 事件屬性 (可選)
 * @returns {Promise<void>}
 */
export async function trackEvent(userId, eventName, properties = {}) {
  if (!userId || !eventName) {
    console.warn('trackEvent: Missing required parameters', { userId: !!userId, eventName: !!eventName });
    return;
  }

  // 異步處理，不阻塞主要功能
  setImmediate(async () => {
    try {
      const db = getDatabase();
      
      // Hash user ID for anonymization (PDPA 合規)
      const hashedUserId = hashUserId(userId);
      
      // 準備事件屬性 JSON
      const eventPropertiesJson = Object.keys(properties).length > 0 
        ? JSON.stringify(properties) 
        : null;
      
      // 插入事件記錄
      const stmt = db.prepare(`
        INSERT INTO user_events (user_id, event_name, event_properties)
        VALUES (?, ?, ?)
      `);
      
      stmt.run(hashedUserId, eventName, eventPropertiesJson);
      
      // 可選：發送到外部分析工具 (Google Analytics, Mixpanel 等)
      // 如果環境變數中配置了外部分析工具，可以在這裡整合
      if (process.env.GOOGLE_ANALYTICS_ID) {
        // TODO: 整合 Google Analytics
        // await sendToGoogleAnalytics(hashedUserId, eventName, properties);
      }
      
      if (process.env.MIXPANEL_TOKEN) {
        // TODO: 整合 Mixpanel
        // await sendToMixpanel(hashedUserId, eventName, properties);
      }
    } catch (error) {
      // 事件記錄失敗不應影響主要功能
      logError(error, {
        userId: hashUserId(userId),
        context: 'track_event',
        eventName,
      });
      // 不 throw error，避免影響主要功能流程
    }
  });
}

/**
 * Track user followed event
 * 記錄用戶加好友事件
 * 
 * @param {string} userId - LINE User ID
 * @returns {Promise<void>}
 */
export async function trackUserFollowed(userId) {
  return trackEvent(userId, EventNames.USER_FOLLOWED);
}

/**
 * Track user unfollowed event
 * 記錄用戶取消好友事件
 * 
 * @param {string} userId - LINE User ID
 * @returns {Promise<void>}
 */
export async function trackUserUnfollowed(userId) {
  return trackEvent(userId, EventNames.USER_UNFOLLOWED);
}

/**
 * Track role selection event
 * 記錄角色選擇事件
 * 
 * @param {string} userId - LINE User ID
 * @param {string} role - 選擇的角色 ('patient', 'caregiver', 'social_worker', 'just_browsing')
 * @returns {Promise<void>}
 */
export async function trackRoleSelected(userId, role) {
  return trackEvent(userId, EventNames.ROLE_SELECTED, { role });
}

/**
 * Track FHIR authentication started event
 * 記錄 FHIR 授權開始事件
 * 
 * @param {string} userId - LINE User ID
 * @returns {Promise<void>}
 */
export async function trackFhirAuthStarted(userId) {
  return trackEvent(userId, EventNames.FHIR_AUTH_STARTED);
}

/**
 * Track FHIR authentication completed event
 * 記錄 FHIR 授權完成事件
 * 
 * @param {string} userId - LINE User ID
 * @param {Object} [properties={}] - 額外屬性（如 patient_id）
 * @returns {Promise<void>}
 */
export async function trackFhirAuthCompleted(userId, properties = {}) {
  return trackEvent(userId, EventNames.FHIR_AUTH_COMPLETED, properties);
}

/**
 * Track feature usage event
 * 記錄功能使用事件
 * 
 * @param {string} userId - LINE User ID
 * @param {string} featureName - 功能名稱（如 'medical_consultation', 'legal_query', 'weekly_report'）
 * @param {Object} [properties={}] - 額外屬性
 * @returns {Promise<void>}
 */
export async function trackFeatureUsed(userId, featureName, properties = {}) {
  return trackEvent(userId, EventNames.FEATURE_USED, {
    feature: featureName,
    ...properties,
  });
}

