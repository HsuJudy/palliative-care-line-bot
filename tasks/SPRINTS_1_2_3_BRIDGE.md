# Sprints 1, 2, 3 Bridge Document
## 整合指南：核心功能串接

**建立日期**: 2024-12-19  
**最後更新**: 2024-12-19  
**實作狀態**: ✅ **已完成**  
**目的**: 識別並實作 Sprints 1, 2, 3 之間的整合點，確保功能無縫銜接

---

## 1. 執行摘要

本文件說明如何橋接三個 Sprint 的核心功能：

| Sprint | 核心功能 | 整合點 |
|--------|---------|--------|
| **Sprint 1** | 法律諮詢 (RAG)、臨床條件查詢、基礎遺言錄製 | → 提供調解時的法律依據 |
| **Sprint 2** | 遺言轉錄、情緒分析、加密儲存 | → 提供週報的情緒數據來源 |
| **Sprint 3** | 週報系統、中立調解 | ← 接收前兩個 Sprint 的數據與功能 |

**關鍵整合需求**:
1. ✅ **遺言 → 轉錄/情緒分析** (Sprint 1 → Sprint 2) - ✅ **已完成**
2. ✅ **遺言情緒數據 → 週報** (Sprint 2 → Sprint 3) - ✅ **已完成**
3. ✅ **法律條文 → 調解建議** (Sprint 1 → Sprint 3) - ✅ **已完成**
4. ✅ **臨床條件 → 週報上下文** (Sprint 1 → Sprint 3) - ✅ **已完成**
5. ✅ **統一用戶身份映射** (所有 Sprint) - ✅ **已完成**

**實作完成日期**: 2024-12-19  
**實作檔案**: 見下方各節詳細說明

---

## ⚠️ 文件修正說明

**發現的問題與修正**:

1. **函數名稱錯誤**:
   - ❌ `queryLegalDocuments()` → ✅ `queryVectorDB()` (正確的函數名稱)
   - ❌ `getClinicalConditions(fhirClient, patientId)` → ✅ `getConditions(fhirClient, patientId)` (FHIR 服務)
   - ❌ `getEmotionAnalysisByDateRange()` → ✅ 需要新建此函數（不存在）

2. **資料庫結構問題**:
   - ⚠️ `transcription_analysis` 表沒有 `patient_id` 欄位
   - ⚠️ 需要建立 `recording_id` 到 `patient_id` 的映射機制
   - ⚠️ 建議在 `transcription_analysis` 表中新增 `patient_id` 欄位，或在 `user_identity_mapping` 中記錄映射

3. **服務理解錯誤**:
   - ⚠️ `clinicalConditionService.js` 提供的是靜態知識庫（JSON），不是 FHIR 查詢
   - ⚠️ 要取得病患實際臨床條件，需使用 `fhirService.js` 的 `getConditions()` 查詢 FHIR Condition 資源

4. **整合順序問題**:
   - ⚠️ 遺言情緒數據查詢需要先建立用戶身份映射（3.5 節）
   - ⚠️ 必須先完成用戶身份映射，才能查詢遺言情緒數據

**所有問題已在文件中修正，請參考各節的 ⚠️ 標記與修正說明**。

---

## 📋 實作完成摘要

### ✅ 已完成項目（2024-12-19）

**新建檔案**:
1. `src/services/userIdentityService.js` - 用戶身份映射服務
2. `src/services/legacyEmotionQueryService.js` - 遺言情緒數據查詢服務
3. `src/database/migrations/create_user_identity_mapping_table.sql` - 身份映射表遷移
4. `src/database/migrations/add_patient_id_to_transcription_analysis.sql` - 資料庫欄位遷移

**更新檔案**:
1. `src/database/db.js` - 新增 `user_identity_mapping` 表和 `patient_id` 欄位
2. `src/services/weeklyReportService.js` - 整合遺言情緒數據和臨床條件
3. `src/services/mediationService.js` - 整合法律條文查詢
4. `src/services/legacyRecordingService.js` - 加入 patient_id 連結
5. `src/services/transcriptionAnalysisService.js` - 自動設定 patient_id
6. `src/utils/weeklyReportHelpers.js` - 更新建議生成邏輯
7. `src/utils/flexMessages.js` - 更新 Flex Messages 顯示整合數據

**核心功能**:
- ✅ LINE User ID ↔ FHIR Patient ID 雙向映射
- ✅ 遺言情緒數據整合到週報 moodObservations
- ✅ 法律條文自動查詢並顯示在調解結果中
- ✅ 臨床條件整合到週報並影響建議生成
- ✅ 所有整合點都有優雅的錯誤處理（graceful degradation）

**待測試項目**:
- ⏳ 整合測試（建議建立測試檔案）
- ⏳ 端到端流程測試
- ⏳ 效能測試

---

## 2. 整合架構圖

