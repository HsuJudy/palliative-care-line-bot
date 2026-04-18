# Sprint 3, Task 3.2: 心情與疼痛週報自動生成

## 1. Task Overview

---

### Task Title

**Title:** 實作病患心情與疼痛週報自動生成與推送功能

### Goal Statement

**Goal:** 建立自動化系統，每週從 FHIR 伺服器收集病患的心情與疼痛評估資料，生成易讀的週報並透過 LINE Bot 推送給家屬，幫助家屬了解病患近況，降低資訊不對稱造成的焦慮與衝突。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 無傳統資料庫（使用 FHIR 伺服器作為單一資料來源），可選 Redis 用於快取與排程
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth, SMART on FHIR
- **Key Architectural Patterns:** RESTful API, FHIR R4 標準, TW Core IG, 排程任務 (Cron/BullMQ)

### Current State

- 現有 Express.js 伺服器架構 (`server.js`)
- LINE Webhook 路由已建立 (`src/routes/webhook.js`)
- FHIR 服務基礎架構存在 (`src/services/fhirService.js`)
- Flex Message 工具已建立 (`src/utils/flexMessages.js`)
- 尚未建立 Observation 資料查詢功能
- 尚未建立週報生成與排程推送功能
- 尚未建立家屬關係映射（RelatedPerson/CareTeam）

---

## 3. Context & Problem Definition

### Problem Statement

在安寧照護過程中，家屬往往因為無法即時了解病患的心情與疼痛狀況而感到焦慮。醫療團隊定期記錄的 Observation 資料（如疼痛評估、心情量表）存在於 FHIR 伺服器中，但家屬無法直接存取。資訊不對稱可能導致：
1. 家屬對病患狀況的誤解
2. 家屬與醫療團隊之間的溝通障礙
3. 家庭成員之間的意見分歧與衝突

透過自動化週報，家屬可以定期收到病患的心情與疼痛趨勢，提升透明度，降低焦慮，並促進家庭成員之間的溝通。

### Success Criteria

- [ ] 系統可從 FHIR 伺服器查詢過去 7 天的 Observation 資料（疼痛、心情）
- [ ] 系統可識別病患的 RelatedPerson（家屬）並取得其 LINE User ID
- [ ] 系統可生成包含圖表與趨勢分析的週報 Flex Message
- [ ] 系統可每週自動推送週報給所有家屬（使用 Cron Job 或 Queue System）
- [ ] 週報回應時間 < 3 秒（P95）
- [ ] 支援手動觸發週報查詢（測試與即時需求）
- [ ] 符合 PDPA 隱私規範（僅推送給已授權的家屬）

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（MVP 階段）
- **Breaking Changes:** 可接受（新功能，不影響現有系統）
- **Data Handling:** 僅讀取 FHIR 伺服器資料，不儲存永久副本（符合 PDPA）
- **User Base:** 病患家屬（透過 LINE Bot 接收週報）
- **Priority:** 穩定性優先（週報準確性與準時性很重要）

---

## 5. Technical Requirements

### Functional Requirements

- 系統可從 FHIR 伺服器查詢 Observation 資源，篩選條件：
  - `category` = "vital-signs" 或 "survey"（疼痛評估）
  - `code` 使用 LOINC 編碼（如 72514-3 Pain severity, 76513-1 Mood）
  - `subject` = 目標病患 ID
  - `effectiveDateTime` 在過去 7 天內
- 系統可查詢 RelatedPerson 資源，取得家屬資訊與 LINE User ID 映射
- 系統可查詢 CareTeam 資源，識別家屬成員
- 系統可計算疼痛與心情的趨勢（平均值、最高值、最低值、變化趨勢）
- 系統可生成包含以下內容的週報：
  - 疼痛評估趨勢圖（0-10 分數）
  - 心情評估摘要（文字描述）
  - 與上週比較的變化
  - 建議行動（如疼痛增加時建議聯繫醫療團隊）
- 系統可每週日晚上 8:00 自動推送週報給所有家屬
- 家屬可透過 LINE Bot 手動查詢本週週報（指令：查詢週報、本週狀況）
- 系統可處理資料不足的情況（如過去 7 天無 Observation 資料）

