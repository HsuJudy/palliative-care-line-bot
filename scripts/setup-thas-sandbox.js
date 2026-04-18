#!/usr/bin/env node
/**
 * THAS FHIR 沙盒設定輔助腳本
 * 協助設定環境變數並測試連線
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

// THAS 沙盒預設設定
const THAS_SANDBOX_CONFIG = {
  serverUrl: 'https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir',
  patientViewer: 'https://thas.mohw.gov.tw/patient-browser/',
  launchType: 'Provider Standalone Launch',
};

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

/**
 * 詢問使用者輸入
 */
function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

/**
 * 測試 FHIR 伺服器連線
 */
function testFhirServer(url) {
  return new Promise((resolve, reject) => {
    const testUrl = `${url}/metadata`;
    console.log(`\n🔍 測試 FHIR 伺服器連線: ${testUrl}`);
    
    https.get(testUrl, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            const metadata = JSON.parse(data);
            console.log('✅ FHIR 伺服器連線成功！');
            console.log(`   - FHIR 版本: ${metadata.fhirVersion || 'N/A'}`);
            console.log(`   - 伺服器名稱: ${metadata.software?.name || 'N/A'}`);
            resolve(true);
          } catch (e) {
            console.log('⚠️  伺服器回應非 JSON 格式');
            resolve(false);
          }
        } else {
          console.log(`❌ 伺服器回應錯誤: ${res.statusCode}`);
          resolve(false);
        }
      });
    }).on('error', (err) => {
      console.log(`❌ 連線失敗: ${err.message}`);
      resolve(false);
    });
  });
}

/**
 * 測試 SMART Configuration
 */
function testSmartConfiguration(url) {
  return new Promise((resolve, reject) => {
    const testUrl = `${url}/.well-known/smart-configuration`;
    console.log(`\n🔍 測試 SMART Configuration: ${testUrl}`);
    
    https.get(testUrl, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            const config = JSON.parse(data);
            console.log('✅ SMART Configuration 取得成功！');
            console.log(`   - Authorization Endpoint: ${config.authorization_endpoint || 'N/A'}`);
            console.log(`   - Token Endpoint: ${config.token_endpoint || 'N/A'}`);
            console.log(`   - 支援 PKCE: ${config.code_challenge_methods_supported?.includes('S256') ? '是' : '否'}`);
            resolve(true);
          } catch (e) {
            console.log('⚠️  SMART Configuration 格式錯誤');
            resolve(false);
          }
        } else {
          console.log(`❌ 無法取得 SMART Configuration: ${res.statusCode}`);
          resolve(false);
        }
      });
    }).on('error', (err) => {
      console.log(`❌ 連線失敗: ${err.message}`);
      resolve(false);
    });
  });
}

/**
 * 讀取或建立 .env 檔案
 */
function readEnvFile() {
  const envPath = path.join(process.cwd(), '.env');
  
  if (!fs.existsSync(envPath)) {
    console.log('📝 .env 檔案不存在，將建立新檔案');
    return {};
  }
  
  const envContent = fs.readFileSync(envPath, 'utf8');
  const env = {};
  
  envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        env[key.trim()] = valueParts.join('=').trim();
      }
    }
  });
  
  return env;
}

/**
 * 寫入 .env 檔案
 */
function writeEnvFile(env) {
  const envPath = path.join(process.cwd(), '.env');
  const envBackupPath = path.join(process.cwd(), '.env.backup');
  
  // 備份現有 .env 檔案
  if (fs.existsSync(envPath)) {
    fs.copyFileSync(envPath, envBackupPath);
    console.log(`📦 已備份現有 .env 檔案至 .env.backup`);
  }
  
  // 建立 .env 內容
  const lines = [];
  lines.push('# THAS FHIR 沙盒設定');
  lines.push(`FHIR_SERVER_URL=${env.FHIR_SERVER_URL || ''}`);
  lines.push(`FHIR_CLIENT_ID=${env.FHIR_CLIENT_ID || ''}`);
  if (env.FHIR_REDIRECT_URI) {
    lines.push(`FHIR_REDIRECT_URI=${env.FHIR_REDIRECT_URI}`);
  }
  lines.push('');
  lines.push('# 其他環境變數（請勿刪除）');
  
  // 保留其他環境變數
  const existingEnv = readEnvFile();
  Object.keys(existingEnv).forEach(key => {
    if (!['FHIR_SERVER_URL', 'FHIR_CLIENT_ID', 'FHIR_REDIRECT_URI'].includes(key)) {
      lines.push(`${key}=${existingEnv[key]}`);
    }
  });
  
  fs.writeFileSync(envPath, lines.join('\n'));
  console.log(`✅ 已更新 .env 檔案`);
}

