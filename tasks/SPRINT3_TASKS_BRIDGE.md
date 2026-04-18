# Sprint 3 Tasks Bridge Document
## 任務 3.1 (中立調解) 與 任務 3.2 (週報系統) 整合指南

**建立日期**: 2024  
**目的**: 整合兩個任務的共同元件、依賴關係與整合機會

---

## 1. 執行摘要

本文件說明任務 3.1（中立第三方調解功能）與任務 3.2（心情與疼痛週報自動生成）之間的：
- **共同依賴**：FHIR 查詢、Flex Messages、家屬映射
- **整合機會**：週報資料可用於調解情境、趨勢可觸發調解建議
- **共享服務**：Observation 查詢、RelatedPerson 查詢、資料處理工具
- **實作狀態**：兩任務已部分實作，本文件說明如何進一步整合

---

## 2. 共同依賴與共享元件

### 2.1 FHIR 服務層 (`src/services/fhirService.js`)

**已實作的共享函數**：

| 函數 | 任務 3.1 使用 | 任務 3.2 使用 | 狀態 |
|------|--------------|--------------|------|
| `getObservations()` | ✅ 查詢一般觀察資料 | ✅ 查詢疼痛/心情觀察 | ✅ 已實作 |
| `getPainObservations()` | ✅ 用於預後數據 | ✅ 核心功能 | ✅ 已實作 |
| `getMoodObservations()` | ❌ 未使用 | ✅ 核心功能 | ✅ 已實作 |
| `getConditions()` | ✅ 查詢診斷資料 | ❌ 未使用 | ✅ 已實作 |
| `getRelatedPersons()` | ❌ 未使用 | ✅ 家屬推送 | ✅ 已實作 |
| `getCareTeam()` | ❌ 未使用 | ✅ 家屬推送 | ✅ 已實作 |
| `getVitalSigns()` | ✅ 用於預後數據 | ❌ 未使用 | ✅ 已實作 |

**建議改進**：
- 任務 3.1 可考慮使用 `getMoodObservations()` 來評估家屬情緒狀態
- 任務 3.1 可考慮使用 `getRelatedPersons()` 來識別衝突中的相關家屬

### 2.2 資料模型

**共用資料結構**：

```javascript
// 兩個任務都使用 Observation 資源
interface Observation {
  id: string;
  effectiveDateTime: string;
  valueQuantity?: { value: number; unit: string; };
  valueCodeableConcept?: { coding: Array<{code: string; display: string}>; };
  category: Array<{coding: Array<{code: string}>}>;
  subject: { reference: string; };
}

// 任務 3.2 定義的週報結構，可被任務 3.1 參考
interface WeeklyReport {
  patientId: string;
  painObservations: PainObservation[];
  moodObservations: MoodObservation[];
  summary: {
    avgPain: number;
    painTrend: 'increasing' | 'decreasing' | 'stable';
    moodSummary: string;
  };
}
```

### 2.3 Flex Messages (`src/utils/flexMessages.js`)

**已實作的模板**：
- ✅ `createMediationMessage()` - 調解結果卡片
- ✅ `createWeeklyReportMessage()` - 週報卡片

**建議整合**：
- 週報中可包含「需要調解協助」按鈕，連結到調解流程
- 調解結果中可包含「查看週報趨勢」按鈕，提供歷史數據參考

---

## 3. 整合機會

### 3.1 週報觸發調解建議

**情境**：當週報顯示疼痛趨勢上升或心情惡化時，可主動建議家屬考慮調解。

**實作建議**：

```javascript
// 在 weeklyReportService.js 中加入
export async function checkMediationNeeded(report) {
  const triggers = [];
  
  // 疼痛上升趨勢
  if (report.summary.painTrend === 'increasing' && report.summary.avgPain >= 7) {
    triggers.push({
      type: 'high_pain_increase',
      message: '本週疼痛評估有上升趨勢，建議與家人討論治療選項',
      severity: 'high'
    });
  }
  
  // 心情持續不佳
  if (report.summary.moodSummary.includes('負面') || report.summary.moodSummary.includes('低落')) {
    triggers.push({
      type: 'negative_mood',
      message: '病患心情狀態需要關注，建議與醫療團隊討論',
      severity: 'medium'
    });
  }
  
  return triggers;
}
```

**整合到週報推送**：

