# Task UX Phase 4: 監控與優化

## 1. Task Overview

### Task Title

**Title:** 監控與優化 - 建立用戶行為追蹤、關鍵指標監控與 A/B 測試框架

### Goal Statement

**Goal:** 建立完整的監控與優化系統，包含用戶行為追蹤（記錄關鍵事件）、關鍵指標監控（計算留存率、轉換率等），以及 A/B 測試框架，用於持續優化用戶體驗和系統表現，並為產品決策提供數據支持。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules), LINE Bot SDK
- **Language:** JavaScript (ES6+)
- **Database & ORM:** SQLite（用於事件和指標儲存），可選整合外部分析工具（Google Analytics, Mixpanel）
- **UI & Styling:** LINE Messaging API
- **Authentication:** LINE OAuth
- **Key Architectural Patterns:** RESTful API, Event-driven Architecture, Analytics Pattern

### Current State

- 目前缺乏系統化的用戶行為追蹤
- 缺乏關鍵指標監控和儀表板
- 缺乏 A/B 測試框架
- 有基本的錯誤日誌記錄（`logError()`），但缺乏結構化的分析
- 需要建立監控和分析基礎設施

**參考文件**:
- `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 設計文檔
- `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - Phase 4 實作檢查清單
- `.cursor/product_backlog.md` - 成功指標定義

---

## 3. Context & Problem Definition

### Problem Statement

當前系統缺乏監控和優化機制，無法：
1. **追蹤用戶行為**: 無法了解用戶如何使用系統，哪些功能最受歡迎，用戶在哪個階段流失
2. **監控關鍵指標**: 無法即時了解系統表現（留存率、轉換率、功能使用率等）
3. **進行 A/B 測試**: 無法測試不同的設計方案，優化用戶體驗

這些問題會阻礙產品的持續優化和成長。

### Success Criteria

**Phase 4.1: 建立用戶行為追蹤**
- [ ] 建立 `src/services/analyticsService.js` 服務
- [ ] 定義關鍵事件（Event）:
  - [ ] `user_followed` - 用戶加好友
  - [ ] `role_selected` - 角色選擇
  - [ ] `fhir_auth_started` - 開始 FHIR 授權
  - [ ] `fhir_auth_completed` - 完成 FHIR 授權
  - [ ] `feature_used` - 使用功能（如醫療諮詢、法律查詢、遺願清單等）
  - [ ] `user_unfollowed` - 用戶取消好友
- [ ] 實作事件記錄函數（`trackEvent(userId, eventName, properties?)`）
- [ ] 整合分析工具（如 Google Analytics、Mixpanel，可選）
- [ ] 測試事件記錄正常
- [ ] 測試分析工具接收數據（如果整合）
- [ ] 測試數據隱私合規（匿名化）

**Phase 4.2: 設定關鍵指標監控**
- [ ] 建立 `src/services/metricsService.js` 服務
- [ ] 實作指標計算：
  - [ ] 24 小時角色選擇率（加好友後 24 小時內選擇角色的比例）
  - [ ] 7 天首次功能使用率（加好友後 7 天內使用至少一個功能的比例）
  - [ ] FHIR 授權完成率（開始授權的用戶中，完成授權的比例）
  - [ ] 7 天留存率（加好友後 7 天仍在使用系統的比例）
  - [ ] 30 天留存率（加好友後 30 天仍在使用系統的比例）
- [ ] 建立儀表板（Dashboard）- 可以是簡單的 API 端點或網頁
- [ ] 設定告警（如留存率下降）- 可選
- [ ] 測試指標計算準確性
- [ ] 測試儀表板顯示
- [ ] 測試告警機制（如果實作）

**Phase 4.3: 建立 A/B 測試框架**
- [ ] 建立 `src/services/abTestService.js` 服務
- [ ] 實作用戶分組邏輯（A/B 組）- 使用用戶 ID 的 hash 或其他方式確保一致性
- [ ] 實作變體管理（Variant Management）- 定義測試變體和配置
- [ ] 實作結果分析（統計顯著性測試）- 可選，可先用簡單的比較
- [ ] 整合到現有流程中
- [ ] 測試案例 1: 歡迎訊息長度（A: 簡短 vs B: 詳細）
- [ ] 測試案例 2: 族群詢問時機（A: 延後 vs B: 立即）- 可選
- [ ] 測試案例 3: FHIR 授權引導（A: 文字 vs B: 視覺化）- 可選
- [ ] 測試用戶分組邏輯
- [ ] 測試變體顯示正確性
- [ ] 測試結果統計準確性

---

## 4. Development Mode Context

