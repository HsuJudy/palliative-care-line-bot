# Sprints 1-2-3 Integration API Documentation

**最後更新**: 2024-12-19  
**狀態**: ✅ Phase 1 & Phase 2 已完成

---

## 概述

本文檔說明 Sprints 1, 2, 3 之間的整合 API 端點與服務層整合。

---

## 服務層整合（已實作）

### 1. 用戶身份映射服務

**服務**: `src/services/userIdentityService.js`

#### `getPatientIdFromLineUserId(lineUserId, fhirClient?)`

從 LINE User ID 取得 FHIR Patient ID。

**參數**:
- `lineUserId` (string): LINE User ID
- `fhirClient` (Object, optional): FHIR 客戶端（用於 RelatedPerson 查詢）

**返回**: `Promise<string|null>` - FHIR Patient ID 或 null

**使用範例**:
```javascript
import { getPatientIdFromLineUserId } from './services/userIdentityService.js';

const patientId = await getPatientIdFromLineUserId('U1234567890', fhirClient);
if (patientId) {
  // 使用 patientId 查詢 FHIR 資源
}
```

**快取**: 結果快取 5 分鐘，減少資料庫查詢

---

### 2. 遺言情緒數據查詢服務

**服務**: `src/services/legacyEmotionQueryService.js`

#### `getEmotionAnalysisByDateRange(patientId, startDate, endDate)`

查詢指定日期範圍內的遺言情緒分析數據。

**參數**:
- `patientId` (string): FHIR Patient ID
- `startDate` (Date): 開始日期
- `endDate` (Date): 結束日期

**返回**: `Promise<Array>` - 情緒數據陣列（FHIR Observation 相容格式）

**使用範例**:
```javascript
import { getEmotionAnalysisByDateRange } from './services/legacyEmotionQueryService.js';

const startDate = new Date('2024-12-01');
const endDate = new Date('2024-12-07');
const emotions = await getEmotionAnalysisByDateRange(patientId, startDate, endDate);

// emotions 會自動整合到 weeklyReportService 的 moodObservations
```

**整合點**: 自動被 `weeklyReportService.js` 使用

---

### 3. 週報服務（已整合）

**服務**: `src/services/weeklyReportService.js`

#### `generateWeeklyReport(fhirClient, patientId, weekStartDate?)`

生成週報，自動整合：
- ✅ FHIR 疼痛/心情觀察
- ✅ 遺言情緒數據（Sprint 2 → Sprint 3）
- ✅ 臨床條件（Sprint 1 → Sprint 3）

**參數**:
- `fhirClient` (Object): FHIR 客戶端
- `patientId` (string): FHIR Patient ID
- `weekStartDate` (string, optional): 週開始日期（ISO 8601）

**返回**: `Promise<Object>` - 週報物件

**返回結構**:
```javascript
{
  patientId: string,
  patientName: string,
  weekStartDate: string,
  weekEndDate: string,
  painObservations: Array,
  moodObservations: Array, // 包含 FHIR 和遺言情緒數據
  clinicalConditions: Array, // Sprint 1 整合
  summary: {
    avgPain: number,
    painTrend: 'increasing' | 'decreasing' | 'stable',
    moodSummary: string,
    recommendations: Array<string> // 考慮臨床條件
  },
  mediationSuggestions: Array // 如果觸發條件
}
```

---

### 4. 調解服務（已整合）

**服務**: `src/services/mediationService.js`

#### `analyzeMediationRequest(userId, message, patientId?, fhirClient?)`

分析調解請求，自動整合：
- ✅ 法律條文查詢（Sprint 1 → Sprint 3，當檢測到法律關鍵字時）

**參數**:
- `userId` (string): LINE User ID
- `message` (string): 用戶訊息
- `patientId` (string, optional): FHIR Patient ID
- `fhirClient` (Object, optional): FHIR 客戶端

**返回**: `Promise<Object>` - 調解結果

**返回結構**:
```javascript
{
  status: 'conflict_detected' | 'no_conflict',
  confidence: number,
  mediationId: string,
  mediationResult: {
    prognosisData: Object,
    legalReferences: Array | null, // Sprint 1 整合（當檢測到法律關鍵字）
    optionsComparison: Object,
    disclaimer: string,
    socialWorkerContact: Object,
    familyMembers: Array
  },
  patientId: string
}
```

**法律關鍵字**: `['權利', '法律', '條文', '法規', '義務', '責任', '病人自主權利法', '安寧緩和醫療條例']`

---

## 可選 API 端點（未實作）

以下端點為可選，目前整合在服務層已足夠。如需外部存取，可實作：

### `GET /api/integration/legacy-emotions/:patientId`

查詢病患的遺言情緒數據。