```javascript
// 在 weeklyReportService.js 的 generateWeeklyReport 中
const mediationTriggers = await checkMediationNeeded(report);
if (mediationTriggers.length > 0) {
  report.mediationSuggestions = mediationTriggers;
}
```

### 3.2 調解中使用週報資料

**情境**：調解服務可參考最近的週報數據，提供更準確的預後資訊。

**實作建議**：

```javascript
// 在 mediationService.js 中擴展
export async function analyzeMediationRequest(userId, message, patientId = null, fhirClient = null) {
  // ... 現有邏輯 ...
  
  // 如果 FHIR client 可用，查詢最近的週報資料
  let weeklyReportData = null;
  if (fhirClient && patientId) {
    try {
      // 使用週報服務的邏輯（但不生成完整報告）
      const weekRange = getWeekRange();
      const [painObs, moodObs] = await Promise.all([
        getPainObservations(fhirClient, patientId, new Date(weekRange.weekStartDate), new Date(weekRange.weekEndDate)),
        getMoodObservations(fhirClient, patientId, new Date(weekRange.weekStartDate), new Date(weekRange.weekEndDate))
      ]);
      
      if (painObs.length > 0 || moodObs.length > 0) {
        weeklyReportData = {
          hasRecentData: true,
          painObservations: painObs.slice(0, 5),
          moodObservations: moodObs.slice(0, 5),
        };
      }
    } catch (error) {
      console.error('Error fetching weekly report data for mediation:', error);
    }
  }
  
  // 將週報資料加入預後數據
  if (weeklyReportData) {
    prognosisSummary += `\n\n📊 本週觀察：${weeklyReportData.painObservations.length} 筆疼痛評估，${weeklyReportData.moodObservations.length} 筆心情評估`;
  }
  
  // ... 其餘邏輯 ...
}
```

### 3.3 共享家屬映射邏輯

**當前狀態**：
- 任務 3.2 已實作 `getFamilyMembers()`，處理 RelatedPerson 與 LINE User ID 映射
- 任務 3.1 尚未使用家屬映射

**建議**：
- 任務 3.1 可重用 `getFamilyMembers()` 來識別衝突中的相關家屬
- 調解歷程記錄可包含涉及的家人資訊（去識別化）

```javascript
// 在 mediationService.js 中
import { getFamilyMembers } from './weeklyReportService.js';

export async function analyzeMediationRequest(userId, message, patientId = null, fhirClient = null) {
  // ... 現有邏輯 ...
  
  // 查詢家屬資訊（用於調解情境理解）
  let familyMembers = [];
  if (fhirClient && patientId) {
    try {
      familyMembers = await getFamilyMembers(fhirClient, patientId);
      // 可用於識別衝突中涉及的家人（去識別化）
    } catch (error) {
      console.error('Error fetching family members for mediation:', error);
    }
  }
  
  // ... 其餘邏輯 ...
}
```

---

## 4. 共享工具函數

### 4.1 日期範圍處理

**任務 3.2 已實作** (`src/utils/weeklyReportHelpers.js`)：
- `getWeekRange()` - 計算週的開始與結束日期

**任務 3.1 可使用**：
- 調解服務查詢「最近一週」的觀察資料時，可使用 `getWeekRange()`

### 4.2 疼痛/心情資料處理

**任務 3.2 已實作** (`src/utils/weeklyReportHelpers.js`)：
- `extractPainValue()` - 從 Observation 提取疼痛數值
- `extractMoodValue()` - 從 Observation 提取心情資料
- `calculatePainStatistics()` - 計算疼痛統計（平均值、趨勢等）
- `generateMoodSummary()` - 生成心情摘要

**任務 3.1 可使用**：
- 調解服務生成預後摘要時，可重用這些函數來處理 Observation 資料

```javascript
// 在 mediationService.js 中
import { 
  extractPainValue, 
  calculatePainStatistics,
  generateMoodSummary 
} from '../utils/weeklyReportHelpers.js';

function generatePrognosisSummary(observations, conditions) {
  // ... 現有邏輯 ...
  
  // 使用共享工具處理疼痛資料
  const painObs = observations.filter(/* ... */);
  const painValues = painObs.map(extractPainValue).filter(v => v !== null);
  if (painValues.length > 0) {
    const painStats = calculatePainStatistics(painValues.map((v, i) => ({
      id: painObs[i].id,
      effectiveDateTime: painObs[i].effectiveDateTime,
      value: v
    })));
    summaries.push(`疼痛評估：平均 ${painStats.avg.toFixed(1)} 分，趨勢 ${painStats.trend === 'increasing' ? '上升' : painStats.trend === 'decreasing' ? '下降' : '穩定'}`);
  }
  
  // ... 其餘邏輯 ...
}
```

