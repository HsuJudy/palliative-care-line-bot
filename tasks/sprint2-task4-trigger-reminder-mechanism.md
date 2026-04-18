# Task 2.4: 觸發提醒機制完善

## 1. Task Overview

### Task Title

**Title:** 觸發提醒機制完善

### Goal Statement

**Goal:** 完善遺言定時觸發機制，實作觸發前提醒功能（7 天前、3 天前、1 天前），讓守門人與家屬能提前準備，確保遺言能在指定時間準確發送，實現「永恆的道別」核心價值。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 需儲存觸發設定與提醒記錄
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth, SMART on FHIR
- **Key Architectural Patterns:** RESTful API, Cron Jobs, Queue System

### Current State

- 現有 Express.js 伺服器架構 (`server.js`)
- 遺言定時觸發基礎機制已建立（Sprint 1，基礎版）
- 遺言上傳、音訊處理、轉錄、加密儲存功能已建立（Task 2.1, 2.2, 2.3）
- 觸發前提醒功能尚未實作
- 守門人認證機制尚未實作（Sprint 6）

---

## 3. Context & Problem Definition

### Problem Statement

遺言定時觸發是「永恆的道別」核心功能，但目前僅有基礎觸發機制，缺乏提醒功能。家屬與守門人在觸發當天可能未準備好接收遺言，或忘記觸發日期，影響遺言發送效果。需要實作觸發前提醒功能，讓相關人員能提前準備，確保遺言能在指定時間準確發送。

### Success Criteria

- [ ] 觸發前 7 天、3 天、1 天自動發送提醒（Flex Message）
- [ ] 提醒對象包括：守門人、指定收件人（家屬）
- [ ] 提醒內容包含：觸發日期、遺言主題、準備事項
- [ ] 觸發當天準確發送遺言（誤差 < 1 分鐘）
- [ ] 支援「立即發送」選項（測試用）
- [ ] 支援觸發取消功能（僅錄製者或守門人可取消）
- [ ] 觸發記錄完整（發送時間、接收者、狀態）

---

## 4. Development Mode Context

- **🚨 Project Stage:** 功能完善（MVP 階段）
- **Breaking Changes:** 可接受（需更新現有觸發機制）
- **Data Handling:** 觸發設定與提醒記錄需儲存，符合 PDPA
- **User Base:** 病患（錄製者）、家屬（接收者）、守門人
- **Priority:** 可靠性優先，需確保觸發準確性

---

## 5. Technical Requirements

### Functional Requirements

- 系統可設定觸發日期（年/月/日/時/分）
- 系統可指定收件人（LINE User ID 列表）
- 系統可在觸發前 7 天、3 天、1 天自動發送提醒
- 系統可在觸發當天準確發送遺言（Flex Message）
- 系統可發送提醒給守門人與指定收件人
- 系統可支援「立即發送」選項（測試用）
- 系統可支援觸發取消功能（僅錄製者或守門人可取消）
- 系統可記錄觸發歷史（發送時間、接收者、狀態）

### Non-Functional Requirements

- **Performance:** 觸發準確性 100%，誤差 < 1 分鐘
- **Security:** 觸發設定需加密儲存，符合 PDPA
- **Usability:** 提醒內容需清楚易懂，使用繁體中文
- **Responsive Design:** 僅支援 LINE 平台（手機優先）
- **Reliability:** 觸發成功率 > 99.9%，錯誤處理完善

### Technical Constraints

- 必須使用現有的 Express.js 架構
- 必須使用 Cron Job 或 Queue System（建議 Bull/BullMQ）
- 必須整合 LINE Messaging API
- 必須符合 `.cursorrules` 中的規範（PDPA 合規）

---

## 6. Data & Database Changes

### Database Schema Changes

**觸發設定表（更新，Sprint 1 已有基礎版）:**
```sql
CREATE TABLE legacy_triggers (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL,
  trigger_date DATETIME NOT NULL,
  recipient_ids JSON NOT NULL, -- [{"userId": "U123", "role": "family"}, ...]
  gatekeeper_id VARCHAR(255), -- 守門人 LINE User ID
  reminder_sent_7d BOOLEAN DEFAULT FALSE,
  reminder_sent_3d BOOLEAN DEFAULT FALSE,
  reminder_sent_1d BOOLEAN DEFAULT FALSE,
  status ENUM('pending', 'sent', 'cancelled', 'failed') DEFAULT 'pending',
  sent_at DATETIME NULL,
  cancelled_at DATETIME NULL,
  cancelled_by VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_trigger_date (trigger_date),
  INDEX idx_status (status),
  INDEX idx_recording_id (recording_id),
  FOREIGN KEY (recording_id) REFERENCES legacy_recordings(id) ON DELETE CASCADE
);
```

