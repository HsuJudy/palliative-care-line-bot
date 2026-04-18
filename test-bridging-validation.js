/**
 * Quick Validation Test for Bridging Features
 * Tests that all bridging functions are properly exported and can be imported
 * 
 * Run with: node test-bridging-validation.js
 */

import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const tests = [];
let passed = 0;
let failed = 0;

function test(name, fn) {
  tests.push({ name, fn });
}

async function runTests() {
  console.log('🧪 Testing Sprint 1-2 Bridging Features\n');
  console.log('='.repeat(50));

  for (const { name, fn } of tests) {
    try {
      await fn();
      console.log(`✅ ${name}`);
      passed++;
    } catch (error) {
      console.log(`❌ ${name}`);
      console.log(`   Error: ${error.message}`);
      failed++;
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log(`\nResults: ${passed} passed, ${failed} failed\n`);

  if (failed === 0) {
    console.log('🎉 All tests passed!');
    process.exit(0);
  } else {
    console.log('⚠️  Some tests failed');
    process.exit(1);
  }
}

// Test 1: File Storage Service - Cleanup functions
test('FileStorageService: cleanupExpiredTemporaryFiles exists', async () => {
  const { cleanupExpiredTemporaryFiles, cleanupTemporaryFile, decryptFileForSending } = await import('./src/services/fileStorageService.js');
  if (typeof cleanupExpiredTemporaryFiles !== 'function') throw new Error('cleanupExpiredTemporaryFiles is not a function');
  if (typeof cleanupTemporaryFile !== 'function') throw new Error('cleanupTemporaryFile is not a function');
  if (typeof decryptFileForSending !== 'function') throw new Error('decryptFileForSending is not a function');
});

// Test 2: Transcription Analysis Service - Queue function
test('TranscriptionAnalysisService: queueTranscriptionJob exists', async () => {
  const { queueTranscriptionJob } = await import('./src/services/transcriptionAnalysisService.js');
  if (typeof queueTranscriptionJob !== 'function') throw new Error('queueTranscriptionJob is not a function');
});

// Test 3: Legacy Recording Service - Imports queueTranscriptionJob
test('LegacyRecordingService: imports queueTranscriptionJob', async () => {
  // Just check it can be imported without errors
  await import('./src/services/legacyRecordingService.js');
});

// Test 4: Trigger Service - Imports decryption functions
test('TriggerService: imports decryption functions', async () => {
  // Just check it can be imported without errors
  await import('./src/services/triggerService.js');
});

// Test 5: Cron Service - Imports cleanup function
test('CronService: imports cleanupExpiredTemporaryFiles', async () => {
  const { startCronJob, stopCronJob } = await import('./src/services/cronService.js');
  if (typeof startCronJob !== 'function') throw new Error('startCronJob is not a function');
  if (typeof stopCronJob !== 'function') throw new Error('stopCronJob is not a function');
});

// Test 6: Flex Messages - Notification function
test('FlexMessages: createTranscriptionCompleteMessage exists', async () => {
  const { createTranscriptionCompleteMessage, createLegacyNotificationMessage } = await import('./src/utils/flexMessages.js');
  if (typeof createTranscriptionCompleteMessage !== 'function') throw new Error('createTranscriptionCompleteMessage is not a function');
  if (typeof createLegacyNotificationMessage !== 'function') throw new Error('createLegacyNotificationMessage is not a function');
});

// Test 7: File cleanup function can be called
test('FileStorageService: cleanupExpiredTemporaryFiles can be executed', async () => {
  const { cleanupExpiredTemporaryFiles } = await import('./src/services/fileStorageService.js');
  const count = await cleanupExpiredTemporaryFiles(1);
  if (typeof count !== 'number') throw new Error('cleanupExpiredTemporaryFiles should return a number');
});

// Test 8: Queue transcription job accepts correct parameters
test('TranscriptionAnalysisService: queueTranscriptionJob accepts parameters', async () => {
  const { queueTranscriptionJob } = await import('./src/services/transcriptionAnalysisService.js');
  const jobId = queueTranscriptionJob({
    recordingId: 'test_rec_123',
    userId: 'test_user_123',
    audioFileUrl: '/test/audio.mp3',
    language: 'zh-TW',
    options: {}
  });
  if (!jobId || typeof jobId !== 'string') throw new Error('queueTranscriptionJob should return a job ID string');
});

// Test 9: Notification message can be created
test('FlexMessages: createTranscriptionCompleteMessage creates valid message', async () => {
  const { createTranscriptionCompleteMessage } = await import('./src/utils/flexMessages.js');
  const message = createTranscriptionCompleteMessage('test_rec_123', {
    transcription: {
      formatted: '測試轉錄文字',
      raw: '測試轉錄文字',
      confidence: 0.95
    },
    emotionAnalysis: {
      overallEmotions: []
    }
  });
  if (!message || message.type !== 'flex') throw new Error('Message should be a flex message');
  if (!message.altText || message.altText !== '轉錄已完成') throw new Error('Message altText should be correct');
});

// Run all tests
runTests().catch(console.error);

