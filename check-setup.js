/**
 * Check system setup status for RAG vector database
 */
import dotenv from 'dotenv';
import { readFileSync, existsSync } from 'fs';
import { execSync } from 'child_process';

dotenv.config();

console.log('\n🔍 檢查系統設定狀態...\n');

// Check OpenAI API Key
const openaiKey = process.env.OPENAI_API_KEY;
if (openaiKey) {
  console.log('✅ OPENAI_API_KEY: 已設定');
  console.log(`   前綴: ${openaiKey.substring(0, 7)}...`);
} else {
  console.log('❌ OPENAI_API_KEY: 未設定');
  console.log('   💡 請在 .env 檔案中加入: OPENAI_API_KEY=sk-...');
}

// Check legal documents
const lawsDir = './rag/laws';
if (existsSync(lawsDir)) {
  try {
    const files = execSync(`ls ${lawsDir}/*.md 2>/dev/null | wc -l`, { encoding: 'utf-8' }).trim();
    console.log(`✅ 法律文件: 找到 ${files} 個 .md 檔案`);
  } catch (error) {
    console.log('⚠️  法律文件: 目錄存在但無法讀取檔案');
  }
} else {
  console.log('❌ 法律文件: 目錄不存在');
}

// Check Docker
try {
  execSync('docker ps', { stdio: 'ignore' });
  console.log('✅ Docker: 正在運行');
  
  // Check ChromaDB container
  try {
    const chromadb = execSync('docker ps | grep chromadb', { encoding: 'utf-8' });
    if (chromadb.trim()) {
      console.log('✅ ChromaDB 容器: 正在運行');
      
      // Test connection
      try {
        const response = execSync('curl -s http://localhost:8000/api/v1/heartbeat', { encoding: 'utf-8', timeout: 2000 });
        console.log('✅ ChromaDB 伺服器: 可連線');
      } catch (error) {
        console.log('⚠️  ChromaDB 伺服器: 無法連線（可能還在啟動中）');
      }
    } else {
      console.log('⚠️  ChromaDB 容器: 未運行');
      console.log('   💡 執行: ./start-chromadb.sh');
    }
  } catch (error) {
    console.log('⚠️  ChromaDB 容器: 未運行');
    console.log('   💡 執行: ./start-chromadb.sh');
  }
} catch (error) {
  console.log('❌ Docker: 未運行');
  console.log('   💡 請啟動 Docker Desktop 應用程式');
  console.log('   💡 或使用 Python 方式: pip install chromadb && chroma run --path ./chroma_db --port 8000');
}

// Check Python (alternative)
try {
  const pythonVersion = execSync('python3 --version', { encoding: 'utf-8' }).trim();
  console.log(`✅ Python: ${pythonVersion}`);
  try {
    execSync('python3 -c "import chromadb"', { stdio: 'ignore' });
    console.log('✅ ChromaDB Python 套件: 已安裝');
    console.log('   💡 可以使用: chroma run --path ./chroma_db --port 8000');
  } catch (error) {
    console.log('⚠️  ChromaDB Python 套件: 未安裝');
    console.log('   💡 安裝: pip install chromadb');
  }
} catch (error) {
  console.log('⚠️  Python: 未安裝（可選，用於替代 Docker）');
}

console.log('\n📋 下一步：\n');

if (!openaiKey) {
  console.log('1. 設定 OPENAI_API_KEY 在 .env 檔案中');
}

if (!existsSync(lawsDir)) {
  console.log('2. 確保法律文件在 rag/laws/ 目錄中');
}

try {
  execSync('docker ps', { stdio: 'ignore' });
  try {
    execSync('docker ps | grep chromadb', { stdio: 'ignore' });
    console.log('✅ 系統已準備就緒！可以執行匯入：');
    console.log('   node src/scripts/ingestLegalDocuments.js --force');
  } catch (grepError) {
    console.log('3. 啟動 ChromaDB: ./start-chromadb.sh');
    console.log('4. 執行匯入: node src/scripts/ingestLegalDocuments.js --force');
  }
} catch (error) {
  console.log('3. 啟動 Docker Desktop 或使用 Python 啟動 ChromaDB');
  console.log('4. 執行匯入: node src/scripts/ingestLegalDocuments.js --force');
}

console.log('');