**提醒記錄表:**
```sql
CREATE TABLE reminder_logs (
  id VARCHAR(255) PRIMARY KEY,
  trigger_id VARCHAR(255) NOT NULL,
  reminder_type ENUM('7d', '3d', '1d', 'trigger') NOT NULL,
  recipient_id VARCHAR(255) NOT NULL,
  recipient_role ENUM('gatekeeper', 'family', 'recorder') NOT NULL,
  message_sent BOOLEAN DEFAULT FALSE,
  sent_at DATETIME NULL,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_trigger_id (trigger_id),
  INDEX idx_recipient_id (recipient_id),
  INDEX idx_sent_at (sent_at),
  FOREIGN KEY (trigger_id) REFERENCES legacy_triggers(id) ON DELETE CASCADE
);
```

**觸發歷史記錄表:**
```sql
CREATE TABLE trigger_history (
  id VARCHAR(255) PRIMARY KEY,
  trigger_id VARCHAR(255) NOT NULL,
  action ENUM('created', 'reminder_sent', 'triggered', 'cancelled', 'failed') NOT NULL,
  recipient_id VARCHAR(255),
  message_content TEXT,
  status ENUM('success', 'failed') DEFAULT 'success',
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_trigger_id (trigger_id),
  INDEX idx_created_at (created_at),
  FOREIGN KEY (trigger_id) REFERENCES legacy_triggers(id) ON DELETE CASCADE
);
```

### Data Model Updates

```javascript
// src/models/legacyTrigger.js
export interface LegacyTrigger {
  id: string;
  recordingId: string;
  triggerDate: Date;
  recipients: Recipient[];
  gatekeeperId?: string;
  reminderSent7d: boolean;
  reminderSent3d: boolean;
  reminderSent1d: boolean;
  status: 'pending' | 'sent' | 'cancelled' | 'failed';
  sentAt?: Date;
  cancelledAt?: Date;
  cancelledBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Recipient {
  userId: string;
  role: 'family' | 'gatekeeper' | 'recorder';
  name?: string;
}

export interface ReminderLog {
  id: string;
  triggerId: string;
  reminderType: '7d' | '3d' | '1d' | 'trigger';
  recipientId: string;
  recipientRole: 'gatekeeper' | 'family' | 'recorder';
  messageSent: boolean;
  sentAt?: Date;
  errorMessage?: string;
  createdAt: Date;
}

export interface TriggerHistory {
  id: string;
  triggerId: string;
  action: 'created' | 'reminder_sent' | 'triggered' | 'cancelled' | 'failed';
  recipientId?: string;
  messageContent?: string;
  status: 'success' | 'failed';
  errorMessage?: string;
  createdAt: Date;
}
```

### Data Migration Plan

1. **更新現有觸發設定表**
   - 新增提醒相關欄位（reminder_sent_7d, reminder_sent_3d, reminder_sent_1d）
   - 新增守門人欄位（gatekeeper_id）
   - 更新收件人格式（JSON）

2. **建立提醒記錄表與觸發歷史記錄表**
   - 建立新表結構
   - 遷移現有觸發記錄（如有）

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- **觸發服務**: `src/services/triggerService.js` - 處理觸發邏輯
- **提醒服務**: `src/services/reminderService.js` - 處理提醒邏輯
- **遺言路由更新**: `src/routes/legacy.js` - 整合觸發與提醒功能
- **Cron Job**: `src/jobs/triggerCronJob.js` - 定時檢查觸發與提醒

### Server Actions

**POST /api/legacy/:recordingId/trigger** (更新)
- **描述**: 設定遺言觸發時間
- **輸入**: 
  ```json
  {
    "triggerDate": "2024-12-25T10:00:00Z",
    "recipients": [
      {"userId": "U1234567890abcdef", "role": "family", "name": "張三"},
      {"userId": "U0987654321fedcba", "role": "family", "name": "李四"}
    ],
    "gatekeeperId": "Uabcdef1234567890",
    "enableReminders": true
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success",
    "triggerId": "trigger_123456",
    "triggerDate": "2024-12-25T10:00:00Z",
    "reminders": [
      {"type": "7d", "date": "2024-12-18T10:00:00Z"},
      {"type": "3d", "date": "2024-12-22T10:00:00Z"},
      {"type": "1d", "date": "2024-12-24T10:00:00Z"}
    ]
  }
  ```

