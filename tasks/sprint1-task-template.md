# Sprint 1: 核心法律諮詢 + 基礎遺言錄製 - 任務模板

**Sprint 日期**: Week 1-2  
**Story Points**: 29 pts  
**狀態**: 待開始

---

## 1. Task Overview

### Sprint Goal Statement

**Sprint 目標**: 交付可用的法律諮詢功能與基礎數位遺言錄製功能，讓用戶能立即開始使用核心服務。

**可交付成果**:
- ✅ 用戶可透過 LINE Bot 查詢《病人自主權利法》與《安寧緩和醫療條例》
- ✅ 用戶可查詢 5 種臨床條件下的決策權力
- ✅ 用戶可透過 LIFF 介面錄製基本遺言（錄音/錄影）
- ✅ 用戶可選擇遺言主題並設定基本觸發條件

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 向量資料庫（Pinecone / Weaviate / Chroma），無傳統 SQL 資料庫
- **UI & Styling:** LINE Messaging API, Flex Messages, LIFF (LINE Front-end Framework)
- **Authentication:** LINE OAuth, SMART on FHIR Standalone Launch
- **Key Architectural Patterns:** RESTful API, Microservices-ready, RAG (Retrieval-Augmented Generation)

### Current State

- ✅ 現有 Express.js 伺服器架構 (`server.js`)
- ✅ LINE Webhook 路由已建立 (`src/routes/webhook.js`)
- ✅ FHIR 服務基礎架構存在 (`src/services/fhirService.js`)
- ✅ LIFF 基礎結構存在 (`liff/index.html`, `liff/js/smart-launch.js`)
- ✅ 法律文件位於 `rag/laws` 目錄（需處理）
- ❌ 尚未建立向量資料庫與 RAG 檢索系統
- ❌ 尚未建立 LIFF 遺言錄製介面
- ❌ 尚未建立定時觸發機制

---

## 3. Context & Problem Definition

### Problem Statement

**核心問題**: 
1. 醫療社工與家屬需要快速查詢法律條文，但缺乏自動化查詢系統
2. 病患希望留下數位遺言，但缺乏專注、易用的錄製介面
3. 臨床條件決策權力資訊分散，需要整合查詢系統

**用戶痛點**:
- 手動查詢法律條文耗時且容易遺漏
- LINE 聊天室環境不適合錄製遺言（訊息干擾）
- 不清楚不同臨床條件下的決策權力範圍

### Success Criteria

**Sprint 層級成功標準**:
- [ ] 所有 5 個任務完成並通過測試
- [ ] 法律查詢回應準確率 > 90% (醫療社工驗證)
- [ ] 遺言錄製完成率 > 60%
- [ ] 系統可用性 > 99%
- [ ] 符合 PDPA 隱私規範

**功能層級成功標準**: 見各任務文件

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（MVP 階段）
- **Breaking Changes:** 可接受（新功能，不影響現有系統）
- **Data Handling:** 法律文件需從 `rag/laws` 讀取並轉換為向量；遺言錄製需暫存並上傳
- **User Base:** 醫療社工、病患家屬、病患本人（內部測試用戶）
- **Priority:** 速度與準確性並重，用戶體驗優先

---

## 5. Technical Requirements

### Functional Requirements

**法律諮詢功能**:
- 用戶可透過 LINE Bot 輸入法律查詢問題
- 系統可執行語義搜尋並返回最相關的 3-5 個結果
- 系統可格式化回應為 Flex Message，包含條文編號與出處
- 用戶可查詢 5 種臨床條件的決策權力說明

**遺言錄製功能**:
- 用戶可透過 LINE Bot 進入 LIFF 全螢幕介面
- 用戶可選擇遺言主題（感念/叮嚀/回憶）
- 用戶可選擇錄音或錄影模式
- 用戶可錄製、暫停、重錄、預覽遺言
- 用戶可設定觸發日期與收件人

### Non-Functional Requirements

- **Performance:** 
  - 法律查詢回應時間 < 2 秒 (P95)
  - LIFF 頁面載入時間 < 2 秒
  - 支援 100+ 並發查詢
- **Security:** 
  - 查詢記錄需去識別化，符合 PDPA
  - 遺言錄製需加密暫存
  - API 需加入速率限制
- **Usability:** 
  - 回應需清楚易懂，使用繁體中文
  - LIFF 介面色調柔和（米色/淡藍）
  - 介面簡潔，考慮年長用戶
- **Responsive Design:** 僅支援 LINE 平台（手機優先）

### Technical Constraints

