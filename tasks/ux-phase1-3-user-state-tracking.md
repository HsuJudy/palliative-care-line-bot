# Task UX Phase 1.3: 實作用戶狀態追蹤服務

## 1. Task Overview

### Task Title

**Title:** 實作用戶狀態追蹤服務 - 建立狀態定義、轉換邏輯與持久化機制

### Goal Statement

**Goal:** 建立獨立的 `userStateService.js` 服務，實作用戶狀態定義、狀態轉換邏輯和資料庫持久化機制，取代 Phase 1.2 的臨時記憶體實作，為整個系統提供可靠的狀態管理基礎。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** SQLite, 使用現有的資料庫架構
- **UI & Styling:** LINE Messaging API
- **Authentication:** LINE OAuth
- **Key Architectural Patterns:** Service Layer Pattern, State Machine Pattern

### Current State

- Phase 1.2 已完成：使用臨時記憶體（Map）儲存用戶狀態
- 現有資料庫結構位於 `src/database/` 目錄
- 未實作正式的狀態管理服務
- 未定義狀態轉換邏輯

**參考文件**:
- `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 設計文檔
- `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - 實作檢查清單

---

## 3. Context & Problem Definition

### Problem Statement

Phase 1.2 使用臨時記憶體儲存用戶狀態，存在以下問題：
1. **資料遺失風險**: 服務重啟後狀態會丟失
2. **無法追蹤歷史**: 無法查詢用戶狀態變更歷史
3. **狀態定義不明確**: 未定義完整的狀態枚舉和轉換規則
4. **可維護性差**: 狀態管理邏輯分散在各處

需要建立正式的狀態管理服務，包含：
- 狀態定義（UserState enum）
- 狀態轉換邏輯（stateTransitions）
- 資料庫持久化
- 狀態查詢和管理 API

### Success Criteria

- [x] 建立 `src/services/userStateService.js` 服務
- [x] 定義 `UserState` enum（狀態枚舉）
- [x] 實作狀態轉換邏輯（`stateTransitions`）
- [x] 建立 `user_states` 資料庫表
- [x] 實作 `getUserState(userId)` 函數
- [x] 實作 `setUserState(userId, newState, data?)` 函數
- [x] 實作 `getPendingActions(userId)` 函數
- [x] 實作狀態轉換驗證
- [x] 更新 Phase 1.2 的程式碼，使用新服務
- [x] 測試狀態轉換邏輯
- [x] 測試狀態持久化
- [x] 測試狀態查詢

---

## 4. Development Mode Context

- **🚨 Project Stage:** 生產系統改進（基礎設施）
- **Breaking Changes:** 有 - 需要更新 Phase 1.2 的程式碼，移除臨時實作
- **Data Handling:** 需要建立資料庫表，但不需要遷移現有資料
- **User Base:** 所有用戶
- **Priority:** 速度優先（Phase 1 核心流程）

---

## 5. Technical Requirements

### Functional Requirements

- 系統支援以下用戶狀態：
  - `NEW_USER` - 新用戶（剛加好友）
  - `ROLE_SELECTED` - 已選擇角色
  - `FHIR_AUTH_PENDING` - FHIR 授權待處理
  - `FHIR_AUTH_COMPLETED` - FHIR 授權完成
  - `ETHNIC_PROMPT_PENDING` - 族群背景詢問待處理
  - `ETHNIC_PROMPT_COMPLETED` - 族群背景詢問完成
  - `ACTIVE` - 活躍用戶（正常使用中）
  - `INACTIVE` - 非活躍用戶
- 系統支援狀態轉換驗證（只允許合法轉換）
- 系統支援儲存狀態相關資料（JSON 格式）
- 系統支援查詢用戶當前狀態
- 系統支援查詢待處理動作（pending actions）
- 系統支援記錄狀態變更歷史（可選）

### Non-Functional Requirements

- **Performance:** 狀態查詢 < 100ms，狀態更新 < 200ms
- **Security:** 符合 PDPA，用戶資料加密
- **Usability:** API 設計簡潔易用
- **Reliability:** 狀態更新必須是原子操作（Transaction）
- **Maintainability:** 程式碼結構清晰，易於擴展

### Technical Constraints

- 必須使用現有的 SQLite 資料庫架構
- 必須符合 `.cursorrules` 規範
- 必須遵循現有的資料庫設計模式

---

## 6. Data & Database Changes

### Database Schema Changes

**新建表**: `user_states`

