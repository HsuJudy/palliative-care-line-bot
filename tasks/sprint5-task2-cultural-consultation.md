# 1. Task Overview

---

### Task Title

**Title:** 原住民與新住民文化諮詢整合

### Goal Statement

**Goal:** 整合原住民與新住民文化諮詢資源，提供文化敏感的安寧照護建議與轉介服務，讓不同文化背景的用戶能獲得符合其文化需求的照護支援，提升服務包容性與文化適切性。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 需建立資料庫儲存文化檔案與諮詢資源（建議 SQLite 或 PostgreSQL）
- **UI & Styling:** LINE Messaging API (Flex Messages), LIFF (LINE Front-end Framework)
- **Authentication:** LINE LIFF SDK, SMART on FHIR OAuth 2.0 + PKCE
- **Key Architectural Patterns:** RESTful API, Webhook-based messaging, Resource-based architecture

### Current State

- 現有 LINE Bot 架構已建立（`server.js`, `src/routes/webhook.js`）
- 現有 LINE Service 層（`src/services/lineService.js`）
- 現有 Flex Message 生成工具（`src/utils/flexMessages.js`）
- 文化諮詢資源文件已建立（`.docs/cultural-consultation/README.md`）
- 尚未建立文化檔案系統
- 尚未建立文化諮詢轉介機制
- 尚未整合文化敏感度檢查

---

## 3. Context & Problem Definition

### Problem Statement

台灣安寧照護服務需要服務多元文化背景的用戶，包括原住民（16 個官方認定的原住民族）與新住民（主要來自東南亞國家）。不同文化背景的用戶在臨終照護、喪葬儀式、家族決策等方面可能有獨特需求，但目前缺乏系統化的文化諮詢支援機制。

**用戶痛點：**
- 原住民用戶可能不熟悉漢人文化下的醫療決策模式
- 新住民用戶可能有語言障礙，無法充分理解醫療資訊
- 不同文化背景下的臨終儀式與喪葬習俗需求未被滿足
- 缺乏文化敏感的照護建議與專業轉介服務

**為什麼現在需要解決：**
- Sprint 5 專注於多語系與文化支援，提升服務包容性
- 符合台灣多元文化社會需求
- 提升服務文化適切性，降低文化衝突

### Success Criteria

- [ ] 用戶可選擇文化背景（原住民/新住民/漢人）
- [ ] 系統可根據文化背景提供客製化照護建議
- [ ] 建立文化諮詢資源資料庫（至少 10 個資源）
- [ ] 提供文化諮詢師轉介功能
- [ ] 支援多語系介面（原住民語言、新住民母語）
- [ ] 文化敏感度檢查機制運作正常
- [ ] 用戶滿意度 > 80%（針對文化諮詢功能）

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（Sprint 5）
- **Breaking Changes:** 無（新增功能，不影響現有功能）
- **Data Handling:** 文化檔案資料需加密儲存，符合 PDPA 隱私規範
- **User Base:** 原住民用戶（16 個原住民族）、新住民用戶（越南、印尼、泰國等）、一般用戶
- **Priority:** 文化適切性與包容性優先，需與文化諮詢師合作驗證

---

## 5. Technical Requirements

### Functional Requirements

**原住民文化諮詢功能：**
- 用戶可選擇原住民族群（16 個官方認定的原住民族）
- 系統可提供該族群的臨終儀式與喪葬習俗資訊
- 系統可提供文化敏感的照護建議
- 系統可轉介專業原住民文化諮詢師
- 系統可提供原住民語言支援資源連結

**新住民文化諮詢功能：**
- 用戶可選擇新住民國籍（越南、印尼、泰國、菲律賓等）
- 系統可提供該國籍的臨終儀式與喪葬習俗資訊
- 系統可提供多語系介面（越南語、印尼語、泰語等）
- 系統可轉介專業新住民文化諮詢師
- 系統可提供法律權益資訊（新住民在台灣的醫療決策權）

**文化檔案管理：**
- 用戶可建立或更新文化檔案（可選）
- 系統可根據文化檔案提供客製化建議
- 文化檔案資料需加密儲存

**文化敏感度檢查：**
- 系統可在提供照護建議時檢查文化適切性
- 系統可標記可能的文化衝突點
- 系統可建議文化諮詢師介入時機

### Non-Functional Requirements

- **Performance:** 
  - 文化資源查詢回應時間 < 2 秒
  - 文化檔案建立/更新 < 3 秒
