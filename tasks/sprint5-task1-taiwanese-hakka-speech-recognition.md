# 1. Task Overview

---

### Task Title

**Title:** 台語、客語語音辨識支援

### Goal Statement

**Goal:** 實作台語與客語的語音辨識功能，讓年長用戶能以母語與 LINE Bot 互動，提升使用體驗並降低語言障礙。此功能將整合 FormoSpeech Whisper-large-v3-taiwanese-hakka 微調模型（本地部署），支援即時語音轉文字，並將辨識結果整合至現有的對話流程中。本地部署符合 PDPA 隱私規範，適合醫療/安寧照護應用場景。

**📄 子任務**: 詳見 [`sprint5-task1-subtask-formospeech-integration.md`](./sprint5-task1-subtask-formospeech-integration.md) - FormoSpeech 模型整合

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 目前無資料庫（未來可能使用 SQLite 或 PostgreSQL）
- **UI & Styling:** LINE Messaging API (Flex Messages), LIFF (LINE Front-end Framework)
- **Authentication:** LINE LIFF SDK, SMART on FHIR OAuth 2.0 + PKCE
- **Key Architectural Patterns:** RESTful API, Webhook-based messaging, SPA (LIFF)

### Current State

- 現有 LINE Bot 架構已建立（`server.js`, `src/routes/webhook.js`）
- 現有 LINE Service 層（`src/services/lineService.js`）
- 現有 Flex Message 生成工具（`src/utils/flexMessages.js`）
- ✅ **FormoSpeech 整合已完成** (2025-01-24):
  - ✅ `src/services/formospeechService.js` 已實作並使用 `@xenova/transformers`
  - ✅ `src/services/transcriptionService.js` 已整合 FormoSpeech，自動路由台語/客語到 FormoSpeech
  - ✅ 模型 ID: `formospeech/whisper-large-v3-taiwanese-hakka`
  - ✅ 本地部署，符合 PDPA 隱私規範
  - ✅ 支援語言：`nan` (台語), `hak` (客語), `zh-TW`/`zh-CN` (中文，作為 fallback)
- ⚠️ **待完成**: LIFF 語音錄製介面與語言選擇 UI
- ⚠️ **待驗證**: 實際辨識準確率（建議 ≥ 85%）

---

## 3. Context & Problem Definition

### Problem Statement

台灣安寧照護用戶中，許多年長者（50-80 歲）習慣使用台語或客語作為主要溝通語言。現有的 LINE Bot 僅支援繁體中文文字輸入，造成語言障礙，影響用戶體驗與服務可及性。此外，部分用戶因身體狀況或技術能力限制，使用語音輸入比文字輸入更為便利。

**用戶痛點：**
- 年長用戶不熟悉繁體中文輸入法
- 台語、客語母語用戶無法以自然語言互動
- 語音輸入比文字輸入更符合年長用戶使用習慣
- 缺乏多語系支援降低服務可及性

**為什麼現在需要解決：**
- Sprint 5 專注於多語系支援，提升服務包容性
- 符合台灣多元文化需求（台語、客語為台灣重要語言）
- 語音辨識技術已成熟，整合成本降低

### Success Criteria

- [ ] 用戶可透過 LINE Bot 選擇語音輸入模式（台語或客語）
- [ ] 語音辨識準確率 > 85%（針對台語、客語）
- [ ] 語音轉文字響應時間 < 3 秒
- [ ] 整合至現有對話流程，無縫切換文字/語音模式
- [ ] 支援離線錄製（網路恢復後自動上傳辨識）
- [ ] 錯誤處理完善（網路錯誤、辨識失敗等）

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（Sprint 5）
- **Breaking Changes:** 無（新增功能，不影響現有文字輸入）
- **Data Handling:** 語音檔案暫存於伺服器，辨識完成後可選擇刪除或保留（需符合 PDPA）
- **User Base:** 年長用戶（50-80 歲），台語、客語母語使用者
- **Priority:** 用戶體驗與可及性優先，準確性次之

---

## 5. Technical Requirements

### Functional Requirements

- 用戶可在 LINE Bot 中選擇「語音輸入」模式
- 用戶可選擇語言（台語或客語）
- 用戶可透過 LIFF 頁面錄製語音（使用 MediaRecorder API）
- 系統自動將語音上傳至語音辨識 API
- 系統將辨識結果轉換為文字並回傳至對話流程
- 用戶可預覽辨識結果並確認或重新錄製
- 系統支援離線錄製（使用 IndexedDB 暫存，網路恢復後自動上傳）
- 系統在辨識失敗時提供友善錯誤訊息（繁體中文）

