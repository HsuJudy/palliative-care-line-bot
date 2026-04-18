# Task 1.1: 建立法律條文 RAG 向量資料庫

## 1. Task Overview

### Task Title

**Title:** 建立法律條文 RAG 向量資料庫系統

### Goal Statement

**Goal:** 建立針對台灣《病人自主權利法》與《安寧緩和醫療條例》的向量資料庫，支援語義搜尋，讓醫療社工與家屬能快速查詢相關法律條文，提升決策效率與準確性。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 向量資料庫（Pinecone / Weaviate / Chroma），無傳統 SQL 資料庫
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth, SMART on FHIR
- **Key Architectural Patterns:** RESTful API, Microservices-ready, RAG (Retrieval-Augmented Generation)

### Current State

- 現有 Express.js 伺服器架構 (`server.js`)
- LINE Webhook 路由已建立 (`src/routes/webhook.js`)
- FHIR 服務基礎架構存在 (`src/services/fhirService.js`)
- 法律文件位於 `rag/laws` 目錄（需處理）
- 尚未建立向量資料庫與 RAG 檢索系統

---

## 3. Context & Problem Definition

### Problem Statement

醫療社工與家屬需要快速查詢《病人自主權利法》與《安寧緩和醫療條例》相關條文，但目前缺乏自動化查詢系統。手動查詢耗時且容易遺漏重要資訊，影響決策品質與效率。建立 RAG 系統可大幅提升查詢速度與準確性。

### Success Criteria

- [ ] 向量資料庫成功建立，包含兩部法律全文
- [ ] 語義搜尋相似度 > 0.8
- [ ] API 回應時間 < 2 秒 (P95)
- [ ] 支援引用條文編號與出處
- [ ] 資料庫版本控制機制運作正常
- [ ] 通過醫療社工準確性驗證（> 90%）

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（MVP 階段）
- **Breaking Changes:** 可接受（新功能，不影響現有系統）
- **Data Handling:** 法律文件需從 `rag/laws` 讀取並轉換為向量
- **User Base:** 醫療社工、病患家屬（內部測試用戶）
- **Priority:** 速度優先，但需確保準確性

---

## 5. Technical Requirements

### Functional Requirements

- 系統可讀取 `rag/laws` 目錄下的法律文件
- 系統可將法律文件分割為適當的 Chunks（每段 200-500 字）
- 系統可將 Chunks 轉換為向量並存入向量資料庫
- 用戶可透過 LINE Bot 輸入查詢問題
- 系統可執行語義搜尋並返回最相關的 3-5 個結果
- 系統可格式化回應為 Flex Message，包含條文編號與出處
- 系統可記錄查詢歷史（去識別化，符合 PDPA）

### Non-Functional Requirements

- **Performance:** 回應時間 < 2 秒 (P95)，支援 100+ 並發查詢
- **Security:** 查詢記錄需去識別化，符合 PDPA，資料加密儲存
- **Usability:** 回應需清楚易懂，使用繁體中文，避免法律術語過多
- **Responsive Design:** 僅支援 LINE 平台（手機優先）
- **Reliability:** 系統可用性 > 99%，錯誤處理完善

### Technical Constraints

- 必須使用現有的 Express.js 架構
- 必須整合現有的 LINE Webhook 路由
- 向量資料庫需支援免費層或低成本方案（開發階段）
- 必須符合 `.cursorrules` 中的 FHIR R4 與 TW Core IG 規範
- 必須符合 PDPA 隱私規範

---

## 6. Data & Database Changes

### Database Schema Changes

**向量資料庫結構（Pinecone/Weaviate/Chroma）:**
- 集合/索引名稱：`legal_documents`
- 向量維度：1536 (OpenAI ada-002) 或 384 (本地模型)
- 元資料欄位：
  - `law_name`: string (PatientAutonomyAct | HospicePalliativeCareAct)
  - `article_number`: string
  - `section`: string (optional)
  - `chunk_index`: number
  - `source_file`: string

