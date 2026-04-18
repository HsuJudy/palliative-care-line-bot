#!/usr/bin/env node
/**
 * Debug script for TOTP LIFF App
 * Tests SDK loading, API endpoints, and configuration
 */

import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '../..');

console.log('🔍 TOTP LIFF App 調試工具\n');
console.log('='.repeat(60));

// 1. Check environment variables
console.log('\n1️⃣ 檢查環境變數:');
const liffId = process.env.LIFF_ID;
const appUrl = process.env.APP_URL;
console.log(`   LIFF_ID: ${liffId ? '✅ 已設定 (' + liffId + ')' : '❌ 未設定'}`);
console.log(`   APP_URL: ${appUrl ? '✅ 已設定 (' + appUrl + ')' : '❌ 未設定'}`);

// 2. Check server status
console.log('\n2️⃣ 檢查伺服器狀態:');
try {
  const response = await fetch('http://localhost:3000/health');
  if (response.ok) {
    const data = await response.json();
    console.log('   ✅ 伺服器運行中');
    console.log(`   狀態: ${data.status}`);
  } else {
    console.log('   ⚠️  伺服器回應異常:', response.status);
  }
} catch (error) {
  console.log('   ❌ 無法連接到伺服器:', error.message);
  console.log('   請確認伺服器正在運行 (node server.js)');
  process.exit(1);
}

// 3. Check LIFF page
console.log('\n3️⃣ 檢查 LIFF 頁面:');
try {
  const response = await fetch('http://localhost:3000/liff/totp-setup');
  if (response.ok) {
    const html = await response.text();
    
    // Check for LIFF_ID injection
    if (html.includes('window.LIFF_ID')) {
      const match = html.match(/window\.LIFF_ID\s*=\s*["']([^"']+)["']/);
      if (match) {
        console.log('   ✅ LIFF_ID 已注入:', match[1]);
      } else {
        console.log('   ⚠️  LIFF_ID 標記存在但無法解析');
      }
    } else {
      console.log('   ❌ LIFF_ID 未注入到頁面');
    }
    
    // Check for SDK script tag
    if (html.includes('static.line-scdn.net/liff')) {
      console.log('   ✅ SDK 腳本標籤存在');
    } else {
      console.log('   ❌ SDK 腳本標籤不存在');
    }
    
    // Check for CSP
    console.log('   ℹ️  請檢查伺服器的 CSP 設定是否允許 static.line-scdn.net');
    
  } else {
    console.log('   ❌ 無法載入 LIFF 頁面:', response.status);
  }
} catch (error) {
  console.log('   ❌ 錯誤:', error.message);
}

// 4. Test TOTP API
console.log('\n4️⃣ 測試 TOTP API 端點:');
try {
  const testUserId = 'debug_test_' + Date.now();
  const response = await fetch('http://localhost:3000/api/security/totp/setup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ userId: testUserId }),
  });
  
  if (response.ok) {
    const data = await response.json();
    console.log('   ✅ TOTP setup API 正常');
    console.log(`   狀態: ${data.status}`);
    console.log(`   QR Code: ${data.qrCode ? '✅ 已生成' : '❌ 未生成'}`);
  } else {
    const error = await response.json();
    console.log('   ⚠️  API 回應異常:', response.status);
    console.log('   錯誤:', error.message);
  }
} catch (error) {
  console.log('   ❌ API 測試失敗:', error.message);
}

// 5. Check SDK script accessibility
console.log('\n5️⃣ 檢查 SDK 腳本可訪問性:');
try {
  const sdkUrl = 'https://static.line-scdn.net/liff/edge/2/sdk.js';
  const response = await fetch(sdkUrl, { method: 'HEAD' });
  if (response.ok) {
    console.log('   ✅ SDK 腳本可訪問');
    console.log(`   狀態碼: ${response.status}`);
  } else {
    console.log('   ⚠️  SDK 腳本回應異常:', response.status);
  }
} catch (error) {
  console.log('   ❌ 無法訪問 SDK 腳本:', error.message);
  console.log('   這可能是網路問題或防火牆阻擋');
}

// 6. Check server CSP configuration
console.log('\n6️⃣ 檢查伺服器 CSP 配置:');
try {
  const serverPath = join(projectRoot, 'server.js');
  const serverCode = readFileSync(serverPath, 'utf8');
  
  if (serverCode.includes('static.line-scdn.net')) {
    console.log('   ✅ CSP 配置包含 static.line-scdn.net');
  } else {
    console.log('   ❌ CSP 配置未包含 static.line-scdn.net');
    console.log('   ⚠️  需要更新 server.js 的 CSP 設定');
  }
} catch (error) {
  console.log('   ⚠️  無法讀取 server.js:', error.message);
}

// 7. Recommendations
console.log('\n' + '='.repeat(60));
console.log('\n📋 建議:');
console.log('   1. 如果伺服器 CSP 已更新，請重啟伺服器');
console.log('   2. 在 LINE 中測試時，檢查瀏覽器控制台錯誤');
console.log('   3. 確認手機網路可以訪問 static.line-scdn.net');
console.log('   4. 如果問題持續，請檢查 ngrok URL 是否正確');
console.log('\n');

