# Task UX Phase 1.4: 實作「歡迎回來」邏輯

## 1. Task Overview

### Task Title

**Title:** 實作「歡迎回來」邏輯 - 識別回歸用戶並顯示個人化歡迎訊息

### Goal Statement

**Goal:** 在 `handleFollow()` 中實作邏輯，識別用戶是否為回歸用戶（之前加過好友），如果是則發送「歡迎回來」訊息，並檢查是否有未完成的動作（pending actions），提供清晰的後續指引。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules), LINE Bot SDK
- **Language:** JavaScript (ES6+)
- **Database & ORM:** SQLite（用戶狀態儲存於 `user_states` 表）
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth
- **Key Architectural Patterns:** RESTful API, Event-driven (LINE Webhook)

### Current State

- Phase 1.1 已完成：簡化歡迎訊息
- Phase 1.3 已完成：用戶狀態追蹤服務（`userStateService`）
- `handleFollow()` 函數位於 `src/services/lineService.js`
- 目前所有用戶（新用戶和回歸用戶）都收到相同的歡迎訊息

**參考文件**:
- `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 設計文檔
- `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - 實作檢查清單

---

## 3. Context & Problem Definition

### Problem Statement

當前 `handleFollow()` 函數對所有用戶（新用戶和回歸用戶）都發送相同的歡迎訊息，無法提供個人化體驗。需要實作：
1. 識別用戶是否為回歸用戶（檢查 `user_states` 表是否有記錄）
2. 如果是新用戶，發送完整歡迎訊息（Phase 1.1）
3. 如果是回歸用戶，發送「歡迎回來」訊息
4. 檢查是否有未完成的動作（pending actions），如有則提示
5. 提供清晰的後續指引

### Success Criteria

- [ ] 在 `handleFollow()` 中檢查用戶是否為回歸用戶
- [ ] 建立 `createWelcomeBackMessage(userId)` 函數
- [ ] 實作未完成動作檢查邏輯（使用 `getPendingActions()`）
- [ ] 建立 `createPendingActionsMessage(pendingActions)` 函數
- [ ] 新用戶收到完整歡迎訊息（Phase 1.1）
- [ ] 回歸用戶收到「歡迎回來」訊息
- [ ] 未完成的動作會提示用戶
- [ ] 測試新用戶流程
- [ ] 測試回歸用戶流程
- [ ] 測試未完成動作提示
- [ ] 測試多次加/取消好友的情況

---

## 4. Development Mode Context

- **🚨 Project Stage:** 生產系統改進（新功能）
- **Breaking Changes:** 無 - 僅新增功能，不影響現有邏輯
- **Data Handling:** 使用 Phase 1.3 建立的 `user_states` 表
- **User Base:** 所有加好友的用戶
- **Priority:** 速度優先（Phase 1 核心流程）

---

## 5. Technical Requirements

### Functional Requirements

- 系統可識別新用戶和回歸用戶
- 系統可查詢用戶當前狀態（使用 `userStateService.getUserState()`）
- 系統可查詢待處理動作（使用 `userStateService.getPendingActions()`）
- 新用戶收到完整歡迎訊息（Phase 1.1 的簡化歡迎訊息）
- 回歸用戶收到「歡迎回來」訊息
- 如有未完成動作，顯示提示訊息
- 提示訊息包含下一步行動建議

### Non-Functional Requirements

- **Performance:** 回應時間 < 1 秒
- **Security:** 符合 PDPA，不暴露敏感資訊
- **Usability:** 
  - 使用繁體中文（台灣）
  - 訊息內容個人化、友善
  - 色調柔和（符合安寧照護情境）
- **Responsive Design:** 支援 LINE 內建瀏覽器
- **Reliability:** 錯誤處理完善，新用戶和回歸用戶都要有對應處理

### Technical Constraints

- 必須使用 Phase 1.3 建立的 `userStateService`
- 必須整合到現有的 `handleFollow()` 函數
- 必須遵循 `.cursorrules` 規範

---

## 6. Data & Database Changes

### Database Schema Changes

無資料庫變更（使用 Phase 1.3 建立的 `user_states` 表）

### Data Model Updates

無資料模型變更（使用 Phase 1.3 的狀態定義）

### Data Migration Plan

無資料遷移需求

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 歡迎回來邏輯位於 `src/services/lineService.js`
- 訊息生成邏輯位於 `src/utils/flexMessages.js`
- 狀態查詢使用 `userStateService`

### Server Actions

**新增函數**（位於 `src/services/lineService.js`）:
- `isReturningUser(userId)` - 檢查是否為回歸用戶
- `handleWelcomeBack(userId)` - 處理回歸用戶歡迎流程

**修改函數**:
- `handleFollow(event)` - 添加新用戶/回歸用戶判斷邏輯

**新增函數**（位於 `src/utils/flexMessages.js`）:
- `createWelcomeBackMessage(userId)` - 生成「歡迎回來」訊息
- `createPendingActionsMessage(pendingActions)` - 生成未完成動作提示訊息

### Database Queries

- 使用 `userStateService.getUserState(userId)` 查詢用戶狀態
- 使用 `userStateService.getPendingActions(userId)` 查詢待處理動作

---

## 8. Frontend Changes

### New Components

