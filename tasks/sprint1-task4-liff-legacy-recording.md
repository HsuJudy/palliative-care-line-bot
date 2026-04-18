# Task 1.4: LIFF 沉浸式介面設計與主題選擇多模態錄製

## 1. Task Overview

### Task Title

**Title:** LIFF 沉浸式遺言錄製介面與主題選擇多模態錄製功能

### Goal Statement

**Goal:** 建立全螢幕、色調柔和的 LIFF 介面，讓病患能在專注、不受干擾的環境下錄製遺言。提供 3 種主題選擇（感念篇、叮嚀篇、回憶篇）與多模態錄製功能（錄音/錄影），支援暫停、重錄、儲存草稿，實現「永恆的道別」核心價值。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 需儲存錄製草稿（可選資料庫）
- **UI & Styling:** LINE LIFF SDK v2, HTML5/CSS3, MediaRecorder API
- **Authentication:** LINE LIFF SDK, SMART on FHIR
- **Key Architectural Patterns:** SPA (Single Page Application), Progressive Web App

### Current State

- 現有 Express.js 伺服器架構 (`server.js`)
- LIFF 基礎架構存在 (`liff/index.html`, `liff/js/smart-launch.js`)
- LINE Webhook 路由已建立 (`src/routes/webhook.js`)
- 尚未建立遺言錄製 LIFF 頁面
- 尚未建立主題選擇功能
- 尚未建立多模態錄製功能

---

## 3. Context & Problem Definition

### Problem Statement

病患在錄製遺言時，需要專注、不受干擾的環境。目前 LINE 聊天室環境容易受到訊息干擾，且缺乏引導性的主題選擇與多模態錄製功能。建立沉浸式 LIFF 介面可提供全螢幕、色調柔和的錄製環境，主題選擇可引導病患思考遺言內容，多模態錄製（錄音/錄影）可滿足不同情境需求。

**用戶痛點**:
- LINE 聊天室環境容易受到訊息干擾
- 缺乏引導性的主題選擇
- 無法選擇錄音或錄影模式
- 錄製過程中無法暫停、重錄、儲存草稿

**為什麼現在需要解決**:
- EPIC-5 的核心功能，必須在 MVP 完成
- 提供良好的用戶體驗，提升完成率
- 為後續 AI 功能（降噪、轉錄）奠定基礎

### Success Criteria

- [ ] LIFF 全螢幕模式運作正常
- [ ] 色調柔和（米色 #F5F5DC 或淡藍 #E6F3FF）
- [ ] 無 LINE 聊天室訊息干擾
- [ ] 響應式設計（手機、平板）
- [ ] 載入時間 < 2 秒
- [ ] 3 種主題選擇：感念篇、叮嚀篇、回憶篇
- [ ] 每種主題提供引導問題範例
- [ ] 支援錄音模式（Audio）
- [ ] 支援錄影模式（Video）
- [ ] 錄製中可暫停、重錄、儲存草稿
- [ ] 錄製完成後可預覽
- [ ] LIFF 頁面跳出率 < 20%

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（MVP 階段）
- **Breaking Changes:** 無（新功能，不影響現有系統）
- **Data Handling:** 錄製草稿需暫存（LocalStorage/IndexedDB），錄製完成後上傳至伺服器
- **User Base:** 病患（50-80 歲，技術能力低-中）
- **Priority:** 用戶體驗優先，需確保介面簡單易用

---

## 5. Technical Requirements

### Functional Requirements

**LIFF 沉浸式介面 (EPIC-5.1):**
- 系統可進入全螢幕模式（LIFF 全螢幕 API）
- 系統可設定色調柔和（米色 #F5F5DC 或淡藍 #E6F3FF）
- 系統可隱藏 LINE 聊天室訊息（LIFF 全螢幕模式）
- 系統可響應式設計（手機、平板）
- 系統可快速載入（< 2 秒）

**主題選擇與多模態錄製 (EPIC-5.2):**
- 用戶可選擇 3 種主題：感念篇、叮嚀篇、回憶篇
- 系統可為每種主題提供引導問題範例
- 用戶可選擇錄音模式（Audio）
- 用戶可選擇錄影模式（Video）
- 用戶可在錄製中暫停
- 用戶可在錄製中重錄
- 用戶可儲存草稿（LocalStorage/IndexedDB）
- 用戶可預覽錄製內容
- 系統可上傳錄製檔案至伺服器

