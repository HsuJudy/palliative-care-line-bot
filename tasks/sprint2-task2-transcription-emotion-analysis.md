# Task 2.2: 智慧轉錄與情緒分析

## 1. Task Overview

### Task Title

**Title:** 智慧轉錄與情緒分析系統

### Goal Statement

**Goal:** 實作 AI 驅動的語音轉文字（Speech-to-Text）與情緒分析功能，為遺言錄製生成逐字稿，並分析病患的情緒狀態，讓家屬能透過文字與情緒洞察更深入理解病患的最後訊息。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 需儲存轉錄文字與情緒分析結果
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth, SMART on FHIR
- **Key Architectural Patterns:** RESTful API, Microservices-ready, NLP Processing Pipeline

### Current State

- 現有 Express.js 伺服器架構 (`server.js`)
- 遺言上傳與音訊處理功能已建立（Task 2.1）
- LINE Webhook 路由已建立 (`src/routes/webhook.js`)
- 尚未實作語音轉文字功能
- 尚未實作情緒分析功能
- 尚未建立轉錄文字儲存機制

---

## 3. Context & Problem Definition

### Problem Statement

家屬在接收遺言時，除了聆聽錄音外，也需要文字版本以便：
1. 聽力不便的家屬可閱讀文字
2. 保存與分享（文字比音訊更容易保存）
3. 搜尋特定內容（「我想對你說...」）
4. 理解病患情緒狀態（透過情緒分析）

目前缺乏自動轉錄與情緒分析功能，家屬需手動記錄或無法深入理解病患情緒。

### Success Criteria

- [ ] 語音轉文字準確率 > 90%（繁體中文）
- [ ] 轉錄時間 < 錄音時長的 1.5 倍
- [ ] 支援台語、客語轉錄（Sprint 5 擴展）
- [ ] 情緒分析準確率 > 85%（與人工標註對比）
- [ ] 支援多種情緒標籤（平靜、感激、不捨、愛、希望等）
- [ ] 轉錄文字可格式化為易讀格式（段落、標點）
- [ ] 家屬可透過 Flex Message 查看轉錄與情緒分析

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（MVP 階段）
- **Breaking Changes:** 可接受（新功能，不影響現有流程）
- **Data Handling:** 轉錄文字與情緒分析結果需儲存，符合 PDPA
- **User Base:** 病患（錄製者）、家屬（接收者）
- **Priority:** 準確性優先，需確保轉錄與情緒分析品質

---

## 5. Technical Requirements

### Functional Requirements

- 系統可接收處理後的音訊檔案（來自 Task 2.1）
- 系統可執行語音轉文字（Speech-to-Text）
- 系統可生成格式化的逐字稿（段落、標點、時間戳記）
- 系統可執行情緒分析（多標籤分類）
- 系統可生成情緒分析報告（情緒分佈、關鍵時刻）
- 系統可儲存轉錄文字與情緒分析結果
- 家屬可透過 LINE Bot 查看轉錄與情緒分析（Flex Message）
- 系統可支援多語言轉錄（繁體中文優先，台語/客語在 Sprint 5）

### Non-Functional Requirements

- **Performance:** 轉錄時間 < 錄音時長的 1.5 倍，支援最大 60 分鐘錄音
- **Security:** 轉錄文字需加密儲存，符合 PDPA
- **Usability:** 轉錄文字需易讀，情緒分析需易懂
- **Responsive Design:** 僅支援 LINE 平台（手機優先）
- **Reliability:** 轉錄成功率 > 99%，錯誤處理完善

### Technical Constraints

- 必須使用現有的 Express.js 架構
- 必須整合現有的遺言上傳與音訊處理流程
- 語音轉文字服務需支援繁體中文
- 必須符合 `.cursorrules` 中的規範（PDPA 合規）
- 情緒分析需符合安寧照護情境（避免負面標籤）

---

## 6. Data & Database Changes

### Database Schema Changes

