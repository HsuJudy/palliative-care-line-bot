# Task UX Phase 1.2: 實作角色選擇流程

## 1. Task Overview

### Task Title

**Title:** 實作角色選擇流程 - 處理 Quick Reply 回應並發送個人化訊息

### Goal Statement

**Goal:** 在 `handlePostback()` 中實作角色選擇處理邏輯，當用戶點擊歡迎訊息中的 Quick Reply 選項時，根據選擇的角色發送不同的後續訊息，並更新用戶狀態為 `ROLE_SELECTED`，為個人化體驗奠定基礎。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules), LINE Bot SDK
- **Language:** JavaScript (ES6+)
- **Database & ORM:** SQLite（用戶狀態將在 Phase 1.3 實作持久化）
- **UI & Styling:** LINE Messaging API, Flex Messages, Quick Reply
- **Authentication:** LINE OAuth
- **Key Architectural Patterns:** RESTful API, Event-driven (LINE Webhook)

### Current State

- Phase 1.1 已完成：歡迎訊息包含 Quick Reply 角色選擇選項
- `handlePostback()` 函數位於 `src/services/lineService.js`，目前處理多種 Postback 事件
- 未實作角色選擇的處理邏輯
- 用戶狀態追蹤服務尚未建立（將在 Phase 1.3 實作）

**參考文件**:
- `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 完整設計文檔
- `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - 實作檢查清單

---

## 3. Context & Problem Definition

### Problem Statement

Phase 1.1 實作了角色選擇的 Quick Reply 選項，但點擊後沒有對應的處理邏輯。需要實作：
1. 在 `handlePostback()` 中識別角色選擇事件
2. 根據選擇的角色（病患/家屬/社工/只是想了解）發送不同的後續訊息
3. 更新用戶狀態（臨時使用記憶體，Phase 1.3 會實作持久化）
4. 為後續個人化功能奠定基礎

### Success Criteria

- [ ] 在 `handlePostback()` 中添加角色選擇處理
- [ ] 建立 `handleRoleSelection(userId, role)` 函數
- [ ] 根據 4 種角色發送不同的後續訊息：
  - 病患本人：著重醫療決策權和數位遺言
  - 家屬/照顧者：著重醫療諮詢和決策支援
  - 醫療社工：著重法規查詢和工作效率
  - 只是想了解：簡要介紹功能
- [ ] 更新用戶狀態為 `ROLE_SELECTED`（臨時實作，Phase 1.3 會改為持久化）
- [ ] 測試 4 種角色選擇的回應
- [ ] 測試狀態更新（臨時實作）
- [ ] 測試後續訊息內容正確性

---

## 4. Development Mode Context

- **🚨 Project Stage:** 生產系統改進（新功能）
- **Breaking Changes:** 無 - 僅新增功能
- **Data Handling:** 暫時使用記憶體儲存狀態（Phase 1.3 會改為資料庫）
- **User Base:** 所有加好友並選擇角色的用戶
- **Priority:** 速度優先（Phase 1 核心流程）

---

## 5. Technical Requirements

### Functional Requirements

- 系統可識別 Postback 事件：`action=select_role&role={role}`
- 系統支援 4 種角色：
  - `patient` - 病患本人
  - `caregiver` - 家屬/照顧者
  - `social_worker` - 醫療社工
  - `just_browsing` - 只是想了解
- 系統根據角色發送對應的後續訊息（Flex Message）
- 系統更新用戶狀態（臨時實作）
- 後續訊息包含下一步行動建議（如「開始使用功能」按鈕）

### Non-Functional Requirements

- **Performance:** 回應時間 < 1 秒
- **Security:** 符合 PDPA，角色資訊不敏感
- **Usability:** 
  - 使用繁體中文（台灣）
  - 訊息內容符合角色需求
  - 色調柔和（符合安寧照護情境）
- **Responsive Design:** 支援 LINE 內建瀏覽器
- **Reliability:** 錯誤處理完善，所有角色都有對應訊息

### Technical Constraints

- 必須使用現有的 LINE Bot SDK
- 必須整合到現有的 `handlePostback()` 函數
- 暫時使用記憶體儲存狀態（Phase 1.3 會改為資料庫持久化）
- 必須遵循 `.cursorrules` 規範

---

## 6. Data & Database Changes

### Database Schema Changes

無資料庫變更（Phase 1.3 會實作用戶狀態表）

### Data Model Updates

無資料模型變更（Phase 1.3 會定義 UserState 模型）

### Data Migration Plan

無資料遷移需求

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 角色選擇處理邏輯位於 `src/services/lineService.js`
- 後續訊息生成邏輯位於 `src/utils/flexMessages.js`
- 用戶狀態管理（臨時）位於 `src/services/lineService.js`（Phase 1.3 會抽取為獨立服務）

### Server Actions

**新增函數**:
- `handleRoleSelection(userId, role)` - 處理角色選擇

**修改函數**:
- `handlePostback(event)` - 添加角色選擇處理邏輯

### Database Queries

無資料庫查詢（暫時使用記憶體）

---

## 8. Frontend Changes

### New Components

**新增 Flex Message 函數**（位於 `src/utils/flexMessages.js`）:
- `createRoleBasedFollowUpMessage(role)` - 根據角色生成後續訊息

### Page Updates

無頁面變更

### State Management