```
┌─────────────────────────────────────────────────────────────┐
│                    Sprint 1: 核心基礎功能                      │
├─────────────────────────────────────────────────────────────┤
│  • 法律條文 RAG (ragService.js)                              │
│  • 臨床條件查詢 (clinicalConditionService.js)                 │
│  • 基礎遺言錄製 (legacyRecordingService.js)                  │
│  • 觸發機制基礎版 (triggerService.js)                         │
└────────────┬──────────────────────┬──────────────────────┘
             │                      │
             ▼                      ▼
┌─────────────────────────────────────────────────────────────┐
│              Sprint 2: 進階遺言與安全儲存                      │
├─────────────────────────────────────────────────────────────┤
│  • 遺言轉錄 (transcriptionService.js)                        │
│  • 情緒分析 (emotionAnalysisService.js)                      │
│  • 加密儲存 (encryptionService.js)                           │
│  • 觸發提醒 (reminderService.js)                             │
└────────────┬──────────────────────┬──────────────────────┘
             │                      │
             ▼                      ▼
┌─────────────────────────────────────────────────────────────┐
│            Sprint 3: 家庭決策支援                              │
├─────────────────────────────────────────────────────────────┤
│  • 週報系統 (weeklyReportService.js)                         │
│  • 中立調解 (mediationService.js)                            │
│  • 家屬映射 (fhirService.js - getRelatedPersons)             │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. 關鍵整合點詳細說明

### 3.1 遺言錄製 → 轉錄/情緒分析 (Sprint 1 → Sprint 2)

**當前狀態**: ✅ **已部分實作**

**整合點**:
- `legacyRecordingService.js` 已呼叫 `queueTranscriptionJob()`
- `transcriptionAnalysisService.js` 處理轉錄與情緒分析

**實作狀態**: ✅ **已完成**

**已實作功能**:
- ✅ `legacyRecordingService.js` 已呼叫 `queueTranscriptionJob()`
- ✅ `transcriptionAnalysisService.js` 處理轉錄與情緒分析
- ✅ 轉錄完成後自動通知用戶（Flex Message）- 已實作
- ✅ 轉錄失敗時的錯誤處理機制 - 已實作
- ✅ 轉錄結果與遺言錄製的關聯性 - 透過 `recording_id` 關聯

**待優化項目** (非阻塞):
- [ ] 轉錄失敗時的重試機制（可選）
- [ ] 轉錄進度通知（可選）

**實作檢查清單**:
```javascript
// 在 legacyRecordingService.js 中確認
// 1. 上傳後是否自動觸發轉錄？
// 2. 轉錄完成後是否發送通知？
// 3. 錯誤處理是否完整？

// 建議在 transcriptionAnalysisService.js 中加入：
export async function notifyTranscriptionComplete(recordingId, userId) {
  // 發送 Flex Message 通知用戶轉錄完成
}
```

---

### 3.2 遺言情緒數據 → 週報系統 (Sprint 2 → Sprint 3)

**當前狀態**: ✅ **已完成**

**整合需求**:
- 週報系統應能查詢遺言錄製時的情緒分析結果
- 將遺言情緒數據整合到週報的「心情觀察」中

**實作計劃**:

#### Step 1: 建立用戶身份映射（先決條件）

**問題**: `transcription_analysis` 表只有 `recording_id`，沒有 `patient_id`。需要透過用戶身份映射服務來連結。

```javascript
// 在 userIdentityService.js 中建立映射後，才能查詢遺言情緒數據
// 見 3.5 節的實作計劃
```

#### Step 2: 建立遺言情緒數據查詢服務

```javascript
// 新建 src/services/legacyEmotionQueryService.js
import { getDatabase } from '../database/db.js';
import { getPatientIdFromLineUserId } from './userIdentityService.js';

/**
 * Get emotion analysis data from legacy recordings by patient ID and date range
 * @param {string} patientId - FHIR Patient ID
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @returns {Promise<Array>} Array of emotion data compatible with FHIR Observation format
 */
