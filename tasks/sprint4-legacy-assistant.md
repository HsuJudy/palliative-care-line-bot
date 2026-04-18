# Task 4: 遺願清單助理 (Legacy Assistant)

## 1. Task Overview

### Task Title

**Title:** 實作遺願清單助理功能 - 對話式人生回憶錄整理與身後事處理

### Goal Statement

**Goal:** 透過對話式介面協助病患整理人生回憶錄、預約告別式風格、處理社群帳號遺產，讓病患能在生命最後階段留下珍貴回憶給家人，並確保身後事符合個人意願，實踐「好死（Good Death）」的尊嚴與自主。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 需建立資料庫儲存回憶錄與身後事設定（建議 SQLite 或 PostgreSQL）
- **UI & Styling:** LINE Messaging API, Flex Messages, LIFF (LINE Front-end Framework)
- **Authentication:** LINE OAuth, SMART on FHIR
- **Key Architectural Patterns:** RESTful API, Conversational AI, State Machine (對話流程管理)

### Current State

- 現有 Express.js 伺服器架構 (`server.js`)
- LINE Webhook 路由已建立 (`src/routes/webhook.js`)
- LIFF 基礎架構存在 (`liff/index.html`, `liff/js/smart-launch.js`)
- Flex Messages 工具已建立 (`src/utils/flexMessages.js`)
- 尚未建立對話式回憶錄整理功能
- 尚未建立身後事處理功能
- 尚未建立資料庫儲存機制

---

## 3. Context & Problem Definition

### Problem Statement

病患在生命最後階段希望留下珍貴回憶給家人，並確保身後事符合個人意願，但目前缺乏系統化的工具協助。手動整理回憶錄耗時且容易遺漏重要內容，身後事安排（告別式風格、社群帳號處理）也缺乏指引。建立對話式助理可引導病患逐步完成這些重要任務，降低心理負擔並提升完成率。

### Success Criteria

- [ ] 對話式回憶錄整理功能完成，支援 5-10 個引導問題
- [ ] 支援文字與語音輸入（語音需轉文字）
- [ ] 自動生成結構化回憶錄（Markdown 格式）
- [ ] 告別式風格選擇功能完成（至少 3 種風格：簡約、傳統、環保）
- [ ] 社群帳號遺產處理指引完成（至少支援 Facebook, LINE, Instagram）
- [ ] 提供「數位遺產委託書」範本下載
- [ ] 完成率 > 50% (開始後完成至少一項)
- [ ] 平均完成時間 < 30 分鐘
- [ ] 用戶回饋「有意義」比例 > 80%
- [ ] 告別式預約轉換率 > 20%

---

## 4. Development Mode Context

### Development Mode Context

- **🚨 Project Stage:** 新功能開發（MVP 階段）
- **Breaking Changes:** 可接受（新功能，不影響現有系統）
- **Data Handling:** 需建立新資料表儲存回憶錄與身後事設定，資料需加密儲存符合 PDPA
- **User Base:** 病患（50-80 歲，技術能力低-中），情緒敏感，需溫暖、同理的對話設計
- **Priority:** 用戶體驗優先，需與心理師合作設計對話腳本

---

## 5. Technical Requirements

### Functional Requirements

**Story 4.1: 對話式人生回憶錄整理**
- 用戶可透過 LINE Bot 啟動回憶錄整理流程
- 系統可引導用戶回答 5-10 個問題（例如：最珍貴的回憶、想對家人說的話、人生重要時刻等）
- 用戶可使用文字或語音輸入回答
- 系統可將語音轉換為文字（使用 LINE Speech API 或第三方服務）
- 系統可自動生成結構化回憶錄（Markdown 格式）
- 用戶可預覽、編輯、儲存草稿
- 用戶可匯出回憶錄為 PDF（可選，Sprint 4 先做基本格式）
- 用戶可設定回憶錄的收件人與觸發條件（連結到遺言觸發機制）

