# Task UX Phase 3: 族群背景詢問優化

## 1. Task Overview

### Task Title

**Title:** 族群背景詢問優化 - 調整詢問時機、優化詢問方式、實作「稍後再說」選項

### Goal Statement

**Goal:** 優化族群背景詢問流程，將詢問時機從加好友後立即詢問改為在適當時機（關鍵字觸發、功能使用、對話輪數）才詢問，優化詢問方式使其更自然、不壓迫，並實作「稍後再說」選項和提醒機制，提升用戶體驗並尊重用戶隱私選擇。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules), LINE Bot SDK
- **Language:** JavaScript (ES6+)
- **Database & ORM:** SQLite（用於用戶狀態和提示歷史追蹤）
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth
- **Key Architectural Patterns:** RESTful API, Event-driven (LINE Webhook), Proactive Prompting

### Current State

- `handleFollow()` 中已移除立即詢問（2秒延遲）的邏輯（Phase 1.1 完成）
- `src/services/proactivePromptService.js` 存在，但邏輯可能不符合新的需求
- `createEthnicBackgroundSelectionMessage()` 函數存在於 `src/utils/flexMessages.js`
- 當前 `shouldShowPrompt()` 邏輯較簡單，未檢查對話上下文關鍵字和對話輪數
- 未實作「稍後再說」選項和提醒機制

**參考文件**:
- `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 設計文檔
- `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - Phase 3 實作檢查清單
- `.cursor/product_backlog.md` - EPIC-1.3, EPIC-4 相關功能需求

---

## 3. Context & Problem Definition

### Problem Statement

當前族群背景詢問流程存在以下問題：
1. **詢問時機不佳**: 雖然已移除立即詢問，但 `shouldShowPrompt()` 邏輯仍不夠智能，未考慮對話上下文
2. **詢問方式可能過於直接**: 當前詢問訊息可能缺乏情境說明，讓用戶感到被侵犯隱私
3. **缺少「稍後再說」選項**: 用戶無法選擇延後回答，缺少彈性
4. **缺少提醒機制**: 即使用戶選擇稍後再說，也沒有後續提醒機制

這些問題會降低用戶填寫族群背景的意願，影響文化諮詢功能的個人化體驗。

### Success Criteria

**Phase 3.1: 調整族群詢問時機邏輯**
- [ ] 確認 `handleFollow()` 中已移除立即詢問（已完成，Phase 1.1）
- [ ] 更新 `shouldShowPrompt()` 邏輯：
  - [ ] 檢查對話上下文是否包含喪葬相關關鍵字（如「告別式」、「喪葬」、「習俗」等）
  - [ ] 檢查用戶是否使用遺願清單功能（如「遺願清單」、「告別式風格」等）
  - [ ] 檢查對話輪數（第 5-10 輪時才詢問，避免太早詢問）
- [ ] 更新 `generateProactivePrompt()` 邏輯（配合新的觸發條件）
- [ ] 測試加好友後不會立即詢問
- [ ] 測試相關關鍵字觸發詢問
- [ ] 測試遺願清單功能觸發詢問
- [ ] 測試對話輪數觸發詢問

**Phase 3.2: 優化詢問方式**
- [ ] 更新 `createEthnicBackgroundSelectionMessage()`：
  - [ ] 添加情境說明（為什麼需要這個資訊，如「為了提供符合您文化背景的服務建議」）
  - [ ] 強調「可選」性質（「這是可選的，您可以選擇不回答」）
  - [ ] 添加「不想回答」選項
- [ ] 建立更自然的對話引導訊息（使用友善、不壓迫的語氣）
- [ ] 測試詢問訊息不會讓用戶感到被侵犯
- [ ] 測試「不想回答」選項功能
- [ ] 測試選擇族群後的後續處理

**Phase 3.3: 實作「稍後再說」選項**
- [ ] 在族群選擇訊息中添加「稍後再說」按鈕
- [ ] 實作 `handleEthnicPromptSkipped(userId)` 函數
- [ ] 記錄用戶選擇跳過（更新用戶狀態或提示歷史）
- [ ] 設定提醒機制（24 小時後再詢問一次）
- [ ] 實作「不要再詢問」選項（永久跳過）
- [ ] 測試「稍後再說」功能
- [ ] 測試提醒機制（24 小時後）
- [ ] 測試用戶選擇「不要再詢問」的情況

