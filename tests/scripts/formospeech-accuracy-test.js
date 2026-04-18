/**
 * FormoSpeech Accuracy Test Script
 * Tests FormoSpeech transcription accuracy for Taiwanese and Hakka
 * 
 * Usage:
 *   node tests/scripts/formospeech-accuracy-test.js [--samples-dir=path] [--language=nan|hak]
 * 
 * Requirements:
 *   - Audio samples in storage/test-samples/taiwanese/ or storage/test-samples/hakka/
 *   - Each sample should have a corresponding .txt file with expected transcription
 *   - Example: sample1.mp3 and sample1.txt
 */

import fs from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { transcribeWithFormoSpeech } from '../../src/services/formospeechService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configuration
const SAMPLES_DIR = process.env.SAMPLES_DIR || join(__dirname, '..', '..', 'storage', 'test-samples');
const TARGET_ACCURACY = 0.85; // 85%
const MIN_SAMPLES = 10; // Minimum number of samples to test

/**
 * Calculate similarity between two strings (simple word-based)
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} Similarity score (0-1)
 */
function calculateSimilarity(str1, str2) {
  // Normalize strings (remove punctuation, lowercase)
  const normalize = (s) => s.replace(/[，。、！？；：]/g, '').toLowerCase().trim();
  const norm1 = normalize(str1);
  const norm2 = normalize(str2);
  
  if (norm1 === norm2) return 1.0;
  
  // Simple word-based similarity
  const words1 = norm1.split(/\s+/).filter(w => w.length > 0);
  const words2 = norm2.split(/\s+/).filter(w => w.length > 0);
  
  if (words1.length === 0 || words2.length === 0) return 0;
  
  // Count matching words
  const set1 = new Set(words1);
  const set2 = new Set(words2);
  let matches = 0;
  
  for (const word of set1) {
    if (set2.has(word)) matches++;
  }
  
  // Calculate Jaccard similarity
  const union = new Set([...words1, ...words2]);
  return matches / union.size;
}

/**
 * Load test samples from directory
 * @param {string} samplesDir - Directory containing test samples
 * @param {string} language - Language code (nan or hak)
 * @returns {Array} Array of {audioPath, expectedText}
 */
function loadTestSamples(samplesDir, language) {
  const languageDir = join(samplesDir, language === 'nan' ? 'taiwanese' : 'hakka');
  
  if (!fs.existsSync(languageDir)) {
    console.warn(`⚠️  測試樣本目錄不存在: ${languageDir}`);
    console.log(`請建立目錄並添加測試樣本：`);
    console.log(`  - ${languageDir}/sample1.mp3 (音訊檔案)`);
    console.log(`  - ${languageDir}/sample1.txt (預期轉錄文字)`);
    return [];
  }
  
  const files = fs.readdirSync(languageDir);
  const audioFiles = files.filter(f => /\.(mp3|wav|webm|ogg)$/i.test(f));
  const samples = [];
  
  for (const audioFile of audioFiles) {
    const baseName = audioFile.replace(/\.(mp3|wav|webm|ogg)$/i, '');
    const txtFile = join(languageDir, `${baseName}.txt`);
    
    if (fs.existsSync(txtFile)) {
      const expectedText = fs.readFileSync(txtFile, 'utf-8').trim();
      samples.push({
        audioPath: join(languageDir, audioFile),
        expectedText,
        fileName: audioFile,
      });
    } else {
      console.warn(`⚠️  找不到對應的文字檔案: ${txtFile}`);
    }
  }
  
  return samples;
}

/**
 * Test FormoSpeech accuracy
 * @param {string} language - Language code (nan or hak)
 * @returns {Promise<Object>} Test results
 */
