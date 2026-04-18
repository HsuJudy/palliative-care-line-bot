/**
 * 直接使用 LINE API 發送測試訊息到你的 Bot
 * 這會觸發真實的 Webhook，但不需要手動在 App 中輸入
 * 
 * 用法: 
 *   node line_testing/scripts/send-test-message.js "你的訊息"
 *   node line_testing/scripts/send-test-message.js "你的訊息" USER_ID
 * 
 * 注意: 需要設定 TEST_USER_ID 環境變數，或提供 User ID 作為第二個參數
 * 如何取得 User ID: 在 LINE Developers Console 的 Webhook 設定中查看
 */

import { Client } from '@line/bot-sdk';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 載入環境變數
const projectRoot = join(__dirname, '../..');
config({ path: join(projectRoot, '.env') });

// 檢查必要的環境變數
if (!process.env.CHANNEL_ACCESS_TOKEN) {
  console.error('❌ 錯誤: CHANNEL_ACCESS_TOKEN 未設定');
  console.error('💡 請在 .env 文件中設定 CHANNEL_ACCESS_TOKEN');
  process.exit(1);
}

const client = new Client({
  channelAccessToken: process.env.CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.CHANNEL_SECRET
});

// 解析命令列參數
const args = process.argv.slice(2);
const message = args[0];
const userId = args[1] || process.env.TEST_USER_ID;

if (!message) {
  console.error('❌ 錯誤: 請提供要發送的訊息');
  console.error('💡 用法: node send-test-message.js "你的訊息" [USER_ID]');
  process.exit(1);
}

if (!userId) {
  console.error('❌ 錯誤: 未提供 User ID');
  console.error('💡 請在 .env 中設定 TEST_USER_ID，或作為第二個參數提供');
  console.error('💡 如何取得 User ID:');
  console.error('   1. 在 LINE Developers Console 的 Webhook 設定中查看');
  console.error('   2. 或使用 LINE Bot 發送訊息，在 Webhook 事件中查看 source.userId');
  process.exit(1);
}

/**
 * 發送測試訊息
 */
async function sendTestMessage(text, targetUserId) {
  try {
    console.log(`📤 發送測試訊息到 User ID: ${targetUserId}`);
    console.log(`💬 訊息內容: "${text}"`);
    console.log('');
    
    const startTime = Date.now();
    await client.pushMessage(targetUserId, {
      type: 'text',
      text: text
    });
    
    const duration = Date.now() - startTime;
    console.log(`✅ 訊息已發送 (${duration}ms)`);
    console.log('');
    console.log('💡 提示: 這會觸發真實的 Webhook 事件');
    console.log('   請檢查伺服器日誌以查看處理結果');
    
  } catch (error) {
    console.error('❌ 錯誤:', error.message);
    
    if (error.statusCode === 400) {
      console.error('💡 可能的原因:');
      console.error('   - User ID 不正確');
      console.error('   - 用戶尚未加入 Bot');
      console.error('   - 訊息格式不正確');
    } else if (error.statusCode === 401) {
      console.error('💡 可能的原因:');
      console.error('   - CHANNEL_ACCESS_TOKEN 無效或過期');
      console.error('   - 請在 LINE Developers Console 重新生成 Access Token');
    } else if (error.statusCode === 403) {
      console.error('💡 可能的原因:');
      console.error('   - Bot 沒有權限發送訊息給此用戶');
      console.error('   - 用戶已封鎖 Bot');
    } else {
      console.error('💡 請檢查:');
      console.error('   - 網路連線');
      console.error('   - LINE API 服務狀態');
      console.error('   - 伺服器日誌');
    }
    
    throw error;
  }
}

// 執行發送
sendTestMessage(message, userId)
  .then(() => {
    process.exit(0);
  })
  .catch(() => {
    process.exit(1);
  });