### Non-Functional Requirements

- **Performance:** 週報生成時間 < 3 秒（P95），支援 100+ 病患同時生成週報
- **Security:** 僅推送給已授權的家屬，符合 PDPA 隱私規範
- **Usability:** 週報需清楚易懂，使用繁體中文，溫暖色調（符合 `.cursorrules`）
- **Reliability:** 排程任務需可靠執行，避免遺漏推送（使用 Queue System 確保重試機制）
- **Responsive Design:** 僅支援 LINE 平台（手機優先）

### Technical Constraints

- 必須使用現有的 Express.js 架構
- 必須整合現有的 FHIR 服務 (`src/services/fhirService.js`)
- 必須使用 FHIR R4 標準與 TW Core IG
- 必須使用 LINE Messaging API 推送訊息
- 排程系統需支援時區設定（台灣時區 UTC+8）
- 必須符合 `.cursorrules` 中的規範（PDPA 合規，繁體中文）

---

## 6. Data & Database Changes

### Database Schema Changes

- 無傳統資料庫變更（使用 FHIR 伺服器作為單一資料來源）
- 可選：建立 Redis 快取表（用於快取週報生成結果，避免重複查詢）
  - Key: `weekly_report:${patientId}:${weekStartDate}`
  - Value: JSON 格式的週報資料
  - TTL: 7 天

### Data Model Updates

```javascript
// src/models/weeklyReport.js
export interface WeeklyReport {
  patientId: string;
  patientName: string;
  weekStartDate: string; // ISO 8601 format
  weekEndDate: string;
  painObservations: PainObservation[];
  moodObservations: MoodObservation[];
  summary: {
    avgPain: number;
    maxPain: number;
    minPain: number;
    painTrend: 'increasing' | 'decreasing' | 'stable';
    moodSummary: string;
    recommendations: string[];
  };
  generatedAt: Date;
}

export interface PainObservation {
  id: string;
  effectiveDateTime: string;
  value: number; // 0-10 scale
  note?: string;
}

export interface MoodObservation {
  id: string;
  effectiveDateTime: string;
  valueCodeableConcept: {
    code: string;
    display: string;
  };
  note?: string;
}

// 家屬映射資料（從 RelatedPerson/CareTeam 取得）
export interface FamilyMember {
  relatedPersonId: string;
  lineUserId: string;
  relationship: string; // 'spouse', 'child', 'parent', etc.
  name: string;
}
```

### Data Migration Plan

- 無資料遷移需求（僅讀取 FHIR 伺服器資料）

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 週報服務：`src/services/weeklyReportService.js` - 處理週報生成邏輯
- Observation 查詢：擴展現有 `src/services/fhirService.js` 或建立 `src/services/observationService.js`
- RelatedPerson/CareTeam 查詢：擴展 `src/services/fhirService.js`
- 排程任務：`src/services/schedulerService.js` - 處理週報自動推送
- 週報路由：`src/routes/weeklyReport.js` - 新增週報查詢 API
- LINE Webhook 整合：`src/routes/webhook.js` - 整合手動查詢週報功能

### Server Actions

- `GET /api/weekly-report/:patientId` - 手動查詢週報
  - 輸入：`patientId` (路徑參數), `weekStartDate` (可選查詢參數)
  - 輸出：`{ report: WeeklyReport, flexMessage: Object }`
  - 權限：需驗證用戶為家屬或醫療團隊成員
- `POST /api/weekly-report/generate` - 觸發週報生成（管理員/排程用）
  - 輸入：`{ patientId: string, weekStartDate?: string }`
  - 輸出：`{ status: 'success', reportId: string }`
- `POST /api/weekly-report/send` - 推送週報給家屬
  - 輸入：`{ patientId: string, reportId: string }`
  - 輸出：`{ status: 'success', sentTo: string[] }`

### Database Queries