**POST /api/legacy/:recordingId/trigger/now** (新增)
- **描述**: 立即發送遺言（測試用）
- **輸出**: 
  ```json
  {
    "status": "success",
    "triggerId": "trigger_123456",
    "sentAt": "2024-12-19T10:00:00Z",
    "recipients": [...]
  }
  ```

**DELETE /api/legacy/:recordingId/trigger** (新增)
- **描述**: 取消觸發（僅錄製者或守門人可取消）
- **輸出**: 
  ```json
  {
    "status": "success",
    "triggerId": "trigger_123456",
    "cancelledAt": "2024-12-19T10:00:00Z",
    "cancelledBy": "U1234567890abcdef"
  }
  ```

**GET /api/legacy/:recordingId/trigger** (新增)
- **描述**: 查詢觸發設定
- **輸出**: 
  ```json
  {
    "triggerId": "trigger_123456",
    "triggerDate": "2024-12-25T10:00:00Z",
    "recipients": [...],
    "reminderSent7d": true,
    "reminderSent3d": true,
    "reminderSent1d": false,
    "status": "pending"
  }
  ```

### Database Queries

- 查詢待觸發記錄：`SELECT * FROM legacy_triggers WHERE trigger_date <= ? AND status = 'pending'`
- 查詢待提醒記錄：`SELECT * FROM legacy_triggers WHERE DATE_SUB(trigger_date, INTERVAL 7 DAY) <= NOW() AND reminder_sent_7d = FALSE`
- 更新提醒狀態：`UPDATE legacy_triggers SET reminder_sent_7d = TRUE WHERE id = ?`
- 記錄提醒日誌：`INSERT INTO reminder_logs (...) VALUES (...)`
- 記錄觸發歷史：`INSERT INTO trigger_history (...) VALUES (...)`

---

## 8. Frontend Changes

### New Components

- **無**（LINE Bot 使用 Flex Messages，無傳統前端元件）

### Page Updates

- **無**（觸發與提醒為後端處理，結果透過 Flex Message 顯示）

### State Management

- 使用 LINE Bot 推送提醒與觸發通知
- 觸發設定儲存在資料庫，可隨時查詢

---

## 9. Implementation Plan

### Phase 1: 觸發服務完善 (Day 1-2)

- [ ] 更新 `src/services/triggerService.js`
- [ ] 實作觸發設定邏輯（更新現有基礎版）
- [ ] 實作觸發執行邏輯（發送遺言 Flex Message）
- [ ] 實作觸發取消邏輯（僅錄製者或守門人可取消）
- [ ] 實作觸發歷史記錄
- [ ] 測試觸發功能

### Phase 2: 提醒服務開發 (Day 3-4)

- [ ] 建立 `src/services/reminderService.js`
- [ ] 實作提醒計算邏輯（7 天前、3 天前、1 天前）
- [ ] 實作提醒發送邏輯（Flex Message）
- [ ] 實作提醒內容生成（觸發日期、遺言主題、準備事項）
- [ ] 實作提醒記錄
- [ ] 測試提醒功能

### Phase 3: Cron Job 實作 (Day 5)

- [ ] 建立 `src/jobs/triggerCronJob.js`
- [ ] 實作定時檢查觸發邏輯（每分鐘檢查一次）
- [ ] 實作定時檢查提醒邏輯（每小時檢查一次）
- [ ] 整合 Bull Queue（處理大量觸發與提醒）
- [ ] 實作錯誤處理與重試機制
- [ ] 測試 Cron Job

### Phase 4: Flex Message 設計 (Day 6)

- [ ] 更新 `src/utils/flexMessages.js`
- [ ] 設計提醒 Flex Message
  - 觸發日期顯示
  - 遺言主題顯示
  - 準備事項提示
- [ ] 設計觸發 Flex Message（遺言內容）
- [ ] 設計觸發取消確認 Flex Message
- [ ] 測試 Flex Message 顯示效果

### Phase 5: API 整合 (Day 7)

- [ ] 更新 `src/routes/legacy.js`
- [ ] 實作觸發設定 API（更新）
- [ ] 實作立即發送 API（新增）
- [ ] 實作觸發取消 API（新增）
- [ ] 實作觸發查詢 API（新增）
- [ ] 測試 API 端點

### Phase 6: 測試與優化 (Day 8-10)

- [ ] **單元測試**
  - `src/services/triggerService.test.js`
  - `src/services/reminderService.test.js`
  - `src/jobs/triggerCronJob.test.js`
