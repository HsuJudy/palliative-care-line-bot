/**
 * Manual Testing Script for Sprint 1-2 Bridging Features
 * 
 * This script helps you manually test the bridging features:
 * 1. Auto-trigger transcription after upload
 * 2. Transcription notification
 * 3. Temporary file cleanup
 * 4. Decryption before sending
 * 
 * Usage:
 *   1. Start the server: npm start
 *   2. Run this script: node test-bridging-features.js
 *   3. Follow the prompts to test each feature
 */

import readline from 'readline';
import fs from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const BASE_URL = process.env.API_URL || 'http://localhost:3000';
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function testTranscriptionNotification() {
  console.log('\n📝 Testing Transcription Notification');
  console.log('=====================================');
  
  const recordingId = await question('Enter a recording ID to test notification: ');
  const userId = await question('Enter LINE User ID to receive notification: ');
  
  if (!recordingId || !userId) {
    console.log('❌ Recording ID and User ID are required');
    return;
  }

  try {
    // Simulate transcription completion
    const response = await fetch(`${BASE_URL}/api/legacy/${recordingId}/transcription`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recordingId: recordingId,
        userId: userId,
        language: 'zh-TW',
        options: {
          enableEmotionAnalysis: true,
          enableKeyMoments: true,
          formatOutput: true
        }
      })
    });

    if (response.ok) {
      console.log('✅ Transcription job queued successfully');
      console.log('   Check LINE app for notification (may take a few minutes)');
    } else {
      const error = await response.json();
      console.log('❌ Error:', error.message || 'Unknown error');
    }
  } catch (error) {
    console.log('❌ Connection error:', error.message);
    console.log('   Make sure the server is running on', BASE_URL);
  }
}

async function testFileCleanup() {
  console.log('\n🧹 Testing Temporary File Cleanup');
  console.log('===================================');
  
  const tempDir = join(__dirname, 'storage', 'temp', 'sending');
  
  if (!fs.existsSync(tempDir)) {
    console.log('ℹ️  Temp directory does not exist yet (will be created on first use)');
    return;
  }

  const files = fs.readdirSync(tempDir);
  console.log(`Found ${files.length} temporary file(s) in ${tempDir}`);
  
  if (files.length > 0) {
    console.log('\nFiles:');
    files.forEach((file, index) => {
      const filePath = join(tempDir, file);
      const stats = fs.statSync(filePath);
      const ageMinutes = Math.floor((Date.now() - stats.mtimeMs) / 1000 / 60);
      console.log(`  ${index + 1}. ${file} (age: ${ageMinutes} minutes)`);
    });

    const cleanup = await question('\nRun cleanup? (y/n): ');
    if (cleanup.toLowerCase() === 'y') {
      try {
        const { cleanupExpiredTemporaryFiles } = await import('./src/services/fileStorageService.js');
        const cleaned = await cleanupExpiredTemporaryFiles(1); // Clean files older than 1 hour
        console.log(`✅ Cleaned up ${cleaned} file(s)`);
      } catch (error) {
        console.log('❌ Cleanup error:', error.message);
      }
    }
  } else {
    console.log('✅ No temporary files found (cleanup working correctly)');
  }
}

async function testTriggerDecryption() {
  console.log('\n🔓 Testing Trigger Decryption');
  console.log('==============================');
  
  const recordingId = await question('Enter recording ID to test decryption: ');
  const userId = await question('Enter your LINE User ID: ');
  
  if (!recordingId || !userId) {
    console.log('❌ Recording ID and User ID are required');
    return;
  }

  try {
    // Test creating a trigger (which will decrypt on send)
    const triggerDate = new Date(Date.now() + 60000).toISOString(); // 1 minute from now
    
    const response = await fetch(`${BASE_URL}/api/legacy/${recordingId}/trigger`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-user-id': userId
      },
      body: JSON.stringify({
        triggerDate: triggerDate,
        recipients: [{ userId: userId, role: 'family' }],
        enableReminders: false
      })
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Trigger created successfully');
      console.log(`   Trigger ID: ${data.triggerId}`);
      console.log(`   Will send in 1 minute`);
      console.log('   The file will be decrypted automatically when trigger fires');
    } else {
      const error = await response.json();
      console.log('❌ Error:', error.message || 'Unknown error');
    }
  } catch (error) {
    console.log('❌ Connection error:', error.message);
  }
}

