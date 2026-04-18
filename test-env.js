/**
 * Quick test script to verify OPENAI_API_KEY is loaded from .env
 */
import dotenv from 'dotenv';

dotenv.config();

console.log('\n🔍 檢查環境變數設定...\n');

if (process.env.OPENAI_API_KEY) {
  const key = process.env.OPENAI_API_KEY;
  console.log('✅ OPENAI_API_KEY 已正確載入');
  console.log('   前綴:', key.substring(0, 7) + '...');
  console.log('   長度:', key.length, '字元');
  console.log('   格式:', key.startsWith('sk-') ? '✅ 正確 (sk- 開頭)' : '⚠️  非標準格式');
} else {
  console.log('❌ OPENAI_API_KEY 未載入');
  console.log('\n💡 請確認 .env 檔案中有以下設定：');
  console.log('   OPENAI_API_KEY=sk-your-key-here');
  console.log('\n   注意事項：');
  console.log('   - 等號兩邊不要有空格');
  console.log('   - 不要使用引號');
  console.log('   - 不要被註解 (#)');
}

console.log('\n📋 其他環境變數：');
console.log('   CHROMA_URL:', process.env.CHROMA_URL || 'http://localhost:8000 (預設)');
console.log('   CHROMA_COLLECTION_NAME:', process.env.CHROMA_COLLECTION_NAME || 'legal_documents (預設)');
console.log('');

