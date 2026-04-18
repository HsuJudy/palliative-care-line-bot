# Task UX Phase 1.1: 重新設計歡迎訊息

## 1. Task Overview

### Task Title

**Title:** 重新設計歡迎訊息 - 簡化功能列表並整合 Quick Reply 角色選擇

### Goal Statement

**Goal:** 將當前一次性顯示 4 種功能的歡迎訊息重新設計為更簡潔的版本（3 個核心功能），並使用 Quick Reply 整合角色選擇流程，降低用戶認知負擔，提升首次互動體驗。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules), LINE Bot SDK
- **Language:** JavaScript (ES6+)
- **Database & ORM:** SQLite (用於用戶狀態追蹤)
- **UI & Styling:** LINE Messaging API, Flex Messages, Quick Reply
- **Authentication:** LINE OAuth
- **Key Architectural Patterns:** RESTful API, Event-driven (LINE Webhook)

### Current State

- 現有 `createWelcomeMessage()` 函數位於 `src/utils/flexMessages.js`
- `handleFollow()` 函數位於 `src/services/lineService.js`，目前直接發送歡迎訊息
- 歡迎訊息當前列出 4 種功能，可能造成資訊過載
- 未整合角色選擇流程
- 加好友後 2 秒會主動詢問族群背景（此功能將在 Phase 3 調整）

**參考文件**:
- `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 完整設計文檔
- `.cursor/ui/ux/LINE_API_BEST_PRACTICES.md` - Quick Reply 使用指南
- `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - 實作檢查清單

---

## 3. Context & Problem Definition

### Problem Statement

當前歡迎訊息存在以下問題：
1. **資訊過載**: 一次列出 4 種功能，可能讓處於高壓力狀態的用戶不知所措
2. **缺少角色識別**: 沒有詢問用戶的角色（病患/家屬/社工），無法提供個人化體驗
3. **族群詢問時機不佳**: 加好友後 2 秒就詢問族群背景，時機太早且突兀（此問題在 Phase 3 解決）
4. **未使用 Quick Reply**: 當前僅使用 Flex Message 按鈕，未充分利用 LINE API 的 Quick Reply 功能

### Success Criteria

- [ ] 建立新的 `createSimplifiedWelcomeMessage()` 函數
- [ ] 功能列表簡化為 3 個核心功能（醫療問題、法律權利、相關文件）
- [ ] 使用 Quick Reply 添加 4 個角色選擇選項（病患本人、家屬/照顧者、醫療社工、只是想了解）
- [ ] 保留社工師聯繫按鈕
- [ ] 更新 `handleFollow()` 使用新訊息
- [ ] 歡迎訊息在 LINE 中顯示正常
- [ ] Quick Reply 選項功能正常
- [ ] 社工師聯繫按鈕（電話撥打）正常

---

## 4. Development Mode Context

- **🚨 Project Stage:** 生產系統改進（不影響現有功能，僅優化用戶體驗）
- **Breaking Changes:** 無 - 新函數與舊函數並存，逐步遷移
- **Data Handling:** 無資料庫變更，僅訊息格式調整
- **User Base:** 所有新加好友的用戶
- **Priority:** 速度優先（Phase 1 核心流程）

---

## 5. Technical Requirements

### Functional Requirements

- 用戶加好友後收到簡化的歡迎訊息
- 歡迎訊息包含 3 個核心功能說明
- 歡迎訊息底部提供 Quick Reply，包含 4 個角色選擇選項：
  - 1️⃣ 病患本人
  - 2️⃣ 家屬/照顧者
  - 3️⃣ 醫療社工
  - 4️⃣ 只是想了解
- 歡迎訊息包含「📞 需要立即協助？點擊聯繫社工師」按鈕
- Quick Reply 點擊後觸發 Postback 事件（將在 Phase 1.2 處理）

### Non-Functional Requirements

- **Performance:** 訊息發送時間 < 1 秒
- **Security:** 符合 PDPA，不收集敏感資訊
- **Usability:** 
  - 使用繁體中文（台灣）
  - 色調柔和（符合安寧照護情境）
  - 文字清晰易讀
  - 符合 LINE API 最佳實踐
- **Responsive Design:** 支援 LINE 內建瀏覽器（手機優先）
- **Accessibility:** 文字大小適中，對比度足夠

### Technical Constraints

- 必須使用現有的 LINE Bot SDK
- 必須符合 LINE API 規範（Flex Message + Quick Reply）
- 必須遵循 `.cursorrules` 中的 UI/UX 規範（繁體中文、柔和色調）
- 必須保持向後兼容（舊訊息函數暫時保留）

---

## 6. Data & Database Changes

### Database Schema Changes

無資料庫變更（角色選擇狀態追蹤將在 Phase 1.3 實作）

### Data Model Updates

無資料模型變更

### Data Migration Plan

