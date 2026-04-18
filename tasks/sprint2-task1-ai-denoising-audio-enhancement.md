# Task 2.1: AI 降噪與音質增強

## 1. Task Overview

### Task Title

**Title:** AI 降噪與音質增強系統

### Goal Statement

**Goal:** 實作 AI 驅動的音訊降噪與音質增強功能，提升遺言錄製品質，確保在病房環境下錄製的遺言清晰可聽，讓家屬能清楚接收病患的最後訊息。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 無（音訊處理為即時處理）
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth, SMART on FHIR
- **Key Architectural Patterns:** RESTful API, Microservices-ready, Audio Processing Pipeline

### Current State

- 現有 Express.js 伺服器架構 (`server.js`)
- LINE Webhook 路由已建立 (`src/routes/webhook.js`)
- LIFF 遺言錄製介面已建立（Sprint 1）
- 遺言上傳 API 基礎架構存在（`src/routes/legacy.js`）
- 尚未實作音訊處理功能
- 尚未整合 AI 降噪服務

---

## 3. Context & Problem Definition

### Problem Statement

病患在病房環境下錄製遺言時，常受到環境噪音干擾（醫療設備、其他病患、走廊聲音等），導致錄音品質不佳。家屬在接收遺言時可能無法清楚聽到病患的訊息，影響「永恆的道別」核心價值。需要實作 AI 降噪與音質增強功能，自動清理背景噪音並提升語音清晰度。

### Success Criteria

- [ ] 音訊降噪功能運作正常，背景噪音降低 > 80%
- [ ] 語音清晰度提升，可理解度 > 90%
- [ ] 處理時間 < 錄音時長的 2 倍（即時處理）
- [ ] 支援常見音訊格式（MP3, WAV, M4A）
- [ ] 音訊品質指標（SNR, PESQ）提升 > 30%
- [ ] 通過用戶測試（家屬可清楚理解遺言內容）

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（MVP 階段）
- **Breaking Changes:** 可接受（新功能，不影響現有上傳流程）
- **Data Handling:** 音訊檔案需即時處理，處理後可選擇保留原始檔案
- **User Base:** 病患（錄製者）、家屬（接收者）
- **Priority:** 品質優先，需確保處理後音訊不失真

---

## 5. Technical Requirements

### Functional Requirements

- 系統可接收上傳的音訊檔案（MP3, WAV, M4A）
- 系統可自動偵測音訊品質（噪音等級、語音清晰度）
- 系統可執行 AI 降噪處理（移除背景噪音）
- 系統可執行音質增強（提升語音清晰度、音量標準化）
- 系統可生成處理前後對比報告（可選）
- 系統可儲存處理後的音訊檔案
- 用戶可選擇是否啟用降噪功能（預設啟用）

### Non-Functional Requirements

- **Performance:** 處理時間 < 錄音時長的 2 倍，支援最大 60 分鐘錄音
- **Security:** 音訊檔案需加密傳輸與儲存，符合 PDPA
- **Usability:** 處理過程需透明，提供進度顯示
- **Responsive Design:** 僅支援 LINE 平台（手機優先）
- **Reliability:** 處理成功率 > 99%，錯誤處理完善

### Technical Constraints

- 必須使用現有的 Express.js 架構
- 必須整合現有的遺言上傳流程
- AI 降噪服務需支援免費層或低成本方案（開發階段）
- 必須符合 `.cursorrules` 中的規範（PDPA 合規）
- 音訊處理需在伺服器端執行（不依賴客戶端）

---

## 6. Data & Database Changes

### Database Schema Changes

**音訊處理記錄表（可選，用於追蹤與分析）:**
```sql
CREATE TABLE audio_processing_log (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL,
  original_file_path VARCHAR(500) NOT NULL,
  processed_file_path VARCHAR(500),
  processing_status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
  noise_reduction_level DECIMAL(5,2),
  quality_improvement_score DECIMAL(5,2),
  processing_time_seconds INT,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_recording_id (recording_id),
  INDEX idx_status (processing_status)
);
```

### Data Model Updates

```javascript
// src/models/audioProcessing.js
export interface AudioProcessingRequest {
  recordingId: string;
  audioFile: File | Buffer;
  options: {
    enableDenoising: boolean;
    enableEnhancement: boolean;
    qualityLevel: 'low' | 'medium' | 'high';
    preserveOriginal: boolean;
  };
}

export interface AudioProcessingResult {
  recordingId: string;
  originalFileUrl: string;
  processedFileUrl: string;
  processingMetrics: {
    noiseReductionLevel: number; // 0-100
    qualityImprovementScore: number; // 0-100
    processingTimeSeconds: number;
    originalDurationSeconds: number;
    processedDurationSeconds: number;
  };
  status: 'completed' | 'failed';
  errorMessage?: string;
}
```

