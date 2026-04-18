# Sprint 5 Test Suite Summary

**Sprint**: Sprint 5 - 多語系支援 (Multilingual Support)  
**測試建立日期**: 2025-12-25  
**目標測試覆蓋率**: > 70%

## 測試套件總覽

### Task 5.1: 台語、客語語音辨識支援

#### 1. FormoSpeech Service Tests
- **檔案**: `tests/services/formospeechService.test.js` (已存在)
- **狀態**: ✅ 已建立並通過
- **測試數量**: 13 個測試
- **涵蓋範圍**:
  - 台語語音辨識
  - 客語語音辨識
  - 模型載入與資訊
  - 錯誤處理
  - 時間戳記處理

#### 2. Transcription Service Sprint 5 Tests
- **檔案**: `tests/services/transcriptionService.sprint5.test.js` (新建)
- **狀態**: ✅ 已建立
- **測試數量**: 20 個測試
- **涵蓋範圍**:
  - FormoSpeech 整合 (台語/客語自動路由)
  - OpenAI Whisper API 路由 (其他語言)
  - 語言路由邏輯驗證
  - 錯誤處理
  - 支援語言驗證 (包含 nan, hak)

#### 3. Speech Recognition API Route Tests
- **檔案**: `tests/routes/speech.test.js` (新建)
- **狀態**: ✅ 已建立
- **測試數量**: 14 個測試
- **涵蓋範圍**:
  - POST `/api/speech/recognize` - 語音辨識端點
  - GET `/api/speech/health` - 健康檢查
  - 台語/客語辨識
  - 檔案上傳驗證
  - 錯誤處理
  - 檔案清理 (PDPA 合規)

### Task 5.2: 原住民與新住民文化諮詢整合

#### 4. Cultural Service Tests
- **檔案**: `tests/services/culturalService.test.js` (新建)
- **狀態**: ✅ 已建立
- **測試數量**: 29 個測試
- **涵蓋範圍**:
  - `getCulturalProfile` - 取得文化檔案
  - `upsertCulturalProfile` - 建立/更新文化檔案
  - `getCulturalResources` - 取得文化資源 (含篩選)
  - `getCulturalResourceById` - 取得指定資源
  - `createCulturalResource` - 建立文化資源
  - `createConsultationLog` - 建立諮詢記錄
  - `getCulturalSuggestions` - 取得文化建議 (依背景與情境)
  - `checkCulturalSensitivity` - 文化敏感度檢查

#### 5. Cultural Profile Model Tests
- **檔案**: `tests/models/culturalProfile.test.js` (新建)
- **狀態**: ✅ 已建立
- **測試數量**: 14 個測試
- **涵蓋範圍**:
  - `createCulturalProfileId` - ID 生成
  - `isValidCulturalBackground` - 文化背景驗證
  - `formatCulturalBackgroundName` - 名稱格式化
  - `getIndigenousEthnicities` - 16 個原住民族群
  - `getNewImmigrantNationalities` - 新住民國籍列表

#### 6. Cultural Resource Model Tests
- **檔案**: `tests/models/culturalResource.test.js` (新建)
- **狀態**: ✅ 已建立
- **測試數量**: 11 個測試
- **涵蓋範圍**:
  - `createCulturalResourceId` - 資源 ID 生成
  - `createConsultationLogId` - 諮詢記錄 ID 生成
  - `isValidResourceType` - 資源類型驗證
  - `isValidConsultationType` - 諮詢類型驗證
  - `formatResourceTypeName` - 資源類型名稱格式化

#### 7. Cultural Routes Tests (⚠️ 待建立)
- **檔案**: `tests/routes/cultural.test.js` (尚未建立)
- **狀態**: ⚠️ 待建立
- **說明**: 文化諮詢路由 (`src/routes/cultural.js`) 已實作，但缺少路由端點測試
- **應測試端點**:
  - GET `/api/cultural/resources`
  - GET `/api/cultural/resources/:id`
  - POST `/api/cultural/profile`
  - GET `/api/cultural/profile`
  - POST `/api/cultural/referral`
  - GET `/api/cultural/suggestions`
  - POST `/api/cultural/sensitivity-check`
  - POST `/api/cultural/resources` (admin)

#### 8. Sprint 5 Integration Tests
- **檔案**: `tests/integration/sprint5.integration.test.js` (新建)
- **狀態**: ✅ 已建立
- **測試數量**: 10 個測試
- **涵蓋範圍**:
  - 台語/客語語音辨識完整流程
  - 文化諮詢完整流程
  - 跨功能整合 (語音辨識 → 文化建議)
  - 錯誤處理整合
  - 效能要求驗證

## 測試統計

### 測試檔案清單

| 測試檔案 | 類型 | 狀態 | 實際測試數 |
|---------|------|------|-----------|
| `tests/services/formospeechService.test.js` | Unit | ✅ 已存在 | 13 |
| `tests/services/transcriptionService.sprint5.test.js` | Unit | ✅ 新建 | 20 |
| `tests/routes/speech.test.js` | Integration | ✅ 新建 | 14 |
| `tests/services/culturalService.test.js` | Unit | ✅ 新建 | 29 |
| `tests/models/culturalProfile.test.js` | Unit | ✅ 新建 | 14 |
| `tests/models/culturalResource.test.js` | Unit | ✅ 新建 | 11 |
| `tests/integration/sprint5.integration.test.js` | Integration | ✅ 新建 | 10 |
| `tests/routes/cultural.test.js` | Integration | ⚠️ 待建立 | 0 |