- FHIR 查詢模式：
  - `GET /Observation?subject=Patient/{patientId}&category=vital-signs&date=ge{weekStartDate}&date=le{weekEndDate}`
  - `GET /Observation?subject=Patient/{patientId}&code=72514-3&date=ge{weekStartDate}` (疼痛評估)
  - `GET /Observation?subject=Patient/{patientId}&code=76513-1&date=ge{weekStartDate}` (心情評估)
  - `GET /RelatedPerson?patient={patientId}`
  - `GET /CareTeam?subject=Patient/{patientId}`

---

## 8. Frontend Changes

### New Components

- 無（LINE Bot 使用 Flex Messages，無傳統前端元件）

### Page Updates

- 無（LINE Bot 介面）

### State Management

- LINE Bot 使用會話狀態管理（可選 Redis 或記憶體）
- 週報快取（Redis，避免重複生成）

---

## 9. Implementation Plan

**Phase 1: FHIR Observation 查詢功能 (Day 1-2)**
- [ ] 擴展 `src/services/fhirService.js` 或建立 `src/services/observationService.js`
- [ ] 實作 `getObservations(fhirClient, patientId, category, dateRange)` 函數
- [ ] 實作 `getPainObservations(fhirClient, patientId, dateRange)` 函數
- [ ] 實作 `getMoodObservations(fhirClient, patientId, dateRange)` 函數
- [ ] 實作 `getRelatedPersons(fhirClient, patientId)` 函數
- [ ] 實作 `getCareTeam(fhirClient, patientId)` 函數
- [ ] 單元測試（Mock FHIR 回應）

**Phase 2: 週報生成邏輯 (Day 3-4)**
- [ ] 建立 `src/services/weeklyReportService.js`
- [ ] 實作 `generateWeeklyReport(fhirClient, patientId, weekStartDate)` 函數
- [ ] 實作疼痛趨勢計算（平均值、最高值、最低值、變化趨勢）
- [ ] 實作心情摘要生成（從 Observation 文字描述或編碼值）
- [ ] 實作建議行動生成邏輯（如疼痛增加時建議聯繫醫療團隊）
- [ ] 處理資料不足的情況（優雅降級）
- [ ] 單元測試

**Phase 3: Flex Message 週報模板 (Day 5)**
- [ ] 更新 `src/utils/flexMessages.js`
- [ ] 實作 `createWeeklyReportMessage(report)` 函數
- [ ] 設計週報 Flex Message 佈局：
  - Header: 週報標題與日期範圍
  - Body: 疼痛趨勢圖（使用文字圖表或 Flex Message 圖表元件）、心情摘要、與上週比較
  - Footer: 建議行動按鈕（聯繫醫療團隊、查看詳細資料）
- [ ] 測試 Flex Message 在不同裝置上的顯示

**Phase 4: API 路由與 LINE Bot 整合 (Day 6-7)**
- [ ] 建立 `src/routes/weeklyReport.js`
- [ ] 實作 `GET /api/weekly-report/:patientId` 端點
- [ ] 實作權限驗證（確認用戶為家屬或醫療團隊成員）
- [ ] 更新 `src/routes/webhook.js`
- [ ] 實作週報查詢意圖識別（關鍵字：週報、本週狀況、疼痛、心情）
- [ ] 整合週報生成與 Flex Message 推送
- [ ] 測試完整流程

**Phase 5: 排程系統建立 (Day 8-9)**
- [ ] 選擇排程系統（建議：node-cron 或 Bull/BullMQ）
- [ ] 建立 `src/services/schedulerService.js`
- [ ] 實作每週日晚上 8:00 自動觸發週報生成
- [ ] 實作批量處理（查詢所有活躍病患，生成週報）
- [ ] 實作家屬推送邏輯（從 RelatedPerson/CareTeam 取得 LINE User ID）
- [ ] 實作錯誤處理與重試機制
- [ ] 實作日誌記錄

**Phase 6: 測試與優化 (Day 10)**
- [ ] 單元測試（週報生成、趨勢計算）
- [ ] 整合測試（API 端點、LINE Bot 流程、排程任務）
- [ ] 效能測試（回應時間、並發處理）
- [ ] 準確性驗證（與醫療團隊確認週報內容）
- [ ] 文件更新（API 文件、README）

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能
- 每個 Phase 完成時進行 Code Review