**臨時實作**（位於 `src/services/lineService.js`）:
- 使用 Map 或 Object 儲存用戶狀態：`userStates = new Map()`
- `setUserState(userId, state, data)` - 設定用戶狀態（臨時）
- `getUserState(userId)` - 取得用戶狀態（臨時）

**注意**: Phase 1.3 會將此邏輯抽取為 `userStateService.js`

---

## 9. Implementation Plan

### Phase 1: 建立角色選擇處理函數

**檔案**: `src/services/lineService.js`

1. 建立 `handleRoleSelection(userId, role)` 函數
2. 驗證角色參數（必須是 4 種角色之一）
3. 記錄用戶選擇（臨時使用記憶體）
4. 調用訊息生成函數

### Phase 2: 建立角色後續訊息生成函數

**檔案**: `src/utils/flexMessages.js`

1. 建立 `createRoleBasedFollowUpMessage(role)` 函數
2. 為每種角色設計對應訊息：
   - **病患本人**: 強調醫療決策權、數位遺言功能
   - **家屬/照顧者**: 強調醫療諮詢、決策支援、週報功能
   - **醫療社工**: 強調法規查詢、工作效率工具
   - **只是想了解**: 簡要介紹所有功能
3. 使用柔和色調和適當 emoji
4. 包含下一步行動建議（Quick Reply 或 Flex Message 按鈕）

### Phase 3: 整合到 handlePostback

**檔案**: `src/services/lineService.js`

1. 在 `handlePostback()` 中添加角色選擇判斷：
   ```javascript
   if (data.startsWith('action=select_role&role=')) {
     const params = new URLSearchParams(data);
     const role = params.get('role');
     await handleRoleSelection(event.source.userId, role);
     return;
   }
   ```
2. 確保錯誤處理完善

### Phase 4: 臨時狀態管理（記憶體）

**檔案**: `src/services/lineService.js`

1. 在檔案頂部建立臨時狀態儲存：
   ```javascript
   const userStates = new Map(); // 臨時實作，Phase 1.3 會改為資料庫
   ```
2. 實作臨時的 `setUserState()` 和 `getUserState()` 函數
3. 在 `handleRoleSelection()` 中更新狀態為 `ROLE_SELECTED`

### Phase 5: 測試

1. 測試 4 種角色選擇的 Postback 事件
2. 測試每種角色的後續訊息內容
3. 測試狀態更新（臨時實作）
4. 測試錯誤處理（無效角色、缺少參數等）

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- [ ] Phase 1: 建立角色選擇處理函數
- [ ] Phase 2: 建立角色後續訊息生成函數
- [ ] Phase 3: 整合到 handlePostback
- [ ] Phase 4: 臨時狀態管理（記憶體）
- [ ] Phase 5: 測試與驗證

**驗收標準達成度**: 0/7

---

## 11. File Structure & Organization

### Files to Create

無新檔案（僅修改現有檔案，Phase 1.3 會建立 `userStateService.js`）

### Files to Modify

1. `src/services/lineService.js`
   - 新增 `handleRoleSelection(userId, role)` 函數
   - 修改 `handlePostback()` 函數
   - 新增臨時狀態管理（記憶體）

2. `src/utils/flexMessages.js`
   - 新增 `createRoleBasedFollowUpMessage(role)` 函數

### Files to Review

1. `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 設計參考
2. `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - 實作檢查清單
3. `src/services/lineService.js` - 了解現有 Postback 處理邏輯

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **閱讀設計文檔**: 先閱讀 `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` 了解角色設計
2. **理解現有邏輯**: 閱讀 `src/services/lineService.js` 的 `handlePostback()` 函數
3. **實作順序**: 
   - 先建立訊息生成函數（Phase 2）
   - 再建立角色選擇處理函數（Phase 1）
   - 整合到 handlePostback（Phase 3）
   - 臨時狀態管理（Phase 4）
4. **測試**: 每個階段完成後都要測試
5. **文件更新**: 更新 JSDoc 註解
6. **標註臨時實作**: 在程式碼中註明哪些是臨時實作，將在 Phase 1.3 改為持久化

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
- **重要**: 標註臨時實作，避免與 Phase 1.3 衝突

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**正面影響**:
- 實現角色選擇功能完整性
- 為個人化體驗奠定基礎
- 提升用戶體驗（收到符合角色的訊息）

**潛在風險**:
- 臨時狀態管理會在服務重啟時丟失（可接受，Phase 1.3 會解決）
- Phase 1.3 需要將臨時狀態管理改為資料庫持久化（需協調）

**相依性**:
- **依賴 Phase 1.1**: 需要歡迎訊息中的 Quick Reply 已實作
- **被 Phase 1.3 依賴**: Phase 1.3 會將臨時狀態管理改為持久化服務

**測試重點**:
- 4 種角色的訊息內容正確性
- Postback 事件解析正確性
- 錯誤處理（無效角色、缺少參數）

**向後兼容性**:
- 不影響現有功能
- 僅新增功能，無 Breaking Changes

---

## 14. References

- [用戶流程設計關鍵文檔](../.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md)
- [實作檢查清單 - Phase 1.2](../.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md#12-實作角色選擇流程)
- [LINE Messaging API - Postback 官方文檔](https://developers.line.biz/en/docs/messaging-api/receiving-messages/#postback-event)

---

**最後更新**: 2025-01-24  
**對應 Phase**: Phase 1.2 (核心流程 P0)  
**優先級**: P0 (最高)  
**相依性**: 依賴 Phase 1.1