### Non-Functional Requirements

- **Performance:** 頁面載入時間 < 2 秒，錄製響應時間 < 100ms
- **Security:** 錄製檔案需加密傳輸（HTTPS），符合 PDPA
- **Usability:** 介面需簡單易用，適合年長用戶，使用繁體中文
- **Responsive Design:** 支援手機、平板，適配不同螢幕尺寸
- **Theme Support:** 色調柔和（米色/淡藍），符合安寧照護情境
- **Accessibility:** 支援語音提示，考慮視力不佳用戶

### Technical Constraints

- 必須使用 LINE LIFF SDK v2
- 必須使用 MediaRecorder API
- 必須整合現有 `liff/js/smart-launch.js`
- 必須符合 `.cursorrules` 中的規範（繁體中文，溫暖色調）
- 必須支援離線錄製（網路恢復後自動上傳）

---

## 6. Data & Database Changes

### Database Schema Changes

**錄製草稿表（可選，用於伺服器端儲存）:**
```sql
CREATE TABLE legacy_drafts (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  theme VARCHAR(50), -- 'gratitude', 'reminder', 'memory'
  recording_mode VARCHAR(20), -- 'audio', 'video'
  draft_data TEXT, -- JSON 格式，儲存錄製 metadata
  file_url VARCHAR(500), -- 錄製檔案 URL（加密）
  status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'completed'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);
```

### Data Model Updates

```javascript
// src/models/legacyRecording.js
export interface LegacyRecording {
  id: string;
  userId: string;
  theme: 'gratitude' | 'reminder' | 'memory';
  recordingMode: 'audio' | 'video';
  fileUrl: string;
  duration: number; // seconds
  fileSize: number; // bytes
  status: 'draft' | 'completed' | 'uploaded';
  createdAt: Date;
  updatedAt: Date;
}

export interface RecordingTheme {
  id: 'gratitude' | 'reminder' | 'memory';
  name: string; // '感念篇', '叮嚀篇', '回憶篇'
  description: string;
  guideQuestions: string[];
  color: string; // '#F5F5DC' or '#E6F3FF'
}

export interface RecordingDraft {
  id: string;
  userId: string;
  theme: string;
  recordingMode: string;
  blob: Blob; // 錄製檔案 Blob
  metadata: {
    duration: number;
    fileSize: number;
    mimeType: string;
  };
  savedAt: Date;
}
```

### Data Migration Plan

- 無（新功能，無需遷移）
- 建立錄製草稿表（可選）

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- **遺言錄製服務**: `src/services/legacyRecordingService.js` - 處理錄製檔案上傳與管理
- **主題服務**: `src/services/themeService.js` - 處理主題資料與引導問題
- **遺言路由**: `src/routes/legacy.js` - 新增遺言錄製 API
- **LIFF 路由**: `server.js` - 新增 LIFF 頁面路由

### Server Actions

**POST /api/legacy/upload**
- **描述**: 上傳遺言錄製檔案
- **輸入**: 
  ```json
  {
    "userId": "U1234567890abcdef",
    "theme": "gratitude",
    "recordingMode": "audio",
    "file": "FormData (multipart/form-data)"
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success",
    "recordingId": "rec_123456",
    "fileUrl": "https://...",
    "duration": 300,
    "fileSize": 5242880
  }
  ```

**POST /api/legacy/draft/save**
- **描述**: 儲存錄製草稿
- **輸入**: 
  ```json
  {
    "userId": "U1234567890abcdef",
    "theme": "gratitude",
    "recordingMode": "audio",
    "draftData": {...}
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success",
    "draftId": "draft_123456"
  }
  ```

**GET /api/legacy/themes**
- **描述**: 取得主題列表與引導問題
- **輸出**: 
  ```json
  {
    "themes": [
      {
        "id": "gratitude",
        "name": "感念篇",
        "description": "表達對家人的感謝與愛",
        "guideQuestions": [
          "你最想感謝誰？",
          "你想對家人說什麼？"
        ],
        "color": "#F5F5DC"
      }
    ]
  }
  ```