- 必須使用現有的 Express.js 架構
- 必須整合現有的 LINE Webhook 路由
- 向量資料庫需支援免費層或低成本方案（開發階段）
- 必須符合 `.cursorrules` 中的 FHIR R4 與 TW Core IG 規範
- 必須符合 PDPA 隱私規範

---

## 6. Sprint Tasks Breakdown

### Task 1.1: 建立法律條文 RAG 向量資料庫

📄 **詳細任務文件**: [`tasks/sprint1-task1-rag-vector-database.md`](./sprint1-task1-rag-vector-database.md)

**Title:** 建立法律條文 RAG 向量資料庫系統

**Goal:** 建立針對台灣《病人自主權利法》與《安寧緩和醫療條例》的向量資料庫，支援語義搜尋，讓醫療社工與家屬能快速查詢相關法律條文。

**Story Points**: 13 | **優先級**: P0

**快速摘要**:
- 建立向量資料庫（Pinecone/Chroma）
- 處理法律文件並生成 Embeddings
- 實作語義搜尋 API
- 整合到 LINE Bot

**相關文件**: 
- 法律文件：`rag/laws`
- FHIR R4：`.docs/fhir-r4/`
- LINE Flex Messages：`.docs/line-flex-messages-spec.md`

---

### Task 1.2: 5 種臨床條件決策權力解釋功能

**Title:** 實作 5 種臨床條件決策權力查詢與解釋功能

**Goal:** 讓病患家屬能快速查詢特定臨床條件（末期、不可逆昏迷、永久植物人、極重度失智、其他）下的決策權力範圍，透過 Flex Message 圖表化呈現，降低決策焦慮。

**Story Points**: 8 | **優先級**: P0

**快速摘要**:
- 建立臨床條件知識庫（JSON）
- 實作條件查詢邏輯
- 建立 Flex Message 模板（決策權力矩陣）
- 整合到 LINE Bot

**相關文件**:
- 法律文件：`rag/laws`（病人自主權利法第 14 條）
- LINE Flex Messages：`.docs/line-flex-messages-spec.md`

---

### Task 1.3: LIFF 沉浸式介面設計

**Title:** 建立數位遺言錄製的 LIFF 沉浸式介面

**Goal:** 建立全螢幕、色調柔和的 LIFF 頁面，讓病患能專注錄製遺言，不受 LINE 聊天室干擾。

**Story Points**: 5 | **優先級**: P0

**快速摘要**:
- 建立 LIFF 全螢幕頁面
- 實作柔和色調設計（米色/淡藍）
- 整合 LINE LIFF SDK v2
- 實作響應式設計

**相關文件**:
- LIFF 文件：`.docs/line-api/liff/`
- SMART on FHIR：`.docs/smart-on-fhir/`

---

### Task 1.4: 主題選擇與多模態錄製功能

**Title:** 實作遺言主題選擇與多模態錄製功能

**Goal:** 讓病患能選擇遺言主題（感念/叮嚀/回憶）並選擇錄音或錄影模式，提供引導問題，提升錄製品質。

**Story Points**: 8 | **優先級**: P0

**快速摘要**:
- 實作主題選擇介面（3 種主題）
- 實作 MediaRecorder API 整合
- 實作錄音/錄影功能
- 實作引導問題顯示
- 實作上傳功能

**相關文件**:
- LIFF 文件：`.docs/line-api/liff/`
- MediaRecorder API（需補充文件）

---

### Task 1.5: 定時觸發設定機制（基礎版）

**Title:** 實作遺言定時觸發設定機制（基礎版）

**Goal:** 讓病患能設定在特定日期自動傳送遺言給指定收件人，實現「永恆的道別」核心價值。

**Story Points**: 8 | **優先級**: P0

**快速摘要**:
- 建立觸發設定資料模型
- 實作 Cron Job 或 Queue System (Bull/BullMQ)
- 實作觸發日期驗證
- 整合 LINE Messaging API 發送
- 實作「立即發送」測試功能

**相關文件**:
- LINE Messaging API：`.docs/line-api/messaging-api/`
- Cron/Queue 系統文件（需補充）

---

## 7. Data & Database Changes

### Database Schema Changes

**向量資料庫（Task 1.1）:**
- 集合/索引：`legal_documents`
- 欄位：`id`, `chunk_text`, `embedding`, `metadata`

**觸發設定（Task 1.5，Sprint 1 可用檔案或 SQLite）:**
```sql
CREATE TABLE legacy_triggers (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL,
  trigger_date DATETIME NOT NULL,
  recipient_ids TEXT NOT NULL, -- JSON array
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_trigger_date (trigger_date, status)
);
```

### Data Model Updates

見各任務文件的詳細資料模型定義。

### Data Migration Plan