/**
 * 主程式
 */
async function main() {
  console.log('🚀 THAS FHIR 沙盒設定輔助工具\n');
  console.log('此工具將協助您：');
  console.log('1. 設定 FHIR 伺服器 URL');
  console.log('2. 設定 FHIR Client ID');
  console.log('3. 測試沙盒連線');
  console.log('4. 更新 .env 檔案\n');
  
  // 讀取現有設定
  const currentEnv = readEnvFile();
  
  // 步驟 1: FHIR Server URL
  console.log('\n📋 步驟 1: FHIR 伺服器 URL');
  console.log(`預設值（THAS 沙盒）: ${THAS_SANDBOX_CONFIG.serverUrl}`);
  const serverUrl = await question(`請輸入 FHIR Server URL (直接按 Enter 使用預設值): `);
  const finalServerUrl = serverUrl.trim() || THAS_SANDBOX_CONFIG.serverUrl;
  
  // 測試連線
  const serverTest = await testFhirServer(finalServerUrl);
  if (!serverTest) {
    console.log('\n⚠️  警告: FHIR 伺服器連線測試失敗，但將繼續設定');
  }
  
  // 測試 SMART Configuration
  const smartTest = await testSmartConfiguration(finalServerUrl);
  if (!smartTest) {
    console.log('\n⚠️  警告: SMART Configuration 測試失敗，但將繼續設定');
  }
  
  // 步驟 2: FHIR Client ID
  console.log('\n📋 步驟 2: FHIR Client ID');
  console.log('請在 THAS 網站 (https://thas.mohw.gov.tw/) 註冊應用程式以取得 Client ID');
  console.log(`目前設定: ${currentEnv.FHIR_CLIENT_ID || '(未設定)'}`);
  const clientId = await question('請輸入 FHIR Client ID (直接按 Enter 保留現有設定): ');
  const finalClientId = clientId.trim() || currentEnv.FHIR_CLIENT_ID || '';
  
  if (!finalClientId) {
    console.log('\n⚠️  警告: 未設定 FHIR Client ID，請稍後在 THAS 註冊後更新');
  }
  
  // 步驟 3: Redirect URI
  console.log('\n📋 步驟 3: Redirect URI (選填)');
  console.log('此 URI 必須與 THAS 註冊的 Redirect URI 完全一致');
  const appUrl = currentEnv.APP_URL || 'https://taiwancares.com';
  const defaultRedirectUri = `${appUrl}/liff/fhir-auth.html`;
  console.log(`預設值: ${defaultRedirectUri}`);
  const redirectUri = await question('請輸入 Redirect URI (直接按 Enter 使用預設值): ');
  const finalRedirectUri = redirectUri.trim() || defaultRedirectUri;
  
  // 更新 .env 檔案
  console.log('\n📝 更新環境變數...');
  const newEnv = {
    ...currentEnv,
    FHIR_SERVER_URL: finalServerUrl,
    FHIR_CLIENT_ID: finalClientId,
    FHIR_REDIRECT_URI: finalRedirectUri,
  };
  
  writeEnvFile(newEnv);
  
  // 總結
  console.log('\n✅ 設定完成！\n');
  console.log('📋 設定摘要:');
  console.log(`   - FHIR Server URL: ${finalServerUrl}`);
  console.log(`   - FHIR Client ID: ${finalClientId || '(未設定)'}`);
  console.log(`   - Redirect URI: ${finalRedirectUri}`);
  
  if (!finalClientId) {
    console.log('\n⚠️  下一步:');
    console.log('   1. 前往 https://thas.mohw.gov.tw/ 註冊應用程式');
    console.log('   2. 選擇 "Provider Standalone Launch"');
    console.log(`   3. 設定 Redirect URI 為: ${finalRedirectUri}`);
    console.log('   4. 取得 Client ID 後，更新 .env 檔案中的 FHIR_CLIENT_ID');
  } else {
    console.log('\n🎉 所有設定已完成！');
    console.log('   您可以開始測試 FHIR 功能了。');
  }
  
  console.log('\n📚 更多資訊請參考: docs/THAS_SANDBOX_SETUP.md');
  
  rl.close();
}

// 執行主程式
main().catch(error => {
  console.error('❌ 發生錯誤:', error);
  rl.close();
  process.exit(1);
});