- [ ] **整合測試**
  - 端到端測試（設定觸發 → 發送提醒 → 觸發遺言）
  - 觸發取消測試
  - 立即發送測試
- [ ] **可靠性測試**
  - 觸發準確性測試（誤差 < 1 分鐘）
  - 提醒準確性測試
  - 並發觸發測試
- [ ] **用戶測試**
  - 提醒內容可理解度測試
  - 觸發流程順暢度測試
- [ ] **文件更新**
  - API 文件
  - README 更新

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能
- 記錄完成時間與 Story Points

### Progress Indicators

- Phase 完成率：6/6 = 100%
- 測試覆蓋率：> 70%
- 觸發準確性：100%（誤差 < 1 分鐘）
- 提醒準確性：100%

---

## 11. File Structure & Organization

### 新檔案

```
src/
  services/
    triggerService.js             # 觸發服務（更新）
    reminderService.js            # 提醒服務
  jobs/
    triggerCronJob.js             # 觸發 Cron Job
  queues/
    triggerQueue.js                # 觸發處理佇列（Bull）
  models/
    legacyTrigger.js               # 資料模型定義（更新）
tests/
  services/
    triggerService.test.js
    reminderService.test.js
  jobs/
    triggerCronJob.test.js
  integration/
    trigger.e2e.test.js
```

### 修改檔案

- `src/routes/legacy.js` - 整合觸發與提醒功能
- `src/utils/flexMessages.js` - 新增提醒與觸發 Flex Message 模板
- `package.json` - 新增依賴套件（Bull, node-cron）
- `.env.example` - 新增 Cron Job 環境變數

### 依賴套件

```json
{
  "dependencies": {
    "bull": "^4.11.0",
    "node-cron": "^3.0.3"
  }
}
```

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先完善觸發服務**
   - 更新現有基礎版觸發機制
   - 實作觸發執行邏輯
   - 實作觸發取消邏輯
   - 測試觸發功能

2. **實作提醒服務**
   - 實作提醒計算邏輯（7 天前、3 天前、1 天前）
   - 實作提醒發送邏輯
   - 實作提醒內容生成
   - 測試提醒功能

3. **實作 Cron Job**
   - 實作定時檢查觸發邏輯
   - 實作定時檢查提醒邏輯
   - 整合 Bull Queue
   - 測試 Cron Job

4. **整合到 API 與 Flex Message**
   - 實作觸發設定 API
   - 實作提醒與觸發 Flex Message
   - 測試完整流程

5. **測試與優化**
   - 使用真實觸發日期測試
   - 驗證觸發與提醒準確性
   - 優化處理時間與可靠性

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到阻塞問題立即提出（Cron Job 問題、Queue 問題）
- 技術決策需說明理由（為什麼選擇這個 Cron Job 方案）
- 重要變更需先確認（觸發流程變更、提醒內容變更）

### Code Quality Standards

- 遵循現有程式碼風格（ES6+，async/await，ES Modules）
- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的 HTTP 狀態碼）
- 符合 `.cursorrules` 中的規範（PDPA 合規）
- 程式碼需通過 ESLint 檢查
- 單元測試覆蓋率 > 70%

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**效能影響:**
- Cron Job 可能成為瓶頸，需使用佇列系統（Bull）
- 大量觸發與提醒時需考慮伺服器資源
- 需優化查詢邏輯（避免全表掃描）

**成本影響:**
- Cron Job 為本地處理，無額外成本
- 如使用雲端 Cron 服務（如 AWS EventBridge），可能有成本
- LINE Messaging API 成本（提醒與觸發訊息）

**維護影響:**
- 需定期檢查 Cron Job 運作狀態
- 需監控觸發與提醒成功率
- 需處理時區問題（觸發日期需考慮時區）

**用戶體驗影響:**
- 提醒內容需清楚易懂，讓家屬能提前準備
- 觸發準確性需 100%，否則影響用戶信任
- 需提供「立即發送」選項（測試用）

**安全性影響:**
- 觸發設定需加密儲存，符合 PDPA
- 觸發取消需嚴格控制（僅錄製者或守門人可取消）
- 觸發歷史需記錄（審計用）

**整合影響:**
- 需與現有遺言上傳、音訊處理、轉錄、加密儲存流程整合（Task 2.1, 2.2, 2.3）
- 需與後續任務整合（Task 6.1: 守門人認證）
- 需考慮與其他 Epic 的整合

---

**任務負責人**: [待指派]  
**預計完成時間**: Sprint 2 (Week 3-4)  
**Story Points**: 5  
**優先級**: P0 (Must Have)

