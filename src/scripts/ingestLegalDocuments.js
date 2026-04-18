/**
 * CLI tool to ingest legal documents into vector database
 * Usage: node src/scripts/ingestLegalDocuments.js [--force]
 * @module scripts/ingestLegalDocuments
 */

import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';
import { processLegalDocumentsDirectory } from '../services/documentProcessor.js';
import { generateEmbeddingsBatch } from '../utils/embeddings.js';
import { addDocumentsToVectorDB, clearVectorDB, getCollectionStats } from '../services/ragService.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Main ingestion function
 */
async function ingestLegalDocuments() {
  try {
    const args = process.argv.slice(2);
    const force = args.includes('--force');
    
    console.log('🚀 開始匯入法律文件到向量資料庫...\n');
    
    // Get directory path
    const lawsDirectory = join(__dirname, '../../rag/laws');
    
    // Check if directory exists
    const { existsSync } = await import('fs');
    if (!existsSync(lawsDirectory)) {
      console.error(`❌ 錯誤：找不到法律文件目錄：${lawsDirectory}`);
      console.log('💡 請確保 rag/laws 目錄存在並包含法律文件（PDF、TXT、MD）');
      process.exit(1);
    }
    
    // Clear existing data if --force flag is set
    if (force) {
      console.log('⚠️  強制模式：清空現有向量資料庫...');
      await clearVectorDB();
    } else {
      // Check current collection stats
      try {
        const stats = await getCollectionStats();
        console.log(`📊 目前向量資料庫已有 ${stats.count} 個文件塊`);
        console.log('💡 使用 --force 參數可清空現有資料並重新匯入\n');
      } catch (error) {
        // Collection might not exist yet, that's okay
        console.log('📊 向量資料庫尚未建立，將建立新集合\n');
      }
    }
    
    // Process documents
    console.log(`📂 讀取法律文件目錄：${lawsDirectory}`);
    const chunks = await processLegalDocumentsDirectory(lawsDirectory);
    
    if (chunks.length === 0) {
      console.error('❌ 錯誤：未找到任何可處理的法律文件');
      console.log('💡 請確保目錄中包含 PDF、TXT 或 MD 格式的法律文件');
      process.exit(1);
    }
    
    console.log(`✅ 成功處理 ${chunks.length} 個文件塊\n`);
    
    // Generate embeddings
    console.log('🔄 生成文字嵌入向量...');
    const chunkTexts = chunks.map(c => c.chunkText);
    const embeddings = await generateEmbeddingsBatch(chunkTexts, 100);
    
    console.log(`✅ 成功生成 ${embeddings.length} 個嵌入向量\n`);
    
    // Add embeddings to chunks
    const chunksWithEmbeddings = chunks.map((chunk, index) => ({
      ...chunk,
      embedding: embeddings[index],
    }));
    
    // Add to vector database
    console.log('💾 寫入向量資料庫...');
    const result = await addDocumentsToVectorDB(chunksWithEmbeddings);
    
    console.log(`✅ 成功新增 ${result.count} 個文件塊到向量資料庫\n`);
    
    // Get final stats
    const finalStats = await getCollectionStats();
    console.log('📊 最終統計：');
    console.log(`   - 集合名稱：${finalStats.name}`);
    console.log(`   - 文件塊總數：${finalStats.count}`);
    
    console.log('\n🎉 法律文件匯入完成！');
    
  } catch (error) {
    console.error('❌ 匯入過程中發生錯誤：', error);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  ingestLegalDocuments();
}

export { ingestLegalDocuments };

