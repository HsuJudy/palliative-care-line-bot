#!/usr/bin/env node
/**
 * Webhook Health Check Diagnostic Script
 * Verifies all webhook prerequisites and configuration
 */

import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

console.log('🔍 Webhook Health Check Diagnostic\n');
console.log('='.repeat(60));
console.log('');

const checks = {
  environmentVariables: { status: 'pending', issues: [] },
  server: { status: 'pending', issues: [] },
  ngrok: { status: 'pending', issues: [] },
  endpoint: { status: 'pending', issues: [] },
  middleware: { status: 'pending', issues: [] },
};

let allPassed = true;

// Check 1: Environment Variables
console.log('1️⃣  Checking Environment Variables...');
const channelSecret = process.env.LINE_CHANNEL_SECRET;
if (!channelSecret) {
  checks.environmentVariables.status = 'error';
  checks.environmentVariables.issues.push('LINE_CHANNEL_SECRET is not set');
  allPassed = false;
  console.log('   ❌ LINE_CHANNEL_SECRET is not set');
} else {
  const trimmed = channelSecret.trim();
  if (trimmed.length === 0) {
    checks.environmentVariables.status = 'error';
    checks.environmentVariables.issues.push('LINE_CHANNEL_SECRET is empty (only whitespace)');
    allPassed = false;
    console.log('   ❌ LINE_CHANNEL_SECRET is empty');
  } else if (trimmed.length < 20) {
    checks.environmentVariables.status = 'warning';
    checks.environmentVariables.issues.push(`LINE_CHANNEL_SECRET seems too short (${trimmed.length} chars, typically 32+)`);
    console.log(`   ⚠️  LINE_CHANNEL_SECRET seems too short (${trimmed.length} chars)`);
  } else {
    checks.environmentVariables.status = 'ok';
    console.log(`   ✅ LINE_CHANNEL_SECRET is set (${trimmed.length} chars)`);
  }
  
  if (trimmed.includes('\n') || trimmed.includes('\r')) {
    checks.environmentVariables.status = 'error';
    checks.environmentVariables.issues.push('LINE_CHANNEL_SECRET contains newline characters');
    allPassed = false;
    console.log('   ❌ LINE_CHANNEL_SECRET contains newline characters');
  }
}

const appUrl = process.env.APP_URL;
if (!appUrl) {
  checks.environmentVariables.status = 'warning';
  checks.environmentVariables.issues.push('APP_URL is not set');
  console.log('   ⚠️  APP_URL is not set');
} else {
  console.log(`   ✅ APP_URL is set: ${appUrl}`);
}

console.log('');

// Check 2: Server Running
console.log('2️⃣  Checking Server Status...');
try {
  const http = await import('http');
  const serverCheck = await new Promise((resolve) => {
    const req = http.get('http://localhost:3000/health', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          checks.server.status = 'ok';
          console.log('   ✅ Server is running on port 3000');
          resolve(true);
        } else {
          checks.server.status = 'error';
          checks.server.issues.push(`Server returned status ${res.statusCode}`);
          allPassed = false;
          console.log(`   ❌ Server returned status ${res.statusCode}`);
          resolve(false);
        }
      });
    });
    
    req.on('error', () => {
      checks.server.status = 'error';
      checks.server.issues.push('Server is not running on port 3000');
      allPassed = false;
      console.log('   ❌ Server is not running on port 3000');
      resolve(false);
    });
    
    req.setTimeout(2000, () => {
      req.destroy();
      checks.server.status = 'error';
      checks.server.issues.push('Server health check timed out');
      allPassed = false;
      console.log('   ❌ Server health check timed out');
      resolve(false);
    });
  });
} catch (error) {
  checks.server.status = 'error';
  checks.server.issues.push(`Error checking server: ${error.message}`);
  allPassed = false;
  console.log(`   ❌ Error checking server: ${error.message}`);
}
console.log('');

// Check 3: ngrok Status
console.log('3️⃣  Checking ngrok Tunnel...');
try {
  const http = await import('http');
  const ngrokCheck = await new Promise((resolve) => {
    const req = http.get('http://localhost:4040/api/tunnels', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const tunnels = JSON.parse(data);
          const publicUrl = tunnels.tunnels?.[0]?.public_url;
          if (publicUrl) {
            checks.ngrok.status = 'ok';
            console.log(`   ✅ ngrok is running: ${publicUrl}`);
            
            if (appUrl && appUrl !== publicUrl) {
              checks.ngrok.status = 'warning';
              checks.ngrok.issues.push(`APP_URL (${appUrl}) does not match ngrok URL (${publicUrl})`);
              console.log(`   ⚠️  APP_URL doesn't match ngrok URL`);
              console.log(`      APP_URL: ${appUrl}`);
              console.log(`      ngrok:   ${publicUrl}`);
            }
          } else {
            checks.ngrok.status = 'warning';
            checks.ngrok.issues.push('ngrok is running but no tunnels found');
            console.log('   ⚠️  ngrok is running but no tunnels found');
          }
        } catch (e) {
          checks.ngrok.status = 'error';
          checks.ngrok.issues.push('Could not parse ngrok response');
          console.log('   ❌ Could not parse ngrok response');
        }
        resolve();
      });
    });
    
    req.on('error', () => {
      checks.ngrok.status = 'error';
      checks.ngrok.issues.push('ngrok is not running on port 4040');
      allPassed = false;
      console.log('   ❌ ngrok is not running on port 4040');
      resolve();
    });
    
    req.setTimeout(2000, () => {
      req.destroy();
      checks.ngrok.status = 'error';
      checks.ngrok.issues.push('ngrok check timed out');
      allPassed = false;
      console.log('   ❌ ngrok check timed out');
      resolve();
    });
  });
} catch (error) {
  checks.ngrok.status = 'error';
  checks.ngrok.issues.push(`Error checking ngrok: ${error.message}`);
  allPassed = false;
  console.log(`   ❌ Error checking ngrok: ${error.message}`);
}
console.log('');