**Story 4.2: 告別式風格預約與社群帳號遺產處理**
- 用戶可選擇告別式風格（簡約、傳統、環保、客製化等）
- 用戶可填寫告別式預約資訊（日期、地點、參與者等）
- 系統可儲存預約資訊（可連結第三方服務，Sprint 4 先做基本儲存）
- 用戶可查看社群帳號遺產處理指引（Facebook, LINE, Instagram）
- 系統可提供「數位遺產委託書」範本下載
- 系統可提醒用戶設定「紀念帳號」或「刪除帳號」
- 用戶可記錄社群帳號資訊與處理意願

### Non-Functional Requirements

- **Performance:** 對話回應時間 < 3 秒，語音轉文字 < 5 秒
- **Security:** 所有資料加密儲存，符合 PDPA，僅授權用戶可存取
- **Usability:** 對話需溫暖、同理，使用繁體中文，避免過於技術性的用語
- **Responsive Design:** 僅支援 LINE 平台（手機優先）
- **Accessibility:** 支援語音輸入，考慮年長用戶使用習慣

### Technical Constraints

- 必須使用現有的 Express.js 架構
- 必須整合現有的 LINE Webhook 路由
- 必須使用 LINE Messaging API 與 Flex Messages
- 對話流程需使用狀態機管理（避免複雜的 if-else）
- 必須符合 `.cursorrules` 中的規範（繁體中文，溫暖色調，PDPA 合規）
- 社群帳號遺產處理需提供指引，不直接操作第三方 API（隱私與安全考量）

---

## 6. Data & Database Changes

### Database Schema Changes

