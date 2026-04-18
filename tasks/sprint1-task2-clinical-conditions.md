# Task 1.2: 5 種臨床條件決策權力解釋功能

## 1. Task Overview

### Task Title

**Title:** 實作 5 種臨床條件決策權力查詢與解釋功能

### Goal Statement

**Goal:** 讓病患家屬能快速查詢特定臨床條件（末期、不可逆昏迷、永久植物人、極重度失智、其他經中央主管機關公告）下的決策權力範圍，透過 Flex Message 圖表化呈現，降低決策焦慮並提升決策效率。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 無需資料庫（使用靜態知識庫 JSON 檔案）
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth
- **Key Architectural Patterns:** RESTful API, Knowledge Base Pattern

### Current State

- Task 1.1 完成後將有 RAG 系統基礎（可選整合）
- 尚未建立臨床條件判斷邏輯
- 尚未建立 Flex Message 圖表模板
- 法律條文知識來自 `rag/laws`（病人自主權利法第 14 條）

---

## 3. Context & Problem Definition

### Problem Statement

病患家屬在面對不同臨床條件時，不清楚法律賦予的決策權力範圍，導致決策焦慮與家庭衝突。需要清楚、易懂的解釋系統，讓家屬能快速了解在不同臨床條件下，病患、家屬、醫療機構各自擁有的決策權力，降低決策壓力並促進家庭和諧溝通。

### Success Criteria

- [ ] 支援 5 種臨床條件的查詢（末期、不可逆昏迷、永久植物人、極重度失智、其他）
- [ ] 清楚說明每種條件下的決策權力範圍（病患、家屬、醫療機構）
- [ ] 提供 Flex Message 圖表化呈現（決策權力矩陣）
- [ ] 包含實際案例說明（去識別化）
- [ ] 支援「進一步諮詢社工」按鈕
- [ ] API 回應時間 < 1 秒（靜態查詢）
- [ ] 通過醫療法律顧問準確性驗證（> 95%）

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（MVP 階段）
- **Breaking Changes:** 無（新功能，不影響現有系統）
- **Data Handling:** 使用靜態知識庫（JSON 檔案），無需資料庫
- **User Base:** 病患家屬、醫療社工（內部測試用戶）
- **Priority:** 速度與準確性並重，用戶體驗優先

---

## 5. Technical Requirements

### Functional Requirements

- 用戶可透過關鍵字或選單選擇臨床條件
- 系統可根據條件返回決策權力說明
- 系統可生成 Flex Message 圖表（決策權力矩陣）
- 系統可提供案例說明（去識別化）
- 系統可提供「諮詢社工」快速連結
- 系統可整合 Task 1.1 的 RAG 系統提供相關法律條文（可選）

### Non-Functional Requirements

- **Performance:** 回應時間 < 1 秒（靜態查詢，無需外部 API）
- **Security:** 案例資料需去識別化，符合 PDPA
- **Usability:** 說明需清楚易懂，避免法律術語，使用繁體中文
- **Responsive Design:** 僅支援 LINE 平台（手機優先）
- **Reliability:** 系統可用性 > 99.9%（靜態查詢，幾乎無失敗可能）

### Technical Constraints

- 必須使用 LINE Flex Messages
- 必須符合台灣法律規範（病人自主權利法第 14 條）
- 需與 Task 1.1 的 RAG 系統整合（可選，提供相關條文連結）
- 必須符合 `.cursorrules` 中的規範（繁體中文，溫暖色調）

---

## 6. Data & Database Changes

### Database Schema Changes

- **無**（使用靜態 JSON 知識庫檔案）

### Data Model Updates