---

## 5. API 整合建議

### 5.1 週報 API 擴展

**建議新增端點**：

```
GET /api/weekly-report/:patientId/summary
- 返回簡化版週報摘要（用於調解服務參考）
- 僅包含統計數據，不包含完整 Flex Message
```

### 5.2 調解 API 擴展

**建議新增端點**：

```
GET /api/mediation/:patientId/context
- 返回調解相關的上下文資料（包含週報摘要）
- 用於 LINE Bot 提供更完整的調解資訊
```

### 5.3 整合 API

**建議新增端點**：

```
POST /api/integration/check-suggestions
- 檢查是否應該建議調解或查看週報
- 輸入：{ patientId, userId }
- 輸出：{ mediationSuggested: boolean, weeklyReportAvailable: boolean, triggers: [...] }
```

---

## 6. LINE Bot 整合

### 6.1 週報訊息中的調解按鈕

在週報 Flex Message 中加入「需要調解協助」按鈕：

```javascript
// 在 flexMessages.js 的 createWeeklyReportMessage 中
if (report.mediationSuggestions && report.mediationSuggestions.length > 0) {
  footer.contents.push({
    type: 'button',
    style: 'secondary',
    action: {
      type: 'postback',
      label: '🤝 需要調解協助',
      data: `action=mediation&patientId=${report.patientId}&trigger=weekly_report`
    }
  });
}
```

### 6.2 調解訊息中的週報連結

在調解結果 Flex Message 中加入「查看週報趨勢」按鈕：

```javascript
// 在 flexMessages.js 的 createMediationMessage 中
footer.contents.push({
  type: 'button',
  style: 'link',
  action: {
    type: 'postback',
    label: '📊 查看週報趨勢',
    data: `action=weekly_report&patientId=${patientId}`
  }
});
```

### 6.3 Webhook 整合

在 `src/routes/webhook.js` 中處理整合邏輯：

```javascript
// 處理調解觸發
if (messageText.includes('調解') || postbackData?.action === 'mediation') {
  const patientId = await getPatientIdFromSession(userId);
  const result = await analyzeMediationRequest(userId, messageText, patientId, fhirClient);
  // ... 發送調解訊息 ...
}

// 處理週報查詢
if (messageText.includes('週報') || postbackData?.action === 'weekly_report') {
  const patientId = postbackData?.patientId || await getPatientIdFromSession(userId);
  const report = await generateWeeklyReport(fhirClient, patientId);
  // ... 發送週報訊息 ...
}
```

---

## 7. 資料庫整合

### 7.1 調解歷程記錄

**當前狀態**：
- 任務 3.1 已定義 `mediation_logs` 表
- 建議加入欄位記錄是否由週報觸發

**建議 SQL 變更**：

```sql
ALTER TABLE mediation_logs 
ADD COLUMN triggered_by VARCHAR(50) DEFAULT NULL; -- 'weekly_report', 'user_request', 'keyword_detection'

ALTER TABLE mediation_logs
ADD COLUMN weekly_report_reference VARCHAR(255) DEFAULT NULL; -- 參考的週報 ID 或日期範圍
```

### 7.2 週報推送記錄

**建議新增表**（如果尚未存在）：

```sql
CREATE TABLE weekly_report_logs (
  id VARCHAR(255) PRIMARY KEY,
  patient_id VARCHAR(255) NOT NULL,
  week_start_date DATE NOT NULL,
  sent_to JSON, -- LINE User IDs
  mediation_suggested BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_patient_week (patient_id, week_start_date)
);
```

---

## 8. 錯誤處理與一致性

### 8.1 共用錯誤處理模式

兩個任務都應該使用相同的錯誤處理邏輯：

```javascript
// 共用錯誤處理
try {
  // FHIR 查詢
} catch (error) {
  if (error.message.includes('401') || error.message.includes('Unauthorized')) {
    throw new Error('認證失敗，請重新登入');
  }
  if (error.message.includes('404')) {
    throw new Error('找不到相關資料');
  }
  throw new Error('無法取得資料，請稍後再試');
}
```