**新資料表：`life_memoirs`**
```sql
CREATE TABLE life_memoirs (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  title VARCHAR(255),
  content TEXT, -- Markdown 格式
  status VARCHAR(50) DEFAULT 'draft', -- draft, completed, archived
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**新資料表：`memoir_questions`**
```sql
CREATE TABLE memoir_questions (
  id VARCHAR(255) PRIMARY KEY,
  memoir_id VARCHAR(255) NOT NULL,
  question_text TEXT NOT NULL,
  answer_text TEXT,
  answer_audio_url VARCHAR(500), -- 語音檔案 URL
  question_order INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (memoir_id) REFERENCES life_memoirs(id)
);
```

**新資料表：`funeral_preferences`**
```sql
CREATE TABLE funeral_preferences (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  style VARCHAR(50), -- simple, traditional, eco-friendly, custom
  preferred_date DATE,
  location VARCHAR(255),
  notes TEXT,
  status VARCHAR(50) DEFAULT 'draft', -- draft, confirmed
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**新資料表：`digital_legacy`**
```sql
CREATE TABLE digital_legacy (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  platform VARCHAR(50) NOT NULL, -- facebook, line, instagram, etc.
  account_info TEXT, -- 加密儲存
  action_preference VARCHAR(50), -- memorialize, delete, transfer
  delegate_name VARCHAR(255),
  delegate_contact TEXT, -- 加密儲存
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**新資料表：`conversation_states`**
```sql
CREATE TABLE conversation_states (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  flow_type VARCHAR(50) NOT NULL, -- memoir, funeral, digital_legacy
  current_step INTEGER DEFAULT 0,
  state_data JSON, -- 儲存對話狀態
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### Data Model Updates

```javascript
// src/models/lifeMemoir.js
export interface LifeMemoir {
  id: string;
  userId: string;
  title: string;
  content: string; // Markdown format
  status: 'draft' | 'completed' | 'archived';
  questions: MemoirQuestion[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoirQuestion {
  id: string;
  memoirId: string;
  questionText: string;
  answerText?: string;
  answerAudioUrl?: string;
  questionOrder: number;
  createdAt: Date;
}

// src/models/funeralPreference.js
export interface FuneralPreference {
  id: string;
  userId: string;
  style: 'simple' | 'traditional' | 'eco-friendly' | 'custom';
  preferredDate?: Date;
  location?: string;
  notes?: string;
  status: 'draft' | 'confirmed';
  createdAt: Date;
  updatedAt: Date;
}

// src/models/digitalLegacy.js
export interface DigitalLegacy {
  id: string;
  userId: string;
  platform: 'facebook' | 'line' | 'instagram' | 'other';
  accountInfo: string; // encrypted
  actionPreference: 'memorialize' | 'delete' | 'transfer';
  delegateName?: string;
  delegateContact?: string; // encrypted
  status: 'pending' | 'completed';
  createdAt: Date;
  updatedAt: Date;
}

// src/models/conversationState.js
export interface ConversationState {
  id: string;
  userId: string;
  flowType: 'memoir' | 'funeral' | 'digital_legacy';
  currentStep: number;
  stateData: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}
```

### Data Migration Plan

1. 建立新資料表（使用 migration 工具或手動 SQL）
2. 設定資料加密機制（敏感資料如帳號資訊需加密）
3. 建立索引以優化查詢效能（user_id, status 等）
4. 驗證資料完整性與安全性

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 回憶錄服務：`src/services/memoirService.js` - 處理回憶錄 CRUD 操作
- 身後事服務：`src/services/legacyService.js` - 處理告別式與數位遺產
- 對話流程服務：`src/services/conversationService.js` - 管理對話狀態機
- 語音處理服務：`src/services/speechService.js` - 處理語音轉文字
- 回憶錄路由：`src/routes/memoir.js` - 新增回憶錄 API
- 身後事路由：`src/routes/legacy.js` - 新增身後事 API
- LINE Webhook 整合：`src/routes/webhook.js` - 整合對話流程

### Server Actions

**回憶錄相關：**
- `POST /api/memoir/start` - 啟動回憶錄整理流程
  - 輸入：`{ userId: string }`
  - 輸出：`{ memoirId: string, firstQuestion: string }`
- `POST /api/memoir/answer` - 回答問題
  - 輸入：`{ memoirId: string, questionId: string, answer: string, audioUrl?: string }`
  - 輸出：`{ nextQuestion?: string, isComplete: boolean, memoirPreview?: string }`
- `GET /api/memoir/:id` - 取得回憶錄
  - 輸出：`LifeMemoir`
- `PUT /api/memoir/:id` - 更新回憶錄
  - 輸入：`{ title?: string, content?: string, status?: string }`
  - 輸出：`LifeMemoir`
- `POST /api/memoir/:id/export` - 匯出回憶錄為 PDF
  - 輸出：`{ pdfUrl: string }`

**身後事相關：**
- `POST /api/legacy/funeral/preference` - 建立告別式偏好
  - 輸入：`{ userId: string, style: string, preferredDate?: Date, location?: string, notes?: string }`
  - 輸出：`FuneralPreference`
- `GET /api/legacy/funeral/preference/:userId` - 取得告別式偏好
  - 輸出：`FuneralPreference`
- `POST /api/legacy/digital/account` - 記錄社群帳號資訊
  - 輸入：`{ userId: string, platform: string, accountInfo: string, actionPreference: string, delegateName?: string }`
  - 輸出：`DigitalLegacy`
- `GET /api/legacy/digital/accounts/:userId` - 取得所有社群帳號記錄
  - 輸出：`DigitalLegacy[]`
- `GET /api/legacy/digital/delegation-template` - 取得數位遺產委託書範本
  - 輸出：`{ templateUrl: string }`

**對話流程相關：**
- `POST /api/conversation/state` - 更新對話狀態
  - 輸入：`{ userId: string, flowType: string, currentStep: number, stateData: object }`
  - 輸出：`ConversationState`
- `GET /api/conversation/state/:userId/:flowType` - 取得對話狀態
  - 輸出：`ConversationState`

### Database Queries

- 使用 ORM 或直接 SQL 查詢
- 回憶錄查詢：依 user_id 與 status 查詢
- 對話狀態查詢：依 user_id 與 flow_type 查詢
- 需實作資料加密/解密邏輯（敏感欄位）

---

## 8. Frontend Changes

### New Components

**LIFF 頁面（回憶錄編輯）：**
- `liff/memoir-editor.html` - 回憶錄編輯頁面
- `liff/js/memoir-editor.js` - 編輯邏輯
- `liff/css/memoir.css` - 樣式表

**Flex Messages：**
- 回憶錄問題卡片（`src/utils/flexMessages.js` 新增）
- 告別式風格選擇卡片
- 社群帳號指引卡片

### Page Updates

- 無（主要透過 LINE Bot 對話介面）

### State Management

- 對話狀態使用資料庫儲存（`conversation_states` 表）
- 使用 Redis 或記憶體快取提升回應速度（可選）
- LIFF 頁面使用 LocalStorage 暫存編輯內容

---

## 9. Implementation Plan

**Phase 1: 資料庫與資料模型建立 (Day 1-2)**
- [ ] 設計資料庫 Schema
- [ ] 建立 migration 檔案
- [ ] 建立資料模型定義 (`src/models/`)
- [ ] 實作資料加密/解密工具
- [ ] 測試資料庫連線與基本 CRUD

**Phase 2: 對話流程狀態機開發 (Day 3-4)**
- [ ] 建立 `src/services/conversationService.js`
- [ ] 設計對話流程狀態機（回憶錄、告別式、數位遺產）
- [ ] 實作問題庫與引導邏輯
- [ ] 整合到 LINE Webhook
- [ ] 測試對話流程

**Phase 3: 回憶錄整理功能 (Day 5-7)**
- [ ] 建立 `src/services/memoirService.js`
- [ ] 建立 `src/routes/memoir.js`
- [ ] 實作問題引導邏輯（5-10 個問題）
- [ ] 實作 Markdown 生成邏輯
- [ ] 整合語音轉文字（LINE Speech API 或第三方）
- [ ] 建立 Flex Message 問題卡片
- [ ] 測試完整回憶錄流程

**Phase 4: 身後事處理功能 (Day 8-9)**
- [ ] 建立 `src/services/legacyService.js`
- [ ] 建立 `src/routes/legacy.js`
- [ ] 實作告別式風格選擇功能
- [ ] 實作社群帳號指引功能
- [ ] 建立「數位遺產委託書」範本（Markdown/PDF）
- [ ] 建立 Flex Message 選擇卡片
- [ ] 測試身後事流程

**Phase 5: LIFF 回憶錄編輯器（可選，Day 10）**
- [ ] 建立 `liff/memoir-editor.html`
- [ ] 實作 Markdown 編輯器
- [ ] 實作預覽功能
- [ ] 整合儲存 API
- [ ] 測試 LIFF 頁面

**Phase 6: 測試與優化 (Day 11-12)**
- [ ] 單元測試（服務層、路由層）
- [ ] 整合測試（完整對話流程）
- [ ] 用戶體驗測試（與心理師合作）
- [ ] 效能優化（回應時間、資料庫查詢）
- [ ] 安全性測試（資料加密、PDPA 合規）
- [ ] 文件更新

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能
- 記錄完成率、平均完成時間、用戶回饋等指標

---

## 11. File Structure & Organization

**新檔案:**
- `src/services/memoirService.js` - 回憶錄服務
- `src/services/legacyService.js` - 身後事服務
- `src/services/conversationService.js` - 對話流程服務
- `src/services/speechService.js` - 語音處理服務
- `src/routes/memoir.js` - 回憶錄 API 路由
- `src/routes/legacy.js` - 身後事 API 路由
- `src/models/lifeMemoir.js` - 回憶錄資料模型
- `src/models/funeralPreference.js` - 告別式偏好資料模型
- `src/models/digitalLegacy.js` - 數位遺產資料模型
- `src/models/conversationState.js` - 對話狀態資料模型
- `src/utils/memoirGenerator.js` - 回憶錄 Markdown 生成工具
- `src/utils/encryption.js` - 資料加密工具
- `liff/memoir-editor.html` - 回憶錄編輯器（可選）
- `liff/js/memoir-editor.js` - 編輯器邏輯（可選）
- `liff/css/memoir.css` - 編輯器樣式（可選）
- `templates/digital-legacy-delegation.md` - 數位遺產委託書範本
- `tests/services/memoirService.test.js` - 單元測試
- `tests/services/legacyService.test.js` - 單元測試
- `tests/routes/memoir.test.js` - API 測試
- `tests/routes/legacy.test.js` - API 測試
- `migrations/001_create_legacy_tables.sql` - 資料庫 migration

**修改檔案:**
- `src/routes/webhook.js` - 整合對話流程
- `src/utils/flexMessages.js` - 新增回憶錄與身後事 Flex Message 模板
- `package.json` - 新增依賴套件（資料庫、加密、PDF 生成等）
- `.env.example` - 新增環境變數（資料庫連線、加密金鑰等）

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**
1. 先建立資料庫 Schema 與資料模型
2. 實作對話流程狀態機（核心邏輯）
3. 實作回憶錄整理功能（Story 4.1）
4. 實作身後事處理功能（Story 4.2）
5. 整合到 LINE Bot 並測試完整流程
6. 優化用戶體驗與回應時間
7. 進行安全性與 PDPA 合規檢查

**對話腳本設計原則：**
- 與心理師合作設計問題，確保溫暖、同理
- 避免過於直接或刺激性的問題
- 提供「跳過」選項，尊重用戶意願
- 使用繁體中文，語氣溫和

**技術決策：**
- 對話狀態機使用資料庫儲存，支援中斷後繼續
- 語音轉文字優先使用 LINE Speech API，備選第三方服務
- 資料加密使用 AES-256，符合 PDPA 規範
- Markdown 生成使用模板引擎，確保格式一致

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到阻塞問題立即提出（特別是對話腳本設計、第三方 API 整合）
- 技術決策需說明理由
- 用戶體驗相關決策需與心理師確認

### Code Quality Standards

- 遵循現有程式碼風格（ES6+，async/await）
- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的 HTTP 狀態碼）
- 符合 `.cursorrules` 中的規範（FHIR R4，PDPA 合規，繁體中文）
- 對話相關程式碼需加入註解說明問題設計邏輯

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**效能影響：**
- 對話狀態查詢可能成為瓶頸，需建立索引並考慮快取
- 語音轉文字可能增加回應時間，需優化或使用非同步處理
- Markdown 生成與 PDF 匯出需考慮大量用戶同時使用的負載

**成本影響：**
- 語音轉文字 API 可能有使用成本，需監控使用量
- 資料庫儲存成本（回憶錄內容可能較大）
- PDF 生成服務成本（如使用第三方服務）

**維護影響：**
- 對話腳本需持續優化，需建立版本控制機制
- 社群平台政策變更時需更新指引
- 數位遺產委託書範本需定期檢視法律合規性

**用戶體驗影響：**
- 對話流程過長可能導致用戶放棄，需設計「儲存草稿」功能
- 情緒敏感話題需謹慎處理，避免造成用戶不適
- 需提供「暫停」與「稍後繼續」選項

**安全性影響：**
- 敏感資料（帳號資訊、聯絡方式）需嚴格加密
- 回憶錄內容涉及隱私，需確保僅授權用戶可存取
- 數位遺產委託書需確保完整性與不可篡改性

---

**🎯 Ready to Implement**

此任務涵蓋 Sprint 4 的兩個主要故事，需與心理師密切合作設計對話腳本，確保功能溫暖、同理且實用。

