/**
 * Metrics Service - Key Metrics Monitoring
 * Phase 4.2: 關鍵指標監控服務
 * 
 * 計算和監控關鍵業務指標：
 * - 角色選擇率 (24小時內)
 * - 首次功能使用率 (7天內)
 * - FHIR 授權完成率
 * - 留存率 (7天、30天)
 * 
 * @module services/metricsService
 */

import { getDatabase } from '../database/db.js';
import { EventNames } from './analyticsService.js';
import { logError } from '../utils/logger.js';
import crypto from 'crypto';

/**
 * Hash user ID (same function as analyticsService for consistency)
 * @param {string} userId - LINE User ID
 * @returns {string} Hashed user ID
 */
function hashUserId(userId) {
  if (!userId) return null;
  return crypto.createHash('sha256').update(userId).digest('hex').substring(0, 16);
}

/**
 * Calculate role selection rate within specified hours after user followed
 * 計算加好友後指定小時內選擇角色的比例
 * 
 * @param {number} [hours=24] - 時間窗口（小時），預設 24 小時
 * @returns {Promise<number>} 角色選擇率 (0-1 之間的比例)
 */
export async function calculateRoleSelectionRate(hours = 24) {
  try {
    const db = getDatabase();
    
    // 計算時間範圍
    const hoursAgo = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    // 找出在時間範圍內加好友的用戶數量
    const followedUsers = db.prepare(`
      SELECT DISTINCT user_id 
      FROM user_events 
      WHERE event_name = ? 
        AND created_at >= ?
    `).all(EventNames.USER_FOLLOWED, hoursAgo.toISOString());
    
    if (followedUsers.length === 0) {
      return 0;
    }
    
    // 找出在加好友後指定小時內選擇角色的用戶數量
    let roleSelectedCount = 0;
    for (const user of followedUsers) {
      const userFollowTime = db.prepare(`
        SELECT created_at 
        FROM user_events 
        WHERE event_name = ? AND user_id = ?
        ORDER BY created_at ASC
        LIMIT 1
      `).get(EventNames.USER_FOLLOWED, user.user_id);
      
      if (!userFollowTime) continue;
      
      const followTime = new Date(userFollowTime.created_at);
      const deadlineTime = new Date(followTime.getTime() + hours * 60 * 60 * 1000);
      
      const roleSelected = db.prepare(`
        SELECT COUNT(*) as count
        FROM user_events
        WHERE event_name = ? 
          AND user_id = ?
          AND created_at >= ?
          AND created_at <= ?
      `).get(
        EventNames.ROLE_SELECTED,
        user.user_id,
        followTime.toISOString(),
        deadlineTime.toISOString()
      );
      
      if (roleSelected && roleSelected.count > 0) {
        roleSelectedCount++;
      }
    }
    
    return followedUsers.length > 0 ? roleSelectedCount / followedUsers.length : 0;
  } catch (error) {
    logError(error, {
      context: 'calculate_role_selection_rate',
      hours,
    });
    return 0;
  }
}

/**
 * Calculate first feature usage rate within specified days after user followed
 * 計算加好友後指定天數內使用至少一個功能的比例
 * 
 * @param {number} [days=7] - 時間窗口（天數），預設 7 天
 * @returns {Promise<number>} 首次功能使用率 (0-1 之間的比例)
 */
export async function calculateFirstFeatureUsageRate(days = 7) {
  try {
    const db = getDatabase();
    
    // 計算時間範圍
    const daysAgo = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    // 找出在時間範圍內加好友的用戶數量
    const followedUsers = db.prepare(`
      SELECT DISTINCT user_id 
      FROM user_events 
      WHERE event_name = ? 
        AND created_at >= ?
    `).all(EventNames.USER_FOLLOWED, daysAgo.toISOString());
    
    if (followedUsers.length === 0) {
      return 0;
    }
    
    // 找出在加好友後指定天數內使用功能的用戶數量
    let featureUsedCount = 0;
    for (const user of followedUsers) {
      const userFollowTime = db.prepare(`
        SELECT created_at 
        FROM user_events 
        WHERE event_name = ? AND user_id = ?
        ORDER BY created_at ASC
        LIMIT 1
      `).get(EventNames.USER_FOLLOWED, user.user_id);
      
      if (!userFollowTime) continue;
      
      const followTime = new Date(userFollowTime.created_at);
      const deadlineTime = new Date(followTime.getTime() + days * 24 * 60 * 60 * 1000);
      
      const featureUsed = db.prepare(`
        SELECT COUNT(*) as count
        FROM user_events
        WHERE event_name = ? 
          AND user_id = ?
          AND created_at >= ?
          AND created_at <= ?
      `).get(
        EventNames.FEATURE_USED,
        user.user_id,
        followTime.toISOString(),
        deadlineTime.toISOString()
      );
      
      if (featureUsed && featureUsed.count > 0) {
        featureUsedCount++;
      }
    }
    
    return followedUsers.length > 0 ? featureUsedCount / followedUsers.length : 0;
  } catch (error) {
    logError(error, {
      context: 'calculate_first_feature_usage_rate',
      days,
    });
    return 0;
  }
}

/**
 * Calculate FHIR authorization completion rate
 * 計算 FHIR 授權完成率（開始授權的用戶中，完成授權的比例）
 * 
 * @returns {Promise<number>} FHIR 授權完成率 (0-1 之間的比例)
 */