export async function getEmotionAnalysisByDateRange(patientId, startDate, endDate) {
  const db = getDatabase();
  
  // 注意：需要先建立 recording_id 到 patient_id 的映射
  // 方案 1: 在 legacyRecordingService 上傳時記錄 patient_id
  // 方案 2: 透過 user_identity_mapping 查詢所有該 patient_id 的 recording_id
  
  // 查詢該 patient_id 的所有 recording_id（需要透過 user_identity_mapping）
  // 然後查詢 transcription_analysis 表
  const stmt = db.prepare(`
    SELECT 
      ta.recording_id,
      ta.emotion_analysis,
      ta.emotion_summary,
      ta.created_at,
      lr.user_id
    FROM transcription_analysis ta
    INNER JOIN user_identity_mapping uim ON ta.recording_id = uim.recording_id
    LEFT JOIN legacy_triggers lr ON ta.recording_id = lr.recording_id
    WHERE uim.fhir_patient_id = ?
      AND ta.created_at >= ?
      AND ta.created_at <= ?
      AND ta.status = 'completed'
    ORDER BY ta.created_at DESC
  `);
  
  const records = stmt.all(patientId, startDate.toISOString(), endDate.toISOString());
  
  // 轉換為 FHIR Observation 相容格式
  return records.map(record => {
    const emotionData = JSON.parse(record.emotion_analysis || '{}');
    const primaryEmotion = emotionData.overallEmotions?.[0] || {};
    
    return {
      recordingId: record.recording_id,
      effectiveDateTime: record.created_at,
      valueCodeableConcept: {
        coding: [{
          code: primaryEmotion.label || 'unknown',
          display: primaryEmotion.labelZhTw || primaryEmotion.label || '未知'
        }]
      },
      note: record.emotion_summary || `來自遺言錄製：${primaryEmotion.labelZhTw || ''}`,
      source: 'legacy_recording',
      emotionTimeline: emotionData.emotionTimeline || []
    };
  });
}
```

#### Step 3: 擴展週報服務查詢遺言情緒數據

```javascript
// 在 weeklyReportService.js 中新增
import { getEmotionAnalysisByDateRange } from './legacyEmotionQueryService.js';

export async function generateWeeklyReport(fhirClient, patientId, weekStartDate = null) {
  // ... 現有邏輯 ...
  
  // 新增：查詢遺言情緒分析數據
  const legacyEmotions = await getEmotionAnalysisByDateRange(
    patientId,
    startDate,
    endDate
  ).catch(() => []);
  
  // 將遺言情緒數據整合到 moodObservations
  if (legacyEmotions.length > 0) {
    moodObservations = [
      ...moodObservations,
      ...legacyEmotions.map(emotion => ({
        id: `legacy-${emotion.recordingId}`,
        effectiveDateTime: emotion.effectiveDateTime,
        valueCodeableConcept: emotion.valueCodeableConcept,
        note: emotion.note,
        source: 'legacy_recording'
      }))
    ];
  }
  
  // ... 其餘邏輯 ...
}
```

**資料庫變更需求**:
- ⚠️ **重要**: `transcription_analysis` 表目前沒有 `patient_id` 欄位
- 需要建立 `user_identity_mapping` 表（見 3.5 節）
- 需要在 `user_identity_mapping` 表中記錄 `recording_id` 到 `patient_id` 的映射
- 或者：在 `legacyRecordingService.js` 上傳時，在 `transcription_analysis` 表中新增 `patient_id` 欄位

**實作完成清單**:
- [x] ✅ **先決條件**: 已建立 `user_identity_mapping` 表並實作用戶身份映射服務（見 3.5 節）
- [x] ✅ **資料庫變更**: 已在 `transcription_analysis` 表中新增 `patient_id` 欄位
- [x] ✅ 已建立 `src/services/legacyEmotionQueryService.js` 並實作 `getEmotionAnalysisByDateRange()` 函數
- [x] ✅ 已在 `legacyRecordingService.js` 上傳時記錄 `patient_id` 到 `transcription_analysis`
- [x] ✅ 已在 `weeklyReportService.js` 中整合遺言情緒數據
- [x] ✅ 已更新週報 Flex Message（遺言情緒數據自動整合到 moodObservations）
- [ ] ⏳ 測試整合流程（待進行）

**實作檔案**:
- `src/services/legacyEmotionQueryService.js` - 新建
- `src/services/weeklyReportService.js` - 已更新
- `src/services/legacyRecordingService.js` - 已更新（加入 `linkRecordingToPatient`）
- `src/services/transcriptionAnalysisService.js` - 已更新（自動設定 `patient_id`）
- `src/database/db.js` - 已更新（新增 `patient_id` 欄位）

---

### 3.3 法律條文 → 調解建議 (Sprint 1 → Sprint 3)

**當前狀態**: ✅ **已完成**

**整合需求**:
- 調解服務應能引用相關法律條文來支持調解建議
- 當家屬詢問法律相關問題時，自動提供法律條文查詢

**實作計劃**:

#### Step 1: 在調解服務中整合法律查詢

```javascript
// 在 mediationService.js 中新增
import { queryVectorDB } from './ragService.js'; // ⚠️ 注意：函數名稱是 queryVectorDB，不是 queryLegalDocuments