1. **法律文件處理（Task 1.1）**:
   - 備份 `rag/laws` 文件
   - 讀取並清理法律文件
   - 分割為 Chunks
   - 生成 Embeddings
   - 存入向量資料庫

2. **臨床條件知識庫（Task 1.2）**:
   - 建立 JSON 知識庫檔案
   - 與醫療法律顧問確認內容

3. **遺言錄製資料（Task 1.4）**:
   - Sprint 1 先做基本上傳，暫存於檔案系統
   - Sprint 2 升級為加密儲存

---

## 8. API & Backend Changes

### Data Access Pattern Rules

- **RAG 服務**: `src/services/ragService.js` - 向量資料庫操作
- **文件處理服務**: `src/services/documentProcessor.js` - 法律文件處理
- **臨床條件服務**: `src/services/clinicalConditionService.js` - 條件查詢
- **遺言服務**: `src/services/legacyService.js` - 遺言錄製與觸發
- **法律查詢路由**: `src/routes/legal.js` - 法律查詢 API
- **臨床條件路由**: `src/routes/clinical.js` - 臨床條件 API
- **遺言路由**: `src/routes/legacy.js` - 遺言 API
- **LINE Webhook 整合**: `src/routes/webhook.js` - 整合所有功能

### Server Actions

**法律查詢 API（Task 1.1）:**
- `POST /api/legal/query` - 執行法律條文查詢
- `POST /api/legal/ingest` - 重新建立向量資料庫（管理員）

**臨床條件 API（Task 1.2）:**
- `GET /api/clinical/conditions` - 取得所有臨床條件列表
- `POST /api/clinical/query` - 查詢特定條件的決策權力

**遺言 API（Task 1.4, 1.5）:**
- `POST /api/legacy/upload` - 上傳遺言錄製
- `POST /api/legacy/trigger` - 設定觸發條件
- `GET /api/legacy/triggers` - 查詢觸發設定

---

## 9. Frontend Changes

### New Components

**LIFF 頁面（Task 1.3, 1.4）:**
- `liff/legacy-recording.html` - 遺言錄製主頁面
- `liff/js/recording.js` - 錄製功能邏輯
- `liff/css/legacy.css` - 樣式表（柔和色調）

### Page Updates

- 無（新功能，無需修改現有頁面）

### State Management

- LINE Bot 使用會話狀態管理（可選 Redis 或記憶體）
- LIFF 使用 LocalStorage 暫存錄製狀態

---

## 10. Implementation Plan

### Phase 1: 法律諮詢基礎（Day 1-6）

**Task 1.1: RAG 向量資料庫（Day 1-4）**
- [ ] 選擇向量資料庫並設定
- [ ] 處理法律文件並建立向量
- [ ] 實作查詢 API
- [ ] 整合到 LINE Bot

**Task 1.2: 臨床條件查詢（Day 5-6）**
- [ ] 建立知識庫
- [ ] 實作查詢邏輯
- [ ] 建立 Flex Message 模板
- [ ] 整合到 LINE Bot

### Phase 2: 遺言錄製基礎（Day 7-12）

**Task 1.3: LIFF 介面（Day 7-8）**
- [ ] 建立 LIFF 頁面結構
- [ ] 實作全螢幕模式
- [ ] 實作柔和色調設計

**Task 1.4: 錄製功能（Day 9-11）**
- [ ] 實作主題選擇
- [ ] 實作 MediaRecorder 整合
- [ ] 實作錄音/錄影功能
- [ ] 實作上傳功能

**Task 1.5: 觸發機制（Day 12）**
- [ ] 建立觸發設定資料模型
- [ ] 實作 Cron Job 或 Queue
- [ ] 整合 LINE Messaging API

### Phase 3: 測試與優化（Day 13-14）

- [ ] 單元測試
- [ ] 整合測試
- [ ] 效能測試
- [ ] 用戶測試（與醫療社工）
- [ ] 文件更新

---

## 11. File Structure & Organization

### 新檔案

```
src/
  services/
    ragService.js                    # RAG 服務（Task 1.1）
    documentProcessor.js             # 文件處理（Task 1.1）
    clinicalConditionService.js      # 臨床條件服務（Task 1.2）
    legacyService.js                 # 遺言服務（Task 1.4, 1.5）
  routes/
    legal.js                         # 法律查詢 API（Task 1.1）
    clinical.js                      # 臨床條件 API（Task 1.2）
    legacy.js                        # 遺言 API（Task 1.4, 1.5）
  models/
    legalDocument.js                 # 法律文件模型（Task 1.1）
    clinicalCondition.js             # 臨床條件模型（Task 1.2）
    legacyTrigger.js                 # 觸發設定模型（Task 1.5）
  utils/
    embeddings.js                    # Embedding 生成（Task 1.1）
  scripts/
    ingestLegalDocuments.js          # 文件匯入 CLI（Task 1.1）
liff/
  legacy-recording.html              # 遺言錄製頁面（Task 1.3, 1.4）
  js/
    recording.js                     # 錄製邏輯（Task 1.4）
  css/
    legacy.css                       # 樣式表（Task 1.3）
tests/
  services/
    ragService.test.js
    clinicalConditionService.test.js
  routes/
    legal.test.js
    clinical.test.js
    legacy.test.js
```