無資料遷移需求

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 訊息生成邏輯位於 `src/utils/flexMessages.js`
- 事件處理邏輯位於 `src/services/lineService.js`
- Quick Reply 配置遵循 LINE API 最佳實踐

### Server Actions

無新增 Server Actions（僅訊息格式調整）

### Database Queries

無資料庫查詢（角色選擇將在 Phase 1.2 透過 Postback 處理）

---

## 8. Frontend Changes

### New Components

無前端變更（LINE Bot 純後端）

### Page Updates

無頁面變更

### State Management

無狀態管理變更（用戶狀態追蹤將在 Phase 1.3 實作）

---

## 9. Implementation Plan

### Phase 1: 建立簡化歡迎訊息函數

**檔案**: `src/utils/flexMessages.js`

1. 建立 `createSimplifiedWelcomeMessage()` 函數
2. 簡化功能列表（從 4 個 → 3 個）：
   - 醫療相關問題諮詢
   - 法律權利說明
   - 協助處理相關文件
3. 使用柔和色調（米色 #F5F5DC 或淡藍 #E6F3FF）
4. 添加社工師聯繫按鈕

### Phase 2: 整合 Quick Reply

**檔案**: `src/utils/flexMessages.js`

1. 在 `createSimplifiedWelcomeMessage()` 中添加 `quickReply` 屬性
2. 配置 4 個角色選擇選項：
   - `action=select_role&role=patient` - 病患本人
   - `action=select_role&role=caregiver` - 家屬/照顧者
   - `action=select_role&role=social_worker` - 醫療社工
   - `action=select_role&role=just_browsing` - 只是想了解
3. 使用適當的 emoji 圖示（1️⃣ 2️⃣ 3️⃣ 4️⃣）

### Phase 3: 更新 handleFollow 函數

**檔案**: `src/services/lineService.js`

1. 更新 `handleFollow()` 函數，使用新的 `createSimplifiedWelcomeMessage()`
2. 暫時移除族群背景詢問（將在 Phase 3 重新設計）
3. 保留錯誤處理邏輯

### Phase 4: 測試

1. 在 LINE 測試環境中測試歡迎訊息顯示
2. 測試 Quick Reply 選項點擊（Phase 1.2 會處理回應）
3. 測試社工師聯繫按鈕（電話撥打功能）
4. 測試不同手機型號的顯示效果

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- [ ] Phase 1: 建立簡化歡迎訊息函數
- [ ] Phase 2: 整合 Quick Reply
- [ ] Phase 3: 更新 handleFollow 函數
- [ ] Phase 4: 測試與驗證

**驗收標準達成度**: 0/8

---

## 11. File Structure & Organization

### Files to Create

無新檔案（僅修改現有檔案）

### Files to Modify

1. `src/utils/flexMessages.js`
   - 新增 `createSimplifiedWelcomeMessage()` 函數
   - 保留舊的 `createWelcomeMessage()` 函數（向後兼容）

2. `src/services/lineService.js`
   - 修改 `handleFollow()` 函數，使用新的歡迎訊息

### Files to Review

1. `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 設計參考
2. `.cursor/ui/ux/LINE_API_BEST_PRACTICES.md` - Quick Reply 使用指南

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **閱讀設計文檔**: 先閱讀 `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` 了解設計理念
2. **參考最佳實踐**: 閱讀 `.cursor/ui/ux/LINE_API_BEST_PRACTICES.md` 的 Quick Reply 章節
3. **實作順序**: 
   - 先建立 `createSimplifiedWelcomeMessage()` 函數
   - 再整合 Quick Reply
   - 最後更新 `handleFollow()`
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
- 降低用戶認知負擔
- 提升首次互動體驗
- 為角色選擇流程奠定基礎

**潛在風險**:
- 舊用戶可能注意到訊息變化（可接受，為優化）
- Quick Reply 需要 Phase 1.2 實作角色選擇處理（需協調）

**相依性**:
- Phase 1.2 需要實作 `handlePostback()` 中的角色選擇處理
- Phase 1.3 需要實作用戶狀態追蹤（記錄角色選擇）

**測試重點**:
- LINE 內建瀏覽器相容性
- 不同手機型號的顯示效果
- Quick Reply 的點擊響應（即使 Phase 1.2 未完成，也要確保 Postback 事件正確觸發）

---

## 14. References

- [LINE API 最佳實踐 - Quick Reply](../.cursor/ui/ux/LINE_API_BEST_PRACTICES.md#1-使用-quick-reply快速回覆而非僅-flex-message-按鈕)
- [用戶流程設計關鍵文檔](../.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md)
- [實作檢查清單 - Phase 1.1](../.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md#11-重新設計歡迎訊息)
- [LINE Messaging API - Quick Reply 官方文檔](https://developers.line.biz/en/docs/messaging-api/using-quick-reply/)

---

**最後更新**: 2025-01-24  
**對應 Phase**: Phase 1.1 (核心流程 P0)  
**優先級**: P0 (最高)

