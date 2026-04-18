/**
 * Metrics API Routes
 * Phase 4.2: 指標監控 API 路由
 * 
 * 提供關鍵指標查詢和儀表板數據的 API 端點
 * 
 * @module routes/metrics
 */

import express from 'express';
import { getMetricsDashboard, getAllMetrics } from '../services/metricsService.js';
import { logError } from '../utils/logger.js';

const router = express.Router();

/**
 * GET /api/metrics/dashboard
 * 取得儀表板數據（所有關鍵指標）
 * 
 * 返回格式：
 * {
 *   success: true,
 *   metrics: {
 *     roleSelectionRate24h: { value: 0.75, percentage: '75.00%', description: '24 小時角色選擇率' },
 *     firstFeatureUsageRate7d: { value: 0.60, percentage: '60.00%', description: '7 天首次功能使用率' },
 *     fhirAuthCompletionRate: { value: 0.80, percentage: '80.00%', description: 'FHIR 授權完成率' },
 *     retentionRate7d: { value: 0.50, percentage: '50.00%', description: '7 天留存率' },
 *     retentionRate30d: { value: 0.30, percentage: '30.00%', description: '30 天留存率' },
 *     calculatedAt: '2025-01-24T10:00:00.000Z'
 *   },
 *   timestamp: '2025-01-24T10:00:00.000Z'
 * }
 */
router.get('/dashboard', async (req, res) => {
  try {
    const dashboardData = await getMetricsDashboard();
    
    if (dashboardData.success) {
      res.status(200).json(dashboardData);
    } else {
      res.status(500).json(dashboardData);
    }
  } catch (error) {
    logError(error, {
      context: 'metrics_dashboard_api',
    });
    
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve metrics dashboard',
      message: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/metrics
 * 取得所有指標（簡化版本，與 dashboard 相同）
 */
router.get('/', async (req, res) => {
  try {
    const metrics = await getAllMetrics();
    res.status(200).json({
      success: true,
      metrics,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logError(error, {
      context: 'metrics_api',
    });
    
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve metrics',
      message: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

export default router;

