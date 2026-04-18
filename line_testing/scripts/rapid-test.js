/**
 * 快速測試腳本 - 模擬常見的用戶互動場景
 * 用法: node line_testing/scripts/rapid-test.js
 * 
 * 這個腳本會執行一系列常見的測試場景，幫助你快速驗證
 * Bot 的各種功能是否正常運作。
 */

import crypto from 'crypto';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 載入環境變數
const projectRoot = join(__dirname, '../..');
config({ path: join(projectRoot, '.env') });

const WEBHOOK_URL = process.env.APP_URL 
  ? `${process.env.APP_URL}/webhook` 
  : 'http://localhost:3000/webhook';
const CHANNEL_SECRET = process.env.CHANNEL_SECRET || '';

const TEST_USER_ID = 'test_user_rapid_dev';

/**
 * 生成 LINE Webhook 簽名
 */
function generateSignature(body) {
  if (!CHANNEL_SECRET) return 'test';
  return crypto.createHmac('sha256', CHANNEL_SECRET)
    .update(body).digest('base64');
}

/**
 * 發送 Webhook 事件
 */
async function sendWebhookEvent(event) {
  const body = JSON.stringify({ events: [event] });
  const signature = generateSignature(body);
  
  const startTime = Date.now();
  const response = await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Line-Signature': signature
    },
    body
  });
  
  const duration = Date.now() - startTime;
  const result = await response.text();
  
  return { 
    status: response.status, 
    ok: response.ok,
    duration,
    body: result
  };
}

/**
 * 測試場景定義
 */
const testScenarios = [
  {
    name: '文字訊息 - 問候',
    event: {
      type: 'message',
      replyToken: `test_${Date.now()}`,
      source: { type: 'user', userId: TEST_USER_ID },
      timestamp: Date.now(),
      message: { type: 'text', id: `msg_${Date.now()}`, text: '你好' }
    }
  },
  {
    name: '文字訊息 - 遺願清單',
    event: {
      type: 'message',
      replyToken: `test_${Date.now()}`,
      source: { type: 'user', userId: TEST_USER_ID },
      timestamp: Date.now(),
      message: { type: 'text', id: `msg_${Date.now()}`, text: '我想設定遺願清單' }
    }
  },
  {
    name: '文字訊息 - 文化背景',
    event: {
      type: 'message',
      replyToken: `test_${Date.now()}`,
      source: { type: 'user', userId: TEST_USER_ID },
      timestamp: Date.now(),
      message: { type: 'text', id: `msg_${Date.now()}`, text: '我想了解文化背景設定' }
    }
  },
  {
    name: 'Follow 事件 - 新用戶加入',
    event: {
      type: 'follow',
      replyToken: `test_${Date.now()}`,
      source: { type: 'user', userId: TEST_USER_ID },
      timestamp: Date.now()
    }
  },
  {
    name: 'Postback 事件 - 查看遺願',
    event: {
      type: 'postback',
      replyToken: `test_${Date.now()}`,
      source: { type: 'user', userId: TEST_USER_ID },
      timestamp: Date.now(),
      postback: {
        data: 'action=view_legacy&id=123'
      }
    }
  },
  {
    name: 'Postback 事件 - 設定 TOTP',
    event: {
      type: 'postback',
      replyToken: `test_${Date.now()}`,
      source: { type: 'user', userId: TEST_USER_ID },
      timestamp: Date.now(),
      postback: {
        data: 'action=setup_totp'
      }
    }
  }
];

/**
 * 執行所有測試
 */
async function runTests() {
  console.log('🧪 開始快速測試...\n');
  console.log(`📡 Webhook URL: ${WEBHOOK_URL}`);
  console.log(`👤 測試用戶 ID: ${TEST_USER_ID}\n`);
  console.log('='.repeat(60));
  console.log('');

  const results = {
    passed: 0,
    failed: 0,
    total: testScenarios.length
  };

  for (let i = 0; i < testScenarios.length; i++) {
    const scenario = testScenarios[i];
    console.log(`[${i + 1}/${testScenarios.length}] 📋 測試: ${scenario.name}`);
    
    try {
      const result = await sendWebhookEvent(scenario.event);
      
      if (result.ok || result.status === 200) {
        console.log(`   ✅ 成功 (${result.status}) - ${result.duration}ms`);
        results.passed++;
      } else {
        console.log(`   ⚠️  狀態碼: ${result.status} - ${result.duration}ms`);
        if (result.body) {
          console.log(`   📝 回應: ${result.body.substring(0, 100)}...`);
        }
        results.failed++;
      }
    } catch (error) {
      console.log(`   ❌ 錯誤: ${error.message}`);
      results.failed++;
    }
    
    console.log('');
    
    // 等待一下，避免請求過快
    if (i < testScenarios.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  
  console.log('='.repeat(60));
  console.log('');
  console.log('📊 測試結果:');
  console.log(`   ✅ 通過: ${results.passed}/${results.total}`);
  console.log(`   ❌ 失敗: ${results.failed}/${results.total}`);
  console.log('');
  
  if (results.failed === 0) {
    console.log('🎉 所有測試通過！');
  } else {
    console.log('⚠️  部分測試失敗，請檢查伺服器日誌');
  }
  
  return results;
}

// 執行測試
runTests()
  .then((results) => {
    process.exit(results.failed > 0 ? 1 : 0);
  })
  .catch((error) => {
    console.error('❌ 測試執行失敗:', error);
    process.exit(1);
  });

