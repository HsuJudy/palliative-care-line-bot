# Task 1.3: 跨族群喪葬習俗 AI 提示系統

## 1. Task Overview

### Task Title

**Title:** 跨族群喪葬習俗 AI 提示系統

### Goal Statement

**Goal:** 建立針對台灣多元族群的喪葬習俗知識庫與主動提示系統，讓原住民、新住民、客家、閩南等不同族群病患能獲得符合其文化傳統的喪葬禮儀建議，尊重文化多樣性並降低文化衝突。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 結構化 JSON 知識庫（可選資料庫儲存）
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth, SMART on FHIR
- **Key Architectural Patterns:** RESTful API, Knowledge Base Pattern, Proactive Messaging

### Current State

- 現有 Express.js 伺服器架構 (`server.js`)
- LINE Webhook 路由已建立 (`src/routes/webhook.js`)
- 尚未建立族群知識庫
- 尚未建立主動提示機制
- 尚未整合用戶 Profile 或族群背景詢問流程

---

## 3. Context & Problem Definition

### Problem Statement

台灣是多元文化社會，不同族群（原住民、新住民、客家、閩南）在喪葬習俗上有顯著差異。病患與家屬在安排身後事時，若不了解或忽略傳統禁忌與禮儀，可能造成文化衝突或遺憾。目前系統缺乏針對不同族群的文化敏感提示機制，無法主動提供符合文化傳統的建議。

**用戶痛點**:
- 原住民病患不了解「報信」傳統的重要性
- 新住民病患不清楚台灣與母國文化的差異
- 不同宗教背景（佛教、基督教、伊斯蘭教）的禮儀需求不同
- 家屬在緊急情況下容易忽略文化傳統

**為什麼現在需要解決**:
- 符合台灣多元文化需求，提升服務包容性
- 降低文化衝突，促進家庭和諧
- 與 EPIC-4 (多語系) 協同開發，建立完整文化支援系統

### Success Criteria

- [ ] 支援 4 大族群：原住民各族、新住民、客家、閩南
- [ ] 主動提示功能運作正常（非被動查詢）
- [ ] 包含具體範例：原住民「報信」傳統、不同宗教「大體停放時間」建議
- [ ] 支援多宗教背景（佛教、基督教、伊斯蘭教等）
- [ ] 用戶可選擇「不適用」或「跳過」
- [ ] 提示準確率 > 90%（由文化顧問驗證）
- [ ] 用戶滿意度 > 4.0/5.0

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（MVP 階段）
- **Breaking Changes:** 無（新功能，不影響現有系統）
- **Data Handling:** 族群知識庫使用結構化 JSON 檔案，用戶族群背景需儲存（加密，符合 PDPA）
- **User Base:** 原住民/新住民病患、家屬（內部測試用戶）
- **Priority:** 文化準確性優先，需與文化顧問合作驗證

---

## 5. Technical Requirements

### Functional Requirements

- 系統可識別用戶族群背景（透過 Profile 或主動詢問）
- 系統可在適當時機主動提示喪葬習俗（非被動查詢）
- 系統可提供 4 大族群的習俗建議：
  - 原住民各族（至少 5 族：阿美、排灣、泰雅、布農、太魯閣等）
  - 新住民（至少 3 國：越南、印尼、菲律賓等）
  - 客家
  - 閩南
- 系統可提供多宗教背景建議（佛教、基督教、伊斯蘭教等）
- 系統可提供具體範例（原住民「報信」傳統、大體停放時間等）
- 用戶可選擇「不適用」或「跳過」提示
- 系統可記錄用戶選擇（去識別化，符合 PDPA）

### Non-Functional Requirements

- **Performance:** 提示回應時間 < 1 秒（靜態查詢），主動提示不影響主要流程
- **Security:** 用戶族群背景需加密儲存，符合 PDPA
- **Usability:** 提示內容需清楚易懂，使用繁體中文，避免文化刻板印象
- **Responsive Design:** 僅支援 LINE 平台（手機優先）
- **Reliability:** 系統可用性 > 99.9%（靜態查詢，幾乎無失敗可能）