**新增 Flex Message 函數**（位於 `src/utils/flexMessages.js`）:
- `createWelcomeBackMessage(userId)` - 「歡迎回來」訊息
- `createPendingActionsMessage(pendingActions)` - 未完成動作提示訊息

### Page Updates

無頁面變更

### State Management

無狀態管理變更（使用 Phase 1.3 的狀態管理）

---

## 9. Implementation Plan

### Phase 1: 實作回歸用戶識別

**檔案**: `src/services/lineService.js`

1. 建立 `isReturningUser(userId)` 函數
   - 使用 `userStateService.getUserState(userId)`
   - 如果有狀態記錄，則為回歸用戶
   - 如果沒有狀態記錄，則為新用戶

### Phase 2: 建立「歡迎回來」訊息生成函數

**檔案**: `src/utils/flexMessages.js`

1. 建立 `createWelcomeBackMessage(userId)` 函數
   - 使用柔和色調
   - 友善的「歡迎回來」文案
   - 包含繼續使用的引導

### Phase 3: 實作未完成動作檢查和提示

**檔案**: `src/services/lineService.js` 和 `src/utils/flexMessages.js`

1. 在 `handleWelcomeBack()` 中呼叫 `getPendingActions(userId)`
2. 建立 `createPendingActionsMessage(pendingActions)` 函數
   - 根據待處理動作類型生成對應提示
   - 包含下一步行動建議（按鈕或 Quick Reply）

**待處理動作類型範例**:
- `FHIR_AUTH_PENDING` - FHIR 授權待處理
- `ETHNIC_PROMPT_PENDING` - 族群背景詢問待處理
- `LEGACY_RECORDING_INCOMPLETE` - 遺言錄製未完成（如果實作）

### Phase 4: 整合到 handleFollow

**檔案**: `src/services/lineService.js`

1. 修改 `handleFollow()` 函數：
   ```javascript
   async function handleFollow(event) {
     const userId = event.source.userId;
     
     if (await isReturningUser(userId)) {
       await handleWelcomeBack(userId);
     } else {
       // 新用戶：發送完整歡迎訊息（Phase 1.1）
       await client.replyMessage(replyToken, createSimplifiedWelcomeMessage());
       // 初始化用戶狀態
       await userStateService.setUserState(userId, UserState.NEW_USER);
     }
   }
   ```
2. 確保錯誤處理完善

### Phase 5: 測試

1. 測試新用戶流程（首次加好友）
2. 測試回歸用戶流程（取消後再加好友）
3. 測試未完成動作提示（如有待處理動作）
4. 測試無未完成動作的情況
5. 測試多次加/取消好友的情況
6. 測試錯誤處理（狀態查詢失敗等）

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- [ ] Phase 1: 實作回歸用戶識別
- [ ] Phase 2: 建立「歡迎回來」訊息生成函數
- [ ] Phase 3: 實作未完成動作檢查和提示
- [ ] Phase 4: 整合到 handleFollow
- [ ] Phase 5: 測試與驗證

**驗收標準達成度**: 0/11

---

## 11. File Structure & Organization

### Files to Create

無新檔案（僅修改現有檔案）

### Files to Modify

1. `src/services/lineService.js`
   - 新增 `isReturningUser(userId)` 函數
   - 新增 `handleWelcomeBack(userId)` 函數
   - 修改 `handleFollow()` 函數

2. `src/utils/flexMessages.js`
   - 新增 `createWelcomeBackMessage(userId)` 函數
   - 新增 `createPendingActionsMessage(pendingActions)` 函數

### Files to Review

1. `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 設計參考
2. `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - 實作檢查清單
3. `src/services/userStateService.js` - 了解狀態查詢 API

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **閱讀設計文檔**: 先閱讀 `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` 了解「歡迎回來」設計
2. **理解狀態服務**: 閱讀 `src/services/userStateService.js` 了解 API
3. **實作順序**: 
   - 先實作回歸用戶識別（Phase 1）
   - 再建立訊息生成函數（Phase 2）
   - 實作未完成動作檢查（Phase 3）
   - 整合到 handleFollow（Phase 4）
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

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**正面影響**:
- 提升用戶體驗（個人化歡迎訊息）
- 幫助用戶繼續未完成的流程
- 提升用戶留存率

**潛在風險**:
- 需要依賴 Phase 1.3 的狀態服務（已解決，Phase 1.3 已完成）
- 待處理動作的定義需要與其他功能協調

**相依性**:
- **依賴 Phase 1.1**: 新用戶需要使用 Phase 1.1 的簡化歡迎訊息
- **依賴 Phase 1.3**: 需要使用 `userStateService` 查詢狀態和待處理動作
- **被 Phase 2、3 依賴**: 後續功能可能需要在待處理動作中添加項目

**測試重點**:
- 新用戶和回歸用戶的流程正確性
- 未完成動作提示的正確性
- 多次加/取消好友的情況

**向後兼容性**:
- 不影響現有功能
- 僅新增功能，無 Breaking Changes

---

## 14. References

- [實作檢查清單 - Phase 1.4](../.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md#14-實作歡迎回來邏輯)
- [用戶流程設計關鍵文檔](../.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md)

---

**最後更新**: 2025-01-24  
**對應 Phase**: Phase 1.4 (核心流程 P0)  
**優先級**: P0 (最高)  
**相依性**: 依賴 Phase 1.1 和 Phase 1.3

