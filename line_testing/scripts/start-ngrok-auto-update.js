/**
 * Auto-start ngrok and update APP_URL in .env
 * Monitors ngrok URL changes and updates configuration automatically
 */

import { spawn } from 'child_process';
import { readFileSync, writeFileSync, watchFile } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import http from 'http';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const ENV_FILE = join(__dirname, '..', '.env');
const NGROK_API = 'http://localhost:4040/api/tunnels';

let ngrokProcess = null;
let currentUrl = null;

/**
 * Get ngrok public URL
 */
function getNgrokUrl() {
  return new Promise((resolve, reject) => {
    http.get(NGROK_API, (res) => {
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
    }).on('error', reject);
  });
}

/**
 * Update .env file with new APP_URL
 */
function updateEnvFile(url) {
  try {
    let envContent = readFileSync(ENV_FILE, 'utf8');
    
    if (envContent.includes('APP_URL=')) {
      // Update existing APP_URL
      envContent = envContent.replace(/^APP_URL=.*/m, `APP_URL=${url}`);
    } else {
      // Add new APP_URL
      envContent += `\nAPP_URL=${url}\n`;
    }
    
    writeFileSync(ENV_FILE, envContent, 'utf8');
    console.log(`✅ Updated APP_URL in .env: ${url}`);
    return true;
  } catch (error) {
    console.error('❌ Failed to update .env file:', error.message);
    return false;
  }
}

/**
 * Start ngrok process
 */
function startNgrok() {
  console.log('🚀 Starting ngrok...');
  
  ngrokProcess = spawn('ngrok', ['http', '3000'], {
    stdio: 'inherit',
    detached: false
  });
  
  ngrokProcess.on('error', (error) => {
    console.error('❌ Failed to start ngrok:', error.message);
    console.log('💡 Make sure ngrok is installed: brew install ngrok');
    process.exit(1);
  });
  
  ngrokProcess.on('exit', (code) => {
    console.log(`\n⚠️  Ngrok process exited with code ${code}`);
  });
  
  // Wait for ngrok to start
  setTimeout(checkNgrokUrl, 3000);
}

/**
 * Check and update ngrok URL
 */
function checkNgrokUrl() {
  getNgrokUrl()
    .then((url) => {
      if (url && url !== currentUrl) {
        console.log(`\n🌐 Ngrok URL: ${url}`);
        currentUrl = url;
        
        if (updateEnvFile(url)) {
          console.log('\n📋 Next steps:');
          console.log(`1. Update LINE Developers Console LIFF Endpoint URL to:`);
          console.log(`   ${url}/liff/totp-setup`);
          console.log(`\n2. Restart your server to load new APP_URL`);
          
          // Try to get LIFF_ID from .env
          try {
            const envContent = readFileSync(ENV_FILE, 'utf8');
            const liffIdMatch = envContent.match(/^LIFF_ID=(.+)$/m);
            if (liffIdMatch) {
              const liffId = liffIdMatch[1];
              console.log(`\n3. Open in LINE app: https://liff.line.me/${liffId}`);
            }
          } catch (error) {
            // Ignore
          }
        }
      }
    })
    .catch((error) => {
      console.error('⚠️  Failed to get ngrok URL:', error.message);
      console.log('💡 Make sure ngrok is running on port 4040');
    });
}

/**
 * Monitor ngrok URL changes
 */
function monitorNgrok() {
  // Check every 5 seconds
  setInterval(checkNgrokUrl, 5000);
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n\n🛑 Stopping ngrok...');
  if (ngrokProcess) {
    ngrokProcess.kill();
  }
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n🛑 Stopping ngrok...');
  if (ngrokProcess) {
    ngrokProcess.kill();
  }
  process.exit(0);
});

// Start
console.log('🚀 Ngrok Auto-Update Script');
console.log('='.repeat(50));
startNgrok();
monitorNgrok();