### Data Migration Plan

- 無（新功能，不涉及現有資料遷移）
- 現有遺言錄製需重新處理（可選，批次處理）

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- **音訊處理服務**: `src/services/audioProcessingService.js` - 處理音訊降噪與增強
- **AI 服務整合**: `src/services/aiAudioService.js` - 整合第三方 AI 服務（如 Deepgram, AssemblyAI）
- **遺言路由更新**: `src/routes/legacy.js` - 整合音訊處理流程

### Server Actions

**POST /api/legacy/upload** (更新)
- **描述**: 上傳遺言錄製（整合音訊處理）
- **輸入**: 
  ```json
  {
    "audioFile": "FormData (multipart/form-data)",
    "userId": "U1234567890abcdef",
    "options": {
      "enableDenoising": true,
      "enableEnhancement": true,
      "qualityLevel": "high"
    }
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success",
    "recordingId": "rec_123456",
    "originalFileUrl": "https://...",
    "processedFileUrl": "https://...",
    "processingMetrics": {
      "noiseReductionLevel": 85,
      "qualityImprovementScore": 42,
      "processingTimeSeconds": 45
    }
  }
  ```

**POST /api/audio/process** (新增)
- **描述**: 單獨處理已上傳的音訊檔案
- **輸入**: 
  ```json
  {
    "recordingId": "rec_123456",
    "options": {
      "enableDenoising": true,
      "enableEnhancement": true
    }
  }
  ```
- **輸出**: 同 `/api/legacy/upload` 輸出格式

### Database Queries

- 查詢處理記錄：`SELECT * FROM audio_processing_log WHERE recording_id = ?`
- 更新處理狀態：`UPDATE audio_processing_log SET processing_status = ?, processed_file_path = ? WHERE id = ?`

---

## 8. Frontend Changes

### New Components

- **無**（LINE Bot 使用 Flex Messages，無傳統前端元件）

### Page Updates

- **LIFF 遺言錄製頁面** (`liff/legacy-recording.html`)
  - 新增「啟用降噪」選項（預設勾選）
  - 新增處理進度顯示（上傳後）
  - 新增處理完成通知

### State Management

- 使用 LocalStorage 暫存處理狀態
- 使用 LINE Bot 推送處理完成通知

---

## 9. Implementation Plan

### Phase 1: AI 服務選擇與整合 (Day 1-2)

- [ ] 評估 AI 降噪服務選項
  - Deepgram (Speech-to-Text + 降噪)
  - AssemblyAI (轉錄 + 降噪)
  - OpenAI Whisper (轉錄，需額外降噪)
  - 本地模型（如 `@xenova/transformers`）
- [ ] 選擇服務並申請 API Key
- [ ] 建立 `src/services/aiAudioService.js`
- [ ] 實作服務連線與測試
- [ ] 建立環境變數設定（`.env`）

### Phase 2: 音訊處理服務開發 (Day 3-4)

- [ ] 建立 `src/services/audioProcessingService.js`
- [ ] 實作音訊格式轉換（支援 MP3, WAV, M4A）
  - 安裝 `ffmpeg` 或 `fluent-ffmpeg`
- [ ] 實作音訊品質分析
  - 噪音等級偵測
  - 語音清晰度評估
- [ ] 整合 AI 降噪服務
- [ ] 實作音質增強邏輯
  - 音量標準化
  - 頻率均衡
- [ ] 實作處理進度追蹤

### Phase 3: API 整合 (Day 5-6)

- [ ] 更新 `src/routes/legacy.js`
- [ ] 整合音訊處理到上傳流程
- [ ] 實作非同步處理（使用 Queue，如 Bull）
- [ ] 實作處理狀態查詢 API
- [ ] 實作錯誤處理與重試機制
- [ ] 加入處理記錄（資料庫）

### Phase 4: 檔案儲存與管理 (Day 7)

- [ ] 實作檔案儲存邏輯
  - 原始檔案儲存
  - 處理後檔案儲存
- [ ] 實作檔案加密（AES-256-GCM）
- [ ] 實作檔案清理機制（可選，定期清理舊檔案）
- [ ] 整合雲端儲存（如 AWS S3，可選）

### Phase 5: LINE Bot 整合 (Day 8)

- [ ] 更新 LIFF 遺言錄製頁面
  - 新增降噪選項
  - 新增處理進度顯示
- [ ] 更新 `src/routes/webhook.js`
- [ ] 實作處理完成通知（Flex Message）
- [ ] 測試完整流程