### Database Queries

- 查詢錄製草稿：`SELECT * FROM legacy_drafts WHERE user_id = ? AND status = 'draft'`
- 儲存錄製草稿：`INSERT INTO legacy_drafts (...) VALUES (...)`

---

## 8. Frontend Changes

### New Components

**LIFF 頁面:**
- `liff/legacy-recording.html` - 遺言錄製主頁面
- `liff/js/legacy-recording.js` - 錄製邏輯
- `liff/css/legacy-recording.css` - 錄製頁面樣式

**功能模組:**
- 主題選擇元件
- 錄製模式選擇元件
- 錄製控制元件（開始、暫停、停止、重錄）
- 預覽元件

### Page Updates

- `liff/index.html` - 可能需要更新導航連結

### State Management

- 使用 LocalStorage 暫存錄製狀態
- 使用 IndexedDB 暫存錄製檔案（離線支援）
- 使用 LIFF SDK 取得用戶資訊

---

## 9. Implementation Plan

### Phase 1: LIFF 基礎架構 (Day 1-2)

- [ ] 更新 `liff/index.html`（如需要）
- [ ] 建立 `liff/legacy-recording.html`
- [ ] 整合 LINE LIFF SDK v2
- [ ] 實作全螢幕模式
- [ ] 設定色調柔和（米色/淡藍）
- [ ] 實作響應式設計
- [ ] 測試 LIFF 頁面載入速度（目標 < 2 秒）

### Phase 2: 主題選擇功能 (Day 3)

- [ ] 建立 `src/services/themeService.js`
- [ ] 定義 3 種主題資料結構
  - 感念篇、叮嚀篇、回憶篇
- [ ] 定義引導問題範例
- [ ] 建立主題選擇 UI 元件
- [ ] 實作主題選擇邏輯
- [ ] 建立 `GET /api/legacy/themes` API
- [ ] 測試主題選擇功能

### Phase 3: 多模態錄製功能 (Day 4-6)

- [ ] 建立 `liff/js/legacy-recording.js`
- [ ] 實作 MediaRecorder API 整合
  - 取得音訊/視訊權限
  - 初始化 MediaRecorder
- [ ] 實作錄音模式
- [ ] 實作錄影模式
- [ ] 實作錄製控制（開始、暫停、停止）
- [ ] 實作重錄功能
- [ ] 實作預覽功能
- [ ] 測試錄製功能

### Phase 4: 草稿儲存與上傳 (Day 7)

- [ ] 實作 LocalStorage 草稿儲存
- [ ] 實作 IndexedDB 離線錄製暫存
- [ ] 實作草稿載入功能
- [ ] 建立 `POST /api/legacy/draft/save` API
- [ ] 建立 `POST /api/legacy/upload` API
- [ ] 實作檔案上傳邏輯
- [ ] 實作上傳進度顯示
- [ ] 測試草稿儲存與上傳

### Phase 5: UI/UX 優化 (Day 8)

- [ ] 建立 `liff/css/legacy-recording.css`
- [ ] 實作溫暖色調設計
- [ ] 實作響應式設計
- [ ] 實作錄製進度指示
- [ ] 實作錯誤處理與提示
- [ ] 優化載入速度
- [ ] 測試不同裝置顯示效果

### Phase 6: 整合與測試 (Day 9-10)

- [ ] 整合到 LINE Bot（提供 LIFF URL）
- [ ] 更新 `src/routes/webhook.js`
- [ ] 建立 Flex Message 引導卡片
- [ ] **單元測試**
  - `src/services/themeService.test.js`
  - `src/services/legacyRecordingService.test.js`
- [ ] **整合測試**
  - LIFF 頁面端到端測試
  - 錄製上傳流程測試
- [ ] **用戶測試**
  - 與年長用戶測試（可用性測試）
  - 測試不同裝置（手機、平板）
- [ ] **效能測試**
  - 頁面載入時間測試（目標 < 2 秒）
  - 錄製響應時間測試
- [ ] **文件更新**
  - API 文件
  - README 更新

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能

### Progress Indicators