export async function calculateFhirAuthCompletionRate() {
  try {
    const db = getDatabase();
    
    // 找出所有開始 FHIR 授權的用戶（唯一）
    const startedUsers = db.prepare(`
      SELECT DISTINCT user_id
      FROM user_events
      WHERE event_name = ?
    `).all(EventNames.FHIR_AUTH_STARTED);
    
    if (startedUsers.length === 0) {
      return 0;
    }
    
    // 找出完成 FHIR 授權的用戶數量
    let completedCount = 0;
    for (const user of startedUsers) {
      const completed = db.prepare(`
        SELECT COUNT(*) as count
        FROM user_events
        WHERE event_name = ? AND user_id = ?
      `).get(EventNames.FHIR_AUTH_COMPLETED, user.user_id);
      
      if (completed && completed.count > 0) {
        completedCount++;
      }
    }
    
    return startedUsers.length > 0 ? completedCount / startedUsers.length : 0;
  } catch (error) {
    logError(error, {
      context: 'calculate_fhir_auth_completion_rate',
    });
    return 0;
  }
}

/**
 * Calculate retention rate for specified days
 * 計算留存率（加好友後指定天數仍在使用系統的比例）
 * 
 * @param {number} [days=7] - 天數，預設 7 天
 * @returns {Promise<number>} 留存率 (0-1 之間的比例)
 */
export async function calculateRetentionRate(days = 7) {
  try {
    const db = getDatabase();
    
    // 計算時間範圍（days 天前的用戶）
    const daysAgo = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    // 找出在指定天數前加好友的用戶
    const followedUsers = db.prepare(`
      SELECT DISTINCT user_id, MIN(created_at) as follow_time
      FROM user_events
      WHERE event_name = ?
        AND created_at <= ?
      GROUP BY user_id
    `).all(EventNames.USER_FOLLOWED, daysAgo.toISOString());
    
    if (followedUsers.length === 0) {
      return 0;
    }
    
    // 計算在指定天數內有活動的用戶數量（在加好友後 days 天內有任何事件）
    let activeUsersCount = 0;
    for (const user of followedUsers) {
      const followTime = new Date(user.follow_time);
      const deadlineTime = new Date(followTime.getTime() + days * 24 * 60 * 60 * 1000);
      
      // 檢查在加好友後指定天數內是否有任何事件（除了加好友本身）
      const hasActivity = db.prepare(`
        SELECT COUNT(*) as count
        FROM user_events
        WHERE user_id = ?
          AND event_name != ?
          AND created_at > ?
          AND created_at <= ?
      `).get(
        user.user_id,
        EventNames.USER_FOLLOWED,
        followTime.toISOString(),
        deadlineTime.toISOString()
      );
      
      if (hasActivity && hasActivity.count > 0) {
        activeUsersCount++;
      }
    }
    
    return followedUsers.length > 0 ? activeUsersCount / followedUsers.length : 0;
  } catch (error) {
    logError(error, {
      context: 'calculate_retention_rate',
      days,
    });
    return 0;
  }
}

/**
 * Get all metrics
 * 取得所有關鍵指標
 * 
 * @returns {Promise<Object>} 所有指標的物件
 */
export async function getAllMetrics() {
  try {
    const [roleSelectionRate24h, firstFeatureUsageRate7d, fhirAuthCompletionRate, retentionRate7d, retentionRate30d] = await Promise.all([
      calculateRoleSelectionRate(24),
      calculateFirstFeatureUsageRate(7),
      calculateFhirAuthCompletionRate(),
      calculateRetentionRate(7),
      calculateRetentionRate(30),
    ]);
    
    return {
      roleSelectionRate24h: {
        value: roleSelectionRate24h,
        percentage: (roleSelectionRate24h * 100).toFixed(2) + '%',
        description: '24 小時角色選擇率',
      },
      firstFeatureUsageRate7d: {
        value: firstFeatureUsageRate7d,
        percentage: (firstFeatureUsageRate7d * 100).toFixed(2) + '%',
        description: '7 天首次功能使用率',
      },
      fhirAuthCompletionRate: {
        value: fhirAuthCompletionRate,
        percentage: (fhirAuthCompletionRate * 100).toFixed(2) + '%',
        description: 'FHIR 授權完成率',
      },
      retentionRate7d: {
        value: retentionRate7d,
        percentage: (retentionRate7d * 100).toFixed(2) + '%',
        description: '7 天留存率',
      },
      retentionRate30d: {
        value: retentionRate30d,
        percentage: (retentionRate30d * 100).toFixed(2) + '%',
        description: '30 天留存率',
      },
      calculatedAt: new Date().toISOString(),
    };
  } catch (error) {
    logError(error, {
      context: 'get_all_metrics',
    });
    throw error;
  }
}

/**
 * Get metrics dashboard data (for API endpoint)
 * 取得儀表板數據（用於 API 端點）
 * 
 * @returns {Promise<Object>} 儀表板數據
 */
export async function getMetricsDashboard() {
  try {
    const metrics = await getAllMetrics();
    
    return {
      success: true,
      metrics,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    logError(error, {
      context: 'get_metrics_dashboard',
    });
    
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    };
  }
}

