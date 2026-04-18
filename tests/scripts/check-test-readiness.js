/**
 * Test Readiness Check Script
 * Checks if the environment is ready for Sprint 5 UI integration tests
 */

import fs from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SAMPLES_DIR = join(__dirname, '..', '..', 'storage', 'test-samples');

console.log('🔍 檢查測試環境準備狀態...\n');
console.log('='.repeat(60));

// Check Node.js version
const nodeVersion = process.version;
const nodeMajor = parseInt(nodeVersion.slice(1).split('.')[0]);
console.log(`Node.js 版本: ${nodeVersion} ${nodeMajor >= 18 ? '✅' : '❌ (需要 ≥ 18)'}`);

// Check dependencies
try {
  const packageJson = JSON.parse(fs.readFileSync(join(__dirname, '..', '..', 'package.json'), 'utf-8'));
  const hasTransformers = packageJson.dependencies?.['@xenova/transformers'] || 
                         packageJson.devDependencies?.['@xenova/transformers'];
  console.log(`@xenova/transformers: ${hasTransformers ? `✅ (${hasTransformers})` : '❌ 未安裝'}`);
} catch (error) {
  console.log(`@xenova/transformers: ❌ 無法檢查`);
}

// Check test samples
console.log('\n📁 測試樣本檢查:');
const taiwaneseDir = join(SAMPLES_DIR, 'taiwanese');
const hakkaDir = join(SAMPLES_DIR, 'hakka');

function countSamples(dir, langName) {
  if (!fs.existsSync(dir)) {
    console.log(`  ${langName}: ❌ 目錄不存在`);
    return 0;
  }
  
  const files = fs.readdirSync(dir);
  const audioFiles = files.filter(f => /\.(mp3|wav|webm|ogg)$/i.test(f));
  const txtFiles = files.filter(f => f.endsWith('.txt'));
  
  let validSamples = 0;
  for (const audioFile of audioFiles) {
    const baseName = audioFile.replace(/\.(mp3|wav|webm|ogg)$/i, '');
    if (txtFiles.includes(`${baseName}.txt`)) {
      validSamples++;
    }
  }
  
  const status = validSamples >= 10 ? '✅' : validSamples > 0 ? '⚠️' : '❌';
  console.log(`  ${langName}: ${status} ${validSamples} 個有效樣本 (建議 ≥ 10)`);
  
  if (validSamples > 0 && validSamples < 10) {
    console.log(`    建議至少準備 10 個測試樣本`);
  }
  
  return validSamples;
}

const taiwaneseCount = countSamples(taiwaneseDir, '台語');
const hakkaCount = countSamples(hakkaDir, '客語');

// Check environment variables
console.log('\n🔐 環境變數檢查:');
const envFile = join(__dirname, '..', '..', '.env');
if (fs.existsSync(envFile)) {
  const envContent = fs.readFileSync(envFile, 'utf-8');
  const hasFormospeechDevice = envContent.includes('FORMOSPEECH_DEVICE');
  console.log(`  FORMOSPEECH_DEVICE: ${hasFormospeechDevice ? '✅ 已設定' : '⚠️  未設定（將使用預設值：cpu）'}`);
} else {
  console.log(`  .env 檔案: ⚠️  不存在`);
}

// Check model cache
console.log('\n💾 模型快取檢查:');
const cacheDir = join(__dirname, '..', '..', '.cache', 'transformers', 'formospeech');
if (fs.existsSync(cacheDir)) {
  const cacheSize = getDirSize(cacheDir);
  console.log(`  模型快取: ✅ 存在 (${formatSize(cacheSize)})`);
  console.log(`    首次載入模型需要下載（約 1.5GB）`);
} else {
  console.log(`  模型快取: ⚠️  不存在（首次執行會下載模型）`);
}

// Summary
console.log('\n' + '='.repeat(60));
console.log('📊 準備狀態摘要');
console.log('='.repeat(60));

const readyForAccuracy = taiwaneseCount >= 10 && hakkaCount >= 10;
const readyForPerformance = true; // Performance test doesn't require samples

console.log(`準確率測試: ${readyForAccuracy ? '✅ 已準備' : '⚠️  待準備測試樣本'}`);
console.log(`效能測試: ${readyForPerformance ? '✅ 已準備' : '❌ 未準備'}`);
console.log(`端到端測試: ⚠️  需要 LINE 環境（手動測試）`);

console.log('='.repeat(60));

if (!readyForAccuracy) {
  console.log('\n💡 建議:');
  console.log('  1. 準備測試樣本（見 storage/test-samples/README.md）');
  console.log('  2. 至少準備 10 個台語樣本和 10 個客語樣本');
  console.log('  3. 每個樣本需要對應的 .txt 檔案（預期轉錄文字）');
}

// Helper functions
function getDirSize(dirPath) {
  let size = 0;
  try {
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      const filePath = join(dirPath, file);
      const stats = fs.statSync(filePath);
      if (stats.isDirectory()) {
        size += getDirSize(filePath);
      } else {
        size += stats.size;
      }
    }
  } catch (error) {
    // Ignore errors
  }
  return size;
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
}