**查詢參數**:
- `startDate` (string, ISO 8601): 開始日期
- `endDate` (string, ISO 8601): 結束日期

**回應**:
```json
{
  "emotions": [
    {
      "recordingId": "rec_123",
      "effectiveDateTime": "2024-12-01T10:00:00Z",
      "valueCodeableConcept": {
        "coding": [{
          "code": "grateful",
          "display": "感激"
        }]
      },
      "note": "來自遺言錄製：感激"
    }
  ]
}
```

### `GET /api/integration/legal-context/:query`

查詢法律條文（URL 編碼查詢字串）。

**回應**:
```json
{
  "results": [
    {
      "chunk": {
        "chunkText": "法律條文內容...",
        "metadata": {
          "lawName": "PatientAutonomyAct",
          "articleNumber": "14"
        }
      },
      "similarity": 0.85,
      "articleReference": "病人自主權利法 第 14 條"
    }
  ]
}
```

### `GET /api/integration/patient-context/:patientId`

取得病患完整上下文。

**回應**:
```json
{
  "clinicalConditions": [
    {
      "type": "terminal",
      "display": "末期病人",
      "severity": "嚴重"
    }
  ],
  "weeklyReportSummary": {
    "avgPain": 5.5,
    "painTrend": "stable",
    "moodSummary": "過去一週的心情評估整體較為穩定"
  }
}
```

---

## 效能優化

### 快取機制

**身份映射快取**:
- 快取時間: 5 分鐘
- 快取鍵: `patient_id:{lineUserId}`
- 自動失效: 當映射更新時

**法律條文查詢快取**:
- 快取時間: 10 分鐘（可配置）
- 快取鍵: `rag_query:{queryText}:{lawFilter}:{topK}`
- 可透過 `useCache: false` 停用

**使用方式**:
```javascript
// 身份映射自動快取
const patientId = await getPatientIdFromLineUserId(lineUserId); // 第一次查詢資料庫
const patientId2 = await getPatientIdFromLineUserId(lineUserId); // 從快取取得

// 法律查詢快取（可選）
const results = await queryVectorDB(query, {
  useCache: true, // 預設 true
  cacheTTL: 600 // 10 分鐘（預設）
});
```

---

## 錯誤處理

### 重試機制

**轉錄服務重試**:
- 最大重試次數: 2 次（可配置）
- 重試條件: 網路錯誤、超時、5xx 錯誤
- 退避策略: 指數退避（2s, 4s）

**使用方式**:
```javascript
// 自動重試（在 queueTranscriptionJob 中）
await queueTranscriptionJob({
  recordingId: 'rec_123',
  userId: 'U123',
  audioFileUrl: '/path/to/audio',
  options: {
    maxRetries: 2 // 預設 2
  }
});
```

### 優雅降級

所有整合點都實作優雅降級：
- 遺言情緒數據缺失 → 週報仍可生成（僅使用 FHIR 數據）
- 法律條文查詢失敗 → 調解仍可進行（不包含法律引用）
- 臨床條件查詢失敗 → 週報仍可生成（不包含臨床條件）

---

## 測試

### 整合測試

**檔案**: `tests/integration/sprints-1-2-3-bridge.test.js`

**測試項目**:
- ✅ 用戶身份映射功能
- ✅ 遺言情緒數據查詢
- ✅ 法律條文整合到調解
- ✅ 臨床條件整合到週報
- ✅ 端到端流程測試
- ✅ 錯誤處理測試

**執行測試**:
```bash
npm test -- tests/integration/sprints-1-2-3-bridge.test.js
```

---

## 資料庫結構

### 新增表

**user_identity_mapping**:
```sql
CREATE TABLE user_identity_mapping (
  id VARCHAR(255) PRIMARY KEY,
  line_user_id VARCHAR(255) NOT NULL UNIQUE,
  fhir_patient_id VARCHAR(255),
  fhir_related_person_id VARCHAR(255),
  relationship_type VARCHAR(50),
  recording_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 新增欄位

**transcription_analysis.patient_id**:
```sql
ALTER TABLE transcription_analysis 
ADD COLUMN patient_id VARCHAR(255);

CREATE INDEX idx_transcription_patient_id ON transcription_analysis(patient_id);
CREATE INDEX idx_transcription_patient_date ON transcription_analysis(patient_id, created_at);
```

---

## 相關文件

- `tasks/SPRINTS_1_2_3_BRIDGE.md` - 完整整合指南
- `src/services/userIdentityService.js` - 身份映射服務
- `src/services/legacyEmotionQueryService.js` - 情緒數據查詢服務
- `src/services/weeklyReportService.js` - 週報服務
- `src/services/mediationService.js` - 調解服務

---

**文件維護者**: AI Agent  
**最後更新**: 2024-12-19

