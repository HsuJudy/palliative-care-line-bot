# Task 1.5: 定時觸發設定機制（基礎版）

## 1. Task Overview

### Task Title

**Title:** 實作遺言定時觸發設定機制（基礎版）

### Goal Statement

**Goal:** 讓病患能設定在特定日期自動傳送遺言給指定收件人，實現「永恆的道別」核心價值，確保遺言能在重要時刻準時送達。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** SQLite（開發）或檔案系統（Sprint 1），Sprint 2 升級為正式資料庫
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth
- **Key Architectural Patterns:** RESTful API, Scheduled Tasks (Cron/Queue), Event-Driven

### Current State

- Task 1.4 完成後將有遺言錄製與上傳功能
- 尚未建立觸發設定機制
- 尚未建立定時任務系統
- 尚未建立觸發發送邏輯

---

## 3. Context & Problem Definition

### Problem Statement

病患希望遺言能在特定時刻（如生日、紀念日、節日）自動傳送給家人，實現「永恆的道別」。需要一個可靠的定時觸發機制，確保遺言能在設定的日期準時送達，不會遺漏或延遲。

### Success Criteria

- [ ] 用戶可設定觸發日期（年/月/日）
- [ ] 用戶可指定收件人（LINE User ID）
- [ ] 系統可在觸發日期自動發送 Flex Message
- [ ] 觸發準確性 100%（測試環境）
- [ ] 支援「立即發送」選項（測試用）
- [ ] 觸發狀態可查詢
- [ ] 支援取消觸發（Sprint 1 基本，Sprint 2 完善）

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（MVP 階段）
- **Breaking Changes:** 無（新功能，建立在 Task 1.4 基礎上）
- **Data Handling:** 觸發設定暫存於 SQLite 或檔案系統（Sprint 1），Sprint 2 升級為正式資料庫
- **User Base:** 病患（50-80 歲，技術能力低-中）
- **Priority:** 可靠性優先，觸發準確性最重要

---

## 5. Technical Requirements

### Functional Requirements

- 用戶可設定觸發日期（年/月/日，時分可選）
- 用戶可指定收件人（一個或多個 LINE User ID）
- 系統可在觸發日期自動發送 Flex Message（包含遺言連結或訊息）
- 觸發前 7 天發送提醒給守門人（Sprint 1 先做基本觸發，提醒在 Sprint 2）
- 支援「立即發送」選項（測試用）
- 用戶可查詢觸發狀態（pending, sent, cancelled）
- 用戶可取消觸發（Sprint 1 基本支援）

### Non-Functional Requirements

- **Performance:** 觸發準確性 100%（測試環境），生產環境 > 99.9%
- **Reliability:** 系統需可靠，避免遺漏觸發，支援重試機制
- **Usability:** 日期選擇介面需易用（考慮年長用戶）
- **Responsive Design:** 僅支援 LINE 平台（手機優先）

### Technical Constraints

- 必須使用 Cron Job 或 Queue System（建議 BullMQ，參考 `.docs/backend/cron-jobs-queue.md`）
- 必須整合 LINE Messaging API
- 必須符合 `.cursorrules` 中的規範（繁體中文）
- Sprint 1 可用簡單方案（node-cron + SQLite），Sprint 2 升級為 BullMQ + 正式資料庫

---

## 6. Data & Database Changes

### Database Schema Changes

**SQLite 資料表（Sprint 1，Sprint 2 升級）:**

```sql
CREATE TABLE legacy_triggers (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL,
  user_id VARCHAR(255) NOT NULL,
  trigger_date DATETIME NOT NULL,
  recipient_ids TEXT NOT NULL, -- JSON array: ["U1234", "U5678"]
  status VARCHAR(20) DEFAULT 'pending', -- 'pending' | 'sent' | 'cancelled' | 'failed'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sent_at TIMESTAMP NULL,
  error_message TEXT NULL,
  INDEX idx_trigger_date (trigger_date, status),
  INDEX idx_user_id (user_id),
  INDEX idx_recording_id (recording_id)
);
```

### Data Model Updates

```javascript
// src/models/legacyTrigger.js
export interface LegacyTrigger {
  id: string;
  recordingId: string;
  userId: string;
  triggerDate: Date;
  recipientIds: string[]; // LINE User IDs
  status: 'pending' | 'sent' | 'cancelled' | 'failed';
  createdAt: Date;
  updatedAt: Date;
  sentAt?: Date;
  errorMessage?: string;
}

export interface LegacyTriggerRequest {
  recordingId: string;
  triggerDate: string; // ISO 8601 format
  recipientIds: string[];
}

export interface LegacyTriggerResponse {
  triggerId: string;
  status: string;
  triggerDate: string;
  recipientIds: string[];
}
```

### Data Migration Plan

- **無**（新功能，無需遷移）
- Sprint 2 升級時需遷移 SQLite 資料到正式資料庫

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- **遺言服務**: `src/services/legacyService.js` - 處理觸發設定與發送（擴展現有服務）
- **觸發服務**: `src/services/triggerService.js` - 處理定時觸發邏輯
- **遺言路由**: `src/routes/legacy.js` - 新增觸發相關 API

