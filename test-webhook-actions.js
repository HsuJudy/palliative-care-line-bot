/**
 * 測試 LINE Webhook Postback Actions 的腳本
 * 用法: 
 *   node test-webhook-actions.js                    # 測試所有主要動作
 *   node test-webhook-actions.js legal_query       # 測試特定動作
 *   node test-webhook-actions.js all               # 測試所有動作
 */

import crypto from 'crypto';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 載入環境變數
config({ path: join(__dirname, '.env') });

// 優先使用 localhost 進行測試（如果伺服器在本地運行）
// 使用 /webhook/test 端點可以繞過簽名驗證（僅在開發模式）
const USE_TEST_ENDPOINT = process.env.USE_TEST_ENDPOINT === 'true' || process.env.NODE_ENV !== 'production';
const BASE_WEBHOOK_URL = process.env.TEST_LOCAL === 'true' || !process.env.APP_URL
  ? 'http://localhost:3000/webhook'
  : `${process.env.APP_URL}/webhook`;
const WEBHOOK_URL = USE_TEST_ENDPOINT ? `${BASE_WEBHOOK_URL}/test` : BASE_WEBHOOK_URL;
const CHANNEL_SECRET = (process.env.LINE_CHANNEL_SECRET || '').trim();

/**
 * 生成 LINE Webhook 簽名
 */
function generateSignature(body) {
  if (!CHANNEL_SECRET) {
    console.warn('⚠️  LINE_CHANNEL_SECRET not set, signature will be invalid');
    return 'test_signature';
  }
  return crypto
    .createHmac('sha256', CHANNEL_SECRET)
    .update(body)
    .digest('base64');
}

/**
 * 定義所有可測試的 postback 動作
 */
const POSTBACK_ACTIONS = {
  // Rich Menu 主要動作
  legal_query: {
    data: 'action=legal_query',
    description: '法律查詢',
  },
  wish_list: {
    data: 'action=wish_list',
    description: '遺願清單',
  },
  weekly_report: {
    data: 'action=weekly_report',
    description: '週報功能',
  },
  settings_help: {
    data: 'action=settings_help',
    description: '設定/幫助',
  },
  // 其他動作
  medical_consultation: {
    data: 'action=medical_consultation',
    description: '醫療諮詢',
  },
  show_role_selection: {
    data: 'action=show_role_selection',
    description: '顯示角色選擇',
  },
  show_ethnic_selection: {
    data: 'action=show_ethnic_selection',
    description: '顯示族群選擇',
  },
  speech_input: {
    data: 'action=speech_input',
    description: '語音輸入',
  },
  legacy_recording: {
    data: 'action=legacy_recording',
    description: '數位遺言錄製',
  },
  request_mediation: {
    data: 'action=request_mediation',
    description: '請求調解',
  },
  login: {
    data: 'action=login',
    description: '登入',
  },
  cultural_resources: {
    data: 'action=cultural_resources',
    description: '文化資源',
  },
};

/**
 * 發送 postback 事件到 webhook
 */
async function sendPostbackAction(actionData, userId = 'test_user_123', description = '') {
  const timestamp = Date.now();
  const webhookEventId = `test_webhook_${timestamp}`;
  
  const event = {
    type: 'postback',
    replyToken: `test_reply_${timestamp}`,
    source: {
      type: 'user',
      userId: userId,
    },
    timestamp: timestamp,
    webhookEventId: webhookEventId,
    deliveryContext: {
      isRedelivery: false,
    },
    postback: {
      data: actionData,
      params: {},
    },
  };

  const body = JSON.stringify({ events: [event] });
  const signature = generateSignature(body);

  console.log(`\n📤 發送 Postback 動作到: ${WEBHOOK_URL}`);
  console.log(`📝 動作描述: ${description || actionData}`);
  console.log(`🔘 Postback Data: "${actionData}"`);
  console.log(`👤 用戶 ID: ${userId}`);
  console.log(`🆔 Webhook Event ID: ${webhookEventId}`);
  
  if (USE_TEST_ENDPOINT) {
    console.log('ℹ️  使用測試端點（已繞過簽名驗證）');
  } else if (!CHANNEL_SECRET) {
    console.warn('⚠️  警告: LINE_CHANNEL_SECRET 未設定，簽名驗證將失敗');
  }

  try {
    const startTime = Date.now();
    const headers = {
      'Content-Type': 'application/json',
    };
    
    // 只有在使用正式端點時才需要簽名
    if (!USE_TEST_ENDPOINT) {
      headers['X-Line-Signature'] = signature;
    }
    
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: headers,
      body: body,
    });

    const duration = Date.now() - startTime;
    const result = await response.text();
    
    console.log(`✅ 狀態碼: ${response.status}`);
    console.log(`⏱️  回應時間: ${duration}ms`);
    
    if (result) {
      try {
        const jsonResult = JSON.parse(result);
        console.log(`📋 回應內容:`, JSON.stringify(jsonResult, null, 2));
      } catch {
        console.log(`📋 回應內容: ${result.substring(0, 200)}${result.length > 200 ? '...' : ''}`);
      }
    }
    
    return { 
      status: response.status, 
      body: result, 
      duration,
      action: actionData,
      description,
    };
  } catch (error) {
    console.error('❌ 錯誤:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.error('💡 提示: 確認伺服器是否在運行 (npm start)');
    }
    throw error;
  }
}