async function testAutoTranscription() {
  console.log('\n🎙️  Testing Auto-Transcription Trigger');
  console.log('======================================');
  
  console.log('This test requires uploading an audio file.');
  console.log('You can use the LIFF interface or API directly.');
  
  const useAPI = await question('Test via API? (y/n): ');
  
  if (useAPI.toLowerCase() !== 'y') {
    console.log('ℹ️  Use the LIFF interface at: http://localhost:3000/liff/legacy-recording');
    console.log('   Upload an audio file and check logs for transcription job queuing');
    return;
  }

  const userId = await question('Enter LINE User ID: ');
  const audioPath = await question('Enter path to test audio file (or press Enter to skip): ');
  
  if (!audioPath || !fs.existsSync(audioPath)) {
    console.log('❌ Audio file not found');
    return;
  }

  try {
    const FormData = (await import('form-data')).default;
    const form = new FormData();
    form.append('file', fs.createReadStream(audioPath));
    form.append('userId', userId);
    form.append('theme', 'gratitude');
    form.append('recordingMode', 'audio');
    form.append('enableDenoising', 'true');
    form.append('enableEnhancement', 'true');

    const response = await fetch(`${BASE_URL}/api/legacy/upload`, {
      method: 'POST',
      body: form
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Upload successful');
      console.log(`   Recording ID: ${data.recordingId}`);
      console.log('   Transcription should be queued automatically');
      console.log('   Check server logs for transcription job status');
    } else {
      const error = await response.json();
      console.log('❌ Error:', error.message || 'Unknown error');
    }
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

async function checkCronJobs() {
  console.log('\n⏰ Checking Cron Jobs');
  console.log('====================');
  
  console.log('Cron jobs should be running if server is started.');
  console.log('Check server logs for:');
  console.log('  - "✅ Cron jobs started"');
  console.log('  - "⏰ Checking for pending triggers..." (every minute)');
  console.log('  - "📅 Checking for pending reminders..." (every hour)');
  console.log('  - "🧹 Cleaning up expired temporary files..." (every 6 hours)');
  
  const checkLogs = await question('\nCheck server logs now? (y/n): ');
  if (checkLogs.toLowerCase() === 'y') {
    console.log('\nLook for these log messages in your server console:');
    console.log('  - Trigger processing logs');
    console.log('  - Reminder processing logs');
    console.log('  - Cleanup logs');
  }
}

async function main() {
  console.log('🧪 Sprint 1-2 Bridging Features Test Suite');
  console.log('==========================================\n');

  while (true) {
    console.log('\nSelect a test to run:');
    console.log('1. Test Auto-Transcription Trigger');
    console.log('2. Test Transcription Notification');
    console.log('3. Test Temporary File Cleanup');
    console.log('4. Test Trigger Decryption');
    console.log('5. Check Cron Jobs Status');
    console.log('6. Run All Tests');
    console.log('0. Exit');

    const choice = await question('\nEnter choice (0-6): ');

    switch (choice) {
      case '1':
        await testAutoTranscription();
        break;
      case '2':
        await testTranscriptionNotification();
        break;
      case '3':
        await testFileCleanup();
        break;
      case '4':
        await testTriggerDecryption();
        break;
      case '5':
        await checkCronJobs();
        break;
      case '6':
        await testAutoTranscription();
        await testTranscriptionNotification();
        await testFileCleanup();
        await testTriggerDecryption();
        await checkCronJobs();
        break;
      case '0':
        console.log('\n👋 Goodbye!');
        rl.close();
        process.exit(0);
        break;
      default:
        console.log('❌ Invalid choice');
    }
  }
}

// Handle Ctrl+C
process.on('SIGINT', () => {
  console.log('\n\n👋 Goodbye!');
  rl.close();
  process.exit(0);
});

main().catch(console.error);

