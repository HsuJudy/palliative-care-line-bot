/**
 * LIFF Configuration Checker
 * 檢查 LIFF 設定是否正確配置
 */

import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('🔍 檢查 LIFF 配置...\n');

// 1. 檢查環境變數
console.log('📋 環境變數檢查:');
const liffId = process.env.LIFF_ID;
const appUrl = process.env.APP_URL;

if (liffId) {
  console.log(`  ✅ LIFF_ID: ${liffId}`);
} else {
  console.log(`  ❌ LIFF_ID: 未設定`);
}

if (appUrl) {
  console.log(`  ✅ APP_URL: ${appUrl}`);
  if (!appUrl.startsWith('https://')) {
    console.log(`  ⚠️  警告: APP_URL 應該使用 HTTPS (LINE 要求)`);
  }
} else {
  console.log(`  ❌ APP_URL: 未設定`);
  console.log(`  💡 提示: 設定 APP_URL 為您的公開 HTTPS URL`);
  console.log(`  💡 本地測試可使用 ngrok: ngrok http 3000`);
}

// 2. 檢查 LIFF HTML 文件
console.log('\n📄 LIFF 文件檢查:');
const liffPath = join(__dirname, '..', '..', 'liff', 'totp-setup.html');
try {
  const html = readFileSync(liffPath, 'utf8');
  console.log(`  ✅ totp-setup.html 存在`);
  
  // 檢查必要的元素
  if (html.includes('liff.init')) {
    console.log(`  ✅ LIFF 初始化代碼存在`);
  }
  if (html.includes('qrCode')) {
    console.log(`  ✅ QR Code 元素存在`);
  }
  if (html.includes('totpToken')) {
    console.log(`  ✅ Token 輸入框存在`);
  }
} catch (error) {
  console.log(`  ❌ totp-setup.html 不存在或無法讀取: ${error.message}`);
}

// 3. 檢查伺服器路由
console.log('\n🛣️  伺服器路由檢查:');
const serverPath = join(__dirname, '..', '..', 'server.js');
try {
  const serverCode = readFileSync(serverPath, 'utf8');
  if (serverCode.includes('/liff/totp-setup')) {
    console.log(`  ✅ /liff/totp-setup 路由存在`);
  } else {
    console.log(`  ❌ /liff/totp-setup 路由不存在`);
  }
  
  if (serverCode.includes('securityRouter') || serverCode.includes('/api/security')) {
    console.log(`  ✅ /api/security API 路由存在`);
  } else {
    console.log(`  ❌ /api/security API 路由不存在`);
  }
} catch (error) {
  console.log(`  ❌ server.js 無法讀取: ${error.message}`);
}

// 4. 生成測試 URL
console.log('\n🔗 測試 URL:');
if (liffId && appUrl) {
  const liffUrl = `https://liff.line.me/${liffId}`;
  console.log(`  LINE LIFF URL: ${liffUrl}`);
  console.log(`  直接訪問: ${appUrl}/liff/totp-setup`);
} else {
  console.log(`  ⚠️  需要設定 LIFF_ID 和 APP_URL 才能生成測試 URL`);
}

// 5. 配置建議
console.log('\n💡 配置建議:');
if (!liffId || !appUrl) {
  console.log(`  1. 在 LINE Developers Console 建立 LIFF App`);
  console.log(`     https://developers.line.biz/console/`);
  console.log(`  2. 設定 LIFF_ID 到 .env 文件`);
  console.log(`  3. 設定 APP_URL 到 .env 文件 (必須是 HTTPS)`);
  console.log(`  4. 本地測試可使用 ngrok: ngrok http 3000`);
} else {
  console.log(`  ✅ 配置看起來正確！`);
  console.log(`  📝 下一步:`);
  console.log(`     1. 確認伺服器正在運行`);
  console.log(`     2. 確認 APP_URL 可以公開訪問`);
  console.log(`     3. 在 LINE 應用程式中打開: https://liff.line.me/${liffId}`);
}

console.log('\n✨ 檢查完成！\n');