export async function analyzeMediationRequest(userId, message, patientId = null, fhirClient = null) {
  // ... 現有邏輯 ...
  
  // 檢測是否涉及法律問題
  const legalKeywords = ['權利', '法律', '條文', '法規', '義務', '責任'];
  const hasLegalQuestion = legalKeywords.some(keyword => message.includes(keyword));
  
  if (hasLegalQuestion) {
    try {
      // 查詢相關法律條文（使用正確的函數名稱）
      const legalResults = await queryVectorDB(message, {
        lawFilter: 'all',
        topK: 3,
        minSimilarity: 0.7
      });
      
      if (legalResults && legalResults.length > 0) {
        mediationResult.legalReferences = legalResults.map(result => ({
          lawName: result.chunk?.metadata?.law_name || result.metadata?.lawName || '未知',
          articleNumber: result.chunk?.metadata?.article_number || result.metadata?.articleNumber || '',
          excerpt: result.chunk?.chunkText || result.chunkText || '',
          similarity: result.similarity || result.distance || 0,
          articleReference: result.articleReference || ''
        }));
      }
    } catch (error) {
      console.error('Error querying legal documents for mediation:', error);
      // 不中斷調解流程，法律查詢是可選的
    }
  }
  
  // ... 其餘邏輯 ...
}
```

#### Step 2: 更新調解 Flex Message 包含法律條文

```javascript
// 在 flexMessages.js 的 createMediationMessage 中
if (mediationResult.legalReferences && mediationResult.legalReferences.length > 0) {
  // 新增「相關法律條文」區塊
  body.contents.push({
    type: 'separator',
    margin: 'md'
  });
  
  body.contents.push({
    type: 'text',
    text: '📚 相關法律條文',
    weight: 'bold',
    size: 'md',
    margin: 'md'
  });
  
  // 顯示法律條文摘要
  mediationResult.legalReferences.forEach(ref => {
    body.contents.push({
      type: 'text',
      text: `${ref.lawName} 第 ${ref.articleNumber} 條`,
      size: 'sm',
      color: '#666666',
      margin: 'xs',
      wrap: true
    });
  });
}
```

**實作完成清單**:
- [x] ✅ **修正**: 已使用 `queryVectorDB()` 而非 `queryLegalDocuments()`（函數名稱正確）
- [x] ✅ 已在 `mediationService.js` 中整合法律查詢（使用正確的函數名稱）
- [x] ✅ 已處理 `queryVectorDB()` 的返回格式（支援多種格式）
- [x] ✅ 已更新調解 Flex Message 顯示法律條文（新增法律條文 bubble）
- [ ] ⏳ 測試法律條文查詢與調解整合（待進行）
- [ ] ⏳ 確保法律條文引用準確性（待驗證）

**實作檔案**:
- `src/services/mediationService.js` - 已更新（加入法律關鍵字檢測與查詢）
- `src/utils/flexMessages.js` - 已更新（`createMediationResultMessage` 加入法律條文顯示）

---

### 3.4 臨床條件 → 週報上下文 (Sprint 1 → Sprint 3)

**當前狀態**: ✅ **已完成**

**整合需求**:
- 週報系統應能顯示病患的臨床條件（末期、不可逆昏迷等）
- 臨床條件應影響週報的建議與解讀

**實作計劃**:

#### Step 1: 在週報中整合臨床條件查詢

**注意**: `clinicalConditionService.js` 提供的是靜態知識庫（JSON 資料），不是 FHIR 查詢。要取得病患的實際臨床條件，需要查詢 FHIR Condition 資源。

```javascript
// 在 weeklyReportService.js 中新增
import { getConditions } from './fhirService.js'; // ⚠️ 使用 FHIR 服務查詢實際條件
import { getAllConditions } from '../models/clinicalCondition.js'; // 用於條件類型對照