- **Security:** 
  - 文化檔案資料加密儲存（AES-256）
  - 符合 PDPA 隱私規範
  - 文化諮詢師資訊需去識別化（除非用戶同意）
- **Usability:** 
  - 介面使用繁體中文（支援多語系擴充）
  - 文化資訊需清楚易懂，避免刻板印象
  - 提供溫暖、同理的對話設計
- **Responsive Design:** 
  - LINE 平台優先（手機）
  - LIFF 頁面支援文化檔案建立/編輯
- **Theme Support:** 
  - 符合安寧照護溫暖色調
  - 使用文化適切的 emoji（🕊️, 🕯️, 🤍, ❤️）

### Technical Constraints

- 必須整合現有 LINE Bot 架構
- 必須符合 `.cursorrules` 中的技術規範（FHIR R4, 繁體中文）
- 文化資源需定期更新，確保準確性
- 需與文化諮詢師合作驗證內容

---

## 6. Data & Database Changes

### Database Schema Changes

**文化檔案表（cultural_profiles）：**
```sql
CREATE TABLE cultural_profiles (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL, -- LINE User ID
  cultural_background ENUM('indigenous', 'new-immigrant', 'han-chinese') NOT NULL,
  ethnicity VARCHAR(100), -- 原住民族群或新住民國籍
  languages JSON, -- 使用的語言列表
  religious_belief VARCHAR(100), -- 宗教信仰
  cultural_preferences JSON, -- 文化偏好（儀式、決策模式等）
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id)
);
```

**文化資源表（cultural_resources）：**
```sql
CREATE TABLE cultural_resources (
  id VARCHAR(255) PRIMARY KEY,
  resource_type ENUM('consultant', 'organization', 'document', 'link') NOT NULL,
  target_culture VARCHAR(100), -- 目標文化（原住民族群或新住民國籍）
  title VARCHAR(255) NOT NULL,
  description TEXT,
  contact_info JSON, -- 聯絡資訊（需去識別化）
  resource_url VARCHAR(500),
  language VARCHAR(50), -- 支援的語言
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_target_culture (target_culture)
);
```

**文化諮詢記錄表（cultural_consultation_logs）：**
```sql
CREATE TABLE cultural_consultation_logs (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  resource_id VARCHAR(255),
  consultation_type ENUM('info', 'referral', 'custom') NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_resource_id (resource_id)
);
```

### Data Model Updates

```javascript
// src/models/culturalProfile.js
export interface CulturalProfile {
  id: string;
  userId: string; // LINE User ID
  culturalBackground: 'indigenous' | 'new-immigrant' | 'han-chinese';
  ethnicity?: string; // 原住民族群或新住民國籍
  languages: string[]; // 使用的語言列表
  religiousBelief?: string; // 宗教信仰
  culturalPreferences: {
    rituals?: string[]; // 傳統儀式偏好
    decisionMaking?: string; // 決策模式
    familyStructure?: string; // 家族結構
  };
  createdAt: Date;
  updatedAt: Date;
}

// src/models/culturalResource.js
export interface CulturalResource {
  id: string;
  resourceType: 'consultant' | 'organization' | 'document' | 'link';
  targetCulture: string; // 目標文化
  title: string;
  description: string;
  contactInfo?: {
    name?: string; // 可選，需用戶同意
    phone?: string;
    email?: string;
    address?: string;
  };
  resourceUrl?: string;
  language: string; // 支援的語言
  createdAt: Date;
  updatedAt: Date;
}
```

### Data Migration Plan

1. 建立資料庫表格（cultural_profiles, cultural_resources, cultural_consultation_logs）
2. 匯入初始文化資源資料（從 `.docs/cultural-consultation/README.md` 整理）
3. 建立文化檔案範本資料
4. 驗證資料完整性與索引效能

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 文化服務層：`src/services/culturalService.js`（新建）
- 文化檔案路由：`src/routes/cultural.js`（新建）
- LINE Webhook 整合：`src/routes/webhook.js`（擴充）

### Server Actions

- `GET /api/cultural/resources` - 取得文化資源列表
  - 輸入：`{ targetCulture?: string, resourceType?: string }`
  - 輸出：`{ resources: CulturalResource[] }`

- `GET /api/cultural/resources/:id` - 取得特定文化資源
  - 輸入：資源 ID
  - 輸出：`{ resource: CulturalResource }`