### 8.2 資料驗證

兩個任務都應該驗證 FHIR 資源結構：

```javascript
// 使用 fhirService.js 中的驗證函數
import { validateObservationResource, validatePatientResource } from './fhirService.js';
```

---

## 9. 測試整合

### 9.1 整合測試建議

建立整合測試檔案 `tests/integration/mediation-weekly-report.test.js`：

```javascript
describe('Mediation and Weekly Report Integration', () => {
  it('should suggest mediation when weekly report shows pain increase', async () => {
    // 生成包含疼痛上升的週報
    const report = await generateWeeklyReport(fhirClient, patientId);
    report.summary.painTrend = 'increasing';
    report.summary.avgPain = 8;
    
    // 檢查是否觸發調解建議
    const triggers = await checkMediationNeeded(report);
    expect(triggers.length).toBeGreaterThan(0);
    expect(triggers[0].type).toBe('high_pain_increase');
  });
  
  it('should include weekly report data in mediation analysis', async () => {
    // 生成調解請求
    const result = await analyzeMediationRequest(userId, '家人意見不同', patientId, fhirClient);
    
    // 檢查是否包含週報資料
    expect(result.mediationResult.prognosisData).toHaveProperty('weeklyReportData');
  });
});
```

---

## 10. 實作優先順序

### Phase 1: 基礎整合（高優先級）✅ 已完成
1. ✅ 確認兩個任務使用相同的 FHIR 服務函數（已完成）
2. ✅ 任務 3.1 開始使用 `getFamilyMembers()` 來識別相關家屬
3. ✅ 任務 3.1 開始使用週報工具函數處理 Observation 資料

### Phase 2: 功能整合（中優先級）✅ 已完成
4. ✅ 實作週報觸發調解建議邏輯 (`checkMediationNeeded()`)
5. ✅ 在調解服務中整合週報資料查詢
6. ✅ 在 Flex Messages 中加入交叉引用按鈕

### Phase 3: 進階整合（低優先級）✅ 已完成
7. ✅ 建立整合 API 端點（透過 postback 動作）
8. ✅ 實作資料庫整合記錄（`triggered_by`, `weekly_report_reference` 欄位）
9. ⏳ 建立整合測試（建議後續實作）

### 額外改進 ✅ 已完成
10. ✅ 法律文件整合（自動偵測法律關鍵字並查詢相關條文）
11. ✅ 遺言錄製情緒分析整合（週報包含遺言錄製的情緒資料）
12. ✅ 臨床條件整合（週報和調解包含臨床條件資訊）

---

## 11. 潛在風險與注意事項

### 11.1 效能考量
- **風險**：調解服務查詢週報資料可能增加回應時間
- **緩解**：使用快取機制，或僅查詢最近 7 天的資料

### 11.2 資料一致性
- **風險**：兩個任務查詢的 FHIR 資料可能不一致（查詢時間不同）
- **緩解**：在整合點明確記錄查詢時間，或在調解中重用週報已查詢的資料

### 11.3 權限與隱私
- **風險**：調解服務需要查詢家屬資訊時，需確保符合 PDPA
- **緩解**：僅查詢已授權的家屬，並在記錄中進行去識別化

### 11.4 用戶體驗
- **風險**：過度整合可能造成訊息過載
- **緩解**：只在明確需要時才顯示交叉引用，避免每次週報都建議調解

---

## 12. 文件與維護

### 12.1 程式碼註解
- 所有共享函數應清楚標註哪些任務使用
- 整合點應有清楚的 JSDoc 說明

### 12.2 API 文件
- 更新 API 文件，說明整合端點的用途
- 提供整合使用範例

### 12.3 測試文件
- 記錄整合測試案例
- 說明如何測試整合功能

---

## 13. 結論

任務 3.1 與 3.2 有許多共同依賴與整合機會。透過：
1. **共享 FHIR 服務層**：已實作 ✅
2. **重用工具函數**：建議實作 🔄
3. **功能交叉引用**：建議實作 ⏳
4. **資料整合**：建議實作 ⏳

兩個任務可以相互增強，提供更完整的家屬支援服務。

---

**文件維護者**: AI Agent  
**最後更新**: 2024  
**相關文件**: 
- `tasks/sprint3-task1-neutral-mediation.md`
- `tasks/sprint3-task2-mood-pain-weekly-reports.md`