**可選 SQL 元資料表（用於快速查詢）:**
```sql
CREATE TABLE legal_document_metadata (
  id VARCHAR(255) PRIMARY KEY,
  law_name VARCHAR(100) NOT NULL,
  article_number VARCHAR(50) NOT NULL,
  section VARCHAR(100),
  chunk_id VARCHAR(255) NOT NULL,
  chunk_text TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_law_article (law_name, article_number)
);
```

### Data Model Updates

```javascript
// src/models/legalDocument.js
export interface LegalDocumentChunk {
  id: string;
  chunkText: string;
  embedding: number[];
  metadata: {
    lawName: 'PatientAutonomyAct' | 'HospicePalliativeCareAct';
    articleNumber: string;
    section?: string;
    sourceFile: string;
    chunkIndex: number;
  };
}

export interface LegalQueryResult {
  chunk: LegalDocumentChunk;
  similarity: number;
  formattedResponse: string;
  articleReference: string;
}

export interface LegalQueryRequest {
  query: string;
  userId?: string;
  lawFilter?: 'PatientAutonomyAct' | 'HospicePalliativeCareAct' | 'all';
  topK?: number;
}
```

### Data Migration Plan

1. **備份現有文件**
   - 備份 `rag/laws` 目錄
   - 建立版本控制（Git）

2. **文件處理**
   - 讀取法律文件（PDF/Markdown/Text）
   - 清理與標準化文字（移除特殊字元、統一格式）
   - 識別條文結構（條號、項、款）

3. **文字分割**
   - 使用 LangChain TextSplitter 或自訂邏輯
   - Chunk 大小：200-500 字
   - 保留上下文（overlap: 50 字）

4. **生成 Embeddings**
   - 使用 OpenAI `text-embedding-ada-002` 或本地模型
   - 批次處理（每批 100 chunks）
   - 錯誤處理與重試機制

5. **存入向量資料庫**
   - 建立向量資料庫連線
   - 批次插入（避免超時）
   - 驗證插入成功

6. **驗證查詢功能**
   - 測試查詢準確性
   - 測試回應時間
   - 與醫療社工驗證結果

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- **RAG 服務**: `src/services/ragService.js` - 處理向量資料庫操作、Embedding 生成
- **文件處理服務**: `src/services/documentProcessor.js` - 處理法律文件讀取與分割
- **法律查詢路由**: `src/routes/legal.js` - 新增法律查詢 API
- **LINE Webhook 整合**: `src/routes/webhook.js` - 整合法律查詢功能到 LINE Bot

### Server Actions

**POST /api/legal/query**
- **描述**: 執行法律條文查詢
- **輸入**: 
  ```json
  {
    "query": "末期病患的決策權力",
    "userId": "U1234567890abcdef",
    "lawFilter": "all",
    "topK": 5
  }
  ```
- **輸出**: 
  ```json
  {
    "results": [
      {
        "chunk": {...},
        "similarity": 0.92,
        "formattedResponse": "根據《病人自主權利法》第 X 條...",
        "articleReference": "病人自主權利法 第 X 條"
      }
    ],
    "responseTime": 1.2,
    "queryId": "q_123456"
  }
  ```
- **錯誤處理**: 400 (無效查詢), 500 (伺服器錯誤)

**POST /api/legal/ingest** (管理員功能)
- **描述**: 重新建立向量資料庫
- **輸入**: 
  ```json
  {
    "lawFiles": ["patient-autonomy-act.pdf", "hospice-care-act.pdf"],
    "force": false
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success",
    "chunksCreated": 245,
    "processingTime": 120.5
  }
  ```
- **認證**: 需要管理員權限

### Database Queries

- **向量搜尋**: 使用向量資料庫 SDK 進行相似度搜尋
  ```javascript
  const results = await vectorDB.query({
    vector: embedding,
    topK: 5,
    filter: {
      law_name: lawFilter
    },
    includeMetadata: true
  });
  ```