### Phase 6: 測試與優化 (Day 9-10)

- [ ] **單元測試**
  - `src/services/audioProcessingService.test.js`
  - `src/services/aiAudioService.test.js`
- [ ] **整合測試**
  - 端到端測試（上傳 → 處理 → 通知）
- [ ] **效能測試**
  - 處理時間測試
  - 並發處理測試
- [ ] **品質測試**
  - 音訊品質指標測試（SNR, PESQ）
  - 用戶測試（家屬可理解度）
- [ ] **文件更新**
  - API 文件
  - README 更新

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能
- 記錄完成時間與 Story Points

### Progress Indicators

- Phase 完成率：6/6 = 100%
- 測試覆蓋率：> 70%
- 處理成功率：> 99%
- 品質提升指標：噪音降低 > 80%，可理解度 > 90%

---

## 11. File Structure & Organization

### 新檔案

```
src/
  services/
    audioProcessingService.js    # 音訊處理服務核心邏輯
    aiAudioService.js             # AI 服務整合（Deepgram/AssemblyAI）
  routes/
    audio.js                      # 音訊處理 API 路由（可選）
  utils/
    audioUtils.js                 # 音訊工具函數（格式轉換、品質分析）
  models/
    audioProcessing.js            # 資料模型定義
  queues/
    audioProcessingQueue.js       # 音訊處理佇列（Bull）
tests/
  services/
    audioProcessingService.test.js
    aiAudioService.test.js
  integration/
    audioProcessing.e2e.test.js
```

### 修改檔案

- `src/routes/legacy.js` - 整合音訊處理功能
- `liff/legacy-recording.html` - 新增降噪選項與進度顯示
- `liff/js/recording.js` - 新增處理狀態管理
- `package.json` - 新增依賴套件
- `.env.example` - 新增 AI 服務環境變數

### 依賴套件

```json
{
  "dependencies": {
    "fluent-ffmpeg": "^2.1.2",
    "@deepgram/sdk": "^3.0.0",
    "bull": "^4.11.0",
    "crypto": "^1.0.1"
  }
}
```

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先選擇並整合 AI 服務**
   - 評估多個選項（Deepgram, AssemblyAI, OpenAI Whisper）
   - 先用小樣本測試（10 秒錄音）
   - 比較處理品質與成本

2. **實作音訊處理服務**
   - 確保支援常見格式（MP3, WAV, M4A）
   - 實作格式轉換與品質分析
   - 整合 AI 降噪服務

3. **整合到上傳流程**
   - 實作非同步處理（避免阻塞）
   - 實作處理狀態追蹤
   - 實作錯誤處理與重試

4. **測試與優化**
   - 使用真實病房錄音測試
   - 驗證品質提升指標
   - 優化處理時間

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到阻塞問題立即提出（API 限制、成本問題）
- 技術決策需說明理由（為什麼選擇這個 AI 服務）
- 重要變更需先確認（處理流程變更）

### Code Quality Standards

- 遵循現有程式碼風格（ES6+，async/await，ES Modules）
- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的 HTTP 狀態碼）
- 符合 `.cursorrules` 中的規範（PDPA 合規）
- 程式碼需通過 ESLint 檢查
- 單元測試覆蓋率 > 70%

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**效能影響:**
- 音訊處理可能成為瓶頸，需使用佇列系統（Bull）
- 處理時間可能較長（60 分鐘錄音需 2 小時處理），需提供進度顯示
- 大量並發處理時需考慮伺服器資源

**成本影響:**
- AI 降噪服務成本（Deepgram: $0.0043/分鐘，AssemblyAI: $0.00025/秒）
- 檔案儲存成本（原始 + 處理後檔案）
- 需評估本地模型替代方案（降低成本）

**維護影響:**
- AI 服務 API 可能變更，需建立抽象層
- 需定期更新音訊處理邏輯（新技術、新格式）
- 需監控處理成功率與品質

**用戶體驗影響:**
- 處理時間可能較長，需提供進度顯示與預估時間
- 處理後音訊品質需明顯提升，否則用戶可能不滿意
- 需提供「跳過處理」選項（緊急情況）

**安全性影響:**
- 音訊檔案需加密傳輸與儲存，符合 PDPA
- 處理過程需保護隱私（不記錄、不分享）
- API 需加入速率限制（防止濫用）

**整合影響:**
- 需與現有遺言上傳流程整合
- 需與後續任務整合（Task 2.2: 轉錄與情緒分析）
- 需考慮與其他 Epic 的整合

---

**任務負責人**: [待指派]  
**預計完成時間**: Sprint 2 (Week 3-4)  
**Story Points**: 8  
**優先級**: P0 (Must Have)

