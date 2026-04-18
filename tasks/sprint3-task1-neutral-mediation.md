# Task 3.1: 中立第三方調解功能

## 1. Task Overview

### Task Title

**Title:** 中立第三方調解功能 - AI 驅動的家庭決策衝突調解系統

### Goal Statement

**Goal:** 建立 AI 驅動的中立第三方調解機制，當家庭成員在醫療決策上意見分歧時，系統能提供客觀的醫療預後數據與緩和醫療選擇對比，降低情緒衝突並促進理性決策，同時強調需諮詢醫療團隊的免責聲明。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 需儲存調解歷程記錄（可選資料庫）
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth, SMART on FHIR
- **Key Architectural Patterns:** RESTful API, NLP Processing, FHIR Integration

### Current State

- 現有 Express.js 伺服器架構 (`server.js`)
- LINE Webhook 路由已建立 (`src/routes/webhook.js`)
- FHIR 服務基礎架構存在 (`src/services/fhirService.js`)
- RAG 向量資料庫已建立（Sprint 1 Task 1.1）
- 臨床條件決策權力查詢已建立（Sprint 1 Task 1.2）
- 尚未建立意見分歧情境識別
- 尚未建立調解歷程記錄機制

---

## 3. Context & Problem Definition

### Problem Statement

在安寧照護過程中，家庭成員常因醫療決策意見分歧而產生衝突。情緒化的爭論往往阻礙理性決策，影響病患權益與家庭和諧。目前系統缺乏中立第三方的調解機制，無法在衝突發生時提供客觀的醫療數據與選項對比，協助家庭成員做出理性決策。

**用戶痛點**:
- 家庭成員意見分歧時缺乏客觀工具
- 情緒化爭論阻礙理性決策
- 缺乏醫療預後數據參考
- 不清楚緩和醫療選項差異

**為什麼現在需要解決**:
- EPIC-1 的 RAG 引擎已建立，可提供醫療預後數據
- 符合 EPIC-2 的核心價值（降低衝突、促進溝通）
- 提升家屬決策信心，降低焦慮

### Success Criteria

- [ ] 系統可識別「意見分歧」情境（關鍵字觸發，準確率 > 80%）
- [ ] 系統可提供醫療預後數據（整合 FHIR Observation）
- [ ] 系統可呈現緩和醫療選項對比表（Flex Message）
- [ ] 系統強調「建議諮詢醫療團隊」免責聲明
- [ ] 系統可記錄調解歷程（供社工參考）
- [ ] 調解功能使用率 > 30%
- [ ] 家庭衝突降低 40% (自評問卷)

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（MVP 階段）
- **Breaking Changes:** 無（新功能，不影響現有系統）
- **Data Handling:** 調解歷程需記錄（去識別化，符合 PDPA），醫療數據從 FHIR 伺服器讀取
- **User Base:** 主要照顧者、家屬（內部測試用戶）
- **Priority:** 準確性與中立性優先，需確保不取代專業社工

---

## 5. Technical Requirements

### Functional Requirements

- 系統可識別「意見分歧」情境
  - 關鍵字觸發：意見不同、爭執、衝突、分歧、無法決定等
  - NLP 情緒分析（可選，使用預訓練模型）
  - 用戶主動觸發（「需要調解」按鈕）
- 系統可查詢醫療預後數據
  - 整合 FHIR Observation 資源（疼痛、生命徵象等）
  - 整合 FHIR Condition 資源（診斷、臨床狀態）
  - 使用 RAG 引擎查詢相關醫療指引
- 系統可生成緩和醫療選項對比表
  - 選項：維持生命治療、緩和醫療、安寧照護等
  - 對比維度：疼痛控制、生活品質、預期時間、家屬負擔等
  - Flex Message 圖表化呈現
- 系統可強調免責聲明
  - 明確標示「建議諮詢醫療團隊」
  - 提供「聯繫社工」快速連結
- 系統可記錄調解歷程
  - 記錄觸發情境、提供的數據、用戶選擇
  - 供社工參考（去識別化）

### Non-Functional Requirements

- **Performance:** 調解回應時間 < 3 秒（P95），FHIR 查詢需優化
- **Security:** 調解歷程需去識別化，符合 PDPA
- **Usability:** 對比表需清楚易懂，使用繁體中文，避免過於技術性
- **Responsive Design:** 僅支援 LINE 平台（手機優先）
- **Reliability:** 系統可用性 > 99%，錯誤處理完善

