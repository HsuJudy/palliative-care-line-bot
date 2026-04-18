/**
 * RAG (Retrieval-Augmented Generation) Service
 * Handles vector database operations for legal document search
 * @module services/ragService
 */

import { ChromaClient } from 'chromadb';
import { DefaultEmbeddingFunction } from '@chroma-core/default-embed';
import dotenv from 'dotenv';
import { generateEmbedding, getEmbeddingDimension } from '../utils/embeddings.js';
import { getCache, setCache } from '../utils/cacheUtils.js';

// Note: Embedding dimension is now dynamic (512 for local model, 1536 for OpenAI)
import { formatQueryResponse, formatArticleReference } from '../models/legalDocument.js';

dotenv.config();

// Initialize ChromaDB client
let chromaClient = null;
let collection = null;

/**
 * Initialize ChromaDB connection and collection
 * @returns {Promise<void>}
 */
async function initializeChromaDB() {
  try {
    if (!chromaClient) {
      // Use local file-based storage by default
      const chromaUrl = process.env.CHROMA_URL;
      
      // Check if it's a URL (starts with http) or use local path
      // If it's localhost:8000, default to local file storage (no server needed)
      if (chromaUrl && 
          (chromaUrl.startsWith('http://') || chromaUrl.startsWith('https://')) &&
          !chromaUrl.includes('localhost:8000') && 
          !chromaUrl.includes('127.0.0.1:8000')) {
        // Remote server mode (not localhost)
        try {
          const url = new URL(chromaUrl);
          chromaClient = new ChromaClient({
            host: url.hostname,
            port: url.port ? parseInt(url.port) : (url.protocol === 'https:' ? 443 : 8000),
            ssl: url.protocol === 'https:',
          });
          console.log(`🌐 連接到遠端 ChromaDB：${chromaUrl}`);
        } catch (error) {
          console.warn(`⚠️  無法連接到遠端 ChromaDB，改用本地儲存：${error.message}`);
          // Fall through to local storage
        }
      }
      
      // Local file-based mode (default or fallback)
      // Note: ChromaDB 3.x requires a server, so we'll use localhost:8000
      // If no server is running, user needs to start one or we use embedded mode
      if (!chromaClient) {
        // For ChromaDB 3.x, we need to use a server connection
        // Default to localhost:8000 (user can start server with: chroma run --path ./chroma_db)
        chromaClient = new ChromaClient({
          host: 'localhost',
          port: 8000,
        });
        console.log(`📁 連接到本地 ChromaDB 伺服器 (localhost:8000)`);
        console.log(`💡 提示: 如果伺服器未運行，請執行: chroma run --path ./chroma_db`);
      }
    }

    const collectionName = process.env.CHROMA_COLLECTION_NAME || 'legal_documents';
    
    // Use getOrCreateCollection with a default embedding function
    // Note: We provide our own embeddings, but ChromaDB 3.x requires an embedding function
    // We'll use DefaultEmbeddingFunction as a placeholder
    const embeddingFunction = new DefaultEmbeddingFunction();
    
    try {
      collection = await chromaClient.getOrCreateCollection({
        name: collectionName,
        embeddingFunction: embeddingFunction,
        metadata: {
          description: '台灣法律條文向量資料庫（病人自主權利法、安寧緩和醫療條例）',
        },
      });
      console.log(`✅ 已連接到集合：${collectionName}`);
    } catch (error) {
      // Fallback: try to get existing collection
      try {
        collection = await chromaClient.getCollection({
          name: collectionName,
          embeddingFunction: embeddingFunction,
        });
        console.log(`✅ 已連接到現有的集合：${collectionName}`);
      } catch (getError) {
        console.error('無法建立或取得集合:', error.message);
        throw error;
      }
    }
  } catch (error) {
    console.error('Error initializing ChromaDB:', error);
    throw new Error(`無法連接到向量資料庫：${error.message}`);
  }
}

/**
 * Get or initialize the collection
 * @returns {Promise<Object>} ChromaDB collection
 */
async function getCollection() {
  if (!collection) {
    await initializeChromaDB();
  }
  return collection;
}

/**
 * Add document chunks to the vector database
 * @param {Array<{id: string, chunkText: string, embedding: number[], metadata: Object}>} chunks - Document chunks with embeddings
 * @returns {Promise<{success: boolean, count: number}>}
 */
export async function addDocumentsToVectorDB(chunks) {
  try {
    const coll = await getCollection();
    
    if (chunks.length === 0) {
      return { success: true, count: 0 };
    }
    
    // Prepare data for ChromaDB
    const ids = chunks.map(c => c.id);
    const embeddings = chunks.map(c => c.embedding);
    const documents = chunks.map(c => c.chunkText);
    const metadatas = chunks.map(c => ({
      law_name: c.metadata.lawName,
      article_number: c.metadata.articleNumber,
      section: c.metadata.section || '',
      chunk_index: c.metadata.chunkIndex,
      source_file: c.metadata.sourceFile,
    }));
    
    // Add to collection (upsert mode - will update if ID exists)
    await coll.upsert({
      ids,
      embeddings,
      documents,
      metadatas,
    });
    
    console.log(`成功新增 ${chunks.length} 個文件塊到向量資料庫`);
    return { success: true, count: chunks.length };
  } catch (error) {
    console.error('Error adding documents to vector DB:', error);
    throw new Error(`無法新增文件到向量資料庫：${error.message}`);
  }
}