/**
 * 測試所有主要動作
 */
async function testAllMainActions() {
  console.log('🧪 開始測試所有主要 Rich Menu 動作...\n');
  
  const mainActions = [
    'legal_query',
    'wish_list',
    'weekly_report',
    'settings_help',
  ];
  
  const results = [];
  
  for (const actionKey of mainActions) {
    const action = POSTBACK_ACTIONS[actionKey];
    if (!action) {
      console.warn(`⚠️  動作 "${actionKey}" 不存在，跳過`);
      continue;
    }
    
    try {
      // 每個動作之間等待 500ms，避免過快
      if (results.length > 0) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      const result = await sendPostbackAction(
        action.data,
        'test_user_123',
        action.description
      );
      results.push(result);
    } catch (error) {
      console.error(`❌ 測試 "${action.description}" 失敗:`, error.message);
      results.push({
        action: action.data,
        description: action.description,
        error: error.message,
      });
    }
  }
  
  return results;
}

/**
 * 測試所有動作
 */
async function testAllActions() {
  console.log('🧪 開始測試所有動作...\n');
  
  const results = [];
  const actionKeys = Object.keys(POSTBACK_ACTIONS);
  
  for (let i = 0; i < actionKeys.length; i++) {
    const actionKey = actionKeys[i];
    const action = POSTBACK_ACTIONS[actionKey];
    
    try {
      // 每個動作之間等待 500ms
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      const result = await sendPostbackAction(
        action.data,
        'test_user_123',
        action.description
      );
      results.push(result);
    } catch (error) {
      console.error(`❌ 測試 "${action.description}" 失敗:`, error.message);
      results.push({
        action: action.data,
        description: action.description,
        error: error.message,
      });
    }
  }
  
  return results;
}

/**
 * 主函數
 */
async function main() {
  const args = process.argv.slice(2);
  const actionKey = args[0] || 'main';
  const userId = args[1] || 'test_user_123';
  
  console.log('🚀 LINE Webhook Postback Actions 測試工具\n');
  console.log(`📍 Webhook URL: ${WEBHOOK_URL}`);
  console.log(`🔑 Channel Secret: ${CHANNEL_SECRET ? '已設定' : '未設定'}`);
  if (USE_TEST_ENDPOINT) {
    console.log(`ℹ️  測試模式: 使用 /webhook/test 端點（繞過簽名驗證）`);
  }
  console.log('');
  
  try {
    let results = [];
    
    if (actionKey === 'all') {
      // 測試所有動作
      results = await testAllActions();
    } else if (actionKey === 'main') {
      // 測試主要動作
      results = await testAllMainActions();
    } else if (POSTBACK_ACTIONS[actionKey]) {
      // 測試單一動作
      const action = POSTBACK_ACTIONS[actionKey];
      const result = await sendPostbackAction(
        action.data,
        userId,
        action.description
      );
      results = [result];
    } else {
      console.error(`❌ 未知的動作: "${actionKey}"`);
      console.log('\n可用的動作:');
      Object.keys(POSTBACK_ACTIONS).forEach(key => {
        console.log(`  - ${key}: ${POSTBACK_ACTIONS[key].description}`);
      });
      console.log('\n特殊選項:');
      console.log('  - main: 測試主要 Rich Menu 動作');
      console.log('  - all: 測試所有動作');
      process.exit(1);
    }
    
    // 顯示測試摘要
    console.log('\n\n📊 測試摘要:');
    console.log('='.repeat(50));
    const successCount = results.filter(r => r.status === 200).length;
    const failCount = results.length - successCount;
    console.log(`✅ 成功: ${successCount}`);
    console.log(`❌ 失敗: ${failCount}`);
    console.log(`📝 總計: ${results.length}`);
    
    if (failCount > 0) {
      console.log('\n失敗的動作:');
      results
        .filter(r => r.status !== 200 || r.error)
        .forEach(r => {
          console.log(`  - ${r.description || r.action}: ${r.error || `HTTP ${r.status}`}`);
        });
    }
    
    console.log('\n✅ 測試完成！');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ 測試失敗:', error.message);
    process.exit(1);
  }
}

// 執行主函數
main();