### Server Actions

**POST /api/legacy/trigger**
- **描述**: 設定遺言觸發條件
- **輸入**: 
  ```json
  {
    "recordingId": "rec_123456",
    "triggerDate": "2024-12-25T10:00:00Z",
    "recipientIds": ["U1234567890", "U0987654321"]
  }
  ```
- **輸出**: 
  ```json
  {
    "triggerId": "trigger_123456",
    "status": "pending",
    "triggerDate": "2024-12-25T10:00:00Z",
    "recipientIds": ["U1234567890", "U0987654321"]
  }
  ```
- **錯誤處理**: 400 (無效日期或收件人), 404 (錄製不存在), 500 (伺服器錯誤)

**GET /api/legacy/triggers**
- **描述**: 查詢用戶的觸發設定列表
- **輸入**: Query parameters: `?userId=xxx`
- **輸出**: 
  ```json
  {
    "triggers": [
      {
        "triggerId": "trigger_123456",
        "recordingId": "rec_123456",
        "triggerDate": "2024-12-25T10:00:00Z",
        "status": "pending",
        "recipientIds": ["U1234567890"]
      }
    ]
  }
  ```

**POST /api/legacy/trigger/:id/cancel**
- **描述**: 取消觸發設定
- **輸入**: `triggerId` (URL parameter)
- **輸出**: 
  ```json
  {
    "triggerId": "trigger_123456",
    "status": "cancelled"
  }
  ```

**POST /api/legacy/trigger/:id/send-now** (測試用)
- **描述**: 立即發送遺言（測試用）
- **輸入**: `triggerId` (URL parameter)
- **輸出**: 
  ```json
  {
    "triggerId": "trigger_123456",
    "status": "sent",
    "sentAt": "2024-01-01T12:00:00Z"
  }
  ```

### Database Queries

- **建立觸發**: `INSERT INTO legacy_triggers ...`
- **查詢觸發**: `SELECT * FROM legacy_triggers WHERE user_id = ? AND status = 'pending'`
- **更新觸發狀態**: `UPDATE legacy_triggers SET status = ?, sent_at = ? WHERE id = ?`
- **查詢待觸發**: `SELECT * FROM legacy_triggers WHERE trigger_date <= ? AND status = 'pending'`

---

## 8. Frontend Changes

### New Components

- **無**（LINE Bot 使用 Flex Messages，無傳統前端元件）
- **Flex Message 模板**: 觸發設定表單
- **Flex Message 模板**: 觸發狀態顯示
- **Flex Message 模板**: 遺言發送通知（收件人收到）

### Page Updates

- **無**（LINE Bot 介面）

### State Management

- LINE Bot 會話狀態（記住用戶設定的觸發條件）

---

## 9. Implementation Plan

### Phase 1: 資料模型與 API 開發 (Day 1-2)

- [ ] 建立 `src/models/legacyTrigger.js`
- [ ] 建立 SQLite 資料庫（或使用檔案系統 JSON）
- [ ] 建立資料庫連線與初始化邏輯
- [ ] 建立 `src/routes/legacy.js`（如尚未建立）
- [ ] 實作 `POST /api/legacy/trigger` 端點
- [ ] 實作 `GET /api/legacy/triggers` 端點
- [ ] 實作 `POST /api/legacy/trigger/:id/cancel` 端點
- [ ] 實作 `POST /api/legacy/trigger/:id/send-now` 端點（測試用）
- [ ] 加入錯誤處理與驗證

### Phase 2: 定時任務系統 (Day 3-4)

- [ ] 選擇定時任務方案（建議：node-cron 或 BullMQ）
  - 參考 `.docs/backend/cron-jobs-queue.md`
  - Sprint 1 可用 node-cron + SQLite（簡單）
  - Sprint 2 升級為 BullMQ + Redis（可靠）
- [ ] 建立 `src/services/triggerService.js`
- [ ] 實作定時檢查邏輯（每分鐘檢查一次待觸發項目）
- [ ] 實作觸發發送邏輯
  - 讀取觸發設定
  - 取得遺言錄製（檔案或連結）
  - 發送 Flex Message 給收件人
  - 更新觸發狀態
- [ ] 實作重試機制（發送失敗時重試）
- [ ] 實作錯誤記錄

### Phase 3: LINE Messaging API 整合 (Day 5)

- [ ] 建立 `src/services/messageService.js`（如尚未建立）
- [ ] 實作遺言發送 Flex Message 模板
  - 更新 `src/utils/flexMessages.js`
  - 設計遺言通知卡片
- [ ] 整合 LINE Messaging API 發送
- [ ] 實作發送確認（確認收件人收到）
- [ ] 測試發送功能

### Phase 4: LINE Bot 整合 (Day 6)

- [ ] 更新 `src/routes/webhook.js`
- [ ] 實作觸發設定意圖識別
  - 關鍵字：設定觸發、定時發送、指定日期
  - 或使用選單