**轉錄與情緒分析記錄表:**
```sql
CREATE TABLE transcription_analysis (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL UNIQUE,
  transcription_text TEXT NOT NULL,
  transcription_formatted TEXT,
  language VARCHAR(10) DEFAULT 'zh-TW',
  confidence_score DECIMAL(5,2),
  processing_time_seconds INT,
  emotion_analysis JSON,
  emotion_summary TEXT,
  key_moments JSON,
  status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_recording_id (recording_id),
  INDEX idx_status (status),
  FOREIGN KEY (recording_id) REFERENCES legacy_recordings(id) ON DELETE CASCADE
);
```

**情緒標籤定義表（參考資料）:**
```sql
CREATE TABLE emotion_labels (
  id INT PRIMARY KEY AUTO_INCREMENT,
  label_name VARCHAR(50) NOT NULL,
  label_zh_tw VARCHAR(50) NOT NULL,
  category ENUM('positive', 'neutral', 'caring') NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 預設情緒標籤
INSERT INTO emotion_labels (label_name, label_zh_tw, category, description) VALUES
('calm', '平靜', 'neutral', '平靜、安詳的情緒'),
('grateful', '感激', 'positive', '感謝、感恩的情緒'),
('love', '愛', 'caring', '愛、關懷的情緒'),
('hope', '希望', 'positive', '希望、期待的情緒'),
('nostalgia', '不捨', 'caring', '不捨、懷念的情緒'),
('peaceful', '安詳', 'neutral', '安詳、寧靜的情緒');
```

### Data Model Updates

```javascript
// src/models/transcriptionAnalysis.js
export interface TranscriptionRequest {
  recordingId: string;
  audioFileUrl: string;
  language: 'zh-TW' | 'zh-CN' | 'en' | 'nan' | 'hak'; // 台語、客語在 Sprint 5
  options: {
    enableEmotionAnalysis: boolean;
    enableKeyMoments: boolean;
    formatOutput: boolean;
  };
}

export interface TranscriptionResult {
  recordingId: string;
  transcription: {
    raw: string;
    formatted: string;
    confidence: number;
    language: string;
    durationSeconds: number;
  };
  emotionAnalysis: {
    overallEmotions: EmotionScore[];
    emotionTimeline: EmotionTimelineEntry[];
    summary: string;
    keyMoments: KeyMoment[];
  };
  processingTimeSeconds: number;
  status: 'completed' | 'failed';
  errorMessage?: string;
}

export interface EmotionScore {
  label: string;
  labelZhTw: string;
  score: number; // 0-1
  category: 'positive' | 'neutral' | 'caring';
}

export interface EmotionTimelineEntry {
  timestamp: number; // seconds
  emotions: EmotionScore[];
  text: string;
}

export interface KeyMoment {
  timestamp: number;
  text: string;
  emotion: string;
  significance: 'high' | 'medium' | 'low';
}
```

### Data Migration Plan

- 無（新功能，不涉及現有資料遷移）
- 現有遺言錄製需重新轉錄（可選，批次處理）

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- **轉錄服務**: `src/services/transcriptionService.js` - 處理語音轉文字
- **情緒分析服務**: `src/services/emotionAnalysisService.js` - 處理情緒分析
- **遺言路由更新**: `src/routes/legacy.js` - 整合轉錄與情緒分析流程

### Server Actions

**POST /api/legacy/transcribe** (新增)
- **描述**: 執行語音轉文字與情緒分析
- **輸入**: 
  ```json
  {
    "recordingId": "rec_123456",
    "language": "zh-TW",
    "options": {
      "enableEmotionAnalysis": true,
      "enableKeyMoments": true,
      "formatOutput": true
    }
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success",
    "recordingId": "rec_123456",
    "transcription": {
      "raw": "我想對你說...",
      "formatted": "我想對你說：\n\n感謝你一直以來的陪伴...",
      "confidence": 0.95,
      "language": "zh-TW",
      "durationSeconds": 300
    },
    "emotionAnalysis": {
      "overallEmotions": [
        {"label": "grateful", "labelZhTw": "感激", "score": 0.85, "category": "positive"},
        {"label": "love", "labelZhTw": "愛", "score": 0.78, "category": "caring"}
      ],
      "emotionTimeline": [...],
      "summary": "整體情緒以感激與愛為主，表達對家人的感謝與不捨。",
      "keyMoments": [...]
    },
    "processingTimeSeconds": 450
  }
  ```