export async function generateWeeklyReport(fhirClient, patientId, weekStartDate = null) {
  // ... 現有邏輯 ...
  
  // 查詢病患的 FHIR Condition 資源（實際臨床條件）
  let clinicalConditions = [];
  try {
    const fhirConditions = await getConditions(fhirClient, patientId);
    
    // 對照靜態知識庫，找出符合的臨床條件類型
    const conditionKnowledgeBase = getAllConditions();
    
    clinicalConditions = fhirConditions.map(fhirCondition => {
      // 嘗試從 FHIR Condition 的 code 對照到知識庫
      const conditionCode = fhirCondition.code?.coding?.[0]?.code || '';
      const conditionDisplay = fhirCondition.code?.coding?.[0]?.display || fhirCondition.code?.text || '';
      
      // 在知識庫中尋找匹配的條件（可根據 code 或 display name）
      const matchedCondition = conditionKnowledgeBase.find(kb => 
        conditionDisplay.includes(kb.displayName) || 
        conditionCode.includes(kb.id)
      );
      
      return {
        type: matchedCondition?.id || 'other',
        display: conditionDisplay,
        severity: fhirCondition.severity?.coding?.[0]?.display || '未指定',
        fhirCondition: fhirCondition // 保留原始 FHIR 資源
      };
    });
  } catch (error) {
    console.error('Error fetching clinical conditions:', error);
    // 不中斷週報生成，臨床條件是可選的
  }
  
  // 將臨床條件加入報告
  report.clinicalConditions = clinicalConditions;
  
  // 根據臨床條件調整建議
  if (clinicalConditions.length > 0) {
    const conditionTypes = clinicalConditions.map(c => c.type);
    report.recommendations = generateRecommendations(
      painStats,
      moodSummary,
      conditionTypes // 傳入臨床條件類型
    );
  }
  
  // ... 其餘邏輯 ...
}
```

#### Step 2: 更新週報 Flex Message 顯示臨床條件

```javascript
// 在 flexMessages.js 的 createWeeklyReportMessage 中
if (report.clinicalConditions && report.clinicalConditions.length > 0) {
  body.contents.push({
    type: 'text',
    text: `🏥 臨床條件：${report.clinicalConditions.map(c => c.display).join('、')}`,
    size: 'sm',
    color: '#666666',
    margin: 'md',
    wrap: true
  });
}
```

**實作完成清單**:
- [x] ✅ **修正**: 已使用 `getConditions()` 從 `fhirService.js` 查詢 FHIR Condition 資源
- [x] ✅ 已在 `weeklyReportService.js` 中整合 FHIR Condition 查詢
- [x] ✅ 已對照靜態知識庫（`clinicalCondition.js`）找出條件類型
- [x] ✅ 已更新建議生成邏輯考慮臨床條件（`generateRecommendations` 接受 `conditionTypes` 參數）
- [x] ✅ 已更新週報 Flex Message 顯示臨床條件（新增臨床條件區塊）
- [ ] ⏳ 測試臨床條件對週報的影響（待進行）

**實作檔案**:
- `src/services/weeklyReportService.js` - 已更新（整合 FHIR Condition 查詢與對照）
- `src/utils/weeklyReportHelpers.js` - 已更新（`generateRecommendations` 支援臨床條件）
- `src/utils/flexMessages.js` - 已更新（`createWeeklyReportMessage` 顯示臨床條件）

---

### 3.5 統一用戶身份映射 (所有 Sprint)

**當前狀態**: ✅ **已完成**

**問題**:
- Sprint 1 使用 LINE User ID 識別用戶
- Sprint 2 遺言錄製使用 `userId` (LINE User ID)
- Sprint 3 週報/調解需要 FHIR Patient ID
- **缺少統一的映射機制**

**實作計劃**:

#### Step 1: 建立用戶身份映射服務

```javascript
// 新建 src/services/userIdentityService.js
/**
 * User Identity Service
 * Maps LINE User ID to FHIR Patient ID and vice versa
 */

import { getUserProfile } from './userProfileService.js';
import { getPatientByLineUserId } from './fhirService.js';

/**
 * Get FHIR Patient ID from LINE User ID
 * @param {string} lineUserId - LINE User ID
 * @returns {Promise<string|null>} FHIR Patient ID or null
 */
export async function getPatientIdFromLineUserId(lineUserId) {
  // 1. 查詢本地資料庫映射表
  // 2. 如果不存在，查詢 FHIR RelatedPerson 資源
  // 3. 如果仍不存在，返回 null
}

/**
 * Get LINE User ID from FHIR Patient ID
 * @param {string} patientId - FHIR Patient ID
 * @returns {Promise<string[]>} Array of LINE User IDs (family members)
 */
export async function getLineUserIdsFromPatientId(patientId) {
  // 1. 查詢 FHIR RelatedPerson 資源
  // 2. 提取 LINE User ID 擴展
  // 3. 返回所有相關的 LINE User IDs
}
```

#### Step 2: 建立資料庫映射表

```sql
-- 在資料庫遷移中新增
CREATE TABLE IF NOT EXISTS user_identity_mapping (
  id VARCHAR(255) PRIMARY KEY,
  line_user_id VARCHAR(255) NOT NULL UNIQUE,
  fhir_patient_id VARCHAR(255),
  fhir_related_person_id VARCHAR(255),
  relationship_type VARCHAR(50), -- 'self', 'family_member', 'caregiver'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_line_user_id (line_user_id),
  INDEX idx_fhir_patient_id (fhir_patient_id)
);

-- ⚠️ 重要：為了支援遺言情緒數據查詢，需要記錄 recording_id 到 patient_id 的映射
-- 方案 A: 在 user_identity_mapping 中新增 recording_id 欄位（一對多關係）
ALTER TABLE user_identity_mapping 
ADD COLUMN recording_id VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_recording_id ON user_identity_mapping(recording_id);

-- 方案 B: 在 transcription_analysis 表中新增 patient_id 欄位（更直接）
ALTER TABLE transcription_analysis 
ADD COLUMN patient_id VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_transcription_patient_id ON transcription_analysis(patient_id);
CREATE INDEX IF NOT EXISTS idx_transcription_patient_date ON transcription_analysis(patient_id, created_at);
```

#### Step 3: 在所有服務中使用統一映射

```javascript
// 在 legacyRecordingService.js 中
import { getPatientIdFromLineUserId } from './userIdentityService.js';