### Technical Constraints

- 必須使用 LINE Flex Messages
- 必須符合台灣多元文化規範
- 需與文化顧問合作驗證內容準確性
- 必須符合 `.cursorrules` 中的規範（繁體中文，溫暖色調）
- 與 EPIC-4 (多語系) 協同開發，需考慮語言支援

---

## 6. Data & Database Changes

### Database Schema Changes

**族群知識庫（結構化 JSON 檔案）:**
```json
{
  "ethnicGroups": [
    {
      "id": "indigenous_ami",
      "name": "阿美族",
      "category": "indigenous",
      "funeralCustoms": [
        {
          "custom": "報信傳統",
          "description": "族人過世後，需立即通知部落頭目與親友，進行報信儀式",
          "importance": "high",
          "examples": ["需在 24 小時內完成報信", "報信時需攜帶特定物品"]
        }
      ],
      "religiousVariations": {
        "christianity": {
          "customs": ["可採用基督教儀式", "需與部落傳統協調"]
        }
      }
    }
  ],
  "religiousGuidelines": [
    {
      "religion": "buddhism",
      "bodyStorageTime": "通常 7 天",
      "customs": ["誦經", "燒香", "供品"]
    },
    {
      "religion": "christianity",
      "bodyStorageTime": "通常 3-5 天",
      "customs": ["禱告", "追思禮拜"]
    },
    {
      "religion": "islam",
      "bodyStorageTime": "通常 24 小時內",
      "customs": ["需朝向麥加", "需由同宗教人士處理"]
    }
  ]
}
```

**用戶族群背景表（可選，用於儲存用戶選擇）:**
```sql
CREATE TABLE user_ethnic_profiles (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL UNIQUE,
  ethnic_group VARCHAR(50), -- 'indigenous', 'new_immigrant', 'hakka', 'minnan'
  ethnic_subgroup VARCHAR(100), -- 'ami', 'paiwan', 'vietnam', etc.
  religion VARCHAR(50), -- 'buddhism', 'christianity', 'islam', 'none'
  preferences JSON, -- 儲存用戶選擇的習俗偏好
  opted_out BOOLEAN DEFAULT FALSE, -- 用戶選擇不接收提示
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id)
);
```

### Data Model Updates

```javascript
// src/models/ethnicProfile.js
export interface EthnicProfile {
  id: string;
  userId: string;
  ethnicGroup: 'indigenous' | 'new_immigrant' | 'hakka' | 'minnan';
  ethnicSubgroup?: string; // 如 'ami', 'paiwan', 'vietnam'
  religion?: 'buddhism' | 'christianity' | 'islam' | 'none';
  preferences?: Record<string, any>;
  optedOut: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface FuneralCustom {
  custom: string;
  description: string;
  importance: 'high' | 'medium' | 'low';
  examples: string[];
  religiousVariations?: Record<string, any>;
}

export interface EthnicGroup {
  id: string;
  name: string;
  category: 'indigenous' | 'new_immigrant' | 'hakka' | 'minnan';
  funeralCustoms: FuneralCustom[];
  religiousVariations?: Record<string, any>;
}

export interface ProactivePrompt {
  userId: string;
  promptType: 'ethnic_custom' | 'religious_guideline';
  content: string;
  actionUrl?: string;
  dismissed: boolean;
  createdAt: Date;
}
```

### Data Migration Plan

- 無（新功能，無需遷移）
- 建立族群知識庫 JSON 檔案：`src/data/ethnicFuneralCustoms.json`
- 與文化顧問確認內容準確性

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- **族群知識庫服務**: `src/services/ethnicCustomsService.js` - 處理族群習俗查詢與主動提示
- **用戶 Profile 服務**: `src/services/userProfileService.js` - 處理用戶族群背景儲存
- **主動提示服務**: `src/services/proactivePromptService.js` - 處理主動提示邏輯
- **查詢路由**: `src/routes/ethnic.js` - 新增族群習俗查詢 API
- **LINE Webhook 整合**: `src/routes/webhook.js` - 整合主動提示功能

