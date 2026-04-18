# Task UX Phase 1.5.1: Rich Menu 實作

## 1. Task Overview

### Task Title

**Title:** Rich Menu 實作 - 建立並設定 LINE Rich Menu 提供主要導航

### Goal Statement

**Goal:** 建立 LINE Rich Menu（選單），使用 3x2 佈局提供 6 個主要功能區域，提升用戶導航體驗，並在用戶加好友時自動設定。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules), LINE Bot SDK
- **Language:** JavaScript (ES6+)
- **Database & ORM:** SQLite
- **UI & Styling:** LINE Messaging API, Rich Menu
- **Authentication:** LINE OAuth
- **Key Architectural Patterns:** RESTful API

### Current State

- 未實作 Rich Menu
- LINE Bot SDK 已整合，可建立 Rich Menu
- 需要準備 Rich Menu 圖片（2500x1686px）

**參考文件**:
- `.cursor/ui/ux/LINE_API_BEST_PRACTICES.md` - Rich Menu 使用指南
- `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - 實作檢查清單
- [LINE Rich Menu 官方文檔](https://developers.line.biz/en/docs/messaging-api/using-rich-menus/)

---

## 3. Context & Problem Definition

### Problem Statement

當前 LINE Bot 缺少主要導航方式，用戶需要輸入文字或點擊訊息中的按鈕才能使用功能。建立 Rich Menu 可以：
1. 提供清晰的導航介面
2. 讓主要功能更容易訪問
3. 提升用戶體驗（符合 LINE API 最佳實踐）

### Success Criteria

- [ ] 建立 `src/services/richMenuService.js` 服務
- [ ] 建立 Rich Menu 配置（3x2 佈局，6 個功能區域）
- [ ] 準備 Rich Menu 圖片（2500x1686px，符合 LINE 規範）
- [ ] 實作 `createDefaultRichMenu()` 函數
- [ ] 實作圖片上傳功能
- [ ] 實作設定 Rich Menu 為預設的功能
- [ ] 在 `handleFollow()` 中確保 Rich Menu 已設置
- [ ] Rich Menu 在 LINE 中顯示正常
- [ ] 所有點擊區域功能正常
- [ ] 圖片上傳和顯示正常

---

## 4. Development Mode Context

- **🚨 Project Stage:** 生產系統改進（新功能）
- **Breaking Changes:** 無 - 僅新增功能
- **Data Handling:** 無資料庫變更
- **User Base:** 所有用戶
- **Priority:** 速度優先（Phase 1.5，與 Phase 1 同步）

---

## 5. Technical Requirements

### Functional Requirements

- Rich Menu 使用 3x2 佈局（3 列 x 2 行 = 6 個區域）
- 6 個功能區域對應主要功能：
  1. 醫療諮詢
  2. 法律查詢
  3. 遺願清單
  4. 數位遺言
  5. 週報功能
  6. 設定/幫助
- Rich Menu 圖片尺寸：2500x1686px（LINE 規範）
- 圖片格式：JPEG 或 PNG
- 每個區域可設定點擊動作（Postback、URI、Message）
- Rich Menu 設為預設（所有用戶都會看到）

### Non-Functional Requirements

- **Performance:** Rich Menu 載入時間 < 2 秒
- **Security:** 符合 LINE API 規範
- **Usability:** 
  - 圖片設計清晰、易讀
  - 功能圖示和文字清楚
  - 符合安寧照護情境（柔和色調）
- **Responsive Design:** 支援不同手機螢幕尺寸
- **Accessibility:** 文字大小適中，對比度足夠

### Technical Constraints

- 必須使用 LINE Bot SDK 的 Rich Menu API
- 圖片大小限制：1MB（LINE 規範）
- 圖片尺寸：2500x1686px（LINE 規範）
- 必須遵循 `.cursorrules` 規範（繁體中文）

---

## 6. Data & Database Changes

### Database Schema Changes

無資料庫變更

### Data Model Updates

無資料模型變更

### Data Migration Plan

無資料遷移需求

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- Rich Menu 服務位於 `src/services/richMenuService.js`
- 使用 LINE Bot SDK 的 Rich Menu API

### Server Actions

**新建服務**: `src/services/richMenuService.js`

核心函數：
- `createDefaultRichMenu()` - 建立預設 Rich Menu 配置
- `uploadRichMenuImage(imagePath)` - 上傳 Rich Menu 圖片
- `createRichMenu(config, imageId)` - 建立 Rich Menu
- `setDefaultRichMenu(richMenuId)` - 設定為預設 Rich Menu
- `getRichMenu(richMenuId)` - 取得 Rich Menu 資訊
- `deleteRichMenu(richMenuId)` - 刪除 Rich Menu（可選）

### Database Queries

無資料庫查詢

---

## 8. Frontend Changes

### New Components

無前端變更（Rich Menu 由 LINE 客戶端顯示）

### Page Updates

無頁面變更

### State Management

無狀態管理變更

---

## 9. Implementation Plan

### Phase 1: 建立 Rich Menu 服務結構

**檔案**: `src/services/richMenuService.js`（新建）

1. 建立服務檔案結構
2. 匯入 LINE Bot SDK
3. 建立基本函數框架

### Phase 2: 設計 Rich Menu 配置

**檔案**: `src/services/richMenuService.js`

1. 定義 Rich Menu 配置結構（3x2 佈局）：
   ```javascript
   const richMenuConfig = {
     size: { width: 2500, height: 1686 },
     selected: false,
     name: 'default_rich_menu',
     chatBarText: '功能選單',
     areas: [
       // 6 個區域配置
       { bounds: { x: 0, y: 0, width: 833, height: 843 }, action: {...} },
       // ...
     ]
   };
   ```

2. 定義 6 個功能的點擊動作：
   - Postback actions（如 `action=medical_consultation`）
   - 或 URI actions（開啟 LIFF 頁面）

### Phase 3: 準備 Rich Menu 圖片

**檔案**: `assets/images/rich-menu-default.png`（新建，需要設計）

1. 準備 Rich Menu 圖片（2500x1686px）
2. 設計包含 6 個功能區域的視覺設計
3. 確保圖片大小 < 1MB
4. 使用柔和色調（符合安寧照護情境）

**注意**: 圖片設計可能需要設計師協助，可先使用簡單的佔位圖片

### Phase 4: 實作 Rich Menu 建立和上傳

**檔案**: `src/services/richMenuService.js`

1. 實作 `uploadRichMenuImage(imagePath)` 函數
   - 使用 LINE Bot SDK 上傳圖片
   - 返回圖片 ID
2. 實作 `createRichMenu(config, imageId)` 函數
   - 建立 Rich Menu
   - 返回 Rich Menu ID
3. 實作 `setDefaultRichMenu(richMenuId)` 函數
   - 設定為預設 Rich Menu

### Phase 5: 實作初始化邏輯

**檔案**: `src/services/richMenuService.js`

1. 實作 `initializeDefaultRichMenu()` 函數
   - 檢查是否已有預設 Rich Menu
   - 如果沒有，則建立並設定
   - 如果已有，可選擇更新或保持不變

### Phase 6: 整合到 handleFollow

**檔案**: `src/services/lineService.js`

1. 在 `handleFollow()` 中呼叫 `initializeDefaultRichMenu()`
2. 確保 Rich Menu 已設置（可選擇每次檢查或僅在啟動時檢查一次）

### Phase 7: 處理 Rich Menu Postback

**檔案**: `src/services/lineService.js`

1. 在 `handlePostback()` 中添加 Rich Menu 點擊處理
2. 根據不同的 Postback 動作路由到對應功能

### Phase 8: 測試

1. 測試 Rich Menu 建立和上傳
2. 測試 Rich Menu 在 LINE 中顯示
3. 測試所有點擊區域功能
4. 測試不同手機型號的顯示效果

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- [ ] Phase 1: 建立 Rich Menu 服務結構
- [ ] Phase 2: 設計 Rich Menu 配置
- [ ] Phase 3: 準備 Rich Menu 圖片
- [ ] Phase 4: 實作 Rich Menu 建立和上傳
- [ ] Phase 5: 實作初始化邏輯
- [ ] Phase 6: 整合到 handleFollow
- [ ] Phase 7: 處理 Rich Menu Postback
- [ ] Phase 8: 測試與驗證

**驗收標準達成度**: 0/10

---

## 11. File Structure & Organization

### Files to Create

1. `src/services/richMenuService.js` - Rich Menu 服務
2. `assets/images/rich-menu-default.png` - Rich Menu 圖片（需要設計）

### Files to Modify

1. `src/services/lineService.js`
   - 在 `handleFollow()` 中呼叫 Rich Menu 初始化
   - 在 `handlePostback()` 中添加 Rich Menu 點擊處理

### Files to Review

1. `.cursor/ui/ux/LINE_API_BEST_PRACTICES.md` - Rich Menu 使用指南
2. [LINE Rich Menu 官方文檔](https://developers.line.biz/en/docs/messaging-api/using-rich-menus/)
3. LINE Bot SDK 文檔

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **閱讀最佳實踐**: 先閱讀 `.cursor/ui/ux/LINE_API_BEST_PRACTICES.md` 了解 Rich Menu 使用指南
2. **閱讀官方文檔**: 閱讀 LINE Rich Menu 官方文檔了解 API
3. **實作順序**: 
   - 先建立服務結構（Phase 1）
   - 設計配置（Phase 2）
   - 準備圖片（Phase 3，可先用佔位圖片）
   - 實作建立和上傳（Phase 4）
   - 整合（Phase 6、7）
4. **測試**: 每個階段完成後都要測試
5. **文件更新**: 更新 JSDoc 註解

### Communication Preferences

- 每個階段完成後報告進度
- 遇到問題立即提出
- 提供具體的錯誤訊息和程式碼片段
- **注意**: Rich Menu 圖片設計可能需要設計師協助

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
- 提供清晰的導航介面
- 提升用戶體驗
- 符合 LINE API 最佳實踐

**潛在風險**:
- Rich Menu 圖片設計需要設計師協助（可先用簡單佔位圖片）
- LINE API 的 Rich Menu 限制（如數量限制）

**相依性**:
- **被 Phase 1.1-1.4 依賴**: Rich Menu 的功能對應需要與現有功能整合

**測試重點**:
- Rich Menu 建立和上傳
- 不同手機型號的顯示效果
- 點擊區域的功能正確性

**向後兼容性**:
- 不影響現有功能
- 僅新增功能，無 Breaking Changes

---

## 14. References

- [LINE API 最佳實踐 - Rich Menu](../.cursor/ui/ux/LINE_API_BEST_PRACTICES.md#2-使用-rich-menu選單提供主要導航)
- [實作檢查清單 - Phase 1.5.1](../.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md#151-rich-menu-實作)
- [LINE Rich Menu 官方文檔](https://developers.line.biz/en/docs/messaging-api/using-rich-menus/)
- [LINE Bot SDK - Rich Menu](https://github.com/line/line-bot-sdk-nodejs/blob/master/docs/api-reference/client.md#richmenu)

---

**最後更新**: 2025-01-24  
**對應 Phase**: Phase 1.5.1 (LINE API 最佳實踐整合 P0)  
**優先級**: P0（與 Phase 1 同步）