**GET /api/legacy/:recordingId/transcription** (新增)
- **描述**: 取得轉錄與情緒分析結果
- **輸出**: 同 `/api/legacy/transcribe` 輸出格式

### Database Queries

- 查詢轉錄結果：`SELECT * FROM transcription_analysis WHERE recording_id = ?`
- 更新轉錄狀態：`UPDATE transcription_analysis SET status = ?, transcription_text = ? WHERE recording_id = ?`
- 查詢情緒標籤：`SELECT * FROM emotion_labels WHERE category IN (?)`

---

## 8. Frontend Changes

### New Components

- **無**（LINE Bot 使用 Flex Messages，無傳統前端元件）

### Page Updates

- **無**（轉錄與情緒分析為後端處理，結果透過 Flex Message 顯示）

### State Management

- 使用 LINE Bot 推送轉錄完成通知
- 轉錄結果儲存在資料庫，可隨時查詢

---

## 9. Implementation Plan

### Phase 1: 語音轉文字服務選擇與整合 (Day 1-2)

- [ ] 評估語音轉文字服務選項
  - OpenAI Whisper API（高準確率，支援多語言）
  - Google Cloud Speech-to-Text（高準確率，成本較高）
  - Deepgram（快速，成本較低）
  - AssemblyAI（轉錄 + 情緒分析整合）
- [ ] 選擇服務並申請 API Key
- [ ] 建立 `src/services/transcriptionService.js`
- [ ] 實作服務連線與測試
- [ ] 測試繁體中文轉錄準確率
- [ ] 建立環境變數設定（`.env`）

### Phase 2: 轉錄文字格式化 (Day 3)

- [ ] 實作轉錄文字格式化邏輯
  - 自動段落分割
  - 標點符號補全
  - 時間戳記插入（可選）
- [ ] 實作轉錄品質評估（信心分數）
- [ ] 實作轉錄錯誤修正（常見錯誤模式）
- [ ] 測試格式化效果

### Phase 3: 情緒分析服務開發 (Day 4-5)

- [ ] 評估情緒分析方案
  - 使用轉錄文字進行情緒分析（NLP）
  - 使用音訊特徵進行情緒分析（Audio-based）
  - 整合方案（文字 + 音訊）
- [ ] 選擇方案並實作
  - 使用 OpenAI GPT-4 或本地模型（如 `@xenova/transformers`）
  - 或使用 AssemblyAI 的情緒分析功能
- [ ] 建立 `src/services/emotionAnalysisService.js`
- [ ] 定義情緒標籤（符合安寧照護情境）
- [ ] 實作情緒分析邏輯
  - 整體情緒分佈
  - 情緒時間軸
  - 關鍵時刻識別
- [ ] 實作情緒分析報告生成

### Phase 4: 資料庫與 API 整合 (Day 6-7)

- [ ] 建立資料庫表結構
- [ ] 建立 `src/models/transcriptionAnalysis.js`
- [ ] 更新 `src/routes/legacy.js`
- [ ] 實作轉錄 API 端點
- [ ] 實作轉錄結果查詢 API
- [ ] 整合轉錄與情緒分析流程
- [ ] 實作非同步處理（使用 Queue）
- [ ] 實作錯誤處理與重試機制

### Phase 5: Flex Message 整合 (Day 8)

- [ ] 更新 `src/utils/flexMessages.js`
- [ ] 設計轉錄結果 Flex Message
  - 轉錄文字顯示（可捲動）
  - 情緒分析圖表
  - 關鍵時刻標記
- [ ] 設計情緒分析報告 Flex Message
- [ ] 整合到 LINE Bot 通知流程
- [ ] 測試 Flex Message 顯示效果

### Phase 6: 測試與優化 (Day 9-10)

- [ ] **單元測試**
  - `src/services/transcriptionService.test.js`
  - `src/services/emotionAnalysisService.test.js`
- [ ] **整合測試**
  - 端到端測試（音訊 → 轉錄 → 情緒分析 → Flex Message）
- [ ] **準確性測試**
  - 轉錄準確率測試（與人工轉錄對比）
  - 情緒分析準確率測試（與人工標註對比）