- **🚨 Project Stage:** 生產系統優化（監控與分析）
- **Breaking Changes:** 無 - 僅新增功能，不影響現有邏輯
- **Data Handling:** 需要建立事件和指標資料庫表
- **User Base:** 所有用戶（隱私合規，匿名化處理）
- **Priority:** 低優先級（P3）- 重要但非阻塞，可在上線後逐步實作

---

## 5. Technical Requirements

### Functional Requirements

**Phase 4.1: 用戶行為追蹤**
- 系統可記錄關鍵用戶事件（加好友、角色選擇、功能使用等）
- 事件記錄包含時間戳、用戶 ID、事件名稱、事件屬性
- 事件數據匿名化處理（符合 PDPA）
- 可選整合外部分析工具（Google Analytics, Mixpanel）

**Phase 4.2: 關鍵指標監控**
- 系統可計算關鍵指標（留存率、轉換率等）
- 指標可即時查詢（透過 API 或儀表板）
- 可選設定告警機制（如指標異常時發送通知）

**Phase 4.3: A/B 測試框架**
- 系統可將用戶分組（A/B 組或更多組）
- 系統可根據用戶組顯示不同變體
- 系統可記錄測試結果並進行分析

### Non-Functional Requirements

- **Performance:** 事件記錄 < 50ms，指標計算 < 1 秒
- **Security:** 符合 PDPA，數據匿名化，不儲存可識別個人身份的敏感資訊
- **Usability:** 儀表板清晰易讀，指標定義明確
- **Privacy:** 所有數據匿名化處理，符合隱私規範
- **Scalability:** 考慮未來擴展性（大量事件記錄）

### Technical Constraints

- 必須符合 PDPA 隱私規範（數據匿名化）
- 必須遵循 `.cursorrules` 規範
- 事件記錄不應影響主要功能效能（使用異步處理）

---

## 6. Data & Database Changes

### Database Schema Changes

**新建表**: `user_events`

```sql
CREATE TABLE IF NOT EXISTS user_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL, -- LINE User ID（可考慮 hash 處理以匿名化）
  event_name TEXT NOT NULL, -- 'user_followed', 'role_selected', etc.
  event_properties TEXT, -- JSON 格式，儲存事件屬性
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_states(user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_events_user_id ON user_events(user_id);
CREATE INDEX IF NOT EXISTS idx_user_events_event_name ON user_events(event_name);
CREATE INDEX IF NOT EXISTS idx_user_events_created_at ON user_events(created_at);
```

**新建表**: `ab_test_assignments`

```sql
CREATE TABLE IF NOT EXISTS ab_test_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  test_name TEXT NOT NULL, -- 'welcome_message_length', 'ethnic_prompt_timing', etc.
  variant TEXT NOT NULL, -- 'A', 'B', 'C', etc.
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, test_name),
  FOREIGN KEY (user_id) REFERENCES user_states(user_id)
);

CREATE INDEX IF NOT EXISTS idx_ab_test_assignments_user_id ON ab_test_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_ab_test_assignments_test_name ON ab_test_assignments(test_name);
```

### Data Model Updates

無資料模型變更（可選：新增 Event 和 ABTestAssignment 模型）

### Data Migration Plan

無資料遷移需求（新功能）

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 分析服務位於 `src/services/analyticsService.js`
- 指標服務位於 `src/services/metricsService.js`
- A/B 測試服務位於 `src/services/abTestService.js`
- 事件記錄整合到各個服務中（異步處理，不阻塞主要功能）

### Server Actions

**新建服務**: `src/services/analyticsService.js`

核心函數：
- `trackEvent(userId, eventName, properties?)` - 記錄事件（異步）
- `trackUserFollowed(userId)` - 記錄用戶加好友
- `trackRoleSelected(userId, role)` - 記錄角色選擇
- `trackFeatureUsed(userId, featureName)` - 記錄功能使用

**新建服務**: `src/services/metricsService.js`

核心函數：
- `calculateRoleSelectionRate(hours = 24)` - 計算角色選擇率
- `calculateFirstFeatureUsageRate(days = 7)` - 計算首次功能使用率
- `calculateFhirAuthCompletionRate()` - 計算 FHIR 授權完成率
- `calculateRetentionRate(days = 7)` - 計算留存率
- `getAllMetrics()` - 取得所有指標
- `getMetricsDashboard()` - 取得儀表板數據（API 端點）

**新建服務**: `src/services/abTestService.js`