---

## 11. File Structure & Organization

**新檔案:**
- `src/services/weeklyReportService.js` - 週報生成核心邏輯
- `src/services/observationService.js` - Observation 查詢服務（或擴展 `fhirService.js`）
- `src/services/schedulerService.js` - 排程任務服務
- `src/routes/weeklyReport.js` - 週報 API 路由
- `src/models/weeklyReport.js` - 資料模型定義
- `src/utils/weeklyReportHelpers.js` - 週報工具函數（趨勢計算、摘要生成）
- `tests/services/weeklyReportService.test.js` - 單元測試
- `tests/routes/weeklyReport.test.js` - API 測試
- `.docs/fhir-r4/observation-examples/` - FHIR Observation 範例（需新增）

**修改檔案:**
- `src/services/fhirService.js` - 新增 RelatedPerson/CareTeam 查詢函數
- `src/routes/webhook.js` - 整合週報查詢功能
- `src/utils/flexMessages.js` - 新增週報 Flex Message 模板
- `package.json` - 新增依賴套件（node-cron 或 bullmq）
- `server.js` - 初始化排程服務
- `.env.example` - 新增排程相關環境變數

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**
1. 先擴展 FHIR 服務，實作 Observation/RelatedPerson/CareTeam 查詢功能
2. 建立週報生成服務，實作趨勢計算與摘要生成（使用小樣本測試）
3. 建立 Flex Message 週報模板並測試顯示效果
4. 實作 API 路由並整合到 LINE Bot
5. 建立排程系統並測試自動推送
6. 優化效能與錯誤處理

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到阻塞問題立即提出（如 FHIR 伺服器回應格式不符預期）
- 技術決策需說明理由（如選擇 node-cron vs BullMQ）
- 週報內容需與醫療團隊確認後再實作

### Code Quality Standards

- 遵循現有程式碼風格（ES6+，async/await）
- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的 HTTP 狀態碼）
- 符合 `.cursorrules` 中的規範（FHIR R4，TW Core IG，PDPA 合規）
- 週報文字需使用繁體中文，溫暖色調（符合安寧照護情境）

---

## 13. Second-Order Impact Analysis

### Impact Assessment

- **效能影響**: 
  - FHIR 查詢可能成為瓶頸，需監控回應時間
  - 批量生成週報時需考慮 FHIR 伺服器負載
  - 建議實作快取機制（Redis）避免重複查詢
- **成本影響**: 
  - FHIR 伺服器 API 呼叫次數增加（需監控）
  - LINE Messaging API 推送訊息數量增加（需注意免費額度）
- **維護影響**: 
  - 排程任務需可靠執行，建議使用 Queue System 確保重試
  - 週報格式變更時需更新 Flex Message 模板
  - FHIR Observation 編碼變更時需更新查詢邏輯
- **用戶體驗**: 
  - 週報需準確且易懂，避免誤導家屬
  - 資料不足時需優雅降級（不要顯示空白或錯誤資訊）
  - 推送時間需考慮家屬作息（建議晚上 8:00）
- **隱私影響**: 
  - 僅推送給已授權的家屬，需嚴格驗證 RelatedPerson 關係
  - 週報內容需去識別化（如不顯示完整姓名，僅顯示關係）
  - 符合 PDPA 規範，不儲存永久副本

---

**🎯 參考文件**

- FHIR R4 Observation 資源：`.docs/fhir-r4/observation.html`
- FHIR R4 RelatedPerson 資源：`.docs/fhir-r4/relatedperson.html`
- FHIR R4 CareTeam 資源：`.docs/fhir-r4/careteam.html`
- LINE Messaging API：`.docs/line-api/messaging-api/`
- TW Core IG：`.docs/tw-core-ig/`
- LOINC 編碼參考：需查詢 LOINC 官方文件（疼痛評估：72514-3，心情評估：76513-1）

---

*此任務文件為 Sprint 3 的一部分，目標是提供家庭成員決策支援工具，降低衝突並促進溝通。*