### Server Actions

**POST /api/ethnic/profile**
- **描述**: 設定用戶族群背景
- **輸入**: 
  ```json
  {
    "userId": "U1234567890abcdef",
    "ethnicGroup": "indigenous",
    "ethnicSubgroup": "ami",
    "religion": "christianity"
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success",
    "profileId": "profile_123456",
    "prompts": [
      {
        "type": "ethnic_custom",
        "content": "根據阿美族傳統，族人過世後需立即進行報信儀式...",
        "actionUrl": "liff://..."
      }
    ]
  }
  ```

**GET /api/ethnic/customs**
- **描述**: 查詢特定族群的喪葬習俗
- **輸入**: 
  ```json
  {
    "ethnicGroup": "indigenous",
    "ethnicSubgroup": "ami",
    "religion": "christianity"
  }
  ```
- **輸出**: 
  ```json
  {
    "ethnicGroup": {...},
    "customs": [...],
    "religiousGuidelines": {...}
  }
  ```

**POST /api/ethnic/prompt/dismiss**
- **描述**: 用戶選擇跳過提示
- **輸入**: 
  ```json
  {
    "promptId": "prompt_123456",
    "userId": "U1234567890abcdef"
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success"
  }
  ```

### Database Queries

- 查詢用戶族群背景：`SELECT * FROM user_ethnic_profiles WHERE user_id = ?`
- 更新用戶選擇：`UPDATE user_ethnic_profiles SET opted_out = ? WHERE user_id = ?`

---

## 8. Frontend Changes

### New Components

- **無**（LINE Bot 使用 Flex Messages，無傳統前端元件）
- **Flex Message 模板**: 族群習俗提示卡片
- **Flex Message 模板**: 族群背景選擇卡片

### Page Updates

- **無**（LINE Bot 介面）

### State Management

- LINE Bot 會話狀態（記住用戶選擇的族群背景）
- 可選：記錄提示歷史（去識別化，符合 PDPA）

---

## 9. Implementation Plan

### Phase 1: 族群知識庫建立 (Day 1-2)

- [ ] 建立 `src/data/ethnicFuneralCustoms.json`
- [ ] 定義 4 大族群的習俗資料結構
  - 原住民各族（至少 5 族）
  - 新住民（至少 3 國）
  - 客家
  - 閩南
- [ ] 定義多宗教背景指南
- [ ] 與文化顧問確認內容準確性
- [ ] 準備具體範例（原住民「報信」傳統、大體停放時間等）

### Phase 2: 服務層開發 (Day 3-4)

- [ ] 建立 `src/services/ethnicCustomsService.js`
- [ ] 實作族群習俗查詢邏輯
- [ ] 建立 `src/services/userProfileService.js`
- [ ] 實作用戶族群背景儲存邏輯
- [ ] 建立 `src/services/proactivePromptService.js`
- [ ] 實作主動提示邏輯（觸發時機、內容生成）
- [ ] 實作「跳過」功能

### Phase 3: API 開發 (Day 5)

- [ ] 建立 `src/routes/ethnic.js`
- [ ] 實作 `POST /api/ethnic/profile` 端點
- [ ] 實作 `GET /api/ethnic/customs` 端點
- [ ] 實作 `POST /api/ethnic/prompt/dismiss` 端點
- [ ] 加入錯誤處理與日誌
- [ ] 加入請求驗證

### Phase 4: LINE Bot 整合 (Day 6-7)

- [ ] 更新 `src/routes/webhook.js`
- [ ] 實作族群背景詢問流程
  - 關鍵字：族群、原住民、新住民、客家、閩南
  - 或使用選單（Quick Reply / Flex Message Button）
- [ ] 實作主動提示觸發邏輯
  - 適當時機：用戶首次使用、設定遺言時、查詢身後事時
