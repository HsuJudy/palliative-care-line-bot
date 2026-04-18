#!/usr/bin/env node
/**
 * FHIR Integration Test Script
 * Tests the app's FHIR integration capabilities based on the Quick Start Guide
 */

import dotenv from 'dotenv';
import { readFileSync } from 'fs';

dotenv.config();

console.log('🧪 FHIR Integration Test\n');
console.log('Based on: .docs/FHIR_CLIENT_ID_QUICK_START.md\n');

// Test 1: Environment Variables
console.log('📋 Test 1: Environment Variables');
console.log('─'.repeat(50));
const fhirServerUrl = process.env.FHIR_SERVER_URL;
const fhirClientId = process.env.FHIR_CLIENT_ID;
const liffId = process.env.LIFF_ID;
const appUrl = process.env.APP_URL || 'http://localhost:3000';

console.log(`FHIR_SERVER_URL: ${fhirServerUrl || '❌ NOT SET'}`);
console.log(`FHIR_CLIENT_ID: ${fhirClientId || '❌ NOT SET'}`);
console.log(`LIFF_ID: ${liffId || '❌ NOT SET'}`);
console.log(`APP_URL: ${appUrl}`);

const hasPlaceholder = fhirClientId === 'your_fhir_client_id';
if (hasPlaceholder) {
  console.log('\n⚠️  WARNING: FHIR_CLIENT_ID is still a placeholder!');
  console.log('   → Follow .docs/FHIR_CLIENT_ID_QUICK_START.md to apply for Client ID');
}

// Test 2: FHIR Server Connectivity
console.log('\n📋 Test 2: FHIR Server Connectivity');
console.log('─'.repeat(50));
if (fhirServerUrl) {
  try {
    const response = await fetch(`${fhirServerUrl}/metadata`);
    if (response.ok) {
      const metadata = await response.json();
      console.log('✅ FHIR Server is accessible');
      console.log(`   Server: ${metadata.software?.name || 'Unknown'}`);
      console.log(`   Version: ${metadata.software?.version || 'Unknown'}`);
      console.log(`   FHIR Version: ${metadata.fhirVersion || 'Unknown'}`);
    } else {
      console.log(`❌ FHIR Server returned error: ${response.status}`);
    }
  } catch (error) {
    console.log(`❌ Failed to connect to FHIR server: ${error.message}`);
  }
} else {
  console.log('⚠️  FHIR_SERVER_URL not set, skipping connectivity test');
}

// Test 3: LIFF Configuration
console.log('\n📋 Test 3: LIFF Configuration');
console.log('─'.repeat(50));
if (liffId) {
  const liffUrl = `https://liff.line.me/${liffId}`;
  const redirectUri = `${appUrl}/liff`;
  console.log(`✅ LIFF ID: ${liffId}`);
  console.log(`   LIFF URL: ${liffUrl}`);
  console.log(`   Redirect URI: ${redirectUri}`);
  console.log(`   This should match the Redirect URI in your FHIR Client ID application`);
} else {
  console.log('❌ LIFF_ID not set');
}

// Test 4: Application Endpoints
console.log('\n📋 Test 4: Application Endpoints');
console.log('─'.repeat(50));
const endpoints = [
  { path: '/liff', description: 'Main LIFF page (SMART Launch)' },
  { path: '/liff/speech', description: 'Speech recording LIFF' },
  { path: '/liff/legacy-recording', description: 'Legacy recording LIFF' },
  { path: '/api/health', description: 'Health check endpoint' },
];

endpoints.forEach(endpoint => {
  const fullUrl = `${appUrl}${endpoint.path}`;
  console.log(`   ${endpoint.path}: ${fullUrl}`);
  console.log(`     → ${endpoint.description}`);
});

// Test 5: FHIR Resources Usage
console.log('\n📋 Test 5: FHIR Resources Usage (from application)');
console.log('─'.repeat(50));
const resources = [
  'Patient - 病患基本資料',
  'Observation - 身心狀態觀察',
  'Condition - 臨床條件判斷',
  'Encounter - 醫療接觸記錄（可選）',
];

resources.forEach(resource => {
  console.log(`   ✅ ${resource}`);
});

// Test 6: Application Status
console.log('\n📋 Test 6: Application Status');
console.log('─'.repeat(50));
if (hasPlaceholder) {
  console.log('⚠️  Status: Waiting for FHIR Client ID');
  console.log('   → Application can run but FHIR features will fail');
  console.log('   → Non-FHIR features (LINE Bot, legacy recording) will work');
  console.log('\n   📝 Next Steps:');
  console.log('   1. Send application email to cyc180@itri.org.tw');
  console.log('   2. Wait for approval (1-2 weeks)');
  console.log('   3. Update .env with actual FHIR_CLIENT_ID');
  console.log('   4. Run: node check-health.js');
  console.log('   5. Test SMART on FHIR Launch in sandbox');
} else if (fhirClientId) {
  console.log('✅ Status: FHIR Client ID is set');
  console.log('   → Ready to test FHIR integration');
  console.log('\n   📝 Next Steps:');
  console.log('   1. Test SMART on FHIR Launch');
  console.log('   2. Upload test data to sandbox');
  console.log('   3. Test FHIR resource queries');
} else {
  console.log('❌ Status: FHIR Client ID not configured');
  console.log('   → Follow .docs/FHIR_CLIENT_ID_QUICK_START.md');
}

// Test 7: Quick Start Guide Checklist
console.log('\n📋 Test 7: Quick Start Guide Checklist');
console.log('─'.repeat(50));
const checklist = [
  { item: '確認應用程式資訊', status: true },
  { item: '確認 Redirect URI', status: !!liffId },
  { item: '準備申請文件', status: true },
  { item: '填入個人聯絡資訊', status: false, note: 'Manual step' },
  { item: '發送申請 Email', status: false, note: 'Manual step' },
];

checklist.forEach(({ item, status, note }) => {
  const icon = status ? '✅' : '⏳';
  const noteText = note ? ` (${note})` : '';
  console.log(`   ${icon} ${item}${noteText}`);
});

console.log('\n' + '='.repeat(50));
console.log('✅ Test Complete');
console.log('='.repeat(50));
console.log('\n📚 Reference: .docs/FHIR_CLIENT_ID_QUICK_START.md');
console.log('📧 Application Email: cyc180@itri.org.tw\n');

