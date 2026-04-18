/**
 * LINE Channel Setup Checker
 * 
 * This script checks if your LINE channel is properly configured.
 */

import dotenv from 'dotenv';
import { existsSync } from 'fs';

dotenv.config();

console.log('\n🔍 LINE Channel Setup Checker\n');
console.log('='.repeat(60));

let allGood = true;

// Check .env file exists
console.log('\n📄 Environment File:');
console.log('-'.repeat(60));
if (existsSync('.env')) {
  console.log('✅ .env file exists');
} else {
  console.log('❌ .env file not found');
  console.log('   Create a .env file in the project root');
  allGood = false;
}

// Check required environment variables
console.log('\n🔑 Required Environment Variables:');
console.log('-'.repeat(60));

const requiredVars = {
  'LINE_CHANNEL_SECRET': {
    name: 'LINE Channel Secret',
    minLength: 20,
    description: 'From LINE Developers Console → Your Channel → Basic settings → Channel secret',
  },
  'LINE_CHANNEL_ACCESS_TOKEN': {
    name: 'LINE Channel Access Token',
    minLength: 50,
    description: 'From LINE Developers Console → Your Channel → Messaging API → Channel access token (long-lived)',
  },
};

for (const [key, config] of Object.entries(requiredVars)) {
  const value = process.env[key];
  
  if (!value) {
    console.log(`❌ ${key}: NOT SET`);
    console.log(`   ${config.description}`);
    allGood = false;
  } else {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      console.log(`❌ ${key}: SET BUT EMPTY (only whitespace)`);
      allGood = false;
    } else if (trimmed.length < config.minLength) {
      console.log(`⚠️  ${key}: SET but seems too short (${trimmed.length} chars, expected ${config.minLength}+)`);
      console.log(`   Value: ${trimmed.substring(0, 20)}...`);
    } else {
      console.log(`✅ ${key}: Set (${trimmed.length} chars)`);
      console.log(`   Preview: ${trimmed.substring(0, 20)}...`);
    }
    
    // Check for newlines (common mistake when copying)
    if (trimmed.includes('\n') || trimmed.includes('\r')) {
      console.log(`   ⚠️  WARNING: Contains line breaks! Remove any line breaks from the value.`);
    }
  }
}

// Check optional but recommended variables
console.log('\n📱 Optional Environment Variables:');
console.log('-'.repeat(60));

const optionalVars = {
  'LIFF_ID': {
    name: 'LIFF ID',
    description: 'For web views in LINE (e.g., 2008759653-S4nNh92r)',
    recommended: true,
  },
  'APP_URL': {
    name: 'APP URL',
    description: 'Your public URL (e.g., ngrok URL: https://xxxxx.ngrok-free.app)',
    recommended: true,
  },
  'FHIR_SERVER_URL': {
    name: 'FHIR Server URL',
    description: 'FHIR server endpoint (optional, for FHIR features)',
    recommended: false,
  },
  'FHIR_CLIENT_ID': {
    name: 'FHIR Client ID',
    description: 'FHIR client ID (optional, for FHIR features)',
    recommended: false,
  },
};

for (const [key, config] of Object.entries(optionalVars)) {
  const value = process.env[key];
  
  if (!value || value.trim().length === 0) {
    if (config.recommended) {
      console.log(`⚠️  ${key}: Not set (recommended)`);
      console.log(`   ${config.description}`);
    } else {
      console.log(`ℹ️  ${key}: Not set (optional)`);
    }
  } else {
    console.log(`✅ ${key}: Set`);
    if (key === 'APP_URL') {
      console.log(`   Value: ${value}`);
    } else {
      console.log(`   Value: ${value.substring(0, 30)}...`);
    }
  }
}

// Summary
console.log('\n📊 Summary:');
console.log('='.repeat(60));

if (allGood) {
  console.log('✅ All required environment variables are set!');
  console.log('\n📋 Next Steps:');
  console.log('   1. Start server: npm start');
  console.log('   2. Check server health: curl http://localhost:3000/health');
  console.log('   3. Check rich menu: node diagnose-rich-menu.js');
  console.log('   4. Deploy rich menu: node deploy-rich-menu-updated.js');
} else {
  console.log('❌ Some required environment variables are missing or invalid');
  console.log('\n📋 How to Fix:');
  console.log('   1. Go to LINE Developers Console: https://developers.line.biz/console/');
  console.log('   2. Select your channel (or create a new one)');
  console.log('   3. Get Channel Secret: Basic settings → Channel secret');
  console.log('   4. Get Channel Access Token: Messaging API → Channel access token (long-lived)');
  console.log('   5. Add to .env file:');
  console.log('      LINE_CHANNEL_SECRET=your_secret_here');
  console.log('      LINE_CHANNEL_ACCESS_TOKEN=your_token_here');
  console.log('   6. Make sure there are NO spaces around the = sign');
  console.log('   7. Make sure there are NO quotes around the values');
  console.log('   8. Run this script again to verify');
}

console.log('\n');