---

## 4. Development Mode Context

- **🚨 Project Stage:** 生產系統改進（優化功能）
- **Breaking Changes:** 無 - 僅優化現有功能，不影響核心邏輯
- **Data Handling:** 可能需要新增資料庫欄位記錄提示歷史和提醒時間
- **User Base:** 所有用戶（特別是未填寫族群背景的用戶）
- **Priority:** 中優先級（P2）- 優化功能，不阻塞核心流程

---

## 5. Technical Requirements

### Functional Requirements

**Phase 3.1: 詢問時機邏輯**
- 系統可分析對話上下文，檢測喪葬相關關鍵字
- 系統可檢測用戶是否使用遺願清單相關功能
- 系統可追蹤對話輪數，在第 5-10 輪時觸發詢問
- 系統不再在加好友後立即詢問（已確認完成）
- 觸發條件滿足時，系統顯示族群背景詢問

**Phase 3.2: 詢問方式優化**
- 詢問訊息包含情境說明（為什麼需要這個資訊）
- 詢問訊息強調「可選」性質
- 詢問訊息包含「不想回答」選項
- 詢問訊息使用友善、不壓迫的語氣

**Phase 3.3: 「稍後再說」選項**
- 用戶可選擇「稍後再說」延後回答
- 系統記錄用戶選擇跳過的時間
- 系統在 24 小時後自動發送提醒
- 用戶可選擇「不要再詢問」永久跳過

### Non-Functional Requirements

- **Performance:** 關鍵字檢測和對話輪數追蹤 < 100ms
- **Security:** 符合 PDPA，族群資訊自願提供，不強制
- **Usability:** 
  - 使用繁體中文（台灣）
  - 詢問方式自然、不壓迫
  - 強調可選性質，尊重用戶選擇
- **Responsive Design:** 支援 LINE 內建瀏覽器
- **Privacy:** 用戶可選擇不回答，不影響主要功能使用

### Technical Constraints

- 必須整合到現有的 `proactivePromptService.js`
- 必須遵循 `.cursorrules` 規範（隱私合規、繁體中文）
- 對話輪數追蹤可能需要整合到現有的對話狀態管理

---

## 6. Data & Database Changes

### Database Schema Changes

**可選變更**: 可能需要新增欄位記錄提示歷史

```sql
-- 可選：擴展現有表或新建表記錄提示歷史
CREATE TABLE IF NOT EXISTS ethnic_prompt_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  prompt_type TEXT NOT NULL,
  prompt_status TEXT NOT NULL, -- 'shown', 'skipped', 'completed', 'dismissed'
  skipped_at DATETIME,
  reminder_scheduled_at DATETIME,
  dismissed_permanently BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_states(user_id)
);

CREATE INDEX IF NOT EXISTS idx_ethnic_prompt_history_user_id ON ethnic_prompt_history(user_id);
CREATE INDEX IF NOT EXISTS idx_ethnic_prompt_history_reminder ON ethnic_prompt_history(reminder_scheduled_at) WHERE reminder_scheduled_at IS NOT NULL;
```

### Data Model Updates

無資料模型變更（可選：新增 PromptHistory 模型）

### Data Migration Plan

無資料遷移需求（新功能）

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 詢問時機邏輯位於 `src/services/proactivePromptService.js`
- 詢問訊息生成位於 `src/utils/flexMessages.js`
- 「稍後再說」處理位於 `src/services/lineService.js`
- 提醒機制可能需要整合到現有的排程服務（如 `cronService.js`）

### Server Actions

**修改函數** (`src/services/proactivePromptService.js`):
- `shouldShowPrompt(userId, triggerContext)` - 更新邏輯，檢查關鍵字、功能使用、對話輪數
- `generateProactivePrompt(userId, promptType, triggerContext)` - 配合新的觸發條件

**新增函數** (`src/services/proactivePromptService.js`):
- `checkConversationKeywords(userId, messageText)` - 檢查對話上下文關鍵字
- `getConversationTurnCount(userId)` - 取得對話輪數（可能需要整合對話狀態服務）
- `checkFeatureUsage(userId, featureName)` - 檢查功能使用情況