export async function uploadLegacyRecording(req, res) {
  const { userId } = req.body; // LINE User ID
  
  // 取得 FHIR Patient ID
  const patientId = await getPatientIdFromLineUserId(userId);
  if (!patientId) {
    throw new Error('無法識別病患身份，請先完成身份驗證');
  }
  
  // ... 其餘邏輯使用 patientId ...
}

// 在 weeklyReportService.js 中
import { getPatientIdFromLineUserId } from './userIdentityService.js';

// 在 webhook.js 中
import { getPatientIdFromLineUserId } from '../services/userIdentityService.js';

// 處理週報查詢
if (messageText.includes('週報')) {
  const patientId = await getPatientIdFromLineUserId(userId);
  if (!patientId) {
    // 提示用戶需要先完成身份驗證
    return;
  }
  const report = await generateWeeklyReport(fhirClient, patientId);
  // ... 發送週報 ...
}
```

**實作完成清單**:
- [x] ✅ 已建立 `src/services/userIdentityService.js`
- [x] ✅ 已建立 `user_identity_mapping` 資料庫表（在 `db.js` 中）
- [x] ✅ 已更新相關服務使用統一映射（`legacyRecordingService.js`, `weeklyReportService.js` 等）
- [ ] ⏳ 實作身份驗證流程（SMART on FHIR）- 部分實作（使用現有 `user_sessions` 表）
- [ ] ⏳ 測試身份映射功能（待進行）

**實作檔案**:
- `src/services/userIdentityService.js` - 新建
- `src/database/db.js` - 已更新（新增 `user_identity_mapping` 表）
- `src/database/migrations/create_user_identity_mapping_table.sql` - 新建
- `src/services/legacyRecordingService.js` - 已更新（使用 `linkRecordingToPatient`）
- `src/services/weeklyReportService.js` - 已更新（可透過身份映射取得 patient_id）

**主要功能**:
- `getPatientIdFromLineUserId()` - 從 LINE User ID 取得 FHIR Patient ID
- `getLineUserIdsFromPatientId()` - 從 FHIR Patient ID 取得所有相關 LINE User IDs
- `createOrUpdateIdentityMapping()` - 建立或更新身份映射
- `linkRecordingToPatient()` - 連結錄製與病患身份

---

## 4. 資料流整合

### 4.1 遺言錄製完整流程

```
用戶錄製遺言 (Sprint 1)
    ↓
上傳到伺服器 (legacyRecordingService.js)
    ↓
加密儲存 (Sprint 2 - encryptionService.js)
    ↓
觸發轉錄任務 (Sprint 2 - transcriptionAnalysisService.js)
    ↓
轉錄完成 → 情緒分析 (Sprint 2 - emotionAnalysisService.js)
    ↓
儲存轉錄與情緒數據 (資料庫)
    ↓
通知用戶轉錄完成 (Flex Message)
    ↓
[整合點] 情緒數據可用於週報 (Sprint 3)
```

### 4.2 週報生成完整流程

```
定時觸發或手動查詢 (Sprint 3)
    ↓
查詢 FHIR 疼痛/心情觀察 (Sprint 3 - weeklyReportService.js)
    ↓
[整合點] 查詢遺言情緒數據 (Sprint 2 → Sprint 3)
    ↓
[整合點] 查詢臨床條件 (Sprint 1 → Sprint 3)
    ↓
生成週報摘要與建議
    ↓
發送給家屬 (LINE Flex Message)
    ↓
[整合點] 如果觸發條件，建議調解 (Sprint 3 內部整合)
```

### 4.3 調解請求完整流程

```
用戶發送調解請求 (Sprint 3)
    ↓
分析請求內容 (mediationService.js)
    ↓
[整合點] 查詢相關法律條文 (Sprint 1 → Sprint 3)
    ↓
查詢病患臨床資料 (FHIR)
    ↓
[整合點] 查詢最近週報數據 (Sprint 3 內部整合)
    ↓
生成調解建議
    ↓
發送調解結果 (Flex Message，包含法律條文引用)
```

---

## 5. API 整合端點

### 5.1 新增整合端點

#### `GET /api/integration/legacy-emotions/:patientId`
查詢病患的遺言情緒數據（用於週報）

```javascript
// src/routes/integration.js (新建)
router.get('/legacy-emotions/:patientId', async (req, res) => {
  const { patientId } = req.params;
  const { startDate, endDate } = req.query;
  
  const emotions = await getEmotionAnalysisByDateRange(
    patientId,
    new Date(startDate),
    new Date(endDate)
  );
  
  res.json({ emotions });
});
```

#### `GET /api/integration/legal-context/:query`
查詢法律條文（用於調解）

```javascript
import { queryVectorDB } from '../services/ragService.js'; // ⚠️ 使用正確的函數名稱