### 修改檔案

- `src/routes/webhook.js` - 整合所有新功能
- `src/utils/flexMessages.js` - 新增 Flex Message 模板
- `package.json` - 新增依賴套件
- `.env.example` - 新增環境變數
- `README.md` - 更新文件

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **依任務順序開發**
   - Task 1.1 → 1.2（法律相關功能）
   - Task 1.3 → 1.4 → 1.5（遺言相關功能）

2. **每個任務完成後驗證**
   - 單元測試通過
   - 整合測試通過
   - 功能演示驗證

3. **遵循現有程式碼風格**
   - ES6+，async/await
   - ES Modules
   - JSDoc 註解

4. **符合規範**
   - FHIR R4 與 TW Core IG
   - PDPA 隱私規範
   - `.cursorrules` 規範

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到阻塞問題立即提出
- 技術決策需說明理由
- 重要變更需先確認

### Code Quality Standards

- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的 HTTP 狀態碼）
- 程式碼需通過 ESLint 檢查
- 單元測試覆蓋率 > 70%

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**效能影響:**
- 向量搜尋可能成為瓶頸，需監控回應時間
- Embedding API 可能有使用成本，需優化批次處理
- LIFF 頁面需優化載入速度

**成本影響:**
- OpenAI Embedding API 成本
- 向量資料庫成本（Pinecone 免費層有限制）
- LINE Messaging API 訊息發送成本

**維護影響:**
- 法律文件更新時需重新建立向量
- 需定期驗證查詢準確性
- Cron Job 需監控執行狀態

**用戶體驗影響:**
- 查詢結果需準確且易懂
- LIFF 介面需流暢且易用
- 需提供清晰的錯誤訊息

**安全性影響:**
- 查詢記錄需去識別化
- 遺言錄製需暫存加密（Sprint 1 基礎，Sprint 2 完善）
- API 需加入速率限制

**整合影響:**
- 需與現有 LINE Bot 流程整合
- 需考慮與其他 Epic 的整合（未來擴展）

---

## 14. Documentation References

### 現有文件位置

**FHIR & SMART on FHIR:**
- `.docs/fhir-r4/` - FHIR R4 完整規格
- `.docs/smart-on-fhir/` - SMART App Launch Framework
- `.docs/tw-core-ig/` - TW Core Implementation Guide

**LINE API:**
- `.docs/line-api/messaging-api/` - LINE Messaging API
- `.docs/line-api/liff/` - LIFF 文件
- `.docs/line-flex-messages-spec.md` - Flex Messages 規格

**法律文件:**
- `rag/laws` - 法律條文（RAG 訓練用）

### 需要補充的文件

見「15. Missing Documentation」章節

---

## 15. Missing Documentation

以下文件需補充至 `.docs/` 目錄：

### 向量資料庫與 RAG

- [ ] RAG (Retrieval-Augmented Generation) 最佳實踐指南
- [ ] Pinecone 使用指南（或 Chroma/Weaviate）
- [ ] OpenAI Embeddings API 文件
- [ ] 文字分割與 Chunking 策略

### MediaRecorder API

- [ ] MediaRecorder API 瀏覽器相容性文件
- [ ] 音訊/視訊錄製最佳實踐
- [ ] 檔案格式與編碼建議

### 定時任務與 Queue

- [ ] Node.js Cron Jobs 指南（node-cron）
- [ ] Bull/BullMQ Queue System 文件
- [ ] 定時任務最佳實踐

### 其他

- [ ] IndexedDB 使用指南（離線錄製暫存）
- [ ] 檔案上傳與處理最佳實踐

---

## 16. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能

### Progress Indicators

- Task 完成率：5/5 = 100%
- 測試覆蓋率：> 70%
- 效能指標：回應時間 < 2 秒
- 準確性指標：> 90% (醫療社工驗證)

---

**Sprint 負責人**: [待指派]  
**預計完成時間**: Sprint 1 (Week 1-2)  
**總 Story Points**: 29  
**優先級**: P0 (Must Have)

