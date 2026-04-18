# RAG 向量資料庫系統使用說明

## 概述

本系統實現了針對台灣《病人自主權利法》與《安寧緩和醫療條例》的 RAG (Retrieval-Augmented Generation) 向量資料庫系統，支援語義搜尋功能。

## 架構組件

### 1. 核心服務

- **`src/services/ragService.js`**: 向量資料庫操作服務（使用 ChromaDB）
- **`src/services/documentProcessor.js`**: 法律文件處理與分割服務
- **`src/utils/embeddings.js`**: OpenAI Embedding 生成工具

### 2. API 路由

- **`src/routes/legal.js`**: 法律查詢 API 端點
  - `POST /api/legal/query`: 執行法律條文查詢
  - `GET /api/legal/stats`: 取得向量資料庫統計資訊

### 3. LINE Bot 整合

- **`src/services/lineService.js`**: 已整合法律查詢功能
- **`src/utils/flexMessages.js`**: 法律查詢結果的 Flex Message 模板

### 4. CLI 工具

- **`src/scripts/ingestLegalDocuments.js`**: 文件匯入 CLI 工具

## 環境變數設定

在 `.env` 檔案中設定以下變數：

```env
# OpenAI API (用於生成 Embeddings)
OPENAI_API_KEY=your_openai_api_key_here

# ChromaDB 設定（可選，預設為本地）
CHROMA_URL=http://localhost:8000
CHROMA_COLLECTION_NAME=legal_documents
```

## 使用流程

### 1. 準備法律文件

將法律文件（PDF、TXT、MD 格式）放置在 `rag/laws/` 目錄下：

```
rag/laws/
  ├── patient-autonomy-act.pdf
  └── hospice-palliative-care-act.pdf
```

### 2. 匯入文件到向量資料庫

執行匯入腳本：

```bash
# 一般匯入
node src/scripts/ingestLegalDocuments.js

# 強制重新匯入（清空現有資料）
node src/scripts/ingestLegalDocuments.js --force
```

### 3. 透過 LINE Bot 查詢

用戶可以在 LINE Bot 中輸入法律相關問題，例如：
- 「末期病患的決策權力」
- 「預立醫療決定」
- 「不施行心肺復甦術」
- 「查詢法律」或「法律查詢」（顯示查詢說明）

### 4. 透過 API 查詢

```bash
curl -X POST http://localhost:3000/api/legal/query \
  -H "Content-Type: application/json" \
  -d '{
    "query": "末期病患的決策權力",
    "lawFilter": "all",
    "topK": 5
  }'
```

## 技術細節

### 向量資料庫

- **資料庫**: ChromaDB（本地開發）
- **Embedding 模型**: OpenAI `text-embedding-ada-002`
- **向量維度**: 1536
- **相似度閾值**: 0.7（可調整）

### 文件處理

- **支援格式**: PDF, TXT, MD
- **Chunk 大小**: 500 字元（可調整）
- **Chunk 重疊**: 50 字元（保留上下文）

### 查詢流程

1. 用戶輸入查詢文字
2. 系統生成查詢文字的 Embedding
3. 在向量資料庫中執行相似度搜尋
4. 過濾低於閾值的結果
5. 格式化結果為 Flex Message
6. 回傳給用戶

## 注意事項

1. **PDPA 合規**: 查詢記錄需去識別化，符合台灣個人資料保護法
2. **成本考量**: OpenAI Embedding API 有使用成本，需監控用量
3. **準確性**: 法律條文查詢結果僅供參考，重要決策需諮詢專業人士
4. **文件更新**: 法律文件更新時需重新匯入向量資料庫

## 故障排除

### ChromaDB 連線失敗

確保 ChromaDB 服務正在運行：

```bash
# 使用 Docker 啟動 ChromaDB
docker run -d -p 8000:8000 chromadb/chroma
```

### Embedding 生成失敗

檢查 OpenAI API Key 是否正確設定，並確認帳戶有足夠的額度。

### 查詢無結果

1. 確認向量資料庫中已有文件資料
2. 檢查相似度閾值是否過高
3. 嘗試使用不同的關鍵字查詢

## 未來改進

- [ ] 支援更多法律文件格式（Word, HTML）
- [ ] 實作查詢快取機制（Redis）
- [ ] 支援多語言查詢
- [ ] 整合本地 Embedding 模型以降低成本
- [ ] 實作查詢歷史與分析功能