- **元資料查詢**: 使用 SQL 查詢條文詳細資訊（如需要）

---

## 8. Frontend Changes

### New Components

- **無**（LINE Bot 使用 Flex Messages，無傳統前端元件）

### Page Updates

- **無**（LINE Bot 介面）

### State Management

- **會話狀態**: 使用 LINE Bot 會話狀態管理（可選 Redis 或記憶體）
  - 儲存用戶查詢歷史（最近 10 筆）
  - 儲存用戶偏好（法律篩選條件）
- **查詢歷史**: 可選功能，用於改進與分析（需去識別化）

---

## 9. Implementation Plan

### Phase 1: 向量資料庫設定 (Day 1-2)

- [ ] 選擇向量資料庫（建議：Chroma 本地開發，Pinecone 生產）
- [ ] 安裝必要套件
  ```bash
  npm install @pinecone-database/pinecone
  # 或
  npm install chromadb
  ```
- [ ] 建立 `src/services/ragService.js`
- [ ] 實作向量資料庫連線與初始化邏輯
- [ ] 建立環境變數設定（`.env`）
- [ ] 測試連線

### Phase 2: 文件處理與嵌入 (Day 3-4)

- [ ] 建立 `src/utils/documentProcessor.js`
- [ ] 實作文件讀取（支援 PDF, Markdown, Text）
  - 安裝 `pdf-parse` 或 `mammoth` (Word)
- [ ] 實作文字分割邏輯
  - 使用 LangChain `RecursiveCharacterTextSplitter`
  - 或自訂邏輯（保留條文結構）
- [ ] 整合 Embedding API
  - OpenAI API 或本地模型（如 `@xenova/transformers`）
- [ ] 實作批量嵌入與存入向量資料庫
- [ ] 建立 `src/scripts/ingestLegalDocuments.js` (CLI 工具)

### Phase 3: 查詢 API 開發 (Day 5-6)

- [ ] 建立 `src/routes/legal.js`
- [ ] 實作查詢端點 `/api/legal/query`
- [ ] 實作語義搜尋邏輯
  - 查詢文字 → Embedding
  - 向量搜尋
  - 結果排序與過濾
- [ ] 實作結果格式化
  - 包含條文編號、出處
  - 生成易讀的回應文字
- [ ] 加入錯誤處理與日誌
- [ ] 加入查詢記錄（去識別化）

### Phase 4: LINE Bot 整合 (Day 7-8)

- [ ] 更新 `src/routes/webhook.js`
- [ ] 實作法律查詢意圖識別
  - 關鍵字：法律、條文、權利、決策權等
  - 使用簡單規則或 NLP（可選）
- [ ] 建立 Flex Message 模板
  - 更新 `src/utils/flexMessages.js`
  - 設計法律查詢結果卡片
- [ ] 整合 RAG 查詢結果到 Flex Message
- [ ] 測試完整流程（LINE Bot → RAG → Flex Message）

### Phase 5: 測試與優化 (Day 9-10)

- [ ] **單元測試**
  - `src/services/ragService.test.js`
  - `src/utils/documentProcessor.test.js`
- [ ] **整合測試**
  - `tests/routes/legal.test.js`
  - LINE Bot 端到端測試
- [ ] **效能測試**
  - 回應時間測試（目標 < 2 秒）
  - 並發處理測試（100+ 查詢）
- [ ] **準確性驗證**
  - 與醫療社工確認查詢結果
  - 調整相似度閾值
- [ ] **文件更新**
  - API 文件（OpenAPI/Swagger）
  - README 更新

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具（Jira, Trello）追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能
- 記錄完成時間與 Story Points

### Progress Indicators

- Phase 完成率：5/5 = 100%
- 測試覆蓋率：> 70%
- 效能指標：回應時間 < 2 秒
- 準確性指標：> 90% (醫療社工驗證)