- [ ] 建立 Flex Message 模板
  - 更新 `src/utils/flexMessages.js`
  - 設計族群習俗提示卡片
  - 設計族群背景選擇卡片
- [ ] 整合查詢結果到 Flex Message
- [ ] 測試完整流程

### Phase 5: 測試與優化 (Day 8-10)

- [ ] **單元測試**
  - `src/services/ethnicCustomsService.test.js`
  - `src/services/userProfileService.test.js`
  - `src/services/proactivePromptService.test.js`
- [ ] **整合測試**
  - `tests/routes/ethnic.test.js`
  - LINE Bot 端到端測試
- [ ] **用戶測試**
  - 與原住民/新住民用戶測試
  - 與文化顧問驗證內容準確性
- [ ] **準確性驗證**
  - 與文化顧問確認內容
  - 調整提示時機與內容
- [ ] **優化**
  - 優化提示文字（更易懂、更溫暖）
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
- 準確性指標：> 90% (文化顧問驗證)

---

## 11. File Structure & Organization

### 新檔案

```
src/
  services/
    ethnicCustomsService.js        # 族群習俗服務
    userProfileService.js           # 用戶 Profile 服務
    proactivePromptService.js       # 主動提示服務
  routes/
    ethnic.js                       # 族群習俗查詢 API 路由
  models/
    ethnicProfile.js                # 資料模型定義
  data/
    ethnicFuneralCustoms.json       # 族群知識庫（結構化 JSON）
tests/
  services/
    ethnicCustomsService.test.js    # 服務單元測試
    userProfileService.test.js      # Profile 服務測試
  routes/
    ethnic.test.js                  # API 測試
```

### 修改檔案

- `src/routes/webhook.js` - 整合族群習俗查詢與主動提示功能
- `src/utils/flexMessages.js` - 新增族群習俗 Flex Message 模板
- `package.json` - 如需要，新增依賴套件（目前應該不需要）

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先建立知識庫並確認內容準確性**
   - 不要直接開始寫程式碼
   - 先與文化顧問確認 4 大族群的習俗內容
   - 確保內容符合台灣多元文化規範，避免文化刻板印象

2. **設計主動提示邏輯**
   - 確定提示觸發時機（不干擾主要流程）
   - 設計提示內容（溫暖、同理、尊重）
   - 提供「跳過」選項，尊重用戶意願

3. **實作查詢服務**
   - 從結構化 JSON 讀取（簡單快速）
   - 生成 Flex Message 內容
   - 整合用戶 Profile 查詢

4. **整合到 LINE Bot**
   - 測試族群背景詢問流程
   - 測試主動提示功能
   - 測試「跳過」功能

5. **驗證準確性與可用性**
   - 與文化顧問確認內容
   - 與原住民/新住民用戶進行可用性測試
   - 根據回饋優化

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到內容準確性問題立即提出（需與文化顧問確認）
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
- 主動提示需確保不影響主要流程

**成本影響:**
- 無額外成本（靜態資料，無外部 API）

**維護影響:**
- 族群習俗內容需定期更新（文化變遷、新資訊）
- 需定期與文化顧問確認內容準確性
- 需監控用戶回饋，調整提示時機與內容

**用戶體驗影響:**
- 主動提示需適時、適量，避免過度干擾
- 提示內容需溫暖、同理，符合安寧照護情境
- 「跳過」選項提供用戶控制權

**安全性影響:**
- 用戶族群背景需加密儲存，符合 PDPA
- 提示記錄需去識別化

**整合影響:**
- 需與現有 LINE Bot 流程整合
- 與 EPIC-4 (多語系) 協同開發，需考慮語言支援
- 未來可與 EPIC-3 (遺願清單) 整合（身後事安排）

---

**任務負責人**: [待指派]  
**預計完成時間**: Sprint 1 (Week 1-2, Day 9-12)  
**Story Points**: 13  
**優先級**: P1 (Should Have)

**備註**: 此任務與 EPIC-4 Story 4.2 有部分重疊，建議在 Sprint 5 時整合 Story 4.2 的「深入瞭解」功能。

