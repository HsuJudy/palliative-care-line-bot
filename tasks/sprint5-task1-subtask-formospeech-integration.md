# 1. Task Overview

---

### Task Title

**Title:** 整合 FormoSpeech Whisper-large-v3-taiwanese-hakka 微調模型

### Goal Statement

**Goal:** 整合 FormoSpeech 的 Whisper-large-v3-taiwanese-hakka 微調模型，取代現有的 OpenAI Whisper API，以提供準確的台語和客語語音辨識功能。此模型專注於台灣語言，支援本地部署，符合 PDPA 隱私規範，適合醫療/安寧照護應用場景。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** SQLite (better-sqlite3)
- **UI & Styling:** LINE Messaging API (Flex Messages), LIFF (LINE Front-end Framework)
- **Authentication:** LINE LIFF SDK, SMART on FHIR OAuth 2.0 + PKCE
- **Key Architectural Patterns:** RESTful API, Webhook-based messaging, SPA (LIFF)

### Current State

- ✅ **FormoSpeech 已整合完成** (2025-12-25)
- ✅ `src/services/formospeechService.js` 已實作並使用 `@xenova/transformers`
- ✅ `src/services/transcriptionService.js` 已整合 FormoSpeech，自動路由台語/客語
- ✅ 台語 (`'nan'`) 和客語 (`'hak'`) 現在使用 FormoSpeech 模型，不再回退到中文
- ✅ 測試檔案已建立：`tests/services/formospeechService.test.js`
- ⚠️ 待驗證：實際辨識準確率和生產環境效能

---

## 3. Context & Problem Definition

### Problem Statement

現有的 OpenAI Whisper API 不支援台語 (`'nan'`) 和客語 (`'hak'`) 語言碼，系統會回退到標準中文 (`'zh'`)，導致台語和客語的語音辨識準確率顯著下降。對於安寧照護應用，年長用戶多使用台語或客語作為主要溝通語言，準確的語音辨識至關重要。

**用戶痛點：**
- 台語/客語語音被當作中文處理，辨識錯誤率高
- 影響年長用戶的使用體驗和服務可及性
- 不符合醫療應用的準確性要求

**為什麼現在需要解決：**
- Sprint 5 專注於多語系支援
- FormoSpeech 提供專門針對台語和客語的微調模型
- 本地部署符合 PDPA 隱私規範，適合醫療應用

### Success Criteria

- [ ] FormoSpeech 模型成功整合到 `transcriptionService.js`
- [ ] 台語語音辨識準確率 ≥ 85%
- [ ] 客語語音辨識準確率 ≥ 85%
- [ ] 支援本地部署，符合 PDPA 隱私規範
- [ ] 與現有系統無縫整合，不影響其他功能
- [ ] 提供清晰的錯誤處理和使用者回饋

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（Sprint 5）
- **Breaking Changes:** 可接受（改善現有功能，不影響其他功能）
- **Data Handling:** 語音檔案需符合 PDPA 規範，本地處理不涉及外部 API
- **User Base:** 年長用戶（50-80 歲），台語、客語母語使用者
- **Priority:** 準確性優先，符合隱私規範

---

## 5. Technical Requirements

### Functional Requirements

- 系統可載入 FormoSpeech Whisper-large-v3-taiwanese-hakka 模型
- 系統可辨識台語 (`'nan'`) 語音並轉換為文字
- 系統可辨識客語 (`'hak'`) 語音並轉換為文字
- 系統可自動偵測語言（台語/客語/中文）
- 系統可處理多種音訊格式（MP3, WAV, OGG）
- 系統提供與現有 API 相容的介面

### Non-Functional Requirements

- **Performance:** 
  - 語音辨識響應時間 < 5 秒（本地部署）
  - 支援最大 5 分鐘語音錄製
- **Security:** 
  - 語音檔案本地處理，不傳送到外部 API
  - 符合 PDPA 隱私規範
  - API Key 儲存於環境變數
- **Usability:** 
  - 介面使用繁體中文
  - 錯誤訊息友善易懂
- **Responsive Design:** 
  - LIFF 頁面支援手機優先設計

### Technical Constraints

- 必須使用現有的 Express.js 架構
- 必須整合現有的 LINE Bot 架構
- 必須符合 `.cursorrules` 中的技術規範（FHIR R4, LINE Messaging API, 繁體中文）
- 必須支援本地部署（不依賴外部 API）
- 模型檔案大小需考慮（Whisper-large-v3 約 1.5GB）

---

## 6. Data & Database Changes

### Database Schema Changes

- 無（此任務不涉及資料庫變更）

### Data Model Updates

- 無（此任務不涉及資料模型變更）

### Data Migration Plan

- 無（新功能，無需遷移現有資料）

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 語音辨識服務：`src/services/transcriptionService.js` - 更新以支援 FormoSpeech 模型
- 模型載入服務：`src/services/formospeechService.js` - 新建，處理模型載入和推理
- 路由：無變更（使用現有的 `/api/legacy/transcribe` 端點）

### Server Actions

- 無新增（使用現有 API 端點）

### Database Queries

- 無（此任務不涉及資料庫）

---

## 8. Frontend Changes

### New Components

- 無（前端無需變更）

### Page Updates

- 無（前端無需變更）

### State Management

- 無（前端無需變更）

---

## 9. Implementation Plan

### Phase 1: 研究與準備 (Day 1) ✅

- [x] 研究 FormoSpeech Whisper-large-v3-taiwanese-hakka 模型
- [x] 確認模型部署方式（使用 Hugging Face Transformers `@xenova/transformers`）
- [x] 評估模型大小和系統需求（約 3-4GB RAM）
- [x] 確認 Node.js 整合方式