- [ ] **效能測試**
  - 轉錄時間測試
  - 並發處理測試
- [ ] **用戶測試**
  - 家屬可理解度測試
  - 情緒分析有用性測試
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
- 轉錄準確率：> 90%
- 情緒分析準確率：> 85%

---

## 11. File Structure & Organization

### 新檔案

```
src/
  services/
    transcriptionService.js       # 語音轉文字服務
    emotionAnalysisService.js      # 情緒分析服務
  routes/
    transcription.js               # 轉錄 API 路由（可選）
  utils/
    textFormatter.js               # 轉錄文字格式化工具
    emotionUtils.js                # 情緒分析工具函數
  models/
    transcriptionAnalysis.js       # 資料模型定義
  queues/
    transcriptionQueue.js          # 轉錄處理佇列（Bull）
tests/
  services/
    transcriptionService.test.js
    emotionAnalysisService.test.js
  integration/
    transcription.e2e.test.js
```

### 修改檔案

- `src/routes/legacy.js` - 整合轉錄與情緒分析功能
- `src/utils/flexMessages.js` - 新增轉錄與情緒分析 Flex Message 模板
- `package.json` - 新增依賴套件
- `.env.example` - 新增轉錄與情緒分析服務環境變數

### 依賴套件

```json
{
  "dependencies": {
    "openai": "^4.0.0",
    "@xenova/transformers": "^2.0.0",
    "bull": "^4.11.0"
  }
}
```

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先選擇並整合語音轉文字服務**
   - 評估多個選項（OpenAI Whisper, Google Cloud, Deepgram, AssemblyAI）
   - 先用小樣本測試（1 分鐘錄音）
   - 比較轉錄準確率與成本

2. **實作轉錄文字格式化**
   - 確保轉錄文字易讀
   - 實作段落分割與標點補全
   - 測試格式化效果

3. **實作情緒分析服務**
   - 定義符合安寧照護情境的情緒標籤
   - 實作情緒分析邏輯（NLP 或 Audio-based）
   - 實作情緒分析報告生成

4. **整合到 API 與 Flex Message**
   - 實作非同步處理（避免阻塞）
   - 實作 Flex Message 顯示
   - 測試完整流程

5. **測試與優化**
   - 使用真實遺言錄音測試
   - 驗證轉錄與情緒分析準確率
   - 優化處理時間與成本

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到阻塞問題立即提出（API 限制、成本問題）
- 技術決策需說明理由（為什麼選擇這個服務）
- 重要變更需先確認（情緒標籤定義、處理流程變更）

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
- 轉錄處理可能成為瓶頸，需使用佇列系統（Bull）
- 轉錄時間可能較長（60 分鐘錄音需 90 分鐘處理），需提供進度顯示
- 大量並發處理時需考慮伺服器資源

**成本影響:**
- 語音轉文字服務成本（OpenAI Whisper: $0.006/分鐘，Google Cloud: $0.006/15秒）
- 情緒分析服務成本（如使用 GPT-4）
- 需評估本地模型替代方案（降低成本）

**維護影響:**
- 轉錄服務 API 可能變更，需建立抽象層
- 需定期更新情緒標籤定義（根據用戶回饋）
- 需監控轉錄準確率與情緒分析準確率

**用戶體驗影響:**
- 轉錄文字需準確，否則可能誤導家屬
- 情緒分析需符合安寧照護情境，避免負面標籤
- 需提供「查看轉錄」與「查看情緒分析」分開的選項

**安全性影響:**
- 轉錄文字需加密儲存，符合 PDPA
- 轉錄過程需保護隱私（不記錄、不分享）
- API 需加入速率限制（防止濫用）

**整合影響:**
- 需與現有遺言上傳與音訊處理流程整合（Task 2.1）
- 需與後續任務整合（Task 2.3: 加密儲存）
- 需考慮與其他 Epic 的整合（如 EPIC-3 的家庭決策支援）

---

**任務負責人**: [待指派]  
**預計完成時間**: Sprint 2 (Week 3-4)  
**Story Points**: 8  
**優先級**: P0 (Must Have)