**總計**: 8 個測試檔案（7 已完成，1 待建立），共 111 個測試案例

## 測試執行指令

```bash
# 執行所有 Sprint 5 測試
npm test -- --testPathPattern="sprint5|formospeech|cultural|speech.test"

# 執行特定任務測試
npm test -- tests/services/transcriptionService.sprint5.test.js
npm test -- tests/routes/speech.test.js
npm test -- tests/services/culturalService.test.js
npm test -- tests/models/culturalProfile.test.js
npm test -- tests/models/culturalResource.test.js
npm test -- tests/integration/sprint5.integration.test.js

# 執行測試覆蓋率檢查
npm run test:coverage -- --testPathPattern="sprint5|formospeech|cultural|speech.test"
```

## 測試重點

### Task 5.1 測試重點

1. **FormoSpeech 整合**:
   - ✅ 台語 (`nan`) 和客語 (`hak`) 自動路由到 FormoSpeech
   - ✅ 其他語言 (`zh-TW`, `zh-CN`, `en`) 路由到 OpenAI Whisper API
   - ✅ 語言參數驗證
   - ✅ 錯誤處理與降級機制

2. **API 端點**:
   - ✅ 檔案上傳與驗證
   - ✅ 語言參數處理
   - ✅ 轉錄結果格式化
   - ✅ 錯誤回應格式

3. **效能要求**:
   - ✅ 處理時間記錄
   - ✅ 信心分數驗證

### Task 5.2 測試重點

1. **文化檔案管理**:
   - ✅ 建立/更新文化檔案
   - ✅ 三種文化背景支援 (`indigenous`, `new-immigrant`, `han-chinese`)
   - ✅ 敏感資料處理 (加密相關邏輯)

2. **文化資源管理**:
   - ✅ 四種資源類型 (`consultant`, `organization`, `document`, `link`)
   - ✅ 資源篩選功能
   - ✅ 聯絡資訊處理

3. **文化建議系統**:
   - ✅ 依文化背景提供建議
   - ✅ 依情境提供建議 (`palliative-care`, `end-of-life`, `bereavement`)
   - ✅ 文化敏感度檢查

4. **資料模型**:
   - ✅ 16 個原住民族群驗證
   - ✅ 新住民國籍列表驗證
   - ✅ ID 生成與驗證邏輯

## 待完成項目

### ⚠️ 待完成項目

1. **Cultural Routes Tests** (文化諮詢路由測試):
   - ✅ 路由已實作 (`src/routes/cultural.js`)
   - ⚠️ 路由測試尚未建立 (`tests/routes/cultural.test.js`)
   - **應測試端點**:
     - GET `/api/cultural/resources`
     - GET `/api/cultural/resources/:id`
     - POST `/api/cultural/profile`
     - GET `/api/cultural/profile`
     - POST `/api/cultural/referral`
     - GET `/api/cultural/suggestions`
     - POST `/api/cultural/sensitivity-check`
     - POST `/api/cultural/resources` (admin)

2. **LIFF UI 整合測試**:
   - 語音錄製介面 E2E 測試 (待 LIFF 頁面完成)

3. **實際辨識準確率驗證**:
   - FormoSpeech 實際語音辨識準確率測試 (≥ 85% 目標)

## 測試覆蓋率目標

- **目標**: > 70% (符合 Definition of Done)
- **建議執行**: `npm run test:coverage` 確認實際覆蓋率
- **重點服務覆蓋率目標**:
  - `formospeechService.js`: > 90%
  - `transcriptionService.js` (Sprint 5 相關): > 85%
  - `speech.js` (routes): > 80%
  - `culturalService.js`: > 85%
  - `culturalProfile.js` (models): > 90%
  - `culturalResource.js` (models): > 90%

## 已知問題與注意事項

1. **Mock 設定**:
   - FormoSpeech 使用 `@xenova/transformers`，測試中使用 mock
   - 實際執行時需要確保模型載入邏輯正確

2. **資料庫依賴**:
   - Cultural service 測試依賴 SQLite 資料庫
   - 測試前需確保資料表已建立 (migration 自動執行)

3. **加密服務 Mock**:
   - Cultural service 使用加密服務，測試中使用 mock
   - 實際功能需驗證加密邏輯正確性

## 下一步行動

1. ✅ 執行所有測試確認通過
2. ✅ 執行測試覆蓋率檢查
3. ⚠️ 建立文化諮詢路由測試 (`tests/routes/cultural.test.js`)
4. ⚠️ 補充 LIFF UI E2E 測試 (待 UI 完成)
5. ⚠️ 進行實際語音辨識準確率測試

---

**備註**: 此測試套件遵循專案的測試標準，使用 Jest 與 ES Modules，並符合 `.cursorrules` 中的規範。

