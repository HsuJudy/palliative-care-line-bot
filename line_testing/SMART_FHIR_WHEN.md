# 🔐 SMART on FHIR 使用時機說明

本文檔說明什麼時候需要使用 SMART on FHIR Launch，以及與「臺灣50」活動的關係。

---

## 🎯 SMART on FHIR 是什麼？

**SMART on FHIR** = 一個開放標準，讓應用程式可以安全地存取醫療資訊系統（FHIR 伺服器）中的病患資料。

### 基本概念

- **FHIR** = Fast Healthcare Interoperability Resources（快速醫療互通資源）
- **SMART** = Substitutable Medical Applications, Reusable Technologies
- **目的**：讓第三方應用程式（如我們的 LINE Bot）可以安全地存取醫院的病患資料

---

## ⏰ 什麼時候需要使用 SMART on FHIR？

### ✅ 需要使用 SMART Launch 的功能

根據 Product Backlog，以下功能**需要存取 FHIR 伺服器的資料**，因此需要 SMART Launch：

#### 1. **EPIC-1.2: 臨床條件查詢**
- **需求**：查詢病患的臨床狀態（末期、不可逆昏迷等）
- **需要的 FHIR 資源**：`Patient` 資源（取得病患基本資訊）
- **使用時機**：家屬想了解「在特定臨床條件下，病患有什麼決策權力」

#### 2. **EPIC-2.1: 中立第三方調解**
- **需求**：提供客觀的醫療預後數據，協助家庭決策
- **需要的 FHIR 資源**：`Observation`、`Condition` 資源（生命徵象、診斷資訊）
- **使用時機**：家庭成員意見分歧時，需要客觀的醫療數據

#### 3. **EPIC-2.2: 心情與疼痛週報**
- **需求**：自動生成病患的身心狀態週報
- **需要的 FHIR 資源**：`Observation` 資源（儲存情緒、疼痛數據）
- **使用時機**：每週自動生成週報給家屬

### ❌ 不需要 SMART Launch 的功能

以下功能**使用本地資料庫或服務**，不需要 FHIR：

- ✅ **EPIC-5: 遺言錄製** - 本地加密儲存
- ✅ **EPIC-6.2: TOTP 設定** - 本地資料庫
- ✅ **EPIC-1.1: 法律條文查詢** - RAG 向量資料庫（法律文件）
- ✅ **EPIC-1.3: 族群習俗提示** - 本地知識庫
- ✅ **EPIC-3: 遺願清單** - 本地資料庫
- ✅ **EPIC-4.1: 語音輸入** - 語音轉文字服務

---

## 📋 SMART Launch 流程

### 完整流程圖

```
用戶使用需要 FHIR 的功能
    │
    ├─→ Bot 檢查：是否有有效的 FHIR Access Token？
    │       │
    │       ├─→ 有 → 直接使用（從 Session 取得 Patient ID）
    │       │
    │       └─→ 沒有 → 需要 SMART Launch
    │               │
    │               ├─→ Bot 發送 LIFF URL: /liff
    │               │
    │               ├─→ 用戶點擊，開啟 LIFF 頁面
    │               │       │
    │               │       ├─→ OAuth 2.0 + PKCE 授權流程
    │               │       │       │
    │               │       │       ├─→ 導向 FHIR 伺服器授權頁
    │               │       │       ├─→ 用戶授權
    │               │       │       └─→ 取得 Access Token
    │               │       │
    │               │       ├─→ 取得 Patient 資源
    │               │       │       └─→ 顯示病患資訊
    │               │       │
    │               │       └─→ 儲存對應關係
    │               │               └─→ POST /api/session
    │               │                       {
    │               │                         lineUserId: "...",
    │               │                         patientId: "...",
    │               │                         fhirServerUrl: "..."
    │               │                       }
    │               │
    │               └─→ [完成] 之後可以直接使用 FHIR 資料
```

### 實際使用範例

**場景：家屬查詢臨床條件決策權力**

```
1. 家屬發送：「我想了解末期病人的權利」
   │
2. Bot 判斷：需要 FHIR Patient 資料
   │
3. Bot 檢查 Session：是否有 Patient ID？
   │   │
   │   ├─→ 沒有 → 發送 SMART Launch 連結
   │   │       │
   │   │       └─→ 用戶完成授權後，取得 Patient ID
   │   │
   │   └─→ 有 → 直接使用
   │
4. Bot 查詢 FHIR 伺服器：
   - 取得 Patient 資源
   - 檢查 Condition 資源（臨床狀態）
   │
5. Bot 根據臨床狀態，提供決策權力說明
   │
6. Bot 返回 RAG 結果 + Flex Message
```

---

## 🏆 「臺灣50」活動是什麼？

### 活動資訊

- **活動名稱**：「臺灣50」優良 SMART on FHIR 應用程式徵案活動
- **主辦單位**：衛生福利部 (MOHW)
- **官方網站**：https://thas.mohw.gov.tw/events
- **報名截止**：2025年12月31日

### 活動目的

選拔優秀的 SMART on FHIR 應用程式，並協助上架到 **TW App Gallery**（台灣醫療應用程式商店）。

### 申請方式