### Technical Constraints

- 必須使用現有的 Express.js 架構
- 必須整合現有的 FHIR 服務與 RAG 引擎
- 必須使用 LINE Flex Messages
- 必須符合 `.cursorrules` 中的規範（FHIR R4，TW Core IG，PDPA 合規）
- 定位為「資訊中介」，不取代專業社工

---

## 6. Data & Database Changes

### Database Schema Changes

**調解歷程記錄表（可選，用於分析與社工參考）:**
```sql
CREATE TABLE mediation_logs (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL, -- 去識別化
  patient_id VARCHAR(255), -- 去識別化，FHIR Patient ID
  trigger_context TEXT, -- 觸發情境（關鍵字、情緒分析結果）
  fhir_observations JSON, -- 查詢的 FHIR Observation 資料（去識別化）
  options_presented JSON, -- 呈現的選項對比
  user_selection VARCHAR(100), -- 用戶選擇（可選）
  contacted_social_worker BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at)
);
```

### Data Model Updates

```javascript
// src/models/mediation.js
export interface MediationRequest {
  userId: string;
  patientId?: string; // FHIR Patient ID
  triggerContext: {
    keywords: string[];
    emotionScore?: number; // 0-1, 情緒分析分數
    userMessage: string;
  };
}

export interface MediationResult {
  mediationId: string;
  prognosisData: {
    observations: FHIRObservation[];
    conditions: FHIRCondition[];
    summary: string;
  };
  optionsComparison: {
    options: MedicalOption[];
    comparison: ComparisonMatrix;
  };
  disclaimer: string;
  socialWorkerContact: {
    available: boolean;
    contactUrl?: string;
  };
}

export interface MedicalOption {
  id: string;
  name: string;
  description: string;
  painControl: 'high' | 'medium' | 'low';
  qualityOfLife: 'high' | 'medium' | 'low';
  expectedDuration?: string;
  familyBurden: 'high' | 'medium' | 'low';
}

export interface ComparisonMatrix {
  dimensions: string[]; // ['疼痛控制', '生活品質', '預期時間', '家屬負擔']
  options: {
    [optionId: string]: {
      [dimension: string]: 'high' | 'medium' | 'low' | string;
    };
  };
}

export interface MediationLog {
  id: string;
  userId: string; // 去識別化
  patientId?: string; // 去識別化
  triggerContext: string;
  fhirObservations: any; // 去識別化
  optionsPresented: any;
  userSelection?: string;
  contactedSocialWorker: boolean;
  createdAt: Date;
}
```

### Data Migration Plan

- 無（新功能，無需遷移）
- 建立調解歷程記錄表（可選）

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- **調解服務**: `src/services/mediationService.js` - 處理調解邏輯
- **情境識別服務**: `src/services/conflictDetectionService.js` - 處理意見分歧情境識別
- **選項對比服務**: `src/services/optionsComparisonService.js` - 處理緩和醫療選項對比
- **調解路由**: `src/routes/mediation.js` - 新增調解 API
- **LINE Webhook 整合**: `src/routes/webhook.js` - 整合調解功能

### Server Actions

**POST /api/mediation/analyze**
- **描述**: 分析用戶訊息，識別意見分歧情境
- **輸入**: 
  ```json
  {
    "userId": "U1234567890abcdef",
    "message": "家人對治療方式意見不同，不知道該怎麼辦",
    "patientId": "patient_123456"
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "conflict_detected",
    "confidence": 0.85,
    "mediationResult": {
      "prognosisData": {...},
      "optionsComparison": {...},
      "disclaimer": "此資訊僅供參考，建議諮詢醫療團隊",
      "socialWorkerContact": {
        "available": true,
        "contactUrl": "liff://..."
      }
    }
  }
  ```

**POST /api/mediation/compare-options**
- **描述**: 生成緩和醫療選項對比表
- **輸入**: 
  ```json
  {
    "patientId": "patient_123456",
    "options": ["life_sustaining", "palliative_care", "hospice"]
  }
  ```
- **輸出**: 
  ```json
  {
    "comparison": {
      "dimensions": ["疼痛控制", "生活品質", "預期時間", "家屬負擔"],
      "options": {...}
    },
    "flexMessage": {...}
  }
  ```