### Non-Functional Requirements

- **Performance:** 
  - 語音辨識響應時間 < 3 秒（從上傳到取得結果）
  - 語音檔案上傳時間 < 5 秒（針對 30 秒錄音）
  - 支援最大 5 分鐘語音錄製
- **Security:** 
  - 語音檔案加密傳輸（HTTPS）
  - API Key 儲存於環境變數，不硬編碼
  - 符合 PDPA 隱私規範（語音資料不永久儲存）
- **Usability:** 
  - 介面使用繁體中文
  - 語音錄製按鈕明顯易用
  - 提供錄製進度指示
  - 錯誤訊息友善易懂
- **Responsive Design:** 
  - LIFF 頁面支援手機優先設計
  - 錄製介面適配不同螢幕尺寸
- **Theme Support:** 
  - 符合安寧照護溫暖色調（米色/淡藍）
  - 使用溫暖 emoji（🕊️, 🕯️, 🤍）

### Technical Constraints

- **✅ 已決定**: 使用 FormoSpeech Whisper-large-v3-taiwanese-hakka 微調模型（本地部署）
  - 專注於台語和客語的開源模型
  - 本地部署，符合 PDPA 隱私規範
  - Hugging Face: `formospeech/whisper-large-v3-taiwanese-hakka`
- 必須整合現有 LINE Bot 架構（`src/routes/webhook.js`, `src/services/lineService.js`）
- 必須符合 `.cursorrules` 中的技術規範（FHIR R4, LINE Messaging API, 繁體中文）
- 語音檔案格式：支援 WAV, MP3, OGG（瀏覽器相容性）
- 模型大小考量：Whisper-large-v3 約需 3-4GB RAM

---

## 6. Data & Database Changes

### Database Schema Changes

**Sprint 5 階段：**
- 無（語音檔案暫存於伺服器檔案系統或記憶體，辨識完成後可刪除）

**未來擴充（Sprint 6+）：**
- 可能需要建立 `voice_recordings` 表儲存錄音 metadata（如需要）

### Data Model Updates

```javascript
// src/models/voiceRecording.js (未來擴充)
export interface VoiceRecording {
  id: string;
  userId: string; // LINE User ID
  language: 'zh-TW-TW' | 'zh-TW-HAK'; // 台語或客語
  audioFileUrl: string; // 暫存檔案路徑
  transcription: string; // 辨識結果
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: Date;
  expiresAt: Date; // PDPA 合規：自動刪除時間
}
```

### Data Migration Plan

- 無（新功能，無需遷移現有資料）

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- FormoSpeech 模型服務：`src/services/formospeechService.js`（新建）- 詳見子任務文件
- 語音辨識服務更新：`src/services/transcriptionService.js`（更新）- 整合 FormoSpeech 服務
- 語音檔案上傳處理：`src/routes/webhook.js`（擴充）或 `src/routes/speech.js`（新建）
- LIFF 頁面路由：`server.js` 中的 `/liff/speech`（新建）

### Server Actions

- `POST /api/speech/recognize` - 語音辨識 API
  - 輸入：`FormData` (audio file, language code)
  - 輸出：`{ status: 'success', transcription: string, confidence: number }`
  - 錯誤處理：網路錯誤、API 錯誤、格式錯誤

- `POST /webhook` - LINE Webhook（擴充）
  - 處理語音訊息（如 LINE 支援語音訊息）
  - 處理「語音輸入」按鈕點擊事件

### Database Queries

- 無（Sprint 5 階段不涉及資料庫）

---

## 8. Frontend Changes

### New Components

- `liff/speech-recording.html` - 語音錄製 LIFF 頁面
  - 語言選擇（台語/客語）
  - 錄製按鈕與進度顯示
  - 預覽辨識結果
  - 確認/重新錄製按鈕

- `liff/js/speech-recording.js` - 語音錄製邏輯
  - MediaRecorder API 整合
  - 語音檔案上傳
  - 離線錄製支援（IndexedDB）
  - 錯誤處理

- `liff/css/speech.css` - 語音錄製頁面樣式
  - 溫暖色調（米色/淡藍）
  - 響應式設計
  - 錄製按鈕動畫

### Page Updates