```sql
CREATE TABLE IF NOT EXISTS user_states (
  user_id TEXT PRIMARY KEY,
  current_state TEXT NOT NULL,
  previous_state TEXT,
  state_data TEXT, -- JSON 格式，儲存狀態相關資料
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 索引以提升查詢效能
CREATE INDEX IF NOT EXISTS idx_user_states_current_state ON user_states(current_state);
CREATE INDEX IF NOT EXISTS idx_user_states_updated_at ON user_states(updated_at);
```

**可選表**: `user_state_history`（記錄狀態變更歷史）

```sql
CREATE TABLE IF NOT EXISTS user_state_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  previous_state TEXT,
  new_state TEXT NOT NULL,
  state_data TEXT, -- JSON 格式
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_states(user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_state_history_user_id ON user_state_history(user_id);
CREATE INDEX IF NOT EXISTS idx_user_state_history_created_at ON user_state_history(created_at);
```

### Data Model Updates

**新建模型**: `src/models/userState.js`

```javascript
export const UserState = {
  NEW_USER: 'NEW_USER',
  ROLE_SELECTED: 'ROLE_SELECTED',
  FHIR_AUTH_PENDING: 'FHIR_AUTH_PENDING',
  FHIR_AUTH_COMPLETED: 'FHIR_AUTH_COMPLETED',
  ETHNIC_PROMPT_PENDING: 'ETHNIC_PROMPT_PENDING',
  ETHNIC_PROMPT_COMPLETED: 'ETHNIC_PROMPT_COMPLETED',
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
};

// 狀態轉換規則
export const stateTransitions = {
  [UserState.NEW_USER]: [UserState.ROLE_SELECTED],
  [UserState.ROLE_SELECTED]: [UserState.FHIR_AUTH_PENDING, UserState.ACTIVE],
  [UserState.FHIR_AUTH_PENDING]: [UserState.FHIR_AUTH_COMPLETED, UserState.ACTIVE],
  [UserState.FHIR_AUTH_COMPLETED]: [UserState.ACTIVE],
  [UserState.ETHNIC_PROMPT_PENDING]: [UserState.ETHNIC_PROMPT_COMPLETED, UserState.ACTIVE],
  [UserState.ETHNIC_PROMPT_COMPLETED]: [UserState.ACTIVE],
  [UserState.ACTIVE]: [UserState.INACTIVE, UserState.FHIR_AUTH_PENDING, UserState.ETHNIC_PROMPT_PENDING],
  [UserState.INACTIVE]: [UserState.ACTIVE],
};
```

### Data Migration Plan

1. 執行 SQL 建立 `user_states` 表
2. 執行 SQL 建立 `user_state_history` 表（可選）
3. 無需遷移現有資料（新功能）

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 狀態管理服務位於 `src/services/userStateService.js`
- 資料庫操作使用現有的資料庫工具（參考其他服務的實作方式）
- 狀態模型定義位於 `src/models/userState.js`

### Server Actions

**新建服務**: `src/services/userStateService.js`

核心函數：
- `getUserState(userId)` - 取得用戶當前狀態
- `setUserState(userId, newState, data?)` - 設定用戶狀態（包含轉換驗證）
- `canTransition(currentState, newState)` - 驗證狀態轉換是否合法
- `getPendingActions(userId)` - 取得待處理動作
- `getStateHistory(userId, limit?)` - 取得狀態變更歷史（可選）

### Database Queries

- SELECT: 查詢用戶狀態
- INSERT: 新建用戶狀態記錄
- UPDATE: 更新用戶狀態
- INSERT: 記錄狀態變更歷史（可選）

---

## 8. Frontend Changes

### New Components

無前端變更

### Page Updates

無頁面變更

### State Management

無前端狀態管理變更

---

## 9. Implementation Plan

### Phase 1: 建立狀態定義和轉換邏輯

**檔案**: `src/models/userState.js`（新建）

1. 定義 `UserState` enum
2. 定義 `stateTransitions` 轉換規則
3. 匯出驗證函數 `canTransition(currentState, newState)`

### Phase 2: 建立資料庫 Schema

**檔案**: `src/database/migrations/` 或直接在資料庫中執行

1. 執行 SQL 建立 `user_states` 表
2. 執行 SQL 建立索引
3. （可選）執行 SQL 建立 `user_state_history` 表

### Phase 3: 實作用戶狀態服務

**檔案**: `src/services/userStateService.js`（新建）

