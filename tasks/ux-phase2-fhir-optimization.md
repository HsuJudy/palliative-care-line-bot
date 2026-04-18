# Task UX Phase 2: SMART on FHIR 流程優化

## 1. Task Overview

### Task Title

**Title:** SMART on FHIR 流程優化 - 重新設計授權引導、優化 LIFF 頁面、實作降級方案與錯誤處理

### Goal Statement

**Goal:** 優化 SMART on FHIR 授權流程，使用非技術性語言重新設計授權引導訊息，建立友善的 3 步驟 LIFF 授權頁面，實作 FHIR 不可用時的優雅降級方案，並完善授權失敗的錯誤處理機制，提升用戶在醫療資料授權過程中的體驗與成功率。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules), LINE Bot SDK, LINE LIFF SDK v2
- **Language:** JavaScript (ES6+)
- **Database & ORM:** SQLite
- **UI & Styling:** LINE Messaging API, Flex Messages, LIFF (LINE Front-end Framework)
- **Authentication:** LINE OAuth, SMART on FHIR OAuth 2.0 + PKCE
- **Key Architectural Patterns:** RESTful API, OAuth 2.0, State Machine Pattern

### Current State

- 現有 SMART on FHIR Launch 流程存在於 `liff/smart-launch.html` 和相關服務
- FHIR 服務基礎架構存在於 `src/services/fhirService.js`
- 授權引導訊息可能使用技術性語言，對一般用戶不友善
- LIFF 授權頁面可能缺乏清晰的步驟引導
- 未實作 FHIR 不可用時的降級方案
- 授權失敗的錯誤處理可能不夠完善

**參考文件**:
- `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 設計文檔
- `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - Phase 2 實作檢查清單
- `.cursor/product_backlog.md` - EPIC-1, EPIC-2 相關功能需求
- `.docs/FHIR_COMPLIANCE_IMPLEMENTATION.md` - FHIR 合規實作文件

---

## 3. Context & Problem Definition

### Problem Statement

當前 SMART on FHIR 授權流程存在以下問題：
1. **技術性語言**: 授權引導訊息使用技術術語（如 "SMART on FHIR"、"OAuth"、"PKCE"），一般用戶難以理解
2. **缺乏引導**: LIFF 授權頁面可能缺乏清晰的步驟說明和進度指示
3. **無降級方案**: 當 FHIR 伺服器不可用或用戶未授權時，缺少優雅的降級方案和替代功能
4. **錯誤處理不足**: 授權失敗時，錯誤訊息可能不夠友善，缺少明確的解決方案指引

這些問題會降低用戶授權意願，影響醫療資料整合功能的使用率。

### Success Criteria

**Phase 2.1: 重新設計 FHIR 授權引導訊息**
- [ ] 建立 `createFhirAuthorizationPrompt(userId, featureName)` 函數
- [ ] 使用非技術性語言解釋授權（避免 "SMART on FHIR"、"OAuth" 等術語）
- [ ] 添加隱私說明連結
- [ ] 添加「稍後再說」選項
- [ ] 添加「了解更多」選項
- [ ] 測試訊息在 LINE 中顯示正常
- [ ] 測試所有按鈕功能

**Phase 2.2: 優化 LIFF 授權頁面**
- [ ] 建立 3 步驟引導頁面（或優化現有頁面）
  - [ ] 步驟 1: 授權說明頁（為什麼需要授權、資料安全說明）
  - [ ] 步驟 2: 授權執行頁（實際執行 SMART Launch）
  - [ ] 步驟 3: 完成確認頁（授權成功、下一步說明）
- [ ] 添加進度指示器（步驟 1/3, 2/3, 3/3）
- [ ] 優化錯誤處理和降級方案
- [ ] 添加「返回」和「取消」按鈕
- [ ] 測試在 LINE 內建瀏覽器中開啟正常
- [ ] 測試授權流程完整走通
- [ ] 測試錯誤處理（網路失敗、授權失敗等）
- [ ] 測試降級方案（文字說明）

**Phase 2.3: 實作 FHIR 未啟用時的降級方案**
- [ ] 建立 `isFhirServerAvailable()` 函數
- [ ] 建立 `handleFhirRequiredFeature(userId, featureName)` 函數
- [ ] 實作降級訊息生成（說明功能受限，提供替代方案）
- [ ] 提供替代功能選項（如手動輸入資料、連結其他資料來源等）
- [ ] 測試 FHIR 不可用時的降級訊息
- [ ] 測試替代功能選項可用性
- [ ] 測試 FHIR 可用但用戶未授權時的提示