- `src/routes/webhook.js` - 新增語音輸入按鈕處理
- `src/utils/flexMessages.js` - 新增「語音輸入」Flex Message 模板

### State Management

- 使用 LocalStorage 暫存錄製狀態
- 使用 IndexedDB 暫存離線錄製檔案
- 使用 LIFF SDK 取得用戶資訊

---

## 9. Implementation Plan

### Phase 1: FormoSpeech 模型整合 (Day 1-3)

- [ ] **優先任務**: 整合 FormoSpeech Whisper-large-v3-taiwanese-hakka 模型
  - 📄 詳見子任務文件: [`sprint5-task1-subtask-formospeech-integration.md`](./sprint5-task1-subtask-formospeech-integration.md)
- [ ] 研究 FormoSpeech 模型部署方式（Hugging Face Transformers, Whisper.cpp, 或其他）
- [ ] 建立 `src/services/formospeechService.js`
- [ ] 實作模型載入和推理邏輯
- [ ] 更新 `src/services/transcriptionService.js` 整合 FormoSpeech
- [ ] 測試台語、客語辨識準確率（目標 ≥ 85%）

### Phase 2: 後端 API 建立 (Day 3)

- [ ] 建立 `src/routes/speech.js` 路由
- [ ] 實作 `POST /api/speech/recognize` 端點
- [ ] 實作語音檔案上傳處理（multer 或類似套件）
- [ ] 實作錯誤處理與回應格式
- [ ] 整合至 `server.js`

### Phase 3: LIFF 語音錄製頁面 (Day 4-5)

- [ ] 建立 `liff/speech-recording.html`
- [ ] 建立 `liff/js/speech-recording.js`
- [ ] 實作 MediaRecorder API 整合
- [ ] 實作語言選擇（台語/客語）
- [ ] 實作錄製、暫停、停止功能
- [ ] 實作語音檔案上傳至後端
- [ ] 實作辨識結果顯示與確認

### Phase 4: 離線錄製支援 (Day 6)

- [ ] 實作 IndexedDB 暫存機制
- [ ] 實作網路狀態偵測
- [ ] 實作自動上傳（網路恢復後）
- [ ] 測試離線錄製流程

### Phase 5: LINE Bot 整合 (Day 7)

- [ ] 更新 `src/routes/webhook.js`
- [ ] 建立「語音輸入」Flex Message 按鈕
- [ ] 實作 LIFF URL 生成與分享
- [ ] 實作辨識結果回傳至對話流程
- [ ] 測試完整流程

### Phase 6: 樣式與 UX 優化 (Day 8)

- [ ] 建立 `liff/css/speech.css`
- [ ] 實作溫暖色調設計
- [ ] 實作響應式設計
- [ ] 實作錄製進度指示
- [ ] 優化錯誤訊息顯示

### Phase 7: 測試與優化 (Day 9-10)

- [ ] 跨瀏覽器測試（Chrome, Safari, LINE 內建瀏覽器）
- [ ] 語音辨識準確率測試（台語、客語）
- [ ] 效能測試（響應時間、上傳速度）
- [ ] 離線錄製測試
- [ ] 用戶測試（與年長用戶）
- [ ] 優化辨識準確率（調整 API 參數）

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 每個 Phase 完成後更新此文件中的 checkbox
- 在 `sprints.md` 中更新 Sprint 5 進度
- 記錄遇到的問題與解決方案

### Progress Log

- [x] Phase 1: 語音辨識 API 整合 ✅ **已完成** (FormoSpeech 整合完成)
- [x] Phase 2: 後端 API 建立 ✅ **已完成** (`src/routes/speech.js` 已建立)
- [ ] Phase 3: LIFF 語音錄製頁面 ⏳ **待完成**
- [ ] Phase 4: 離線錄製支援 ⏳ **待完成**
- [ ] Phase 5: LINE Bot 整合 ⏳ **待完成**
- [ ] Phase 6: 樣式與 UX 優化 ⏳ **待完成**
- [ ] Phase 7: 測試與優化 ⏳ **待完成**

### Implementation Status (實作狀態)

**最後更新**: 2025-01-24

**已完成**:
- ✅ FormoSpeech 服務整合 (`src/services/formospeechService.js`)
- ✅ 自動路由邏輯（台語/客語使用 FormoSpeech，其他語言使用 OpenAI Whisper）
- ✅ 語音辨識 API 路由 (`src/routes/speech.js`)
- ✅ 測試檔案已建立 (`tests/services/formospeechService.test.js`)

