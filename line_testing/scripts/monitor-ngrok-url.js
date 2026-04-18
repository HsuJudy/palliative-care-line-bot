/**
 * Monitor ngrok URL changes and update .env file automatically
 */

import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import http from 'http';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ENV file is two levels up from line_testing/scripts/
const ENV_FILE = join(__dirname, '..', '..', '.env');
const NGROK_API = 'http://localhost:4040/api/tunnels';
const CHECK_INTERVAL = 10000; // 10 seconds

let currentUrl = null;

/**
 * Get ngrok public URL
 */
function getNgrokUrl() {
  return new Promise((resolve, reject) => {
    const req = http.get(NGROK_API, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const tunnels = JSON.parse(data);
          const httpsTunnel = tunnels.tunnels?.find(t => t.proto === 'https');
          resolve(httpsTunnel?.public_url || null);
        } catch (error) {
          reject(error);
        }
      });
    });
    
    req.on('error', (error) => {
      if (error.code === 'ECONNREFUSED') {
        resolve(null); // Ngrok not running
      } else {
        reject(error);
      }
    });
    
    req.setTimeout(5000, () => {
      req.destroy();
      resolve(null);
    });
  });
}

/**
 * Update .env file with new APP_URL
 */
function updateEnvFile(url) {
  try {
    let envContent = readFileSync(ENV_FILE, 'utf8');
    
    if (envContent.includes('APP_URL=')) {
      envContent = envContent.replace(/^APP_URL=.*/m, `APP_URL=${url}`);
    } else {
      envContent += `\nAPP_URL=${url}\n`;
    }
    
    writeFileSync(ENV_FILE, envContent, 'utf8');
    return true;
  } catch (error) {
    console.error('❌ Failed to update .env:', error.message);
    return false;
  }
}

/**
 * Check ngrok URL and update if changed
 */
async function checkAndUpdate() {
  try {
    const url = await getNgrokUrl();
    
    if (!url) {
      // Ngrok not running, stop monitoring
      console.log('⚠️  Ngrok is not running, stopping monitor');
      process.exit(0);
      return;
    }
    
    if (url !== currentUrl) {
      if (currentUrl) {
        console.log(`\n🔄 Ngrok URL changed:`);
        console.log(`   Old: ${currentUrl}`);
        console.log(`   New: ${url}`);
      } else {
        console.log(`\n✅ Monitoring ngrok URL: ${url}`);
      }
      
      currentUrl = url;
      
      if (updateEnvFile(url)) {
        console.log(`✅ Updated APP_URL in .env`);
        console.log(`\n⚠️  Remember to update LINE Developers Console:`);
        console.log(`   Endpoint URL: ${url}/liff/totp-setup`);
      }
    }
  } catch (error) {
    console.error('⚠️  Error checking ngrok URL:', error.message);
  }
}

// Start monitoring
console.log('🔄 Starting ngrok URL monitor...');
console.log('   Checking every 10 seconds');
checkAndUpdate(); // Initial check
setInterval(checkAndUpdate, CHECK_INTERVAL);

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Stopping monitor...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Stopping monitor...');
  process.exit(0);
});