router.get('/legal-context/:query', async (req, res) => {
  const { query } = req.params;
  try {
    const results = await queryVectorDB(query, {
      lawFilter: 'all',
      topK: 5,
      minSimilarity: 0.7
    });
    res.json({ results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

#### `GET /api/integration/patient-context/:patientId`
取得病患完整上下文（臨床條件 + 週報摘要）

```javascript
import { getConditions } from '../services/fhirService.js'; // ⚠️ 使用 FHIR 服務
import { generateWeeklyReport } from '../services/weeklyReportService.js';

router.get('/patient-context/:patientId', async (req, res) => {
  const { patientId } = req.params;
  const fhirClient = req.fhirClient; // 假設從 middleware 取得
  
  try {
    const [conditions, weeklyReport] = await Promise.all([
      getConditions(fhirClient, patientId).catch(() => []),
      generateWeeklyReport(fhirClient, patientId).catch(() => null)
    ]);
    
    res.json({
      clinicalConditions: conditions,
      weeklyReportSummary: weeklyReport ? {
        avgPain: weeklyReport.summary.avgPain,
        painTrend: weeklyReport.summary.painTrend,
        moodSummary: weeklyReport.summary.moodSummary
      } : null
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

---

## 6. 資料庫整合需求

### 6.1 新增資料表

```sql
-- 用戶身份映射表
CREATE TABLE IF NOT EXISTS user_identity_mapping (
  id VARCHAR(255) PRIMARY KEY,
  line_user_id VARCHAR(255) NOT NULL UNIQUE,
  fhir_patient_id VARCHAR(255),
  fhir_related_person_id VARCHAR(255),
  relationship_type VARCHAR(50),
  recording_id VARCHAR(255), -- 新增：記錄 recording_id 映射
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_line_user_id (line_user_id),
  INDEX idx_fhir_patient_id (fhir_patient_id),
  INDEX idx_recording_id (recording_id)
);

-- ⚠️ 重要：在 transcription_analysis 表中新增 patient_id 欄位（推薦方案）
-- 這樣可以直接查詢，不需要 JOIN
ALTER TABLE transcription_analysis 
ADD COLUMN patient_id VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_transcription_patient_id ON transcription_analysis(patient_id);
CREATE INDEX IF NOT EXISTS idx_transcription_patient_date ON transcription_analysis(patient_id, created_at);

-- 調解歷程記錄擴展（如果尚未存在）
-- 注意：SQLite 不支援直接 ALTER TABLE ADD COLUMN IF NOT EXISTS
-- 需要在應用層處理或使用遷移腳本
-- ALTER TABLE mediation_logs 
-- ADD COLUMN legal_references TEXT DEFAULT NULL; -- SQLite 使用 TEXT 儲存 JSON
-- ALTER TABLE mediation_logs
-- ADD COLUMN clinical_conditions TEXT DEFAULT NULL;
```

---

## 7. LINE Bot Webhook 整合

### 7.1 更新 webhook.js 處理整合邏輯

```javascript
// src/routes/webhook.js
import { getPatientIdFromLineUserId } from '../services/userIdentityService.js';
import { generateWeeklyReport } from '../services/weeklyReportService.js';
import { analyzeMediationRequest } from '../services/mediationService.js';

// 在 handleWebhook 中
if (messageText.includes('週報')) {
  const patientId = await getPatientIdFromLineUserId(userId);
  if (!patientId) {
    // 提示需要身份驗證
    await sendMessage(userId, '請先完成身份驗證以查看週報');
    return;
  }
  
  const report = await generateWeeklyReport(fhirClient, patientId);
  // 發送週報 Flex Message
}

if (messageText.includes('調解') || messageText.includes('意見不同')) {
  const patientId = await getPatientIdFromLineUserId(userId);
  const result = await analyzeMediationRequest(userId, messageText, patientId, fhirClient);
  // 發送調解結果 Flex Message（包含法律條文）
}
```

---

## 8. 實作優先順序

### Phase 1: 關鍵整合（高優先級）🔴 ✅ **已完成**
1. ✅ **統一用戶身份映射** - 所有功能的前提
   - ✅ 已建立 `userIdentityService.js`
   - ✅ 已建立資料庫映射表（`user_identity_mapping`）
   - ✅ 已更新所有服務使用統一映射

2. ✅ **遺言情緒數據 → 週報** - Sprint 2 → Sprint 3
   - ✅ 已建立 `getEmotionAnalysisByDateRange()`（在 `legacyEmotionQueryService.js`）
   - ✅ 已在週報服務中整合遺言情緒數據

### Phase 2: 功能增強（中優先級）🟡 ✅ **已完成**
3. ✅ **法律條文 → 調解建議** - Sprint 1 → Sprint 3
   - ✅ 已在調解服務中整合法律查詢
   - ✅ 已更新調解 Flex Message

4. ✅ **臨床條件 → 週報上下文** - Sprint 1 → Sprint 3
   - ✅ 已在週報服務中整合臨床條件查詢
   - ✅ 已更新建議生成邏輯

### Phase 3: 優化與測試（低優先級）🟢 ⏳ **待進行**
5. ⏳ 建立整合 API 端點（可選，目前整合在服務層）
6. ⏳ 完善錯誤處理與重試機制（部分實作）
7. ⏳ 建立整合測試
8. ⏳ 效能優化與快取機制

---

## 9. 測試計劃

### 9.1 整合測試案例

```javascript
// tests/integration/sprints-1-2-3-bridge.test.js

describe('Sprints 1-2-3 Integration', () => {
  describe('Legacy Recording → Weekly Report', () => {
    it('should include legacy emotion data in weekly report', async () => {
      // 1. 上傳遺言錄製
      // 2. 等待轉錄與情緒分析完成
      // 3. 生成週報
      // 4. 驗證週報包含遺言情緒數據
    });
  });
  
  describe('Legal RAG → Mediation', () => {
    it('should include legal references in mediation result', async () => {
      // 1. 發送包含法律關鍵字的調解請求
      // 2. 驗證調解結果包含法律條文引用
    });
  });
  
  describe('Clinical Conditions → Weekly Report', () => {
    it('should include clinical conditions in weekly report', async () => {
      // 1. 設定病患臨床條件
      // 2. 生成週報
      // 3. 驗證週報包含臨床條件資訊
    });
  });
  
  describe('User Identity Mapping', () => {
    it('should map LINE User ID to FHIR Patient ID', async () => {
      // 1. 建立身份映射
      // 2. 查詢映射
      // 3. 驗證映射正確性
    });
  });
});
```

---

## 10. 潛在風險與注意事項

### 10.1 資料一致性
- **風險**: 不同 Sprint 的資料可能不同步
- **緩解**: 建立統一的資料查詢服務，使用快取機制

### 10.2 效能影響
- **風險**: 整合查詢可能增加回應時間
- **緩解**: 使用非同步查詢、快取機制、批次處理

### 10.3 錯誤處理
- **風險**: 一個服務失敗可能影響整個流程
- **緩解**: 實作優雅的降級機制，部分資料缺失時仍能運作

### 10.4 隱私與安全
- **風險**: 跨 Sprint 資料存取需確保權限控制
- **緩解**: 使用 `accessControlService.js` 統一權限檢查

---

## 11. 文件與維護

### 11.1 程式碼註解
- 所有整合點應清楚標註來源 Sprint
- 使用 JSDoc 說明整合邏輯

### 11.2 API 文件
- 更新 API 文件說明整合端點
- 提供整合使用範例

### 11.3 架構文件
- 更新系統架構圖包含整合點
- 說明資料流與依賴關係

---

## 12. 結論

要成功橋接 Sprints 1, 2, 3，需要：

1. ✅ **統一用戶身份映射** - 最關鍵的基礎設施 ✅ **已完成**
2. ✅ **遺言情緒數據整合到週報** - 增強週報的完整性 ✅ **已完成**
3. ✅ **法律條文整合到調解** - 提供法律依據 ✅ **已完成**
4. ✅ **臨床條件整合到週報** - 提供上下文資訊 ✅ **已完成**
5. ⏳ **完整的錯誤處理與測試** - 確保系統穩定性 ⏳ **部分完成，待測試**

**實際工作量**: 已完成 Phase 1 和 Phase 2 的所有核心功能

**實作完成日期**: 2024-12-19

**實作摘要**:
- ✅ 建立用戶身份映射服務與資料庫表
- ✅ 建立遺言情緒數據查詢服務
- ✅ 整合遺言情緒數據到週報系統
- ✅ 整合法律條文查詢到調解服務
- ✅ 整合臨床條件到週報系統
- ✅ 更新所有相關 Flex Messages
- ✅ 更新資料庫結構支援整合

**待完成項目**:
- ⏳ 整合測試（建議建立 `tests/integration/sprints-1-2-3-bridge.test.js`）
- ⏳ 效能測試與優化
- ⏳ 錯誤處理完善（重試機制等）
- ⏳ 可選：建立整合 API 端點（目前整合在服務層已足夠）

**建議下一步**: 進行整合測試，驗證所有整合點運作正常

---

**文件維護者**: AI Agent  
**最後更新**: 2024-12-19  
**實作狀態**: ✅ Phase 1 & Phase 2 已完成  
**相關文件**: 
- `tasks/SPRINT3_TASKS_BRIDGE.md` - Sprint 3 內部整合
- `.cursor/sprints.md` - Sprint 規劃總覽
- `tasks/sprint1-task1-rag-vector-database.md` - Sprint 1 Task 1.1
- `tasks/sprint2-task2-transcription-emotion-analysis.md` - Sprint 2 Task 2.2
- `tasks/sprint3-task1-neutral-mediation.md` - Sprint 3 Task 3.1
- `tasks/sprint3-task2-mood-pain-weekly-reports.md` - Sprint 3 Task 3.2