async function testAccuracy(language) {
  console.log(`\n🧪 開始測試 FormoSpeech ${language === 'nan' ? '台語' : '客語'} 辨識準確率\n`);
  
  const samples = loadTestSamples(SAMPLES_DIR, language);
  
  if (samples.length === 0) {
    console.error(`\n❌ 找不到測試樣本`);
    console.log(`\n請在以下目錄準備測試樣本：`);
    console.log(`  ${SAMPLES_DIR}/${language === 'nan' ? 'taiwanese' : 'hakka'}/`);
    console.log(`\n測試樣本格式：`);
    console.log(`  - sample1.mp3 (音訊檔案)`);
    console.log(`  - sample1.txt (預期轉錄文字，繁體中文)`);
    console.log(`\n建議至少準備 ${MIN_SAMPLES} 個測試樣本。`);
    console.log(`\n詳細說明請參考：storage/test-samples/README.md\n`);
    return {
      language,
      totalSamples: 0,
      averageAccuracy: 0,
      passed: false,
      results: [],
      error: '找不到測試樣本',
    };
  }
  
  if (samples.length < MIN_SAMPLES) {
    console.warn(`⚠️  測試樣本數量不足（${samples.length}/${MIN_SAMPLES}），建議至少 ${MIN_SAMPLES} 個樣本`);
  }
  
  console.log(`📊 找到 ${samples.length} 個測試樣本\n`);
  
  const results = [];
  let totalAccuracy = 0;
  
  for (let i = 0; i < samples.length; i++) {
    const sample = samples[i];
    console.log(`[${i + 1}/${samples.length}] 測試: ${sample.fileName}`);
    
    try {
      const startTime = Date.now();
      
      // Transcribe audio
      const result = await transcribeWithFormoSpeech(sample.audioPath, {
        language,
        returnTimestamps: false,
      });
      
      const processingTime = Date.now() - startTime;
      const transcribedText = result.raw || result.formatted || '';
      
      // Calculate accuracy
      const accuracy = calculateSimilarity(sample.expectedText, transcribedText);
      totalAccuracy += accuracy;
      
      const testResult = {
        fileName: sample.fileName,
        expected: sample.expectedText,
        transcribed: transcribedText,
        accuracy: Math.round(accuracy * 100),
        processingTime: Math.round(processingTime / 1000),
        passed: accuracy >= TARGET_ACCURACY,
      };
      
      results.push(testResult);
      
      // Display result
      const status = testResult.passed ? '✅' : '❌';
      console.log(`  ${status} 準確率: ${testResult.accuracy}% (處理時間: ${testResult.processingTime}s)`);
      if (!testResult.passed) {
        console.log(`  預期: ${sample.expectedText}`);
        console.log(`  實際: ${transcribedText}`);
      }
      
    } catch (error) {
      console.error(`  ❌ 測試失敗: ${error.message}`);
      results.push({
        fileName: sample.fileName,
        error: error.message,
        passed: false,
      });
    }
    
    console.log('');
  }
  
  const averageAccuracy = samples.length > 0 ? totalAccuracy / samples.length : 0;
  const passed = averageAccuracy >= TARGET_ACCURACY;
  
  // Summary
  console.log('='.repeat(60));
  console.log(`📊 測試摘要 (${language === 'nan' ? '台語' : '客語'})`);
  console.log('='.repeat(60));
  console.log(`總樣本數: ${samples.length}`);
  console.log(`平均準確率: ${Math.round(averageAccuracy * 100)}%`);
  console.log(`目標準確率: ${Math.round(TARGET_ACCURACY * 100)}%`);
  console.log(`測試結果: ${passed ? '✅ 通過' : '❌ 未達標'}`);
  console.log('='.repeat(60));
  
  // Detailed results
  console.log('\n📋 詳細結果:');
  results.forEach((result, index) => {
    if (result.error) {
      console.log(`  ${index + 1}. ${result.fileName}: ❌ 錯誤 - ${result.error}`);
    } else {
      const status = result.passed ? '✅' : '❌';
      console.log(`  ${index + 1}. ${result.fileName}: ${status} ${result.accuracy}%`);
    }
  });
  
  return {
    language,
    totalSamples: samples.length,
    averageAccuracy: Math.round(averageAccuracy * 100),
    passed,
    results,
  };
}

/**
 * Main function
 */
async function main() {
  const args = process.argv.slice(2);
  let language = null;
  let samplesDir = SAMPLES_DIR;
  
  // Parse arguments
  for (const arg of args) {
    if (arg.startsWith('--language=')) {
      language = arg.split('=')[1];
    } else if (arg.startsWith('--samples-dir=')) {
      samplesDir = arg.split('=')[1];
    }
  }
  
  // Test results
  const testResults = [];
  
  if (language) {
    // Test specific language
    if (language !== 'nan' && language !== 'hak') {
      console.error('❌ 不支援的語言，請使用 nan (台語) 或 hak (客語)');
      process.exit(1);
    }
    const result = await testAccuracy(language);
    testResults.push(result);
  } else {
    // Test both languages
    console.log('🧪 測試 FormoSpeech 辨識準確率（台語與客語）\n');
    const taiwaneseResult = await testAccuracy('nan');
    const hakkaResult = await testAccuracy('hak');
    testResults.push(taiwaneseResult, hakkaResult);
  }
  
  // Final summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 最終測試摘要');
  console.log('='.repeat(60));
  
  for (const result of testResults) {
    const langName = result.language === 'nan' ? '台語' : '客語';
    if (result.error) {
      console.log(`${langName}: ⚠️  無法測試 - ${result.error}`);
    } else if (result.totalSamples === 0) {
      console.log(`${langName}: ⚠️  無測試樣本`);
    } else {
      const status = result.passed ? '✅ 通過' : '❌ 未達標';
      console.log(`${langName}: ${result.averageAccuracy}% (${result.totalSamples} 樣本) - ${status}`);
    }
  }
  
  const hasResults = testResults.some(r => r.totalSamples > 0 && !r.error);
  const allPassed = hasResults && testResults.filter(r => r.totalSamples > 0).every(r => r.passed);
  
  console.log('='.repeat(60));
  if (!hasResults) {
    console.log(`整體結果: ⚠️  無測試樣本，無法執行測試`);
    console.log(`請準備測試樣本後重新執行。`);
  } else {
    console.log(`整體結果: ${allPassed ? '✅ 所有測試通過' : '❌ 部分測試未達標'}`);
  }
  console.log('='.repeat(60));
  
  // Exit with appropriate code (0 if no samples, 1 if failed, 0 if passed)
  if (!hasResults) {
    process.exit(0); // No samples is not a failure, just a warning
  } else {
    process.exit(allPassed ? 0 : 1);
  }
}

// Run if executed directly
const isMainModule = import.meta.url === `file://${process.argv[1]}` || 
                     import.meta.url.endsWith(process.argv[1].replace(process.cwd(), ''));

if (isMainModule || process.argv[1]?.includes('formospeech-accuracy-test.js')) {
  main().catch(error => {
    console.error('❌ 測試執行失敗:', error);
    process.exit(1);
  });
}

export { testAccuracy, calculateSimilarity, loadTestSamples };