```javascript
// src/models/clinicalCondition.js
export interface ClinicalCondition {
  id: string;
  name: string;
  displayName: string; // 繁體中文顯示名稱
  description: string;
  legalBasis: string; // 法律依據（條文引用）
  decisionRights: {
    patient: {
      canDecide: boolean;
      description: string;
      limitations?: string[];
    };
    family: {
      canDecide: boolean;
      description: string;
      requirements?: string[]; // 例如：需指定醫療委任代理人
      limitations?: string[];
    };
    healthcareProvider: {
      responsibilities: string[];
      limitations: string[];
    };
  };
  examples: Array<{
    scenario: string;
    decision: string;
    outcome: string;
    note?: string; // 注意事項
  }>;
  relatedArticles?: Array<{
    lawName: string;
    articleNumber: string;
    link?: string; // 連結到 RAG 查詢結果
  }>;
}

export const CLINICAL_CONDITIONS: ClinicalCondition[] = [
  {
    id: 'terminal',
    name: 'terminal',
    displayName: '末期病人',
    description: '罹患嚴重傷病，經醫師診斷認為不可治癒，且有醫學上之證據，近期內病程進行至死亡已不可避免者。',
    legalBasis: '病人自主權利法第 14 條第 1 款',
    decisionRights: {
      patient: {
        canDecide: true,
        description: '可透過預立醫療決定表達意願',
        limitations: ['需完成預立醫療照護諮商', '需經公證或見證']
      },
      family: {
        canDecide: true,
        description: '可代理病患表達意願（需有醫療委任代理人）',
        requirements: ['需有醫療委任代理人指定'],
        limitations: ['必須符合病患的價值觀與偏好']
      },
      healthcareProvider: {
        responsibilities: ['確診末期病人', '提供緩和醫療照護'],
        limitations: ['必須尊重病患或代理人的決定']
      }
    },
    examples: [
      {
        scenario: '王先生被診斷為末期癌症',
        decision: '可選擇拒絕或接受維持生命治療',
        outcome: '醫療團隊需尊重其決定，提供緩和醫療',
        note: '需由二位專科醫師確診'
      }
    ]
  },
  // ... 其他 4 種條件
];
```

### Data Migration Plan

- **無**（新功能，無需遷移）
- 建立 JSON 知識庫檔案：`src/data/clinicalConditions.json`
- 與醫療法律顧問確認內容準確性

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- **知識庫服務**: `src/services/clinicalConditionService.js` - 處理臨床條件查詢與 Flex Message 生成
- **查詢路由**: `src/routes/clinical.js` - 新增臨床條件查詢 API
- **LINE Webhook 整合**: `src/routes/webhook.js` - 整合臨床條件查詢功能

### Server Actions

**GET /api/clinical/conditions**
- **描述**: 取得所有臨床條件列表
- **輸入**: 無
- **輸出**: 
  ```json
  {
    "conditions": [
      {
        "id": "terminal",
        "displayName": "末期病人",
        "description": "..."
      }
    ]
  }
  ```

**POST /api/clinical/query**
- **描述**: 查詢特定條件的決策權力
- **輸入**: 
  ```json
  {
    "conditionId": "terminal",
    "patientId": "optional-fhir-patient-id"
  }
  ```
- **輸出**: 
  ```json
  {
    "condition": {...},
    "flexMessage": {
      "type": "flex",
      "altText": "臨床條件決策權力說明",
      "contents": {...}
    }
  }
  ```
- **錯誤處理**: 400 (無效條件 ID), 500 (伺服器錯誤)

### Database Queries

- **無**（靜態查詢，直接從 JSON 檔案讀取）

---

## 8. Frontend Changes

### New Components

- **無**（LINE Bot 使用 Flex Messages，無傳統前端元件）
- **Flex Message 模板**: 臨床條件說明卡片
- **Flex Message 模板**: 決策權力矩陣圖表

### Page Updates

- **無**（LINE Bot 介面）

### State Management

- LINE Bot 會話狀態（記住用戶選擇的條件）
- 可選：記錄查詢歷史（去識別化，符合 PDPA）

---

## 9. Implementation Plan

### Phase 1: 知識庫建立 (Day 1)

- [ ] 建立 `src/models/clinicalCondition.js`
- [ ] 定義 5 種臨床條件的完整資料結構
- [ ] 建立 `src/data/clinicalConditions.json`（或直接寫在程式碼中）
- [ ] 與醫療法律顧問確認內容準確性
- [ ] 準備案例說明（去識別化）

### Phase 2: 服務層開發 (Day 2-3)

- [ ] 建立 `src/services/clinicalConditionService.js`
- [ ] 實作條件查詢邏輯（根據 conditionId 取得條件資料）
- [ ] 實作 Flex Message 生成邏輯
  - 決策權力矩陣圖表
  - 案例說明卡片
  - 「諮詢社工」按鈕
- [ ] 整合 Task 1.1 RAG 系統（可選，提供相關條文連結）

### Phase 3: API 開發 (Day 4)

- [ ] 建立 `src/routes/clinical.js`
- [ ] 實作 `GET /api/clinical/conditions` 端點
- [ ] 實作 `POST /api/clinical/query` 端點
- [ ] 加入錯誤處理與日誌
- [ ] 加入請求驗證