**修改函數** (`src/utils/flexMessages.js`):
- `createEthnicBackgroundSelectionMessage()` - 添加情境說明、「可選」強調、「不想回答」選項

**新增函數** (`src/services/lineService.js`):
- `handleEthnicPromptSkipped(userId)` - 處理「稍後再說」選擇
- `handleEthnicPromptDismissed(userId)` - 處理「不要再詢問」選擇
- `scheduleEthnicPromptReminder(userId)` - 排程 24 小時後提醒

### Database Queries

- SELECT: 查詢提示歷史、對話輪數
- INSERT: 記錄提示顯示、跳過記錄
- UPDATE: 更新提示狀態、排程提醒時間

---

## 8. Frontend Changes

### New Components

**新增 Flex Message 函數** (`src/utils/flexMessages.js`):
- 優化 `createEthnicBackgroundSelectionMessage()` - 添加「稍後再說」和「不想回答」選項

### Page Updates

無頁面變更（僅訊息格式調整）

### State Management

可能需要整合對話狀態管理來追蹤對話輪數

---

## 9. Implementation Plan

### Phase 3.1: 調整族群詢問時機邏輯

**檔案**: `src/services/proactivePromptService.js`

1. **確認已移除立即詢問**（已完成，Phase 1.1）
   - 確認 `handleFollow()` 中不再有立即詢問邏輯

2. **實作關鍵字檢測**:
   - 定義喪葬相關關鍵字列表（如「告別式」、「喪葬」、「習俗」、「傳統」、「禮儀」等）
   - 實作 `checkConversationKeywords(userId, messageText)` 函數
   - 整合到 `shouldShowPrompt()` 邏輯

3. **實作功能使用檢測**:
   - 定義遺願清單相關功能關鍵字（如「遺願清單」、「告別式風格」、「數位遺產」等）
   - 實作 `checkFeatureUsage(userId, featureName)` 函數
   - 整合到 `shouldShowPrompt()` 邏輯

4. **實作對話輪數追蹤**:
   - 實作 `getConversationTurnCount(userId)` 函數
   - 可能需要整合到對話狀態服務或新建簡單的計數機制
   - 在第 5-10 輪時觸發詢問

5. **更新 `shouldShowPrompt()` 邏輯**:
   ```javascript
   export function shouldShowPrompt(userId, triggerContext, messageText) {
     // 檢查是否已永久跳過
     if (hasPermanentlyDismissed(userId)) {
       return false;
     }
     
     // 檢查關鍵字觸發
     if (checkConversationKeywords(userId, messageText)) {
       return true;
     }
     
     // 檢查功能使用觸發
     if (checkFeatureUsage(userId, 'legacy_list')) {
       return true;
     }
     
     // 檢查對話輪數觸發（第 5-10 輪）
     const turnCount = getConversationTurnCount(userId);
     if (turnCount >= 5 && turnCount <= 10) {
       return true;
     }
     
     return false;
   }
   ```

6. **測試各種觸發情境**

### Phase 3.2: 優化詢問方式

**檔案**: `src/utils/flexMessages.js`

1. **更新 `createEthnicBackgroundSelectionMessage()` 函數**:
   - 添加情境說明文字：
     ```
     「為了提供更符合您文化背景的服務建議，我們想了解您的族群背景。
     例如，我們可以在適當時機提供相關的喪葬習俗建議。
     
     這是可選的，您可以選擇不回答。🤍」
     ```
   - 添加「不想回答」選項（Postback: `action=ethnic_skip&type=dismiss`）
   - 使用更友善、不壓迫的語氣

2. **建立更自然的對話引導訊息**:
   - 避免過於正式或生硬的語氣
   - 使用溫暖、關懷的語氣
   - 強調可選性質

3. **測試詢問訊息的效果**

### Phase 3.3: 實作「稍後再說」選項

**檔案**: `src/services/lineService.js` 和 `src/services/proactivePromptService.js`

1. **在族群選擇訊息中添加「稍後再說」按鈕**:
   - 更新 `createEthnicBackgroundSelectionMessage()` 添加「稍後再說」選項
   - Postback: `action=ethnic_skip&type=remind`

2. **實作 `handleEthnicPromptSkipped(userId)` 函數**:
   - 記錄用戶選擇跳過的時間
   - 設定 24 小時後的提醒時間
   - 發送確認訊息（「好的，我們會在適當時機再詢問您。🤍」）