核心函數：
- `assignUserToVariant(userId, testName)` - 將用戶分配到變體（確保一致性）
- `getUserVariant(userId, testName)` - 取得用戶的變體
- `recordTestResult(userId, testName, result)` - 記錄測試結果
- `analyzeTestResults(testName)` - 分析測試結果（可選）

### Database Queries

- INSERT: 記錄事件、A/B 測試分配
- SELECT: 查詢事件、計算指標、查詢 A/B 測試分配
- （可選）聚合查詢用於指標計算

---

## 8. Frontend Changes

### New Components

無前端變更（監控系統主要為後端服務）

**可選**: 建立簡單的儀表板網頁（HTML + Chart.js 或其他圖表庫）

### Page Updates

無頁面變更

### State Management

無前端狀態管理變更

---

## 9. Implementation Plan

### Phase 4.1: 建立用戶行為追蹤

**檔案**: `src/services/analyticsService.js`（新建）

1. **建立服務檔案結構**:
   - 定義事件名稱常數
   - 實作 `trackEvent()` 函數（異步，不阻塞）

2. **實作事件記錄函數**:
   ```javascript
   export async function trackEvent(userId, eventName, properties = {}) {
     // 異步記錄事件，不阻塞主要功能
     setImmediate(async () => {
       const db = getDatabase();
       const stmt = db.prepare(`
         INSERT INTO user_events (user_id, event_name, event_properties)
         VALUES (?, ?, ?)
       `);
       stmt.run(userId, eventName, JSON.stringify(properties));
     });
     
     // 可選：發送到外部分析工具
     if (process.env.GOOGLE_ANALYTICS_ID) {
       // 整合 Google Analytics
     }
   }
   ```

3. **實作特定事件函數**:
   - `trackUserFollowed(userId)`
   - `trackRoleSelected(userId, role)`
   - `trackFhirAuthStarted(userId)`
   - `trackFhirAuthCompleted(userId)`
   - `trackFeatureUsed(userId, featureName)`
   - `trackUserUnfollowed(userId)`

4. **整合到現有服務**:
   - 在 `handleFollow()` 中呼叫 `trackUserFollowed()`
   - 在 `handleRoleSelection()` 中呼叫 `trackRoleSelected()`
   - 在功能使用時呼叫 `trackFeatureUsed()`
   - 等等

5. **（可選）整合外部分析工具**:
   - Google Analytics
   - Mixpanel
   - 其他分析工具

6. **測試事件記錄**

### Phase 4.2: 設定關鍵指標監控

**檔案**: `src/services/metricsService.js`（新建）

1. **建立服務檔案結構**

2. **實作指標計算函數**:
   ```javascript
   export async function calculateRoleSelectionRate(hours = 24) {
     // 計算加好友後 hours 小時內選擇角色的比例
     const db = getDatabase();
     // SQL 查詢邏輯
   }
   
   export async function calculateRetentionRate(days = 7) {
     // 計算 days 天留存率
     // SQL 查詢邏輯
   }
   // ... 其他指標
   ```

3. **建立儀表板 API 端點**:
   - 新建路由 `src/routes/metrics.js`
   - 建立 GET `/api/metrics/dashboard` 端點
   - 返回所有關鍵指標

4. **（可選）建立簡單的儀表板網頁**:
   - `dashboard/index.html`（使用 Chart.js 顯示圖表）
   - 需要認證機制（可選）

5. **（可選）實作告警機制**:
   - 定期檢查指標（使用 cron job）
   - 如果指標異常，發送通知（Email、Slack 等）

6. **測試指標計算和儀表板**

### Phase 4.3: 建立 A/B 測試框架

**檔案**: `src/services/abTestService.js`（新建）

1. **建立服務檔案結構**

2. **實作用戶分組邏輯**:
   ```javascript
   export function assignUserToVariant(userId, testName) {
     // 使用用戶 ID 的 hash 確保一致性
     const hash = hashUserId(userId + testName);
     const variant = hash % 2 === 0 ? 'A' : 'B'; // 或更多組
     
     // 儲存到資料庫
     const db = getDatabase();
     const stmt = db.prepare(`
       INSERT OR REPLACE INTO ab_test_assignments (user_id, test_name, variant)
       VALUES (?, ?, ?)
     `);
     stmt.run(userId, testName, variant);
     
     return variant;
   }
   ```

3. **實作變體管理**:
   - 定義測試配置（測試名稱、變體、變體內容）
   - 實作 `getUserVariant()` 函數

4. **整合到現有流程**:
   - 測試案例 1: 歡迎訊息長度
     - 在 `createSimplifiedWelcomeMessage()` 中檢查用戶變體
     - A 組：簡短版本
     - B 組：詳細版本
   - 其他測試案例類似