- `POST /api/cultural/profile` - 建立或更新文化檔案
  - 輸入：`CulturalProfile` (不含 id, createdAt)
  - 輸出：`{ profile: CulturalProfile }`

- `GET /api/cultural/profile` - 取得用戶文化檔案
  - 輸入：`{ userId: string }`
  - 輸出：`{ profile: CulturalProfile | null }`

- `POST /api/cultural/referral` - 轉介文化諮詢服務
  - 輸入：`{ userId: string, resourceId: string, notes?: string }`
  - 輸出：`{ status: 'success', referralId: string }`

- `GET /api/cultural/suggestions` - 取得文化敏感的照護建議
  - 輸入：`{ userId: string, context: string }` // context: 'palliative-care', 'end-of-life', 'bereavement'
  - 輸出：`{ suggestions: string[], culturalNotes: string[] }`

### Database Queries

- 使用 ORM 或直接 SQL 查詢
- 文化資源查詢需支援篩選（文化背景、資源類型）
- 文化檔案查詢需支援用戶 ID 索引

---

## 8. Frontend Changes

### New Components

- `liff/cultural-profile.html` - 文化檔案建立/編輯 LIFF 頁面
  - 文化背景選擇（原住民/新住民/漢人）
  - 族裔/國籍選擇
  - 語言選擇
  - 宗教信仰選擇
  - 文化偏好設定

- `liff/js/cultural-profile.js` - 文化檔案邏輯
  - 表單驗證
  - 資料上傳
  - 錯誤處理

- `src/utils/culturalFlexMessages.js` - 文化相關 Flex Message 模板
  - 文化資源列表
  - 文化諮詢師資訊
  - 文化敏感建議

### Page Updates

- `src/routes/webhook.js` - 新增文化諮詢功能處理
- `src/utils/flexMessages.js` - 新增文化相關 Flex Message

### State Management

- 使用 LocalStorage 暫存文化檔案草稿
- 使用 LIFF SDK 取得用戶資訊
- 文化資源快取（減少 API 呼叫）

---

## 9. Implementation Plan

### Phase 1: 資料庫與資料模型建立 (Day 1-2)

- [ ] 建立資料庫表格（cultural_profiles, cultural_resources, cultural_consultation_logs）
- [ ] 建立資料模型（`src/models/culturalProfile.js`, `src/models/culturalResource.js`）
- [ ] 匯入初始文化資源資料（至少 10 個資源）
- [ ] 建立資料庫索引與驗證

### Phase 2: 文化服務層開發 (Day 3-4)

- [ ] 建立 `src/services/culturalService.js`
- [ ] 實作文化資源查詢功能
- [ ] 實作文化檔案 CRUD 功能
- [ ] 實作文化敏感度檢查邏輯
- [ ] 實作文化諮詢建議生成

### Phase 3: API 路由開發 (Day 5)

- [ ] 建立 `src/routes/cultural.js`
- [ ] 實作所有 API 端點
- [ ] 實作錯誤處理與驗證
- [ ] 整合至 `server.js`

### Phase 4: LINE Bot 整合 (Day 6-7)

- [ ] 更新 `src/routes/webhook.js`
- [ ] 實作文化背景選擇流程
- [ ] 建立文化資源查詢 Flex Message
- [ ] 建立文化諮詢轉介流程
- [ ] 實作文化敏感建議功能

### Phase 5: LIFF 文化檔案介面 (Day 8)

- [ ] 建立 `liff/cultural-profile.html`
- [ ] 建立 `liff/js/cultural-profile.js`
- [ ] 實作表單驗證與提交
- [ ] 實作響應式設計
- [ ] 整合至 LINE Bot

### Phase 6: 多語系支援（基礎版）(Day 9)

- [ ] 建立多語系資源檔案（至少支援繁體中文、越南語、印尼語）
- [ ] 實作語言切換功能（基礎版）
- [ ] 測試多語系介面

### Phase 7: 測試與優化 (Day 10)

- [ ] 單元測試（文化服務層、API 路由）
- [ ] 整合測試（LINE Bot 流程）
- [ ] 文化適切性驗證（與文化諮詢師合作）
- [ ] 效能測試（查詢速度、並發處理）
- [ ] 用戶測試（與原住民、新住民用戶）
- [ ] 文件更新

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 每個 Phase 完成後更新此文件中的 checkbox
- 在 `sprints.md` 中更新 Sprint 5 進度
- 記錄遇到的問題與解決方案

### Progress Log