**Phase 2.4: 實作授權失敗的錯誤處理**
- [ ] 識別常見失敗原因（網路錯誤、授權過期、伺服器錯誤、用戶取消等）
- [ ] 建立對應的錯誤訊息模板（友善、明確）
- [ ] 提供明確的解決方案（重試、聯繫支援、稍後再試等）
- [ ] 記錄錯誤日誌（供後續分析）
- [ ] 測試網路失敗錯誤處理
- [ ] 測試授權過期錯誤處理
- [ ] 測試伺服器錯誤處理
- [ ] 測試用戶取消授權的情況

---

## 4. Development Mode Context

- **🚨 Project Stage:** 生產系統改進（優化功能）
- **Breaking Changes:** 無 - 僅優化現有功能，不影響核心邏輯
- **Data Handling:** 無資料庫變更，僅訊息和 UI 優化
- **User Base:** 所有使用 FHIR 相關功能的用戶
- **Priority:** 高優先級（P1）- 影響醫療資料整合功能的使用體驗

---

## 5. Technical Requirements

### Functional Requirements

**Phase 2.1: 授權引導訊息**
- 系統可在需要 FHIR 功能時顯示友善的授權引導訊息
- 訊息使用非技術性語言（如「連接您的醫療資料」而非「SMART on FHIR 授權」）
- 訊息包含隱私說明連結（可開啟 LIFF 頁面或外部連結）
- 用戶可選擇「稍後再說」或「了解更多」
- 選擇「了解更多」可查看詳細說明（LIFF 頁面）

**Phase 2.2: LIFF 授權頁面**
- LIFF 頁面包含 3 個清晰的步驟
- 每個步驟都有進度指示器
- 步驟 1 說明授權目的和資料安全
- 步驟 2 執行實際授權（SMART Launch）
- 步驟 3 確認授權成功並說明下一步
- 用戶可在任何步驟返回或取消
- 錯誤處理完善，有降級方案（如顯示文字說明）

**Phase 2.3: 降級方案**
- 系統可檢測 FHIR 伺服器是否可用
- 系統可在 FHIR 不可用時顯示降級訊息
- 降級訊息說明功能受限原因，提供替代方案
- 替代功能選項清晰可用（如手動輸入、連結其他資料來源）

**Phase 2.4: 錯誤處理**
- 系統可識別不同類型的授權失敗原因
- 系統針對不同錯誤類型顯示對應的友善錯誤訊息
- 錯誤訊息包含明確的解決方案（如「請檢查網路連線後重試」）
- 所有錯誤都記錄日誌供後續分析

### Non-Functional Requirements

- **Performance:** 授權引導訊息回應時間 < 1 秒，LIFF 頁面載入時間 < 2 秒
- **Security:** 符合 PDPA 規範，隱私說明完整，授權流程安全
- **Usability:** 
  - 使用繁體中文（台灣）
  - 避免技術術語，使用一般用戶易懂的語言
  - 步驟清晰，進度明確
  - 錯誤訊息友善、有幫助
- **Responsive Design:** 支援 LINE 內建瀏覽器（手機優先）
- **Accessibility:** 文字清晰易讀，對比度足夠，支援螢幕閱讀器

### Technical Constraints

- 必須使用現有的 SMART on FHIR Launch 流程
- 必須符合 FHIR R4 和 TW Core IG 規範（`.cursorrules`）
- 必須遵循 LINE LIFF SDK v2 規範
- 必須符合 PDPA 隱私規範

---

## 6. Data & Database Changes

### Database Schema Changes

無資料庫變更（可選：可新增 `fhir_authorization_logs` 表記錄授權歷史，但非必要）

### Data Model Updates

無資料模型變更

### Data Migration Plan

無資料遷移需求

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 授權引導訊息生成位於 `src/utils/flexMessages.js`
- LIFF 授權頁面位於 `liff/` 目錄（可能新建 `fhir-auth.html` 或優化現有頁面）
- FHIR 服務邏輯位於 `src/services/fhirService.js`
- 降級方案邏輯位於 `src/services/lineService.js` 或新建 `src/services/fhirFallbackService.js`

### Server Actions

**新增或修改函數**:

**Phase 2.1** (`src/utils/flexMessages.js`):
- `createFhirAuthorizationPrompt(userId, featureName)` - 生成授權引導訊息

**Phase 2.2** (`liff/fhir-auth.html` 或 `liff/smart-launch.html`):
- 優化現有 LIFF 頁面，添加 3 步驟引導

**Phase 2.3** (`src/services/lineService.js` 或新建服務):
- `isFhirServerAvailable()` - 檢查 FHIR 伺服器是否可用
- `handleFhirRequiredFeature(userId, featureName)` - 處理需要 FHIR 的功能請求

**Phase 2.4** (`src/services/lineService.js` 和 `liff/js/fhir-auth.js`):
- 錯誤處理邏輯整合

### Database Queries

無資料庫查詢（可選：記錄授權日誌）

---