根據 Product Backlog，取得 `FHIR_CLIENT_ID` 有三種方式：

#### 方式 1：透過「臺灣50」活動申請（推薦）⭐

**優點**：
- 有機會上架到 TW App Gallery
- 獲得官方認可和推廣機會
- 可能獲得技術支援

**申請步驟**：
1. 參考 `.docs/event-docs/` 中的活動簡章
2. 準備申請文件（見 `submission-form/`）
3. 聯絡活動負責人：陳小姐
   - Email: cyc180@itri.org.tw
   - 電話: 03-5919291
4. 說明：用於「臺灣50」優良 SMART on FHIR 應用程式徵案

**相關文件**：
- `.docs/event-docs/event-handbook/` - 活動簡章
- `.docs/event-docs/submission-form/` - 提交表格
- `.docs/event-docs/faq/` - 常見問題

#### 方式 2：透過 THAS 沙盒註冊（開發測試用）

**用途**：開發和測試階段使用

**步驟**：
1. 訪問：https://thas.mohw.gov.tw/
2. 註冊會員 → 登入
3. 使用 Sandbox（沙盒環境）
4. 上傳測試資料（Patient, Observation 等）
5. 測試 Launch URL

**環境變數**：
```bash
FHIR_SERVER_URL=https://thas.mohw.gov.tw/v/r4/fhir
FHIR_CLIENT_ID=your_client_id_from_sandbox
```

#### 方式 3：直接聯絡 THAS 管理單位

- 聯絡信箱：medstandard@itri.org.tw
- 總機電話：(02) 8590-6666

---

## 🔗 SMART on FHIR 與「臺灣50」的關係

### 為什麼需要「臺灣50」活動？

1. **取得 FHIR_CLIENT_ID**
   - 要使用 SMART on FHIR，必須先向 THAS 註冊
   - 取得 `FHIR_CLIENT_ID` 才能進行 OAuth 授權

2. **正式環境使用**
   - 沙盒環境只能用於開發測試
   - 生產環境需要正式的 Client ID
   - 「臺灣50」活動提供正式申請管道

3. **合規性與認證**
   - 透過活動申請，可確保符合台灣醫療資訊規範
   - 符合 TW Core IG（Taiwan Core Implementation Guide）
   - 符合 PDPA（個人資料保護法）

### 當前狀態

根據 Product Backlog：

**INFRA-1: THAS FHIR 伺服器註冊與設定**
- **狀態**：📋 待完成
- **優先級**：MUST（阻塞項目）
- **影響**：
  - ⚠️ 阻塞 EPIC-1.2（臨床條件查詢）
  - ⚠️ 阻塞 EPIC-2.1（中立調解）
  - ⚠️ 阻塞 EPIC-2.2（週報生成）
  - ⚠️ 阻塞所有 SMART on FHIR Launch 功能

**目前實作狀態**：
- ✅ 程式碼已準備好（使用模擬資料）
- ⚠️ 需要 FHIR_CLIENT_ID 才能測試實際整合
- ⚠️ 建議立即開始申請流程

---

## 📊 總結：使用時機對照表

| 功能 | 是否需要 SMART Launch? | 為什麼？ | 當前狀態 |
|------|----------------------|----------|---------|
| **臨床條件查詢** | ✅ 是 | 需要 FHIR Patient 資源 | ⚠️ 等待 FHIR_CLIENT_ID |
| **中立調解** | ✅ 是 | 需要 FHIR Observation/Condition | ⚠️ 等待 FHIR_CLIENT_ID |
| **週報生成** | ✅ 是 | 需要 FHIR Observation | ⚠️ 等待 FHIR_CLIENT_ID |
| **遺言錄製** | ❌ 否 | 本地儲存 | ✅ 可用 |
| **TOTP 設定** | ❌ 否 | 本地資料庫 | ✅ 可用 |
| **法律諮詢** | ❌ 否 | RAG 向量資料庫 | ✅ 可用 |
| **遺願清單** | ❌ 否 | 本地資料庫 | ✅ 可用 |

---

## 🎯 下一步行動

### 立即行動（如果尚未申請）

1. **查看活動文件**
   ```bash
   # 查看活動簡章
   open .docs/event-docs/event-handbook/index.html
   
   # 查看申請表格
   open .docs/event-docs/submission-form/
   
   # 查看 FAQ
   open .docs/event-docs/faq/
   ```

2. **準備申請資料**
   - 應用程式目的描述
   - 目標使用者
   - 價值主張

3. **聯絡活動負責人**
   - Email: cyc180@itri.org.tw
   - 電話: 03-5919291
   - 說明用於「臺灣50」活動

4. **同時準備沙盒測試**
   - 在等待正式 Client ID 期間
   - 使用 THAS 沙盒進行開發測試
   - 確保程式碼可以正常運作

---

## 📚 相關文檔

- `.docs/event-docs/README.md` - 活動文件總覽
- `.docs/event-docs/event-handbook/` - 活動簡章
- `.cursor/product_backlog.md` - INFRA-1 詳細說明
- `line_testing/USER_FLOW_MAPPING.md` - 用戶流程映射
- `liff/js/smart-launch.js` - SMART Launch 實作程式碼

---

**最後更新**: 2025-12-25



