/**
 * 快速測試 LINE Webhook 的腳本
 * 用法: node line_testing/scripts/test-webhook.js "你的訊息"
 * 
 * 這個腳本允許你快速測試 LINE Bot 的 webhook 處理邏輯，
 * 無需在實際 LINE App 中輸入訊息。
 */

import crypto from 'crypto';
import { readFileSync } from 'fs';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 載入環境變數（從專案根目錄）
const projectRoot = join(__dirname, '../..');
config({ path: join(projectRoot, '.env') });

const WEBHOOK_URL = process.env.APP_URL 
  ? `${process.env.APP_URL}/webhook` 
  : 'http://localhost:3000/webhook';
const CHANNEL_SECRET = process.env.CHANNEL_SECRET || '';

/**
 * 生成 LINE Webhook 簽名
 */
function generateSignature(body) {
  if (!CHANNEL_SECRET) {
    console.warn('⚠️  CHANNEL_SECRET not set, signature will be invalid');
    return 'test_signature';
  }
  return crypto
    .createHmac('sha256', CHANNEL_SECRET)
    .update(body)
    .digest('base64');
}

/**
 * 測試 Webhook 處理
 */
async function testWebhook(message, userId = 'test_user_123', eventType = 'message') {
  const timestamp = Date.now();
  
  let event;
  
  if (eventType === 'message') {
    event = {
      type: 'message',
      replyToken: `test_reply_${timestamp}`,
      source: {
        type: 'user',
        userId: userId
      },
      timestamp: timestamp,
      message: {
        type: 'text',
        id: `test_msg_${timestamp}`,
        text: message
      }
    };
  } else if (eventType === 'follow') {
    event = {
      type: 'follow',
      replyToken: `test_reply_${timestamp}`,
      source: {
        type: 'user',
        userId: userId
      },
      timestamp: timestamp
    };
  } else if (eventType === 'postback') {
    event = {
      type: 'postback',
      replyToken: `test_reply_${timestamp}`,
      source: {
        type: 'user',
        userId: userId
      },
      timestamp: timestamp,
      postback: {
        data: message // 使用 message 參數作為 postback data
      }
    };
  } else {
    throw new Error(`Unsupported event type: ${eventType}`);
  }

  const body = JSON.stringify({ events: [event] });
  const signature = generateSignature(body);

  console.log(`📤 發送測試事件到: ${WEBHOOK_URL}`);
  console.log(`📝 事件類型: ${eventType}`);
  console.log(`👤 用戶 ID: ${userId}`);
  if (eventType === 'message') {
    console.log(`💬 訊息內容: "${message}"`);
  } else if (eventType === 'postback') {
    console.log(`🔘 Postback Data: "${message}"`);
  }
  console.log('');

  try {
    const startTime = Date.now();
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Line-Signature': signature
      },
      body: body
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
    
    return { status: response.status, body: result, duration };
  } catch (error) {
    console.error('❌ 錯誤:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.error('💡 提示: 確認伺服器是否在運行 (npm start)');
    }
    throw error;
  }
}

// 解析命令列參數
const args = process.argv.slice(2);
const message = args[0] || '測試訊息';
const userId = args[1] || 'test_user_123';
const eventType = args[2] || 'message';

// 執行測試
testWebhook(message, userId, eventType)
  .then(() => {
    console.log('\n✅ 測試完成！');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ 測試失敗:', error.message);
    process.exit(1);
  });

