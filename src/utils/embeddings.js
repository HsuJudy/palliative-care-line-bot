/**
 * Embedding generation utilities
 * Supports both OpenAI API and local models
 * @module utils/embeddings
 */

import dotenv from 'dotenv';

dotenv.config();

// Configuration: use local model by default, fallback to OpenAI if needed
const USE_LOCAL_MODEL = process.env.USE_LOCAL_EMBEDDING !== 'false';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

let localModel = null;
let openaiClient = null;

/**
 * Initialize local embedding model
 * @returns {Promise<Object>} Local model instance
 */
async function getLocalModel() {
  if (!localModel && USE_LOCAL_MODEL) {
    try {
      const { pipeline } = await import('@xenova/transformers');
      
      // Use a multilingual model that supports Chinese
      // 'Xenova/multilingual-e5-small' is good for Chinese text
      // Alternative: 'Xenova/bge-small-zh-v1.5' (Chinese optimized)
      console.log('🔄 載入本地 Embedding 模型...');
      localModel = await pipeline(
        'feature-extraction',
        'Xenova/bge-small-zh-v1.5', // Chinese-optimized model
        {
          quantized: true, // Use quantized model for faster loading
        }
      );
      console.log('✅ 本地 Embedding 模型已載入');
    } catch (error) {
      console.error('❌ 無法載入本地模型:', error.message);
      console.log('💡 將嘗試使用 OpenAI API（如果可用）');
      return null;
    }
  }
  return localModel;
}

/**
 * Initialize OpenAI client
 * @returns {Promise<Object|null>} OpenAI client instance
 */
async function getOpenAIClient() {
  if (!openaiClient && OPENAI_API_KEY) {
    try {
      const { default: OpenAI } = await import('openai');
      openaiClient = new OpenAI({
        apiKey: OPENAI_API_KEY,
      });
    } catch (error) {
      console.error('無法初始化 OpenAI 客戶端:', error.message);
      return null;
    }
  }
  return openaiClient;
}

/**
 * Generate embedding using local model
 * @param {string} text - Text to embed
 * @returns {Promise<number[]>} Embedding vector
 */
async function generateEmbeddingLocal(text) {
  const model = await getLocalModel();
  if (!model) {
    throw new Error('本地模型未載入');
  }

  try {
    // Generate embedding
    const output = await model(text, {
      pooling: 'mean', // Use mean pooling for sentence embeddings
      normalize: true, // Normalize the embeddings
    });

    // Convert tensor to array
    const embedding = Array.from(output.data);
    return embedding;
  } catch (error) {
    console.error('Error generating local embedding:', error);
    throw new Error(`無法使用本地模型生成嵌入：${error.message}`);
  }
}

/**
 * Generate embedding for a text using OpenAI
 * @param {string} text - Text to embed
 * @returns {Promise<number[]>} Embedding vector
 */
async function generateEmbeddingOpenAI(text) {
  const client = await getOpenAIClient();
  if (!client) {
    throw new Error('OpenAI API key is not set or client initialization failed');
  }

  try {
    const response = await client.embeddings.create({
      model: 'text-embedding-ada-002',
      input: text.trim(),
    });

    return response.data[0].embedding;
  } catch (error) {
    console.error('Error generating OpenAI embedding:', error);
    throw new Error(`無法生成文字嵌入：${error.message}`);
  }
}

/**
 * Generate embedding for a text (auto-selects local or OpenAI)
 * @param {string} text - Text to embed
 * @returns {Promise<number[]>} Embedding vector
 */
export async function generateEmbedding(text) {
  // Try local model first if enabled
  if (USE_LOCAL_MODEL) {
    try {
      return await generateEmbeddingLocal(text);
    } catch (error) {
      console.warn('⚠️  本地模型失敗，嘗試使用 OpenAI API:', error.message);
      // Fallback to OpenAI if local model fails
      if (OPENAI_API_KEY) {
        return await generateEmbeddingOpenAI(text);
      }
      throw error;
    }
  }

  // Use OpenAI if local model is disabled
  if (OPENAI_API_KEY) {
    return await generateEmbeddingOpenAI(text);
  }

  throw new Error('沒有可用的 Embedding 方法。請設定 USE_LOCAL_EMBEDDING=true 或提供 OPENAI_API_KEY');
}

/**
 * Generate embeddings for multiple texts in batch
 * @param {string[]} texts - Array of texts to embed
 * @param {number} [batchSize=10] - Batch size for processing (smaller for local model)
 * @returns {Promise<number[][]>} Array of embedding vectors
 */
export async function generateEmbeddingsBatch(texts, batchSize = null) {
  const useLocal = USE_LOCAL_MODEL && (await getLocalModel()) !== null;
  const effectiveBatchSize = batchSize || (useLocal ? 10 : 100); // Smaller batches for local model

  const embeddings = [];
  
  if (useLocal) {
    // Process in smaller batches for local model
    console.log(`📦 使用本地模型處理 ${texts.length} 個文字（批次大小：${effectiveBatchSize}）...`);
    
    for (let i = 0; i < texts.length; i += effectiveBatchSize) {
      const batch = texts.slice(i, i + effectiveBatchSize);
      console.log(`   處理批次 ${Math.floor(i / effectiveBatchSize) + 1}/${Math.ceil(texts.length / effectiveBatchSize)}...`);
      
      // Process batch in parallel
      const batchEmbeddings = await Promise.all(
        batch.map(text => generateEmbeddingLocal(text))
      );
      
      embeddings.push(...batchEmbeddings);
      
      // Small delay to avoid overwhelming the system
      if (i + effectiveBatchSize < texts.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  } else {
    // Use OpenAI API with larger batches
    const client = await getOpenAIClient();
    if (!client) {
      throw new Error('OpenAI API key is not set');
    }

    for (let i = 0; i < texts.length; i += effectiveBatchSize) {
      const batch = texts.slice(i, i + effectiveBatchSize);
      
      try {
        const response = await client.embeddings.create({
          model: 'text-embedding-ada-002',
          input: batch.map(t => t.trim()),
        });

        embeddings.push(...response.data.map(item => item.embedding));
        
        // Add delay to respect rate limits
        if (i + effectiveBatchSize < texts.length) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      } catch (error) {
        console.error(`批次 ${i / effectiveBatchSize + 1} 失敗:`, error.message);
        throw error;
      }
    }
  }

  return embeddings;
}

/**
 * Get embedding dimension
 * @returns {number} Embedding dimension
 */
export async function getEmbeddingDimension() {
  if (USE_LOCAL_MODEL) {
    try {
      const model = await getLocalModel();
      if (model) {
        // bge-small-zh-v1.5 has 512 dimensions
        return 512;
      }
    } catch (error) {
      // Fall through to OpenAI dimension
    }
  }
  
  // OpenAI ada-002 has 1536 dimensions
  return 1536;
}