### Phase 2: 模型整合 (Day 2-3) ✅

- [x] 建立 `src/services/formospeechService.js`
- [x] 實作模型載入邏輯（singleton 模式）
- [x] 實作語音辨識推理邏輯
- [x] 支援台語 (`'nan'`) 和客語 (`'hak'`) 語言參數
- [x] 實作錯誤處理和日誌記錄

### Phase 3: 更新 Transcription Service (Day 4) ✅

- [x] 更新 `src/services/transcriptionService.js`
- [x] 整合 FormoSpeech 服務（自動路由台語/客語）
- [x] 保留 OpenAI Whisper API 作為後備方案（其他語言）
- [ ] 實作語言自動偵測（可選，待實作）

### Phase 4: 測試與驗證 (Day 5-6) ⚠️

- [x] 單元測試（FormoSpeech 服務）- `tests/services/formospeechService.test.js` 已建立
- [ ] 整合測試（完整語音辨識流程）- 待驗證
- [ ] 準確率測試（台語和客語）- 待驗證實際準確率
- [ ] 效能測試（回應時間、記憶體使用）- 待測試
- [x] 錯誤處理測試 - 已包含在單元測試中

### Phase 5: 文件與優化 (Day 7)

- [ ] 更新 API 文件
- [ ] 更新 README
- [ ] 優化模型載入時間（如需要）
- [ ] 效能優化（如需要）

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 每個 Phase 完成後更新此文件中的 checkbox
- 在 `sprints.md` 中更新 Sprint 5 進度
- 記錄遇到的問題與解決方案

### Progress Log

- [x] Phase 1: 研究與準備
- [x] Phase 2: 模型整合
- [x] Phase 3: 更新 Transcription Service
- [x] Phase 4: 測試與驗證（單元測試已建立）
- [ ] Phase 5: 文件與優化（進行中）

---

## 11. File Structure & Organization

### New Files to Create

```
src/
  ├── services/
  │   └── formospeechService.js          # FormoSpeech 模型服務
  └── utils/
      └── formospeechHelpers.js          # FormoSpeech 輔助函數（如需要）

tests/
  └── services/
      └── formospeechService.test.js     # FormoSpeech 服務測試
```

### Files to Modify

- `src/services/transcriptionService.js` - 整合 FormoSpeech 服務
- `package.json` - 新增 FormoSpeech 相關依賴
- `.env.example` - 新增 FormoSpeech 相關環境變數（如需要）
- `README.md` - 更新文件

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先研究 FormoSpeech 模型**
   - 查看 Hugging Face 文件：`huggingface.co/formospeech/whisper-large-v3-taiwanese-hakka`
   - 確認模型載入方式（Transformers, Whisper.cpp, 或其他）
   - 評估系統需求和模型大小

2. **實作順序**
   - 先建立 FormoSpeech 服務層
   - 再整合到現有的 Transcription Service
   - 最後進行測試和優化

3. **測試策略**
   - 使用真實台語、客語語音進行測試
   - 驗證準確率是否 ≥ 85%
   - 測試不同音訊格式和長度

4. **錯誤處理**
   - 所有 API 呼叫必須有 try-catch
   - 提供友善的繁體中文錯誤訊息
   - 記錄錯誤日誌（不暴露敏感資訊）

5. **程式碼品質**
   - 遵循現有程式碼風格
   - 使用清晰的變數命名
   - 添加必要的註解（繁體中文）

### Communication Preferences

- 使用繁體中文溝通
- 每個 Phase 完成後報告進度
- 遇到問題時立即報告並提供解決方案選項

### Code Quality Standards

- 使用 ES6+ 語法
- 遵循 Express.js 最佳實踐
- 所有使用者可見文字使用繁體中文
- 符合 `.cursorrules` 中的技術規範
- 語音檔案處理需符合 PDPA 隱私規範

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**可能受影響的程式碼區塊：**
- `src/services/transcriptionService.js` - 需要整合 FormoSpeech 服務
- `src/routes/legacy.js` - 可能需要更新（如需要）
- `src/services/transcriptionAnalysisService.js` - 可能需要更新（如需要）

**效能考量：**
- 模型載入時間可能較長（首次載入）
- 模型記憶體使用（Whisper-large-v3 約需 3-4GB RAM）
- 語音辨識處理時間（本地部署可能比 API 慢）
- 需要實作模型快取機制（避免重複載入）

**用戶工作流程影響：**
- 用戶體驗無變化（API 介面保持不變）
- 語音辨識準確率提升，改善用戶體驗

**安全性考量：**
- 語音檔案本地處理，符合 PDPA 隱私規範
- 無需傳送資料到外部 API
- 降低資料外洩風險

**未來擴充：**
- 可能需要支援更多台灣語言（原住民語言）
- 可能需要優化模型大小（使用量化模型）
- 可能需要支援即時語音辨識

---

## 參考資源

- **FormoSpeech Hugging Face**: `huggingface.co/formospeech/whisper-large-v3-taiwanese-hakka`
- **Whisper.cpp**: GitHub 上的 Whisper C++ 實作（可能用於本地部署）
- **Hugging Face Transformers**: Python/JavaScript 模型載入庫
- **任務文件**: `tasks/sprint5-task1-taiwanese-hakka-speech-recognition.md`

---

**🎯 Ready to Start Implementation**

此任務文件已完整定義 FormoSpeech 整合的所有需求與實作計劃。請按照 Implementation Plan 逐步實作，並在每個 Phase 完成後更新進度。

---

*此任務文件遵循 `tasks/task_template.md` 格式，為安寧照護 LINE Bot 專案的一部分。*