/**
 * Query the vector database for similar documents
 * @param {string} queryText - User's query text
 * @param {Object} options - Query options
 * @param {'PatientAutonomyAct'|'HospicePalliativeCareAct'|'all'} [options.lawFilter='all'] - Filter by law type
 * @param {number} [options.topK=5] - Number of results to return
 * @param {number} [options.minSimilarity=0.7] - Minimum similarity threshold
 * @returns {Promise<Array<{chunk: Object, similarity: number, formattedResponse: string, articleReference: string}>>}
 */
export async function queryVectorDB(queryText, options = {}) {
  try {
    const {
      lawFilter = 'all',
      topK = 5,
      minSimilarity = 0.7,
      useCache = true,
      cacheTTL = 600, // 10 minutes default
    } = options;
    
    // Check cache first (if enabled)
    if (useCache) {
      const cacheKey = `rag_query:${queryText}:${lawFilter}:${topK}`;
      const cached = getCache(cacheKey);
      if (cached !== null) {
        return cached;
      }
    }
    
    // Generate embedding for query
    const queryEmbedding = await generateEmbedding(queryText);
    
    // Get collection
    const coll = await getCollection();
    
    // Build where clause for filtering
    const where = {};
    if (lawFilter !== 'all') {
      where.law_name = lawFilter;
    }
    
    // Query the collection
    const results = await coll.query({
      queryEmbeddings: [queryEmbedding],
      nResults: topK,
      where: Object.keys(where).length > 0 ? where : undefined,
      include: ['documents', 'metadatas', 'distances'],
    });
    
    // Process results
    const formattedResults = [];
    
    if (results.ids && results.ids[0] && results.ids[0].length > 0) {
      const ids = results.ids[0];
      const documents = results.documents[0];
      const metadatas = results.metadatas[0];
      const distances = results.distances[0];
      
      for (let i = 0; i < ids.length; i++) {
        // Convert distance to similarity (ChromaDB uses cosine distance)
        // Similarity = 1 - distance (for cosine distance)
        const similarity = 1 - distances[i];
        
        if (similarity < minSimilarity) {
          continue; // Skip results below threshold
        }
        
        const metadata = {
          lawName: metadatas[i].law_name,
          articleNumber: metadatas[i].article_number,
          section: metadatas[i].section || undefined,
          sourceFile: metadatas[i].source_file,
          chunkIndex: metadatas[i].chunk_index,
        };
        
        const chunk = {
          id: ids[i],
          chunkText: documents[i],
          metadata,
        };
        
        const articleReference = formatArticleReference(metadata);
        const formattedResponse = formatQueryResponse(chunk, similarity);
        
        formattedResults.push({
          chunk,
          similarity,
          formattedResponse,
          articleReference,
        });
      }
    }
    
    // Cache results if enabled
    if (useCache && formattedResults.length > 0) {
      const cacheKey = `rag_query:${queryText}:${lawFilter}:${topK}`;
      setCache(cacheKey, formattedResults, cacheTTL);
    }
    
    return formattedResults;
  } catch (error) {
    console.error('Error querying vector DB:', error);
    // Re-throw the original error to allow tests to catch it
    throw error;
  }
}

/**
 * Clear all documents from the vector database
 * @returns {Promise<{success: boolean}>}
 */
export async function clearVectorDB() {
  try {
    const coll = await getCollection();
    // ChromaDB doesn't have a direct clear method, so we delete and recreate
    const collectionName = coll.name;
    await chromaClient.deleteCollection({ name: collectionName });
    
    collection = await chromaClient.createCollection({
      name: collectionName,
      metadata: {
        description: '台灣法律條文向量資料庫（病人自主權利法、安寧緩和醫療條例）',
      },
    });
    
    console.log(`已清空集合：${collectionName}`);
    return { success: true };
  } catch (error) {
    console.error('Error clearing vector DB:', error);
    throw new Error(`無法清空向量資料庫：${error.message}`);
  }
}

/**
 * Get collection statistics
 * @returns {Promise<{count: number, name: string}>}
 */
export async function getCollectionStats() {
  try {
    const coll = await getCollection();
    const count = await coll.count();
    return {
      count,
      name: coll.name,
    };
  } catch (error) {
    console.error('Error getting collection stats:', error);
    throw new Error(`無法取得集合統計：${error.message}`);
  }
}

/**
 * Clean up ChromaDB connections
 * Should be called in test teardown to prevent "import after Jest teardown" errors
 * @returns {Promise<void>}
 */
export async function cleanupChromaDB() {
  try {
    // Reset collection reference
    collection = null;
    
    // ChromaDB client doesn't have an explicit close method,
    // but resetting the client reference helps with cleanup
    if (chromaClient) {
      // Clear any pending operations by resetting the client
      chromaClient = null;
    }
  } catch (error) {
    // Ignore cleanup errors - this is best effort
    console.warn('Error during ChromaDB cleanup:', error);
  }
}

// Note: Removed eager initialization on module load to prevent
// async operations from continuing after Jest teardown.
// ChromaDB will be initialized lazily when getCollection() is first called.