### Phase 4: LINE Bot 整合 (Day 5-6)

- [ ] 更新 `src/routes/webhook.js`
- [ ] 實作條件選擇意圖識別
  - 關鍵字：臨床條件、末期、昏迷、植物人、失智、決策權力
  - 或使用選單（Quick Reply / Flex Message Button）
- [ ] 建立 Flex Message 模板
  - 更新 `src/utils/flexMessages.js`
  - 設計決策權力矩陣圖表
- [ ] 整合查詢結果到 Flex Message
- [ ] 測試完整流程

### Phase 5: 測試與優化 (Day 7-8)

- [ ] **單元測試**
  - `src/services/clinicalConditionService.test.js`
- [ ] **整合測試**
  - `tests/routes/clinical.test.js`
  - LINE Bot 端到端測試
- [ ] **用戶測試**
  - 與醫療社工測試
  - 與家屬測試（可用性測試）
- [ ] **準確性驗證**
  - 與醫療法律顧問確認內容
- [ ] **優化**
  - 優化說明文字（更易懂）
  - 優化 Flex Message 設計

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能

### Progress Indicators

- Phase 完成率：5/5 = 100%
- 測試覆蓋率：> 70%
- 效能指標：回應時間 < 1 秒
- 準確性指標：> 95% (醫療法律顧問驗證)

---

## 11. File Structure & Organization

### 新檔案

```
src/
  services/
    clinicalConditionService.js    # 臨床條件服務
  routes/
    clinical.js                    # 臨床條件查詢 API 路由
  models/
    clinicalCondition.js           # 資料模型定義
  data/
    clinicalConditions.json        # 臨床條件知識庫（可選）
tests/
  services/
    clinicalConditionService.test.js  # 服務單元測試
  routes/
    clinical.test.js               # API 測試
```

### 修改檔案

- `src/routes/webhook.js` - 整合臨床條件查詢功能
- `src/utils/flexMessages.js` - 新增臨床條件 Flex Message 模板
- `package.json` - 如需要，新增依賴套件（目前應該不需要）

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先建立知識庫並確認內容準確性**
   - 不要直接開始寫程式碼
   - 先與醫療法律顧問確認 5 種條件的決策權力範圍
   - 確保內容符合台灣法律規範

2. **設計 Flex Message 模板**
   - 決策權力矩陣需要清楚呈現
   - 考慮手機螢幕大小限制
   - 測試不同裝置的顯示效果

3. **實作查詢服務**
   - 從靜態資料讀取（簡單快速）
   - 生成 Flex Message 內容
   - 整合可選的 RAG 系統連結

4. **整合到 LINE Bot**
   - 測試意圖識別
   - 測試 Flex Message 顯示
   - 測試「諮詢社工」按鈕功能

5. **驗證準確性與可用性**
   - 與醫療法律顧問確認
   - 與家屬進行可用性測試
   - 根據回饋優化

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到內容準確性問題立即提出（需與法律顧問確認）
- 技術決策需說明理由
- 重要變更需先確認

### Code Quality Standards

- 遵循現有程式碼風格（ES6+，async/await，ES Modules）
- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的 HTTP 狀態碼）
- 符合 `.cursorrules` 中的規範（繁體中文，PDPA 合規）
- 程式碼需通過 ESLint 檢查
- 單元測試覆蓋率 > 70%

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**效能影響:**
- 靜態查詢，幾乎無效能影響
- Flex Message 生成需確保快速

**成本影響:**
- 無額外成本（靜態資料，無外部 API）

**維護影響:**
- 法律條文更新時需更新知識庫
- 需定期與法律顧問確認內容準確性

**用戶體驗影響:**
- 清楚易懂的說明可降低決策焦慮
- 圖表化呈現提升理解度
- 「諮詢社工」按鈕提供進一步協助管道

**安全性影響:**
- 案例資料需去識別化
- 符合 PDPA 規範

**整合影響:**
- 需與現有 LINE Bot 流程整合
- 可選：與 Task 1.1 RAG 系統整合（提供相關條文）
- 未來可與 FHIR Patient 資源整合（自動判斷臨床條件）

---

**任務負責人**: [待指派]  
**預計完成時間**: Sprint 1 (Week 1-2, Day 5-8)  
**Story Points**: 8  
**優先級**: P0 (Must Have)