**POST /api/mediation/log**
- **描述**: 記錄調解歷程（供社工參考）
- **輸入**: 
  ```json
  {
    "mediationId": "mediation_123456",
    "userSelection": "palliative_care",
    "contactedSocialWorker": false
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success",
    "logId": "log_123456"
  }
  ```

### Database Queries

- 查詢調解歷程：`SELECT * FROM mediation_logs WHERE user_id = ? ORDER BY created_at DESC`
- 記錄調解歷程：`INSERT INTO mediation_logs (...) VALUES (...)`
- FHIR 查詢：`GET /Observation?subject=Patient/{patientId}&category=vital-signs`

---

## 8. Frontend Changes

### New Components

- **無**（LINE Bot 使用 Flex Messages，無傳統前端元件）
- **Flex Message 模板**: 調解結果卡片
- **Flex Message 模板**: 緩和醫療選項對比表

### Page Updates

- **無**（LINE Bot 介面）

### State Management

- LINE Bot 會話狀態（記住調解情境）
- 可選：記錄調解歷程（去識別化，符合 PDPA）

---

## 9. Implementation Plan

### Phase 1: 情境識別服務開發 (Day 1-2)

- [ ] 建立 `src/services/conflictDetectionService.js`
- [ ] 實作關鍵字觸發邏輯
  - 定義意見分歧關鍵字庫
  - 實作關鍵字匹配邏輯
- [ ] 實作 NLP 情緒分析（可選）
  - 使用預訓練模型（如 `@xenova/transformers`）
  - 或整合第三方服務（如 Google Cloud NLP）
- [ ] 實作情境識別準確率測試
- [ ] 測試情境識別功能

### Phase 2: 醫療預後數據查詢 (Day 3-4)

- [ ] 擴展 `src/services/fhirService.js`
- [ ] 實作 FHIR Observation 查詢邏輯
  - 查詢疼痛評估、生命徵象等
- [ ] 實作 FHIR Condition 查詢邏輯
  - 查詢診斷、臨床狀態等
- [ ] 整合 RAG 引擎查詢醫療指引
- [ ] 實作數據摘要生成
- [ ] 測試 FHIR 查詢功能

### Phase 3: 選項對比服務開發 (Day 5-6)

- [ ] 建立 `src/services/optionsComparisonService.js`
- [ ] 定義緩和醫療選項資料結構
  - 維持生命治療、緩和醫療、安寧照護等
- [ ] 實作選項對比邏輯
  - 對比維度：疼痛控制、生活品質、預期時間、家屬負擔
- [ ] 實作對比表生成邏輯
- [ ] 建立 Flex Message 對比表模板
- [ ] 測試選項對比功能

### Phase 4: 調解服務整合 (Day 7)

- [ ] 建立 `src/services/mediationService.js`
- [ ] 整合情境識別、數據查詢、選項對比
- [ ] 實作免責聲明生成
- [ ] 實作「聯繫社工」連結生成
- [ ] 實作調解歷程記錄
- [ ] 測試完整調解流程

### Phase 5: API 與 LINE Bot 整合 (Day 8-9)

- [ ] 建立 `src/routes/mediation.js`
- [ ] 實作 `POST /api/mediation/analyze` 端點
- [ ] 實作 `POST /api/mediation/compare-options` 端點
- [ ] 實作 `POST /api/mediation/log` 端點
- [ ] 更新 `src/routes/webhook.js`
- [ ] 實作調解意圖識別
  - 關鍵字：意見不同、爭執、衝突、分歧、無法決定
  - 或使用「需要調解」按鈕
- [ ] 建立 Flex Message 模板
  - 更新 `src/utils/flexMessages.js`
  - 設計調解結果卡片
  - 設計選項對比表
- [ ] 整合調解結果到 Flex Message
- [ ] 測試完整流程

### Phase 6: 測試與優化 (Day 10-12)

- [ ] **單元測試**
  - `src/services/conflictDetectionService.test.js`
  - `src/services/optionsComparisonService.test.js`
  - `src/services/mediationService.test.js`
- [ ] **整合測試**
  - `tests/routes/mediation.test.js`
  - LINE Bot 端到端測試