## 8. Frontend Changes

### New Components

**LIFF 頁面** (`liff/fhir-auth.html` 或優化現有頁面):
- 3 步驟引導介面
- 進度指示器
- 錯誤處理 UI

**Flex Messages** (`src/utils/flexMessages.js`):
- 授權引導訊息
- 降級訊息
- 錯誤訊息模板

### Page Updates

- 優化或新建 LIFF 授權頁面
- 添加進度指示器
- 優化錯誤處理 UI

### State Management

無前端狀態管理變更（使用現有的 LIFF SDK）

---

## 9. Implementation Plan

### Phase 2.1: 重新設計 FHIR 授權引導訊息

**檔案**: `src/utils/flexMessages.js`

1. 建立 `createFhirAuthorizationPrompt(userId, featureName)` 函數
2. 設計非技術性文案：
   - 「為了提供更精準的醫療建議，需要連接您的醫療資料」
   - 避免使用 "SMART on FHIR"、"OAuth"、"PKCE" 等術語
3. 添加按鈕：
   - 「開始授權」（開啟 LIFF 頁面）
   - 「了解隱私保護」（開啟說明頁面）
   - 「稍後再說」（延後授權）
   - 「了解更多」（查看詳細說明）
4. 使用柔和色調和適當 emoji
5. 測試訊息顯示和按鈕功能

### Phase 2.2: 優化 LIFF 授權頁面

**檔案**: `liff/fhir-auth.html` 或新建 `liff/fhir-auth.html`

1. 設計 3 步驟流程：
   - **步驟 1**: 授權說明頁
     - 標題：「連接您的醫療資料」
     - 說明：「為了提供更精準的建議，我們需要安全地連接您的醫療資料」
     - 隱私說明：「您的資料將受到嚴格保護，僅用於提供醫療建議」
     - 「下一步」按鈕
   - **步驟 2**: 授權執行頁
     - 執行 SMART Launch
     - 顯示「正在連接...」載入動畫
     - 「返回」按鈕
   - **步驟 3**: 完成確認頁
     - 「授權成功！」訊息
     - 說明下一步可以做什麼
     - 「完成」按鈕（關閉 LIFF）
2. 添加進度指示器（步驟 1/3, 2/3, 3/3）
3. 優化錯誤處理：
   - 網路失敗：顯示「網路連線問題，請重試」
   - 授權失敗：顯示友善錯誤訊息和解決方案
   - 降級方案：如果 LIFF 無法使用，顯示文字說明
4. 測試完整流程

### Phase 2.3: 實作 FHIR 未啟用時的降級方案

**檔案**: `src/services/lineService.js` 或新建 `src/services/fhirFallbackService.js`

1. 建立 `isFhirServerAvailable()` 函數：
   - 檢查 `FHIR_SERVER_URL` 環境變數是否存在
   - 檢查 `FHIR_CLIENT_ID` 環境變數是否存在
   - （可選）執行健康檢查請求
2. 建立 `handleFhirRequiredFeature(userId, featureName)` 函數：
   - 檢查 FHIR 是否可用
   - 如果不可用，生成降級訊息
   - 提供替代功能選項
3. 建立降級訊息生成函數：
   - 說明功能受限原因
   - 提供替代方案（如手動輸入資料、使用其他功能等）
4. 整合到需要 FHIR 的功能中（如臨床條件查詢、週報生成等）
5. 測試各種情境

### Phase 2.4: 實作授權失敗的錯誤處理

**檔案**: `src/services/lineService.js` 和 `liff/js/fhir-auth.js`

1. 識別常見失敗原因：
   - 網路錯誤（無網路、連線超時）
   - 授權過期（Token 過期）
   - 伺服器錯誤（FHIR 伺服器錯誤）
   - 用戶取消（用戶關閉授權頁面）
   - 其他錯誤（未預期的錯誤）
2. 建立錯誤訊息模板：
   - 每個錯誤類型對應友善的錯誤訊息
   - 包含明確的解決方案（如「請檢查網路連線後重試」）
3. 在 LIFF 頁面中整合錯誤處理：
   - 捕獲授權錯誤
   - 顯示對應的錯誤訊息
   - 提供重試或聯繫支援選項
4. 在後端服務中整合錯誤處理：
   - 記錄錯誤日誌（使用 `logError()`）
   - 發送友善錯誤訊息給用戶
5. 測試各種錯誤情境

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- [x] Phase 2.1: 重新設計 FHIR 授權引導訊息
- [x] Phase 2.2: 優化 LIFF 授權頁面
- [x] Phase 2.3: 實作 FHIR 未啟用時的降級方案
- [x] Phase 2.4: 實作授權失敗的錯誤處理

**驗收標準達成度**: 29/29（Phase 2.1: 7/7, Phase 2.2: 8/8, Phase 2.3: 7/7, Phase 2.4: 7/7）

