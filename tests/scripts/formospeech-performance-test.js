/**
 * FormoSpeech Performance Test Script
 * Tests FormoSpeech model loading time, memory usage, and transcription performance
 * 
 * Usage:
 *   node tests/scripts/formospeech-performance-test.js [--audio-file=path]
 */

import fs from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { transcribeWithFormoSpeech, isModelLoaded, getModelInfo } from '../../src/services/formospeechService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configuration
const TEST_AUDIO_FILE = process.env.TEST_AUDIO_FILE || join(__dirname, '..', '..', 'storage', 'test', 'test-audio.mp3');

/**
 * Get memory usage in MB
 * @returns {Object} Memory usage stats
 */
function getMemoryUsage() {
  const usage = process.memoryUsage();
  return {
    rss: Math.round(usage.rss / 1024 / 1024), // Resident Set Size
    heapTotal: Math.round(usage.heapTotal / 1024 / 1024),
    heapUsed: Math.round(usage.heapUsed / 1024 / 1024),
    external: Math.round(usage.external / 1024 / 1024),
  };
}

/**
 * Test model loading performance
 * @returns {Promise<Object>} Loading performance results
 */
async function testModelLoading() {
  console.log('🔄 測試模型載入效能...\n');
  
  // Clear any existing model instance (for testing)
  // Note: This might not work if model is cached, but we can still measure
  const initialMemory = getMemoryUsage();
  const startTime = Date.now();
  
  try {
    // Load model (first time)
    const modelInfo = getModelInfo();
    console.log(`模型 ID: ${modelInfo.modelId}`);
    console.log(`快取目錄: ${modelInfo.cacheDir}`);
    console.log(`已載入: ${modelInfo.isLoaded ? '是' : '否'}`);
    
    if (!modelInfo.isLoaded) {
      console.log('正在載入模型（首次載入可能較慢）...');
    }
    
    // Test transcription to trigger model loading if not loaded
    const testAudioPath = TEST_AUDIO_FILE;
    if (!fs.existsSync(testAudioPath)) {
      console.warn(`⚠️  測試音訊檔案不存在: ${testAudioPath}`);
      console.log('使用模擬測試...');
      
      // Create a small test file
      const tempDir = join(__dirname, '..', '..', 'storage', 'temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      const tempFile = join(tempDir, `perf_test_${Date.now()}.mp3`);
      fs.writeFileSync(tempFile, Buffer.from('fake audio data'));
      
      try {
        await transcribeWithFormoSpeech(tempFile, { language: 'nan' });
      } catch (error) {
        console.warn(`⚠️  轉錄測試失敗（預期，因為是假檔案）: ${error.message}`);
      } finally {
        if (fs.existsSync(tempFile)) {
          fs.unlinkSync(tempFile);
        }
      }
    } else {
      await transcribeWithFormoSpeech(testAudioPath, { language: 'nan' });
    }
    
    const loadTime = Date.now() - startTime;
    const afterMemory = getMemoryUsage();
    
    const memoryIncrease = {
      rss: afterMemory.rss - initialMemory.rss,
      heapTotal: afterMemory.heapTotal - initialMemory.heapTotal,
      heapUsed: afterMemory.heapUsed - initialMemory.heapUsed,
      external: afterMemory.external - initialMemory.external,
    };
    
    return {
      loadTimeSeconds: Math.round(loadTime / 1000),
      initialMemory,
      afterMemory,
      memoryIncrease,
    };
  } catch (error) {
    console.error(`❌ 模型載入測試失敗: ${error.message}`);
    throw error;
  }
}

/**
 * Test transcription performance
 * @param {string} audioFile - Path to audio file
 * @param {string} language - Language code
 * @returns {Promise<Object>} Transcription performance results
 */
async function testTranscriptionPerformance(audioFile, language = 'nan') {
  console.log(`\n🎤 測試語音辨識效能 (語言: ${language})...\n`);
  
  if (!fs.existsSync(audioFile)) {
    console.error(`❌ 音訊檔案不存在: ${audioFile}`);
    return null;
  }
  
  // Get file size
  const stats = fs.statSync(audioFile);
  const fileSizeMB = Math.round(stats.size / 1024 / 1024 * 100) / 100;
  
  console.log(`音訊檔案: ${audioFile}`);
  console.log(`檔案大小: ${fileSizeMB} MB`);
  console.log(`語言: ${language}`);
  
  const beforeMemory = getMemoryUsage();
  const startTime = Date.now();
  
  try {
    const result = await transcribeWithFormoSpeech(audioFile, {
      language,
      returnTimestamps: true,
    });
    
    const processingTime = Date.now() - startTime;
    const afterMemory = getMemoryUsage();
    
    const memoryUsed = {
      rss: afterMemory.rss - beforeMemory.rss,
      heapUsed: afterMemory.heapUsed - beforeMemory.heapUsed,
    };
    
    return {
      success: true,
      processingTimeSeconds: Math.round(processingTime / 1000),
      transcriptionLength: result.raw?.length || 0,
      durationSeconds: result.durationSeconds || 0,
      confidence: result.confidence || 0,
      memoryUsed,
      result,
    };
  } catch (error) {
    console.error(`❌ 轉錄測試失敗: ${error.message}`);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Run multiple transcription tests
 * @param {string} audioFile - Path to audio file
 * @param {number} iterations - Number of iterations
 * @returns {Promise<Object>} Performance statistics
 */
async function testMultipleTranscriptions(audioFile, iterations = 3) {
  console.log(`\n🔄 執行多次轉錄測試 (${iterations} 次)...\n`);
  
  const results = [];
  
  for (let i = 0; i < iterations; i++) {
    console.log(`[${i + 1}/${iterations}] 執行轉錄測試...`);
    const result = await testTranscriptionPerformance(audioFile, 'nan');
    if (result && result.success) {
      results.push(result);
      console.log(`  ✅ 完成 (${result.processingTimeSeconds}s)`);
    } else {
      console.log(`  ❌ 失敗`);
    }
  }
  
  if (results.length === 0) {
    return null;
  }
  
  // Calculate statistics
  const processingTimes = results.map(r => r.processingTimeSeconds);
  const avgTime = Math.round(processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length);
  const minTime = Math.min(...processingTimes);
  const maxTime = Math.max(...processingTimes);
  
  return {
    iterations: results.length,
    averageTime: avgTime,
    minTime,
    maxTime,
    results,
  };
}

/**
 * Main function
 */
async function main() {
  console.log('🚀 FormoSpeech 效能測試\n');
  console.log('='.repeat(60));
  
  const args = process.argv.slice(2);
  let audioFile = TEST_AUDIO_FILE;
  
  // Parse arguments
  for (const arg of args) {
    if (arg.startsWith('--audio-file=')) {
      audioFile = arg.split('=')[1];
    }
  }
  
  try {
    // Test 1: Model loading
    const loadingResult = await testModelLoading();
    
    console.log('\n' + '='.repeat(60));
    console.log('📊 模型載入效能結果');
    console.log('='.repeat(60));
    console.log(`載入時間: ${loadingResult.loadTimeSeconds} 秒`);
    console.log(`記憶體使用:`);
    console.log(`  RSS: ${loadingResult.afterMemory.rss} MB (+${loadingResult.memoryIncrease.rss} MB)`);
    console.log(`  Heap Total: ${loadingResult.afterMemory.heapTotal} MB (+${loadingResult.memoryIncrease.heapTotal} MB)`);
    console.log(`  Heap Used: ${loadingResult.afterMemory.heapUsed} MB (+${loadingResult.memoryIncrease.heapUsed} MB)`);
    console.log(`  External: ${loadingResult.afterMemory.external} MB (+${loadingResult.memoryIncrease.external} MB)`);
    
    // Test 2: Single transcription
    if (fs.existsSync(audioFile)) {
      const transcriptionResult = await testTranscriptionPerformance(audioFile, 'nan');
      
      if (transcriptionResult && transcriptionResult.success) {
        console.log('\n' + '='.repeat(60));
        console.log('📊 單次轉錄效能結果');
        console.log('='.repeat(60));
        console.log(`處理時間: ${transcriptionResult.processingTimeSeconds} 秒`);
        console.log(`轉錄長度: ${transcriptionResult.transcriptionLength} 字元`);
        console.log(`音訊長度: ${transcriptionResult.durationSeconds} 秒`);
        console.log(`準確度: ${Math.round(transcriptionResult.confidence * 100)}%`);
        console.log(`記憶體使用: +${transcriptionResult.memoryUsed.rss} MB RSS`);
        
        // Test 3: Multiple transcriptions (cached model)
        const multipleResult = await testMultipleTranscriptions(audioFile, 3);
        
        if (multipleResult) {
          console.log('\n' + '='.repeat(60));
          console.log('📊 多次轉錄效能結果（模型已快取）');
          console.log('='.repeat(60));
          console.log(`執行次數: ${multipleResult.iterations}`);
          console.log(`平均處理時間: ${multipleResult.averageTime} 秒`);
          console.log(`最短處理時間: ${multipleResult.minTime} 秒`);
          console.log(`最長處理時間: ${multipleResult.maxTime} 秒`);
        }
      }
    } else {
      console.warn(`\n⚠️  測試音訊檔案不存在: ${audioFile}`);
      console.log('跳過轉錄效能測試');
    }
    
    // Final summary
    console.log('\n' + '='.repeat(60));
    console.log('✅ 效能測試完成');
    console.log('='.repeat(60));
    
    // Performance recommendations
    console.log('\n💡 效能建議:');
    if (loadingResult.loadTimeSeconds > 30) {
      console.log('  ⚠️  模型載入時間較長，建議使用 GPU 加速或模型量化');
    }
    if (loadingResult.afterMemory.rss > 4000) {
      console.log('  ⚠️  記憶體使用較高，建議檢查系統資源');
    }
    
  } catch (error) {
    console.error('\n❌ 效能測試失敗:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(error => {
    console.error('❌ 測試執行失敗:', error);
    process.exit(1);
  });
}

export { testModelLoading, testTranscriptionPerformance, testMultipleTranscriptions };



