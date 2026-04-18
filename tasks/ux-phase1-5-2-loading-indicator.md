# Task UX Phase 1.5.2: Loading Indicator 整合

## 1. Task Overview

### Task Title

**Title:** Loading Indicator 整合 - 在長時間操作中顯示載入動畫

### Goal Statement

**Goal:** 建立 Loading Indicator 工具函數，並整合到所有長時間操作中（如 FHIR 查詢、RAG 檢索等），提升用戶體驗，讓用戶知道系統正在處理請求。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules), LINE Bot SDK
- **Language:** JavaScript (ES6+)
- **Database & ORM:** SQLite
- **UI & Styling:** LINE Messaging API, Loading Animation
- **Authentication:** LINE OAuth
- **Key Architectural Patterns:** RESTful API, Utility Pattern

### Current State

- 未實作 Loading Indicator
- LINE Bot SDK 支援 Loading Animation API
- 長時間操作（FHIR 查詢、RAG 檢索）可能讓用戶等待，但沒有視覺回饋

**參考文件**:
- `.cursor/ui/ux/LINE_API_BEST_PRACTICES.md` - Loading Indicator 使用指南
- `.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md` - 實作檢查清單
- [LINE Loading Animation 官方文檔](https://developers.line.biz/en/docs/messaging-api/loading-animation/)

---

## 3. Context & Problem Definition

### Problem Statement

當前系統中的長時間操作（如 FHIR 查詢、RAG 檢索、語音轉文字等）可能讓用戶等待 2-5 秒，但沒有視覺回饋，用戶可能不知道系統是否還在處理。整合 Loading Indicator 可以：
1. 提供視覺回饋，讓用戶知道系統正在處理
2. 提升用戶體驗（符合 LINE API 最佳實踐）
3. 減少用戶重複發送請求的情況

### Success Criteria

- [ ] 建立 `src/utils/lineHelpers.js` 工具檔案（或擴展現有工具檔案）
- [ ] 建立 `sendLoadingAnimation(userId)` 函數
- [ ] 建立 `stopLoadingAnimation(userId)` 函數（可選，通常自動停止）
- [ ] 整合到 FHIR 查詢操作
- [ ] 整合到 RAG 檢索操作
- [ ] 整合到語音轉文字操作
- [ ] 整合到其他長時間操作（> 2 秒）
- [ ] 測試載入動畫顯示和停止
- [ ] 測試各種長時間操作場景

---

## 4. Development Mode Context

- **🚨 Project Stage:** 生產系統改進（優化功能）
- **Breaking Changes:** 無 - 僅新增功能，不影響現有邏輯
- **Data Handling:** 無資料庫變更
- **User Base:** 所有使用長時間操作的用戶
- **Priority:** 速度優先（Phase 1.5，與 Phase 1 同步）

---

## 5. Technical Requirements

### Functional Requirements

- 系統可在長時間操作開始時發送 Loading Animation
- 系統可在操作完成後自動停止 Loading Animation（發送回應訊息時）
- 支援多種長時間操作場景：
  - FHIR 查詢（`fhirService`）
  - RAG 檢索（`ragService`）
  - 語音轉文字（`transcriptionService`）
  - 情緒分析（`emotionService`）
  - 其他 > 2 秒的操作
- Loading Animation 必須在 20 秒內停止（LINE API 限制）

### Non-Functional Requirements

- **Performance:** Loading Animation 發送時間 < 100ms
- **Security:** 符合 LINE API 規範
- **Usability:** 提升用戶體驗，減少等待焦慮
- **Reliability:** 確保 Loading Animation 總是被正確停止（避免永遠顯示）

### Technical Constraints

- 必須使用 LINE Bot SDK 的 Loading Animation API
- Loading Animation 必須在 20 秒內停止（LINE API 限制）
- 必須遵循 `.cursorrules` 規範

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

- Loading Indicator 工具位於 `src/utils/lineHelpers.js`（新建或擴展現有檔案）
- 整合到各個服務中

### Server Actions

**新建或擴展檔案**: `src/utils/lineHelpers.js`

核心函數：
- `sendLoadingAnimation(userId)` - 發送 Loading Animation
- `stopLoadingAnimation(userId)` - 停止 Loading Animation（可選）

**整合到現有服務**:
- `src/services/fhirService.js` - FHIR 查詢
- `src/services/ragService.js` - RAG 檢索
- `src/services/transcriptionService.js` - 語音轉文字
- `src/services/emotionService.js` - 情緒分析
- 其他長時間操作的服務

### Database Queries

無資料庫查詢

---

## 8. Frontend Changes

### New Components

無前端變更（Loading Animation 由 LINE 客戶端顯示）

### Page Updates

無頁面變更

### State Management

無狀態管理變更

---

## 9. Implementation Plan

### Phase 1: 建立 Loading Indicator 工具函數

**檔案**: `src/utils/lineHelpers.js`（新建或擴展現有檔案）

1. 建立檔案結構
2. 匯入 LINE Bot SDK
3. 建立 `sendLoadingAnimation(userId)` 函數：
   ```javascript
   export async function sendLoadingAnimation(userId) {
     const client = await getClient();
     await client.broadcastLoadingAnimation(userId);
   }
   ```
4. （可選）建立 `stopLoadingAnimation(userId)` 函數（通常不需要，發送回應訊息時會自動停止）

### Phase 2: 整合到 FHIR 查詢

**檔案**: `src/services/fhirService.js`

1. 識別長時間操作（如 `getPatient()`, `searchObservations()` 等）
2. 在操作開始前呼叫 `sendLoadingAnimation(userId)`
3. 在操作完成後發送回應訊息（會自動停止 Loading Animation）

範例：
```javascript
export async function getPatient(userId, patientId) {
  await sendLoadingAnimation(userId);
  try {
    const patient = await fhirClient.read('Patient', patientId);
    // 發送回應訊息（會自動停止 Loading Animation）
    return patient;
  } catch (error) {
    // 錯誤處理
    throw error;
  }
}
```

### Phase 3: 整合到 RAG 檢索

**檔案**: `src/services/ragService.js`

1. 識別長時間操作（如 `queryVectorDB()`）
2. 在操作開始前呼叫 `sendLoadingAnimation(userId)`
3. 在操作完成後發送回應訊息

### Phase 4: 整合到語音轉文字

**檔案**: `src/services/transcriptionService.js`

1. 識別長時間操作（語音轉文字通常需要 3-5 秒）
2. 在操作開始前呼叫 `sendLoadingAnimation(userId)`
3. 在操作完成後發送回應訊息

### Phase 5: 整合到其他長時間操作

**檔案**: 其他相關服務

1. 識別所有 > 2 秒的操作
2. 整合 Loading Indicator
3. 確保錯誤處理時也會停止 Loading Animation（發送錯誤訊息）

### Phase 6: 錯誤處理和邊界情況

**檔案**: `src/utils/lineHelpers.js` 和各服務

1. 確保在錯誤情況下也會停止 Loading Animation
2. 處理 Loading Animation API 失敗的情況（不影響主要功能）
3. 考慮使用 try-finally 確保 Loading Animation 總是被處理

### Phase 7: 測試

1. 測試 Loading Animation 顯示和停止
2. 測試各種長時間操作場景
3. 測試錯誤情況（操作失敗時 Loading Animation 是否正確停止）
4. 測試並發情況（多個用戶同時操作）

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- [ ] Phase 1: 建立 Loading Indicator 工具函數
- [ ] Phase 2: 整合到 FHIR 查詢
- [ ] Phase 3: 整合到 RAG 檢索
- [ ] Phase 4: 整合到語音轉文字
- [ ] Phase 5: 整合到其他長時間操作
- [ ] Phase 6: 錯誤處理和邊界情況
- [ ] Phase 7: 測試與驗證

**驗收標準達成度**: 0/9

---

## 11. File Structure & Organization

### Files to Create

1. `src/utils/lineHelpers.js` - Loading Indicator 工具（如果不存在）

### Files to Modify

1. `src/services/fhirService.js` - 整合 Loading Indicator
2. `src/services/ragService.js` - 整合 Loading Indicator
3. `src/services/transcriptionService.js` - 整合 Loading Indicator
4. `src/services/emotionService.js` - 整合 Loading Indicator
5. 其他長時間操作的服務

### Files to Review

1. `.cursor/ui/ux/LINE_API_BEST_PRACTICES.md` - Loading Indicator 使用指南
2. [LINE Loading Animation 官方文檔](https://developers.line.biz/en/docs/messaging-api/loading-animation/)
3. 現有服務檔案，識別長時間操作

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **閱讀最佳實踐**: 先閱讀 `.cursor/ui/ux/LINE_API_BEST_PRACTICES.md` 了解 Loading Indicator 使用指南
2. **閱讀官方文檔**: 閱讀 LINE Loading Animation 官方文檔了解 API
3. **識別長時間操作**: 檢查現有服務，識別所有 > 2 秒的操作
4. **實作順序**: 
   - 先建立工具函數（Phase 1）
   - 再整合到各個服務（Phase 2-5）
   - 最後處理錯誤和測試（Phase 6-7）
5. **測試**: 每個階段完成後都要測試
6. **文件更新**: 更新 JSDoc 註解

### Communication Preferences

- 每個階段完成後報告進度
- 遇到問題立即提出
- 提供具體的錯誤訊息和程式碼片段

### Code Quality Standards

- 遵循現有程式碼風格
- 使用繁體中文註解
- JSDoc 註解完整
- 錯誤處理完善（確保 Loading Animation 總是被處理）
- 符合 `.cursorrules` 規範

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**正面影響**:
- 提升用戶體驗（減少等待焦慮）
- 符合 LINE API 最佳實踐
- 減少用戶重複發送請求的情況

**潛在風險**:
- Loading Animation API 失敗不應影響主要功能（需要錯誤處理）
- 需要確保 Loading Animation 總是被正確停止（避免永遠顯示）

**相依性**:
- **無相依性**: 獨立功能，不依賴其他 Phase

**測試重點**:
- Loading Animation 顯示和停止
- 錯誤情況下的處理
- 並發情況

**向後兼容性**:
- 不影響現有功能
- 僅新增功能，無 Breaking Changes

---

## 14. References

- [LINE API 最佳實踐 - Loading Indicator](../.cursor/ui/ux/LINE_API_BEST_PRACTICES.md#3-使用-loading-indicator載入動畫提升體驗)
- [實作檢查清單 - Phase 1.5.2](../.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md#152-loading-indicator-整合)
- [LINE Loading Animation 官方文檔](https://developers.line.biz/en/docs/messaging-api/loading-animation/)
- [LINE Bot SDK - Loading Animation](https://github.com/line/line-bot-sdk-nodejs/blob/master/docs/api-reference/client.md#broadcastloadinganimation)

---

**最後更新**: 2025-01-24  
**對應 Phase**: Phase 1.5.2 (LINE API 最佳實踐整合 P0)  
**優先級**: P0（與 Phase 1 同步）