- [ ] 實作日期選擇介面（Flex Message 表單或文字輸入）
- [ ] 實作收件人選擇（LINE User ID 輸入或選擇）
- [ ] 實作觸發設定確認
- [ ] 實作觸發狀態查詢
- [ ] 實作觸發取消功能
- [ ] 測試完整流程

### Phase 5: 測試與優化 (Day 7-8)

- [ ] **單元測試**
  - `src/services/triggerService.test.js`
  - `src/routes/legacy.test.js` (觸發相關)
- [ ] **整合測試**
  - 觸發設定流程
  - 定時觸發發送
  - 觸發取消
- [ ] **功能測試**
  - 立即發送測試
  - 定時觸發測試（設定未來 1 分鐘測試）
  - 多收件人測試
  - 觸發取消測試
- [ ] **可靠性測試**
  - 觸發準確性測試（100%）
  - 重試機制測試
  - 錯誤處理測試
- [ ] **優化**
  - 優化定時檢查頻率
  - 優化錯誤處理
  - 優化日誌記錄

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能

### Progress Indicators

- Phase 完成率：5/5 = 100%
- 測試覆蓋率：> 70%
- 可靠性指標：觸發準確性 100%（測試環境）
- 效能指標：定時檢查效率（不影響系統效能）

---

## 11. File Structure & Organization

### 新檔案

```
src/
  services/
    triggerService.js              # 定時觸發服務
  models/
    legacyTrigger.js               # 觸發資料模型
  database/
    triggers.db                    # SQLite 資料庫（Sprint 1）
    migrations/
      create_triggers_table.sql    # 資料表建立 SQL
tests/
  services/
    triggerService.test.js         # 觸發服務測試
  integration/
    trigger.e2e.test.js            # 端到端測試
```

### 修改檔案

- `src/services/legacyService.js` - 整合觸發設定
- `src/routes/legacy.js` - 新增觸發 API 端點
- `src/routes/webhook.js` - 整合觸發設定功能
- `src/utils/flexMessages.js` - 新增觸發設定與遺言通知 Flex Message 模板
- `package.json` - 新增依賴套件（`node-cron` 或 `bullmq`，`better-sqlite3`）
- `server.js` - 啟動定時任務（如使用 node-cron）

### 依賴套件

```json
{
  "dependencies": {
    "node-cron": "^3.0.3",
    "better-sqlite3": "^9.0.0"
    // 或
    // "bullmq": "^5.0.0",
    // "ioredis": "^5.3.2"
  }
}
```

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先建立資料模型與 API**
   - 確認資料結構符合需求
   - 實作基本的 CRUD API

2. **實作定時任務系統**
   - 選擇方案（node-cron 簡單，BullMQ 可靠）
   - 參考 `.docs/backend/cron-jobs-queue.md`
   - 實作定時檢查邏輯
   - 實作觸發發送邏輯

3. **整合 LINE Messaging API**
   - 設計遺言通知 Flex Message
   - 實作發送邏輯
   - 測試發送功能

4. **整合 LINE Bot**
   - 實作觸發設定介面
   - 實作狀態查詢
   - 測試完整流程

5. **測試與優化**
   - 重點測試觸發準確性
   - 測試重試機制
   - 優化錯誤處理

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到技術問題（如定時任務可靠性）立即提出
- 技術決策需說明理由（為什麼選擇 node-cron 或 BullMQ）
- 重要變更需先確認

### Code Quality Standards

- 遵循現有程式碼風格（ES6+，async/await，ES Modules）
- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的 HTTP 狀態碼）
- 符合 `.cursorrules` 中的規範（繁體中文，PDPA 合規）
- 程式碼需通過 ESLint 檢查
- 單元測試覆蓋率 > 70%
- **重點**: 觸發邏輯需有完善的錯誤處理與日誌記錄

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**效能影響:**
- 定時任務需定期執行（每分鐘檢查一次）
- 需確保不影響系統主要功能效能

**成本影響:**
- LINE Messaging API 訊息發送成本
- 資料庫儲存成本（Sprint 1 SQLite，Sprint 2 升級）

**維護影響:**
- 定時任務需監控執行狀態
- 需處理觸發失敗情況
- Sprint 2 升級為 BullMQ 時需遷移

**用戶體驗影響:**
- 可靠的觸發機制提升用戶信任
- 觸發狀態查詢讓用戶安心
- 遺言準時送達實現核心價值

**安全性影響:**
- 觸發設定需驗證用戶身份
- 收件人需驗證（確保是有效 LINE User ID）
- 觸發記錄需適當保護（PDPA）

**整合影響:**
- 需與 Task 1.4 遺言錄製整合
- 未來可與 Sprint 2 的守門人認證整合
- 未來可與 Sprint 6 的區塊鏈存證整合

**可靠性影響:**
- 觸發準確性至關重要（100%）
- 需支援重試機制
- 需監控觸發執行狀態
- 需處理系統重啟情況（確保觸發不遺漏）

---

**任務負責人**: [待指派]  
**預計完成時間**: Sprint 1 (Week 1-2, Day 12-14)  
**Story Points**: 8  
**優先級**: P0 (Must Have)