// Check 4: Webhook Endpoint Accessibility
console.log('4️⃣  Checking Webhook Endpoint...');
if (!appUrl) {
  checks.endpoint.status = 'error';
  checks.endpoint.issues.push('Cannot check endpoint - APP_URL not set');
  allPassed = false;
  console.log('   ❌ Cannot check endpoint - APP_URL not set');
} else {
  try {
    const https = await import('https');
    const http = await import('http');
    const url = new URL(appUrl);
    const client = url.protocol === 'https:' ? https : http;
    
    const endpointCheck = await new Promise((resolve) => {
      const webhookUrl = `${appUrl}/webhook/health`;
      const req = client.get(webhookUrl, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const health = JSON.parse(data);
            if (health.status === 'ready') {
              checks.endpoint.status = 'ok';
              console.log(`   ✅ Webhook endpoint is accessible and healthy`);
              console.log(`      URL: ${webhookUrl}`);
            } else {
              checks.endpoint.status = 'warning';
              checks.endpoint.issues.push(...(health.issues || []));
              console.log(`   ⚠️  Webhook endpoint accessible but has issues:`);
              if (health.issues) {
                health.issues.forEach(issue => console.log(`      - ${issue}`));
              }
            }
          } catch (e) {
            checks.endpoint.status = 'error';
            checks.endpoint.issues.push('Could not parse health check response');
            allPassed = false;
            console.log('   ❌ Could not parse health check response');
          }
          resolve();
        });
      });
      
      req.on('error', (error) => {
        checks.endpoint.status = 'error';
        checks.endpoint.issues.push(`Cannot reach webhook endpoint: ${error.message}`);
        allPassed = false;
        console.log(`   ❌ Cannot reach webhook endpoint: ${error.message}`);
        resolve();
      });
      
      req.setTimeout(5000, () => {
        req.destroy();
        checks.endpoint.status = 'error';
        checks.endpoint.issues.push('Endpoint check timed out');
        allPassed = false;
        console.log('   ❌ Endpoint check timed out');
        resolve();
      });
    });
  } catch (error) {
    checks.endpoint.status = 'error';
    checks.endpoint.issues.push(`Error checking endpoint: ${error.message}`);
    allPassed = false;
    console.log(`   ❌ Error checking endpoint: ${error.message}`);
  }
}
console.log('');

// Check 5: Middleware Initialization
console.log('5️⃣  Checking Middleware Initialization...');
if (!channelSecret || channelSecret.trim().length === 0) {
  checks.middleware.status = 'error';
  checks.middleware.issues.push('Cannot test middleware - channel secret not set');
  allPassed = false;
  console.log('   ❌ Cannot test middleware - channel secret not set');
} else {
  try {
    const { middleware } = await import('@line/bot-sdk');
    const testConfig = {
      channelSecret: channelSecret.trim(),
      channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN || '',
    };
    middleware(testConfig);
    checks.middleware.status = 'ok';
    console.log('   ✅ Middleware can be initialized');
  } catch (error) {
    checks.middleware.status = 'error';
    checks.middleware.issues.push(`Middleware initialization failed: ${error.message}`);
    allPassed = false;
    console.log(`   ❌ Middleware initialization failed: ${error.message}`);
  }
}
console.log('');

// Summary
console.log('='.repeat(60));
console.log('📊 Summary\n');

const statusCounts = {
  ok: 0,
  warning: 0,
  error: 0,
};

Object.values(checks).forEach(check => {
  if (check.status === 'ok') statusCounts.ok++;
  else if (check.status === 'warning') statusCounts.warning++;
  else if (check.status === 'error') statusCounts.error++;
});

console.log(`✅ Passed: ${statusCounts.ok}`);
console.log(`⚠️  Warnings: ${statusCounts.warning}`);
console.log(`❌ Errors: ${statusCounts.error}`);
console.log('');

if (allPassed && statusCounts.error === 0) {
  console.log('🎉 All checks passed! Webhook should be ready.');
  console.log('');
  console.log('Next steps:');
  console.log('1. Verify webhook URL in LINE Developers Console:');
  if (appUrl) {
    console.log(`   ${appUrl}/webhook`);
  }
  console.log('2. Click "Verify" button in LINE Console');
  console.log('3. Enable "Use webhook" toggle');
  process.exit(0);
} else {
  console.log('⚠️  Some issues found. Please fix them before verifying webhook in LINE Console.\n');
  
  Object.entries(checks).forEach(([name, check]) => {
    if (check.status !== 'ok' && check.issues.length > 0) {
      console.log(`${name}:`);
      check.issues.forEach(issue => console.log(`  - ${issue}`));
      console.log('');
    }
  });
  
  process.exit(1);
}