- Phase 完成率：6/6 = 100%
- 測試覆蓋率：> 70%
- 頁面載入時間：< 2 秒
- LIFF 頁面跳出率：< 20%

---

## 11. File Structure & Organization

### 新檔案

```
liff/
  legacy-recording.html             # 遺言錄製主頁面
  js/
    legacy-recording.js              # 錄製邏輯
  css/
    legacy-recording.css             # 錄製頁面樣式
src/
  services/
    legacyRecordingService.js       # 遺言錄製服務
    themeService.js                  # 主題服務
  routes/
    legacy.js                        # 遺言錄製 API 路由（更新）
  models/
    legacyRecording.js              # 資料模型定義
tests/
  services/
    legacyRecordingService.test.js
    themeService.test.js
  integration/
    legacy-recording.e2e.test.js     # 端到端測試
```

### 修改檔案

- `liff/index.html` - 可能需要更新導航連結
- `src/routes/webhook.js` - 整合遺言錄製引導功能
- `src/utils/flexMessages.js` - 新增遺言錄製引導 Flex Message 模板
- `server.js` - 新增 LIFF 頁面路由
- `package.json` - 新增依賴套件（如需要）

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先建立 LIFF 基礎架構**
   - 整合 LINE LIFF SDK v2
   - 實作全螢幕模式
   - 設定色調柔和
   - 測試頁面載入速度

2. **實作主題選擇功能**
   - 定義主題資料結構
   - 建立主題選擇 UI
   - 實作引導問題顯示

3. **實作多模態錄製功能**
   - 整合 MediaRecorder API
   - 實作錄音/錄影模式
   - 實作錄製控制（開始、暫停、停止、重錄）
   - 實作預覽功能

4. **實作草稿儲存與上傳**
   - 實作 LocalStorage/IndexedDB 暫存
   - 實作檔案上傳邏輯
   - 實作上傳進度顯示

5. **優化 UI/UX 並測試**
   - 優化介面設計（溫暖色調、響應式）
   - 測試不同裝置
   - 與年長用戶進行可用性測試

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到阻塞問題立即提出（MediaRecorder API 相容性、LIFF SDK 問題）
- 技術決策需說明理由（為什麼選擇這個方案）
- 重要變更需先確認（UI 設計變更、錄製流程變更）

### Code Quality Standards

- 遵循現有程式碼風格（ES6+，async/await，ES Modules）
- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的錯誤提示）
- 符合 `.cursorrules` 中的規範（繁體中文，溫暖色調，PDPA 合規）
- 程式碼需通過 ESLint 檢查
- 單元測試覆蓋率 > 70%

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**效能影響:**
- 頁面載入時間需 < 2 秒，需優化資源載入
- 錄製檔案上傳可能成為瓶頸，需實作進度顯示
- 大量錄製檔案需考慮儲存成本

**成本影響:**
- 檔案儲存成本（音訊/視訊檔案）
- 如使用雲端儲存（AWS S3），可能有成本
- 需評估本地儲存替代方案

**維護影響:**
- MediaRecorder API 在不同瀏覽器可能有相容性問題，需持續測試
- LIFF SDK 更新時需測試相容性
- 主題內容需定期更新（根據用戶回饋）

**用戶體驗影響:**
- 介面需簡單易用，適合年長用戶
- 錄製流程需順暢，避免過多步驟
- 錯誤處理需友善，提供清楚提示

**安全性影響:**
- 錄製檔案需加密傳輸，符合 PDPA
- 草稿資料需加密儲存（LocalStorage/IndexedDB）
- 需實作自動清理機制（PDPA 合規）

**整合影響:**
- 需與後續任務整合（Task 2.1: AI 降噪、Task 2.2: 轉錄與情緒分析）
- 需與觸發機制整合（Task 2.4: 觸發提醒機制）
- 需考慮與其他 Epic 的整合

---

**任務負責人**: [待指派]  
**預計完成時間**: Sprint 1 (Week 1-2, Day 13-16)  
**Story Points**: 13 (EPIC-5.1: 5 pts + EPIC-5.2: 8 pts)  
**優先級**: P0 (Must Have)

**備註**: 此任務涵蓋 EPIC-5.1 與 EPIC-5.2，為 EPIC-5 的核心功能，必須在 MVP 完成。