**待完成**:
- ⏳ LIFF 語音錄製介面與語言選擇 UI
- ⏳ 整合至現有對話流程
- ⏳ 驗證實際辨識準確率（建議 ≥ 85%）
- ⏳ 建立完整測試覆蓋率

---

## 11. File Structure & Organization

### New Files to Create

```
liff/
  ├── speech-recording.html          # 語音錄製 LIFF 頁面
  ├── js/
  │   └── speech-recording.js        # 語音錄製邏輯
  └── css/
      └── speech.css                  # 語音錄製頁面樣式

src/
  ├── services/
  │   ├── formospeechService.js      # FormoSpeech 模型服務（新建）
  │   └── transcriptionService.js    # 語音辨識服務（更新，整合 FormoSpeech）
  ├── routes/
  │   └── speech.js                  # 語音辨識 API 路由（新建）
  └── models/
      └── voiceRecording.js          # 語音錄製資料模型（未來擴充）

.docs/
  └── speech-recognition/
      ├── README.md                   # 語音辨識文件總覽
      └── formospeech-integration.md  # FormoSpeech 整合文件
```

### Files to Modify

- `server.js` - 新增 `/liff/speech` 路由
- `src/routes/webhook.js` - 新增語音輸入按鈕處理
- `src/utils/flexMessages.js` - 新增「語音輸入」Flex Message
- `src/services/transcriptionService.js` - 整合 FormoSpeech 服務
- `package.json` - 新增 FormoSpeech 相關套件（Hugging Face Transformers 或 Whisper.cpp）
- `.env` - 新增 FormoSpeech 相關環境變數（如需要）

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先閱讀相關文件**
   - 📄 **優先**: 閱讀子任務文件 [`sprint5-task1-subtask-formospeech-integration.md`](./sprint5-task1-subtask-formospeech-integration.md)
   - 閱讀 FormoSpeech Hugging Face 文件：`huggingface.co/formospeech/whisper-large-v3-taiwanese-hakka`
   - 閱讀 `.docs/speech-recognition/` 中的文件（如存在）
   - 閱讀 `.docs/line-api/liff/` 中的 LIFF 文件（如存在）
   - 閱讀 `.cursorrules` 中的技術規範

2. **實作順序**
   - **優先**: 先整合 FormoSpeech 模型（Phase 1，詳見子任務文件）
   - 再實作後端 API（Phase 2）
   - 然後實作前端 LIFF 頁面（Phase 3-4）
   - 最後整合至 LINE Bot（Phase 5-6）

3. **測試策略**
   - 每個 Phase 完成後進行單元測試
   - 使用真實台語、客語語音進行測試
   - 測試不同瀏覽器與裝置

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
- `src/routes/webhook.js` - 需要處理新的語音輸入流程
- `src/services/lineService.js` - 可能需要擴充以支援語音訊息
- `liff/js/smart-launch.js` - 可能需要整合語音錄製功能（如適用）

**效能考量：**
- 模型載入時間可能較長（首次載入，約需 3-4GB RAM）
- 語音辨識處理時間（本地部署可能比 API 慢，但更安全）
- 需要實作模型快取機制（避免重複載入）
- 語音檔案上傳可能增加伺服器負載
- 需要實作請求佇列或限流機制（如需要）

**用戶工作流程影響：**
- 用戶需要學習如何使用語音輸入功能
- 需要提供清楚的教學或引導
- 語音辨識失敗時需要友善的錯誤處理

**安全性考量：**
- **✅ 本地部署優勢**: FormoSpeech 模型本地部署，語音檔案不傳送到外部 API
- 符合 PDPA 隱私規範，醫療資料不外流
- 語音檔案可能包含敏感資訊
- 需要確保語音檔案加密傳輸（HTTPS）
- 需要實作自動刪除機制（PDPA 合規）

**未來擴充：**
- 可能需要支援更多語言（原住民語言）
- 可能需要語音合成功能（TTS）
- 可能需要語音情緒分析

---

**🎯 Ready to Start Implementation**

此任務文件已完整定義 Sprint 5 Task 5.1 的所有需求與實作計劃。請按照 Implementation Plan 逐步實作，並在每個 Phase 完成後更新進度。

---

*此任務文件遵循 `tasks/task_template.md` 格式，為安寧照護 LINE Bot 專案的一部分。*