**實作完成日期**: 2025-01-24

---

## 11. File Structure & Organization

### Files to Create

1. `src/utils/flexMessages.js` - 新增授權引導訊息函數（Phase 2.1）
2. `liff/fhir-auth.html` - 優化或新建 LIFF 授權頁面（Phase 2.2）
3. `liff/js/fhir-auth.js` - LIFF 授權頁面 JavaScript（Phase 2.2, 2.4）
4. `liff/css/fhir-auth.css` - LIFF 授權頁面樣式（Phase 2.2）
5. `src/services/fhirFallbackService.js` - FHIR 降級方案服務（Phase 2.3，可選）

### Files to Modify

1. `src/utils/flexMessages.js` - 新增授權引導訊息函數（Phase 2.1）
2. `src/services/lineService.js` - 整合降級方案和錯誤處理（Phase 2.3, 2.4）
3. `liff/smart-launch.html` - 可能需要優化或參考（Phase 2.2）
4. 需要 FHIR 功能的路由和服務 - 整合降級方案（Phase 2.3）

### Files to Review

1. `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` - 設計參考
2. `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - Phase 2 實作檢查清單
3. `liff/smart-launch.html` - 了解現有 LIFF 授權流程
4. `src/services/fhirService.js` - 了解 FHIR 服務結構
5. `.docs/FHIR_COMPLIANCE_IMPLEMENTATION.md` - FHIR 合規文件

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **閱讀設計文檔**: 先閱讀 `.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md` 了解設計理念
2. **理解現有流程**: 閱讀 `liff/smart-launch.html` 和 `src/services/fhirService.js` 了解現有授權流程
3. **實作順序**: 
   - 建議順序：Phase 2.1 → Phase 2.2 → Phase 2.3 → Phase 2.4
   - Phase 2.1 和 2.2 可以並行開發（訊息和頁面）
   - Phase 2.3 依賴 Phase 2.1（需要授權引導訊息）
   - Phase 2.4 依賴 Phase 2.2（需要 LIFF 頁面）
4. **測試**: 每個 Phase 完成後都要測試
5. **文件更新**: 更新 JSDoc 註解和相關文件

### Communication Preferences

- 每個 Phase 完成後報告進度
- 遇到問題立即提出
- 提供具體的錯誤訊息和程式碼片段
- 特別注意用戶體驗（非技術性語言、友善錯誤訊息）

### Code Quality Standards

- 遵循現有程式碼風格
- 使用繁體中文註解和用戶可見文字
- JSDoc 註解完整
- 錯誤處理完善
- 符合 `.cursorrules` 規範（FHIR R4, TW Core IG, PDPA）
- **重要**: 避免技術術語，使用一般用戶易懂的語言

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**正面影響**:
- 提升 FHIR 授權成功率
- 改善用戶體驗（清晰的引導、友善的錯誤訊息）
- 提供降級方案，確保功能可用性

**潛在風險**:
- 修改現有授權流程可能影響已授權用戶（風險低，主要是 UI 優化）
- 降級方案需要確保替代功能可用

**相依性**:
- **依賴 Phase 1**: 需要用戶狀態追蹤（Phase 1.3）來記錄授權狀態
- **被其他功能依賴**: EPIC-1.2（臨床條件查詢）、EPIC-2.1（中立調解）、EPIC-2.2（週報生成）都依賴 FHIR 授權

**測試重點**:
- 授權流程完整性（從引導到完成）
- 各種錯誤情境的處理
- 降級方案的可用性
- 不同手機型號和瀏覽器的相容性

**向後兼容性**:
- 不影響現有已授權用戶
- 僅優化 UI 和流程，不改變核心邏輯
- 降級方案確保功能可用性

---

## 14. References

- [實作檢查清單 - Phase 2](../.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md#phase-2-smart-on-fhir-流程優化p1)
- [用戶流程設計關鍵文檔](../.cursor/ui/ux/USER_FLOW_DESIGN_CRITICAL.md)
- [產品待辦清單 - EPIC-1, EPIC-2](../.cursor/product_backlog.md)
- [FHIR 合規實作文件](../.docs/FHIR_COMPLIANCE_IMPLEMENTATION.md)
- [LINE LIFF SDK 官方文檔](https://developers.line.biz/en/docs/liff/)
- [SMART on FHIR 官方文檔](http://hl7.org/fhir/smart-app-launch/)

---

**最後更新**: 2025-01-24  
**對應 Phase**: Phase 2 (SMART on FHIR 流程優化 P1)  
**優先級**: P1 (高優先級)  
**相依性**: 依賴 Phase 1.3（用戶狀態追蹤），被 EPIC-1.2, EPIC-2.1, EPIC-2.2 依賴

