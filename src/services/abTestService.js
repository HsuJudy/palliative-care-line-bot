/**
 * A/B Testing Service
 * Phase 4.3: A/B 測試框架服務
 * 
 * 實作用戶分組、變體管理和測試結果分析
 * 
 * @module services/abTestService
 */

import { getDatabase } from '../database/db.js';
import { logError } from '../utils/logger.js';
import crypto from 'crypto';

/**
 * Test Configurations - A/B 測試配置
 * 定義可用的測試及其變體
 */
export const TestConfigs = {
  WELCOME_MESSAGE_LENGTH: {
    name: 'welcome_message_length',
    variants: ['A', 'B'],
    description: '歡迎訊息長度測試：A=簡短版本，B=詳細版本',
  },
  ETHNIC_PROMPT_TIMING: {
    name: 'ethnic_prompt_timing',
    variants: ['A', 'B'],
    description: '族群詢問時機測試：A=延後詢問，B=立即詢問',
  },
  FHIR_AUTH_GUIDE: {
    name: 'fhir_auth_guide',
    variants: ['A', 'B'],
    description: 'FHIR 授權引導測試：A=文字說明，B=視覺化引導',
  },
};

/**
 * Hash user ID + test name for consistent assignment
 * 使用用戶 ID 和測試名稱的 hash 確保一致性分配
 * 
 * @param {string} userId - LINE User ID
 * @param {string} testName - 測試名稱
 * @returns {string} Hash 值
 */
function hashUserIdAndTest(userId, testName) {
  const combined = `${userId}:${testName}`;
  return crypto.createHash('sha256').update(combined).digest('hex');
}

/**
 * Assign user to a variant for a test (ensures consistency)
 * 將用戶分配到測試變體（確保一致性）
 * 
 * @param {string} userId - LINE User ID
 * @param {string} testName - 測試名稱（使用 TestConfigs 中的名稱）
 * @returns {Promise<string>} 分配的變體 ('A', 'B', 'C', etc.)
 */
export async function assignUserToVariant(userId, testName) {
  if (!userId || !testName) {
    throw new Error('Missing required parameters: userId and testName');
  }

  try {
    const db = getDatabase();
    
    // 檢查是否已有分配
    const existing = db.prepare(`
      SELECT variant FROM ab_test_assignments
      WHERE user_id = ? AND test_name = ?
    `).get(userId, testName);
    
    if (existing) {
      return existing.variant;
    }
    
    // 使用 hash 確保一致性分配
    const hash = hashUserIdAndTest(userId, testName);
    const hashNumber = parseInt(hash.substring(0, 8), 16);
    
    // 取得測試配置
    const testConfig = Object.values(TestConfigs).find(config => config.name === testName);
    const variantCount = testConfig?.variants.length || 2; // 預設 2 組 (A/B)
    const variants = testConfig?.variants || ['A', 'B'];
    
    // 根據 hash 分配變體（確保一致性）
    const variantIndex = hashNumber % variantCount;
    const variant = variants[variantIndex];
    
    // 儲存到資料庫
    const stmt = db.prepare(`
      INSERT INTO ab_test_assignments (user_id, test_name, variant)
      VALUES (?, ?, ?)
    `);
    
    stmt.run(userId, testName, variant);
    
    return variant;
  } catch (error) {
    logError(error, {
      userId,
      context: 'assign_user_to_variant',
      testName,
    });
    
    // 發生錯誤時回傳預設變體
    return 'A';
  }
}

/**
 * Get user's variant for a test
 * 取得用戶的測試變體
 * 
 * @param {string} userId - LINE User ID
 * @param {string} testName - 測試名稱
 * @returns {Promise<string|null>} 用戶的變體，如果未分配則為 null
 */
export async function getUserVariant(userId, testName) {
  if (!userId || !testName) {
    return null;
  }

  try {
    const db = getDatabase();
    
    const result = db.prepare(`
      SELECT variant FROM ab_test_assignments
      WHERE user_id = ? AND test_name = ?
    `).get(userId, testName);
    
    if (result) {
      return result.variant;
    }
    
    // 如果未分配，自動分配並返回
    return await assignUserToVariant(userId, testName);
  } catch (error) {
    logError(error, {
      userId,
      context: 'get_user_variant',
      testName,
    });
    
    // 發生錯誤時回傳預設變體
    return 'A';
  }
}

/**
 * Record test result (for analysis)
 * 記錄測試結果（用於分析）
 * 
 * @param {string} userId - LINE User ID
 * @param {string} testName - 測試名稱
 * @param {Object} result - 測試結果（如轉換率、點擊率等）
 * @returns {Promise<void>}
 */
export async function recordTestResult(userId, testName, result) {
  if (!userId || !testName) {
    return;
  }

  try {
    // 這裡可以擴展為記錄到獨立的測試結果表
    // 目前可透過 analyticsService 的 trackEvent 記錄
    // 例如：trackEvent(userId, 'ab_test_result', { testName, variant, result })
    
    const db = getDatabase();
    const variant = await getUserVariant(userId, testName);
    
    // 可以擴展 ab_test_assignments 表添加結果欄位，或建立獨立的結果表
    // 目前先記錄到日誌
    console.log('AB Test Result:', {
      userId,
      testName,
      variant,
      result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logError(error, {
      userId,
      context: 'record_test_result',
      testName,
    });
  }
}

/**
 * Analyze test results (simple comparison)
 * 分析測試結果（簡單比較）
 * 
 * @param {string} testName - 測試名稱
 * @returns {Promise<Object>} 測試結果分析
 */
export async function analyzeTestResults(testName) {
  try {
    const db = getDatabase();
    
    // 取得各變體的分配數量
    const variantCounts = db.prepare(`
      SELECT variant, COUNT(*) as count
      FROM ab_test_assignments
      WHERE test_name = ?
      GROUP BY variant
    `).all(testName);
    
    // 這裡可以擴展為更詳細的分析（如轉換率比較）
    // 需要結合 analyticsService 的事件數據
    return {
      testName,
      variantCounts: variantCounts.reduce((acc, row) => {
        acc[row.variant] = row.count;
        return acc;
      }, {}),
      totalUsers: variantCounts.reduce((sum, row) => sum + row.count, 0),
      analyzedAt: new Date().toISOString(),
    };
  } catch (error) {
    logError(error, {
      context: 'analyze_test_results',
      testName,
    });
    
    return {
      testName,
      error: error.message,
      analyzedAt: new Date().toISOString(),
    };
  }
}

/**
 * Get all test configurations
 * 取得所有測試配置
 * 
 * @returns {Object} 所有測試配置
 */
export function getAllTestConfigs() {
  return TestConfigs;
}

