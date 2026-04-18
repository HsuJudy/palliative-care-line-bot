# RAG (Retrieval-Augmented Generation) 最佳實踐指南

## 什麼是 RAG？

RAG (Retrieval-Augmented Generation) 是一種結合資訊檢索與生成式 AI 的技術，用於提升回答的準確性與可追溯性。

**流程**:
1. 將文件分割為 Chunks
2. 生成 Embeddings（向量表示）
3. 存入向量資料庫
4. 查詢時：問題 → Embedding → 向量搜尋 → 相關 Chunks → 生成回答

---

## 文件處理最佳實踐

### 1. 文件清理

```javascript
// 移除特殊字元、統一格式
function cleanText(text) {
  return text
    .replace(/\s+/g, ' ')  // 統一空白字元
    .replace(/[^\u4e00-\u9fa5\u3400-\u4dbf\w\s，。、；：！？（）【】「」]/g, '')  // 保留中文與基本標點
    .trim();
}
```

### 2. 文字分割策略

**保留結構**:
- 識別條文結構（條號、項、款）
- 不要切斷完整的條文
- 保留上下文（Overlap）

**範例**:
```javascript
// 使用 LangChain TextSplitter
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 500,
  chunkOverlap: 50,
  separators: ['\n\n', '\n', '。', '，', ' ']
});
```

### 3. Chunk 大小建議

- **法律條文**: 200-500 字（保留完整語義）
- **一般文件**: 500-1000 字
- **程式碼**: 100-200 行

---

## Embedding 生成最佳實踐

### 1. 批次處理

```javascript
// 批次處理以提高效率
async function generateEmbeddings(texts, batchSize = 100) {
  const embeddings = [];
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const batchEmbeddings = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: batch
    });
    embeddings.push(...batchEmbeddings.data.map(e => e.embedding));
  }
  return embeddings;
}
```

### 2. 錯誤處理與重試

```javascript
async function generateEmbeddingWithRetry(text, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await openai.embeddings.create({
        model: 'text-embedding-ada-002',
        input: text
      });
      return response.data[0].embedding;
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await sleep(1000 * (i + 1)); // 指數退避
    }
  }
}
```

---

## 向量搜尋最佳實踐

### 1. 相似度閾值

```javascript
// 設定相似度閾值過濾低相關結果
const results = await vectorDB.query({
  vector: queryEmbedding,
  topK: 10,
  includeMetadata: true
});

const filteredResults = results.filter(r => r.score > 0.8);
```

### 2. 元資料過濾

```javascript
// 使用元資料過濾特定法律
const results = await vectorDB.query({
  vector: queryEmbedding,
  topK: 5,
  filter: {
    law_name: 'PatientAutonomyAct'
  }
});
```

### 3. 混合搜尋（可選）

結合語義搜尋與關鍵字搜尋：

```javascript
// 語義搜尋
const semanticResults = await vectorSearch(query);

// 關鍵字搜尋
const keywordResults = await keywordSearch(query);

// 合併結果（加權平均）
const combinedResults = mergeResults(semanticResults, keywordResults);
```

---

## 回應生成最佳實踐

### 1. 引用來源

```javascript
function formatResponse(results, query) {
  return results.map(result => ({
    text: result.chunk.text,
    articleReference: `${result.metadata.law_name} 第 ${result.metadata.article_number} 條`,
    similarity: result.score,
    formattedResponse: `根據《${result.metadata.law_name}》第 ${result.metadata.article_number} 條：\n\n${result.chunk.text}`
  }));
}
```

### 2. 去重與排序

```javascript
// 去除重複的條文
function deduplicateResults(results) {
  const seen = new Set();
  return results.filter(result => {
    const key = `${result.metadata.law_name}-${result.metadata.article_number}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
```

---

## 效能優化

### 1. 快取機制

```javascript
// 快取常見查詢
const cache = new Map();

async function cachedQuery(query) {
  const cacheKey = hashQuery(query);
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }
  const results = await vectorSearch(query);
  cache.set(cacheKey, results);
  return results;
}
```

### 2. 非同步處理

```javascript
// 並行處理多個查詢
const queries = ['查詢1', '查詢2', '查詢3'];
const results = await Promise.all(
  queries.map(query => vectorSearch(query))
);
```

### 3. 索引優化

- 定期重建索引
- 監控查詢效能
- 調整 Top-K 與相似度閾值

---

## 成本優化

### 1. Embedding 成本

**OpenAI Embedding 成本**:
- `text-embedding-ada-002`: $0.0001 per 1K tokens
- 預估：10,000 tokens ≈ $0.001

**優化策略**:
- 批次處理（降低 API 呼叫次數）
- 本地模型（無成本，需運算資源）
- 快取常見查詢結果

### 2. 向量資料庫成本

**Pinecone 免費層**:
- 1 Index
- 100K vectors
- 免費

**超過免費層**:
- Standard: $70/month (1M vectors)
- 優化策略：定期清理舊資料

---

## 監控與維護

### 1. 查詢品質監控

```javascript
// 記錄查詢品質指標
function logQueryMetrics(query, results, responseTime) {
  logger.info({
    query,
    resultCount: results.length,
    avgSimilarity: results.reduce((sum, r) => sum + r.score, 0) / results.length,
    responseTime,
    timestamp: new Date()
  });
}
```

### 2. 定期驗證

- 每週驗證查詢準確性
- 與領域專家（醫療社工）確認結果
- 調整相似度閾值與 Top-K

### 3. 文件更新流程

當法律文件更新時：
1. 備份舊的向量資料
2. 重新處理文件
3. 生成新的 Embeddings
4. 更新向量資料庫
5. 驗證查詢結果

---

## 常見問題

### Q: 相似度閾值應該設多少？

A: 建議從 0.8 開始，根據實際測試結果調整。如果結果太少，降低閾值；如果結果不準確，提高閾值。

### Q: Chunk 大小如何選擇？

A: 法律條文建議 200-500 字，保留完整語義。太小的 Chunk 可能遺失上下文，太大的 Chunk 可能包含不相關資訊。

### Q: 如何處理多語言文件？

A: 使用多語言 Embedding 模型，或分別處理不同語言的文件。

---

## 參考資源

- [LangChain RAG Tutorial](https://js.langchain.com/docs/modules/chains/popular/vector_db_qa)
- [OpenAI Embeddings Guide](https://platform.openai.com/docs/guides/embeddings)
- [Vector Database Comparison](https://www.pinecone.io/learn/vector-database/)

