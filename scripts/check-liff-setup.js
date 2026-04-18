#!/usr/bin/env node

/**
 * Check LIFF Setup for Legacy Recording
 * Verifies that LIFF app is configured correctly
 */

import dotenv from 'dotenv';
import { readFileSync } from 'fs';

dotenv.config();

console.log('🔍 檢查 LIFF 設定...\n');

const appUrl = process.env.APP_URL;
const liffId = process.env.LIFF_ID;
const legacyLiffId = process.env.LIFF_ID_LEGACY_RECORDING || liffId;

console.log('📋 環境變數：');
console.log(`   APP_URL: ${appUrl || '❌ 未設定'}`);
console.log(`   LIFF_ID: ${liffId || '❌ 未設定'}`);
console.log(`   LIFF_ID_LEGACY_RECORDING: ${process.env.LIFF_ID_LEGACY_RECORDING || '使用 LIFF_ID'}`);
console.log(`   使用的 LIFF ID: ${legacyLiffId || '❌ 無'}\n`);

if (!appUrl) {
  console.log('❌ 錯誤：APP_URL 未設定');
  console.log('   請在 .env 中設定：APP_URL=https://your-ngrok-url.ngrok-free.app');
  process.exit(1);
}

if (!legacyLiffId) {
  console.log('❌ 錯誤：LIFF_ID 未設定');
  console.log('   請在 .env 中設定：LIFF_ID=your_liff_id');
  process.exit(1);
}

// Check if APP_URL is ngrok
const isNgrok = appUrl.includes('ngrok');
if (isNgrok) {
  console.log('⚠️  檢測到 ngrok URL');
  console.log(`   當前 URL: ${appUrl}`);
  console.log('   請確認：');
  console.log('   1. ngrok 正在運行');
  console.log('   2. 此 URL 與 ngrok 顯示的 URL 一致');
  console.log('   3. LIFF 應用端點已更新\n');
}

// Expected LIFF endpoint
const expectedEndpoint = `${appUrl}/liff/legacy-recording.html`;
console.log('📱 LIFF 應用設定：');
console.log(`   LIFF URL: https://liff.line.me/${legacyLiffId}`);
console.log(`   應設定的端點: ${expectedEndpoint}\n`);

console.log('✅ 檢查步驟：');
console.log('   1. 前往 LINE Developers Console: https://developers.line.biz/console/');
console.log('   2. 選擇您的 Channel');
console.log('   3. 進入 "LIFF" 標籤');
console.log('   4. 找到 LIFF ID:', legacyLiffId);
console.log('   5. 確認 "Endpoint URL" 設定為:', expectedEndpoint);
console.log('   6. 如果不同，請更新並儲存\n');

// Test if endpoint is accessible
console.log('🌐 測試端點可訪問性...');
try {
  const response = await fetch(expectedEndpoint);
  if (response.ok) {
    console.log(`   ✅ 端點可訪問 (狀態碼: ${response.status})`);
  } else {
    console.log(`   ⚠️  端點返回錯誤 (狀態碼: ${response.status})`);
    console.log('   請確認：');
    console.log('   - 伺服器正在運行');
    console.log('   - 路由設定正確');
  }
} catch (error) {
  console.log(`   ❌ 無法訪問端點: ${error.message}`);
  console.log('   可能原因：');
  console.log('   - ngrok 未運行或 URL 已變更');
  console.log('   - 伺服器未啟動');
  console.log('   - 網路連線問題');
}

console.log('\n✨ 檢查完成！');