- [ ] Phase 1: 資料庫與資料模型建立
- [ ] Phase 2: 文化服務層開發
- [ ] Phase 3: API 路由開發
- [ ] Phase 4: LINE Bot 整合
- [ ] Phase 5: LIFF 文化檔案介面
- [ ] Phase 6: 多語系支援（基礎版）
- [ ] Phase 7: 測試與優化

---

## 11. File Structure & Organization

### New Files to Create

```
src/
  ├── services/
  │   └── culturalService.js          # 文化服務層
  ├── routes/
  │   └── cultural.js                  # 文化諮詢 API 路由
  ├── models/
  │   ├── culturalProfile.js          # 文化檔案資料模型
  │   └── culturalResource.js        # 文化資源資料模型
  └── utils/
      └── culturalFlexMessages.js     # 文化相關 Flex Message

liff/
  ├── cultural-profile.html            # 文化檔案 LIFF 頁面
  └── js/
      └── cultural-profile.js          # 文化檔案邏輯

.docs/
  └── cultural-consultation/
      ├── README.md                    # 文化諮詢資源文件（已存在）
      └── resources.json               # 文化資源資料（新建）
```

### Files to Modify

- `server.js` - 新增 `/api/cultural` 路由
- `src/routes/webhook.js` - 新增文化諮詢功能處理
- `src/utils/flexMessages.js` - 新增文化相關 Flex Message
- `package.json` - 新增資料庫相關套件（如需要）

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先閱讀相關文件**
   - 閱讀 `.docs/cultural-consultation/README.md`
   - 閱讀 `.cursorrules` 中的技術規範
   - 了解原住民與新住民文化背景

2. **實作順序**
   - 先建立資料庫與資料模型（Phase 1）
   - 再實作服務層與 API（Phase 2-3）
   - 最後整合至 LINE Bot（Phase 4-5）

3. **文化敏感度**
   - 所有文化相關內容需經過文化諮詢師審核
   - 避免刻板印象與文化偏見
   - 尊重不同文化的多樣性

4. **測試策略**
   - 每個 Phase 完成後進行單元測試
   - 與文化諮詢師合作驗證內容適切性
   - 與原住民、新住民用戶進行用戶測試

5. **錯誤處理**
   - 所有 API 呼叫必須有 try-catch
   - 提供友善的繁體中文錯誤訊息
   - 記錄錯誤日誌（不暴露敏感資訊）

### Communication Preferences

- 使用繁體中文溝通
- 每個 Phase 完成後報告進度
- 遇到文化相關問題時，需與文化諮詢師確認
- 文化內容變更需經過審核

### Code Quality Standards

- 使用 ES6+ 語法
- 遵循 Express.js 最佳實踐
- 所有使用者可見文字使用繁體中文（支援多語系擴充）
- 符合 `.cursorrules` 中的技術規範
- 文化資料處理需符合 PDPA 隱私規範

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**可能受影響的程式碼區塊：**
- `src/routes/webhook.js` - 需要處理新的文化諮詢流程
- `src/services/lineService.js` - 可能需要擴充以支援文化相關訊息
- 資料庫架構 - 需要新增文化相關表格

**效能考量：**
- 文化資源查詢可能增加資料庫負載
- 文化敏感度檢查可能增加處理時間
- 需要實作快取機制（文化資源）

**用戶工作流程影響：**
- 用戶需要選擇文化背景（可選）
- 需要提供清楚的文化背景選擇介面
- 文化諮詢轉介需要用戶同意

**安全性考量：**
- 文化檔案可能包含敏感資訊（族裔、宗教信仰）
- 需要確保文化檔案加密儲存
- 文化諮詢師資訊需去識別化（除非用戶同意）

**文化適切性考量：**
- 文化資訊需定期更新，確保準確性
- 需與文化諮詢師合作驗證內容
- 避免文化刻板印象與偏見

**未來擴充：**
- 可能需要支援更多原住民族群語言
- 可能需要支援更多新住民國籍
- 可能需要整合第三方文化諮詢服務
- 可能需要 AI 生成文化敏感建議

---

**🎯 Ready to Start Implementation**

此任務文件已完整定義 Sprint 5 Task 5.2 的所有需求與實作計劃。請按照 Implementation Plan 逐步實作，並在每個 Phase 完成後更新進度。特別注意文化適切性，所有文化相關內容需經過文化諮詢師審核。

---

*此任務文件遵循 `tasks/task_template.md` 格式，為安寧照護 LINE Bot 專案的一部分。*