---

## 11. File Structure & Organization

### 新檔案

```
src/
  services/
    ragService.js              # RAG 服務核心邏輯
    documentProcessor.js        # 文件處理服務
  routes/
    legal.js                    # 法律查詢 API 路由
  models/
    legalDocument.js            # 資料模型定義
  utils/
    embeddings.js               # Embedding 生成工具
  scripts/
    ingestLegalDocuments.js     # 文件匯入 CLI 工具
tests/
  services/
    ragService.test.js          # RAG 服務單元測試
    documentProcessor.test.js   # 文件處理測試
  routes/
    legal.test.js               # API 測試
  integration/
    legalQuery.e2e.test.js      # 端到端測試
```

### 修改檔案

- `src/routes/webhook.js` - 整合法律查詢功能
- `src/utils/flexMessages.js` - 新增法律查詢 Flex Message 模板
- `package.json` - 新增依賴套件
- `.env.example` - 新增向量資料庫環境變數
- `README.md` - 更新文件

### 依賴套件

```json
{
  "dependencies": {
    "@pinecone-database/pinecone": "^1.0.0",
    "openai": "^4.0.0",
    "pdf-parse": "^1.1.1",
    "langchain": "^0.1.0"
  }
}
```

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先建立向量資料庫連線與測試**
   - 不要直接處理大量文件
   - 先用小樣本測試（1-2 個條文）

2. **處理法律文件並建立向量**
   - 確保文件格式正確
   - 驗證 Chunk 分割邏輯
   - 測試 Embedding 品質

3. **實作查詢 API 並驗證結果準確性**
   - 使用測試查詢驗證
   - 調整相似度閾值
   - 優化回應格式

4. **整合到 LINE Bot 並測試完整流程**
   - 測試意圖識別
   - 測試 Flex Message 顯示
   - 測試錯誤處理

5. **優化回應時間與準確性**
   - 效能分析
   - 查詢結果優化
   - 用戶回饋整合

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到阻塞問題立即提出（技術限制、依賴問題）
- 技術決策需說明理由（為什麼選擇這個方案）
- 重要變更需先確認（架構變更、API 變更）

### Code Quality Standards

- 遵循現有程式碼風格（ES6+，async/await，ES Modules）
- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的 HTTP 狀態碼）
- 符合 `.cursorrules` 中的規範（FHIR R4，PDPA 合規）
- 程式碼需通過 ESLint 檢查
- 單元測試覆蓋率 > 70%

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**效能影響:**
- 向量搜尋可能成為瓶頸，需監控回應時間
- Embedding API 可能有使用成本，需優化批次處理
- 大量查詢時需考慮快取機制（Redis）

**成本影響:**
- OpenAI Embedding API 成本（每 1M tokens ~$0.10）
- 向量資料庫成本（Pinecone 免費層有限制）
- 需評估本地模型替代方案

**維護影響:**
- 法律文件更新時需重新建立向量，需建立自動化流程
- 需定期驗證查詢準確性（法律條文可能更新）
- 需監控向量資料庫效能與成本

**用戶體驗影響:**
- 查詢結果需準確且易懂，避免誤導用戶
- 回應格式需一致，提升用戶信任
- 需提供「進一步諮詢社工」選項，避免過度依賴 AI

**安全性影響:**
- 查詢記錄需去識別化，符合 PDPA
- 向量資料庫需加密儲存
- API 需加入速率限制（防止濫用）

**整合影響:**
- 需與現有 LINE Bot 流程整合
- 需與 FHIR 系統整合（未來擴展）
- 需考慮與其他 Epic 的整合（如 EPIC-2 的調解功能）

---

**任務負責人**: [待指派]  
**預計完成時間**: Sprint 1 (Week 1-2)  
**Story Points**: 13  
**優先級**: P0 (Must Have)