1. 實作 `getUserState(userId)` 函數
2. 實作 `setUserState(userId, newState, data?)` 函數
   - 包含狀態轉換驗證
   - 使用 Transaction 確保原子性
   - 記錄狀態變更歷史（可選）
3. 實作 `getPendingActions(userId)` 函數
   - 根據當前狀態判斷待處理動作
4. （可選）實作 `getStateHistory(userId, limit?)` 函數

### Phase 4: 更新 Phase 1.2 的程式碼

**檔案**: `src/services/lineService.js`

1. 移除臨時狀態管理（記憶體 Map）
2. 匯入 `userStateService`
3. 更新 `handleRoleSelection()` 使用 `setUserState()`
4. 更新相關程式碼使用新服務

### Phase 5: 建立單元測試

**檔案**: `tests/services/userStateService.test.js`（新建）

1. 測試狀態查詢
2. 測試狀態更新
3. 測試狀態轉換驗證
4. 測試待處理動作查詢
5. 測試錯誤處理

### Phase 6: 整合測試

1. 測試 Phase 1.2 整合（角色選擇流程）
2. 測試狀態持久化（重啟服務後狀態保持）
3. 測試並發狀態更新

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- [x] Phase 1: 建立狀態定義和轉換邏輯
- [x] Phase 2: 建立資料庫 Schema
- [x] Phase 3: 實作用戶狀態服務
- [x] Phase 4: 更新 Phase 1.2 的程式碼
- [x] Phase 5: 建立單元測試
- [ ] Phase 6: 整合測試

**驗收標準達成度**: 11/12

---

## 11. File Structure & Organization

### Files to Create

1. `src/models/userState.js` - 狀態定義和轉換邏輯
2. `src/services/userStateService.js` - 狀態管理服務
3. `tests/services/userStateService.test.js` - 單元測試
4. `src/database/migrations/create_user_states_table.sql` - 資料庫遷移腳本（可選）

### Files to Modify

1. `src/services/lineService.js`
   - 移除臨時狀態管理
   - 匯入並使用 `userStateService`

### Files to Review

1. `src/database/` - 了解現有資料庫架構
2. `src/services/` - 參考其他服務的實作方式
3. `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - 實作檢查清單

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **理解現有架構**: 閱讀 `src/database/` 和 `src/services/` 了解現有架構
2. **設計狀態定義**: 根據設計文檔定義完整的狀態枚舉和轉換規則
3. **實作順序**: 
   - 先建立狀態定義（Phase 1）
   - 再建立資料庫 Schema（Phase 2）
   - 實作服務（Phase 3）
   - 更新 Phase 1.2 的程式碼（Phase 4）
   - 建立測試（Phase 5、6）
4. **測試**: 每個階段完成後都要測試
5. **文件更新**: 更新 JSDoc 註解

### Communication Preferences

- 每個階段完成後報告進度
- 遇到問題立即提出
- 提供具體的錯誤訊息和程式碼片段

### Code Quality Standards

- 遵循現有程式碼風格
- 使用繁體中文註解
- JSDoc 註解完整
- 錯誤處理完善
- 符合 `.cursorrules` 規範
- **重要**: 確保狀態更新是原子操作（Transaction）

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**正面影響**:
- 提供可靠的狀態管理基礎
- 支援後續功能開發（Phase 1.4 歡迎回來邏輯）
- 提升系統可維護性

**潛在風險**:
- 需要更新 Phase 1.2 的程式碼（Breaking Change，但可接受）
- 資料庫遷移需要測試

**相依性**:
- **被 Phase 1.2 依賴**: Phase 1.2 的臨時實作需要改為使用新服務
- **被 Phase 1.4 依賴**: Phase 1.4 需要狀態查詢功能

**測試重點**:
- 狀態轉換驗證邏輯
- 資料庫持久化
- 並發狀態更新
- Phase 1.2 整合測試

**向後兼容性**:
- 需要更新 Phase 1.2 的程式碼（Breaking Change，但可接受，因為 Phase 1.2 是臨時實作）

---

## 14. References

- [實作檢查清單 - Phase 1.3](../.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md#13-實作用戶狀態追蹤)
- [用戶流程設計關鍵文檔](../.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md)

---

**最後更新**: 2025-01-24  
**對應 Phase**: Phase 1.3 (核心流程 P0)  
**優先級**: P0 (最高)  
**相依性**: 被 Phase 1.2 依賴（需要更新 Phase 1.2），被 Phase 1.4 依賴