- [ ] **準確性測試**
  - 情境識別準確率測試（目標 > 80%）
  - 選項對比準確性測試（與醫療團隊確認）
- [ ] **用戶測試**
  - 與家屬測試調解流程
  - 與醫療社工確認免責聲明與建議
- [ ] **優化**
  - 優化情境識別準確率
  - 優化對比表呈現
  - 優化免責聲明

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能

### Progress Indicators

- Phase 完成率：6/6 = 100%
- 測試覆蓋率：> 70%
- 情境識別準確率：> 80%
- 調解功能使用率：> 30%

---

## 11. File Structure & Organization

### 新檔案

```
src/
  services/
    mediationService.js              # 調解服務核心邏輯
    conflictDetectionService.js      # 情境識別服務
    optionsComparisonService.js      # 選項對比服務
  routes/
    mediation.js                     # 調解 API 路由
  models/
    mediation.js                     # 資料模型定義
  data/
    conflictKeywords.json            # 意見分歧關鍵字庫（可選）
    medicalOptions.json              # 緩和醫療選項定義
tests/
  services/
    mediationService.test.js
    conflictDetectionService.test.js
    optionsComparisonService.test.js
  routes/
    mediation.test.js                # API 測試
```

### 修改檔案

- `src/services/fhirService.js` - 擴展 FHIR Observation/Condition 查詢功能
- `src/routes/webhook.js` - 整合調解功能
- `src/utils/flexMessages.js` - 新增調解結果與選項對比 Flex Message 模板
- `package.json` - 新增依賴套件（如 NLP 模型）

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先實作情境識別服務**
   - 定義意見分歧關鍵字庫
   - 實作關鍵字匹配邏輯
   - 測試情境識別準確率

2. **實作醫療預後數據查詢**
   - 擴展 FHIR 服務，查詢 Observation/Condition
   - 整合 RAG 引擎查詢醫療指引
   - 實作數據摘要生成

3. **實作選項對比服務**
   - 定義緩和醫療選項資料結構
   - 實作對比邏輯
   - 建立 Flex Message 對比表模板

4. **整合調解服務**
   - 整合情境識別、數據查詢、選項對比
   - 實作免責聲明與「聯繫社工」連結
   - 實作調解歷程記錄

5. **整合到 LINE Bot 並測試**
   - 測試情境識別
   - 測試調解流程
   - 測試免責聲明

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到阻塞問題立即提出（FHIR 查詢問題、NLP 模型選擇）
- 技術決策需說明理由（為什麼選擇這個 NLP 方案）
- 重要變更需先確認（調解流程變更、免責聲明內容）

### Code Quality Standards

- 遵循現有程式碼風格（ES6+，async/await，ES Modules）
- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的 HTTP 狀態碼）
- 符合 `.cursorrules` 中的規範（FHIR R4，TW Core IG，PDPA 合規）
- 程式碼需通過 ESLint 檢查
- 單元測試覆蓋率 > 70%

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**效能影響:**
- FHIR 查詢可能成為瓶頸，需優化查詢邏輯
- NLP 情緒分析可能增加回應時間，需優化或使用非同步處理
- 選項對比表生成需確保快速

**成本影響:**
- NLP 服務成本（如使用第三方服務）
- FHIR 伺服器 API 呼叫次數增加
- 需評估本地模型替代方案（降低成本）

**維護影響:**
- 關鍵字庫需定期更新（根據用戶回饋）
- 選項對比資料需定期檢視（醫療指引變更）
- 需監控情境識別準確率

**用戶體驗影響:**
- 調解功能需適時觸發，避免過度干擾
- 對比表需清楚易懂，避免過於技術性
- 免責聲明需明確，避免誤導用戶

**安全性影響:**
- 調解歷程需去識別化，符合 PDPA
- FHIR 資料需加密傳輸

**整合影響:**
- 需與現有 FHIR 服務與 RAG 引擎整合
- 需與 LINE Bot 流程整合
- 需考慮與其他 Epic 的整合（如 EPIC-1 的法律諮詢）

---

**任務負責人**: [待指派]  
**預計完成時間**: Sprint 3 (Week 5-6)  
**Story Points**: 13  
**優先級**: P1 (Should Have)

**備註**: 此任務依賴 EPIC-1 的 RAG 引擎（已滿足），定位為「資訊中介」，不取代專業社工。