5. **（可選）實作結果分析**:
   - 記錄測試結果（如轉換率、點擊率等）
   - 進行統計分析（可選，可先用簡單比較）

6. **測試 A/B 測試框架**

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- [ ] Phase 4.1: 建立用戶行為追蹤
- [ ] Phase 4.2: 設定關鍵指標監控
- [ ] Phase 4.3: 建立 A/B 測試框架

**驗收標準達成度**: 0/28（Phase 4.1: 0/9, Phase 4.2: 0/10, Phase 4.3: 0/9）

---

## 11. File Structure & Organization

### Files to Create

1. `src/services/analyticsService.js` - 用戶行為追蹤服務（Phase 4.1）
2. `src/services/metricsService.js` - 指標監控服務（Phase 4.2）
3. `src/services/abTestService.js` - A/B 測試框架服務（Phase 4.3）
4. `src/routes/metrics.js` - 指標 API 路由（Phase 4.2）
5. （可選）`dashboard/index.html` - 儀表板網頁（Phase 4.2）
6. （可選）`src/models/userEvent.js` - 事件模型（Phase 4.1）
7. （可選）`src/models/abTestAssignment.js` - A/B 測試分配模型（Phase 4.3）

### Files to Modify

1. `src/services/lineService.js` - 整合事件追蹤（Phase 4.1）
2. 其他服務檔案 - 整合事件追蹤（Phase 4.1）
3. `src/utils/flexMessages.js` - 整合 A/B 測試（Phase 4.3）
4. `src/routes/webhook.js` 或 `server.js` - 新增指標 API 路由（Phase 4.2）

### Files to Review

1. `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 設計參考
2. `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - Phase 4 實作檢查清單
3. `.cursor/product_backlog.md` - 成功指標定義
4. `src/utils/logger.js` - 了解現有日誌系統（可整合）

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **閱讀設計文檔**: 先閱讀 `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` 了解設計理念
2. **理解成功指標**: 閱讀 `.cursor/product_backlog.md` 了解成功指標定義
3. **實作順序**: 
   - 建議順序：Phase 4.1 → Phase 4.2 → Phase 4.3
   - Phase 4.1 是基礎，需要先完成
   - Phase 4.2 依賴 Phase 4.1 的事件數據
   - Phase 4.3 可以獨立開發，但建議先完成 4.1 和 4.2
4. **隱私合規**: 確保所有數據匿名化處理，符合 PDPA
5. **測試**: 每個 Phase 完成後都要測試
6. **文件更新**: 更新 JSDoc 註解

### Communication Preferences

- 每個 Phase 完成後報告進度
- 遇到問題立即提出
- 特別注意隱私合規（數據匿名化）

### Code Quality Standards

- 遵循現有程式碼風格
- 使用繁體中文註解
- JSDoc 註解完整
- 錯誤處理完善（事件記錄失敗不應影響主要功能）
- 符合 `.cursorrules` 規範（隱私合規、PDPA）
- **重要**: 事件記錄必須異步處理，不阻塞主要功能
- **重要**: 確保數據匿名化，符合隱私規範

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**正面影響**:
- 提供數據支持，優化產品決策
- 監控系統表現，及時發現問題
- 透過 A/B 測試持續優化用戶體驗

**潛在風險**:
- 事件記錄可能影響效能（需要異步處理）
- 隱私合規風險（需要確保數據匿名化）
- A/B 測試可能影響用戶體驗一致性（需要謹慎設計）

**相依性**:
- **被所有 Phase 依賴**: 事件追蹤可以整合到所有功能中
- **無阻塞依賴**: 這是優化功能，不阻塞核心流程

**測試重點**:
- 事件記錄的準確性和效能
- 指標計算的準確性
- A/B 測試的一致性（同一用戶總是分配到同一變體）
- 隱私合規（數據匿名化）

**向後兼容性**:
- 不影響現有功能
- 僅新增功能，無 Breaking Changes
- 事件記錄異步處理，不阻塞主要功能

---

## 14. References

- [實作檢查清單 - Phase 4](../.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md#phase-4-監控與優化p3)
- [用戶流程設計關鍵文檔](../.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md)
- [產品待辦清單 - 成功指標](../.cursor/product_backlog.md)
- [PDPA 隱私規範](https://www.pdp.gov.tw/)（確保數據處理合規）

---

**最後更新**: 2025-01-24  
**對應 Phase**: Phase 4 (監控與優化 P3)  
**優先級**: P3 (低優先級，可在上線後逐步實作)  
**相依性**: 無阻塞依賴，可與其他 Phase 並行開發