3. **實作提醒機制**:
   - 使用 `cronService.js` 或建立排程任務
   - 檢查是否有需要提醒的用戶（`reminder_scheduled_at <= NOW()`）
   - 發送提醒訊息（「您之前選擇稍後回答族群背景的問題，現在方便回答嗎？」）

4. **實作「不要再詢問」選項**:
   - 實作 `handleEthnicPromptDismissed(userId)` 函數
   - 標記用戶永久跳過（`dismissed_permanently = true`）
   - 更新 `shouldShowPrompt()` 邏輯檢查永久跳過

5. **測試完整流程**

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- [ ] Phase 3.1: 調整族群詢問時機邏輯
- [ ] Phase 3.2: 優化詢問方式
- [ ] Phase 3.3: 實作「稍後再說」選項

**驗收標準達成度**: 0/23（Phase 3.1: 0/8, Phase 3.2: 0/6, Phase 3.3: 0/9）

---

## 11. File Structure & Organization

### Files to Create

1. （可選）`src/models/promptHistory.js` - 提示歷史模型（如果需要）

### Files to Modify

1. `src/services/proactivePromptService.js` - 更新詢問時機邏輯（Phase 3.1）
2. `src/utils/flexMessages.js` - 優化詢問訊息（Phase 3.2）
3. `src/services/lineService.js` - 實作「稍後再說」處理（Phase 3.3）
4. （可選）`src/services/cronService.js` - 整合提醒機制（Phase 3.3）

### Files to Review

1. `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 設計參考
2. `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - Phase 3 實作檢查清單
3. `src/services/proactivePromptService.js` - 了解現有邏輯
4. `src/services/conversationStateService.js` - 了解對話狀態管理（用於對話輪數追蹤）

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **閱讀設計文檔**: 先閱讀 `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` 了解設計理念
2. **理解現有邏輯**: 閱讀 `src/services/proactivePromptService.js` 了解現有詢問邏輯
3. **實作順序**: 
   - 建議順序：Phase 3.1 → Phase 3.2 → Phase 3.3
   - Phase 3.1 是基礎，需要先完成
   - Phase 3.2 和 3.3 可以部分並行（訊息優化和處理邏輯）
4. **測試**: 每個 Phase 完成後都要測試
5. **文件更新**: 更新 JSDoc 註解

### Communication Preferences

- 每個 Phase 完成後報告進度
- 遇到問題立即提出
- 特別注意用戶隱私和選擇權（強調可選、不壓迫）

### Code Quality Standards

- 遵循現有程式碼風格
- 使用繁體中文註解和用戶可見文字
- JSDoc 註解完整
- 錯誤處理完善
- 符合 `.cursorrules` 規範（隱私合規、繁體中文）
- **重要**: 尊重用戶選擇，不強制收集族群資訊

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**正面影響**:
- 提升用戶體驗（詢問更自然、不壓迫）
- 提高族群背景填寫率（適當時機詢問）
- 尊重用戶隱私選擇（「稍後再說」選項）

**潛在風險**:
- 詢問時機邏輯可能過於複雜，需要測試和調整
- 提醒機制需要確保不會過度打擾用戶

**相依性**:
- **依賴 Phase 1.1**: 已確認移除立即詢問
- **被 EPIC-1.3, EPIC-4 依賴**: 族群背景資訊用於文化諮詢功能

**測試重點**:
- 各種觸發情境（關鍵字、功能使用、對話輪數）
- 詢問訊息的效果（不會讓用戶感到被侵犯）
- 「稍後再說」和提醒機制的完整流程

**向後兼容性**:
- 不影響現有已填寫族群背景的用戶
- 僅優化詢問流程，不改變核心功能

---

## 14. References

- [實作檢查清單 - Phase 3](../.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md#phase-3-族群背景詢問優化p2)
- [用戶流程設計關鍵文檔](../.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md)
- [產品待辦清單 - EPIC-1.3, EPIC-4](../.cursor/product_backlog.md)

---

**最後更新**: 2025-01-24  
**對應 Phase**: Phase 3 (族群背景詢問優化 P2)  
**優先級**: P2 (中優先級)  
**相依性**: 依賴 Phase 1.1（已確認移除立即詢問），被 EPIC-1.3, EPIC-4 依賴

