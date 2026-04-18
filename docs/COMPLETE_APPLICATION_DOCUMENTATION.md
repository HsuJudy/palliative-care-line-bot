# 安寧寶 - 完整應用說明文件

**版本：** 1.0  
**日期：** 2024年  
**應用程式名稱：** 安寧寶（Palliative Care Companion Bot）

---

## 目錄

1. [應用程式概述](#1-應用程式概述)
2. [核心功能詳細說明](#2-核心功能詳細說明)
3. [技術架構](#3-技術架構)
4. [API 文件](#4-api-文件)
5. [安全性說明](#5-安全性說明)
6. [部署指南](#6-部署指南)
7. [使用流程圖](#7-使用流程圖)
8. [系統需求](#8-系統需求)
9. [參考資源](#9-參考資源)

---

## 1. 應用程式概述

### 1.1 應用程式簡介

**安寧寶**是一個整合 SMART on FHIR 標準的 LINE 智慧陪伴機器人，專為安寧病房家屬設計。透過即時醫療資訊查詢、法律諮詢、家庭調解與心理支持服務，協助家屬在面臨臨終照護決策時，能夠獲得即時、準確、易懂的資訊與支持。

### 1.2 目標族群

- **主要使用者：** 安寧病房病患家屬（主要照顧者、配偶、子女等）
- **次要使用者：** 面臨臨終醫療決策的家庭成員
- **特殊族群：** 多元文化背景家屬（原住民、新住民、不同宗教信仰者）

### 1.3 解決的核心問題

1. **資訊落差：** 家屬缺乏即時、易懂的醫療資訊與法律知識
2. **決策衝突：** 家庭成員對醫療決策意見分歧，缺乏客觀調解機制
3. **文化適應：** 多元文化背景家屬需要符合其文化習俗的照護建議
4. **情緒支持：** 高壓情境下缺乏即時、同理的心理支持管道

---

## 2. 核心功能詳細說明

### 2.1 SMART on FHIR 醫療資訊查詢

#### 功能描述
透過 SMART on FHIR 標準，即時串接醫院電子病歷系統，提供個人化的醫療資訊查詢服務。

#### 支援的查詢類型

**A. 病患基本資料**
- 姓名、年齡、性別
- 身份識別碼（健保卡號、國民身分證等）
- 聯絡資訊

**B. 檢驗報告**
- 檢驗項目（使用 LOINC 代碼）
- 檢驗數值與參考範圍
- 檢驗日期與時間
- 自動解析複雜醫療術語，以家屬易懂的方式呈現

**C. 用藥資訊**
- 目前用藥清單
- 用藥劑量、頻率、途徑
- 用藥目的與注意事項

**D. 臨床條件說明**
- 診斷資訊（使用 SNOMED CT 或 ICD-10-CM）
- 臨床條件詳細說明
- 相關法律條文連結（《病人自主權利法》相關條款）

#### 技術實作
- **認證機制：** SMART on FHIR Standalone Launch
- **安全協議：** OAuth 2.0 Authorization Code Flow + PKCE
- **標準遵循：** FHIR R4、TW Core IG
- **資料來源：** 即時從 FHIR 伺服器取得，不儲存在 Bot 伺服器

#### 使用流程
1. 家屬透過 LINE Bot 觸發「登入」或「查詢病歷」
2. Bot 回傳 LIFF URL
3. 使用者在 LIFF App 中進行 SMART on FHIR 授權
4. 授權完成後，系統自動從 FHIR 伺服器取得病歷資料
5. 以 LINE Flex Message 呈現，易讀易懂

---

### 2.2 RAG 法律文件智慧查詢

#### 功能描述
運用 RAG（Retrieval-Augmented Generation）技術，整合《病人自主權利法》與《安寧緩和醫療條例》全文，提供精準的法律文件查詢與解釋服務。

#### 核心技術

**A. 向量資料庫（ChromaDB）**
- 將法律文件分塊並建立向量索引
- 支援語意搜尋，理解家屬問題意圖
- 快速檢索相關法條

**B. 嵌入模型（OpenAI）**
- 使用 OpenAI 嵌入模型將文字轉換為向量
- 支援繁體中文語意理解
- 高精準度的相似度計算

**C. 生成式 AI（OpenAI GPT-4）**
- 基於檢索到的法條，生成易懂的解釋
- 提供實務應用建議
- 結合醫療情境，提供個人化建議

#### 支援的法律文件
- 《病人自主權利法》全文
- 《安寧緩和醫療條例》全文
- 相關法規解釋與實務案例

#### 查詢方式
- **自然語言查詢：** 家屬可用自然語言提問，如「什麼是預立醫療決定？」
- **關鍵字查詢：** 支援關鍵字搜尋
- **法律篩選：** 可指定查詢特定法律（病人自主權利法、安寧緩和醫療條例、或全部）

#### 回應格式
- 相關法條條文
- 法條解釋（以家屬易懂的方式）
- 實務應用建議
- 相關資源連結

---

### 2.3 AI 家庭調解服務

#### 功能描述
運用自然語言處理技術，自動偵測家屬對話中的決策衝突訊號，提供客觀、基於實證的決策支援，協助家屬理解不同醫療選項並達成共識。

#### 衝突偵測機制

**A. 關鍵字偵測**
- 偵測衝突相關關鍵字（如「意見分歧」、「家人覺得」、「但我認為」等）
- 偵測情緒訊號（憂鬱、焦慮、憤怒等負面情緒）

**B. 語意分析**
- 分析對話中的決策分歧點
- 識別不同家庭成員的立場
- 評估衝突嚴重程度

**C. 自動觸發**
- 系統偵測到衝突訊號時，主動提供調解服務
- 或由家屬主動請求調解

#### 醫療選項比較

系統自動比較以下醫療選項：

**A. 維持生命治療**
- 舒適度評分
- 預期壽命評估
- 費用考量
- 家屬負擔

**B. 緩和醫療**
- 舒適度評分
- 預期壽命評估
- 費用考量
- 家屬負擔

**C. 安寧病房**
- 舒適度評分
- 預期壽命評估
- 費用考量
- 家屬負擔

#### 調解流程
1. **衝突偵測：** 系統偵測到決策衝突
2. **資料收集：** 從 FHIR 取得病患當前狀況
3. **選項分析：** 比較不同醫療選項的優缺點
4. **建議生成：** 提供客觀、基於實證的建議
5. **共識引導：** 引導家屬逐步達成共識
6. **記錄保存：** 記錄調解過程，供社工參考

#### 整合功能
- 整合週報資料，提供病患狀況背景
- 整合法律文件，提供相關法條參考
- 提供社工聯絡資訊，必要時轉介專業協助

---

### 2.4 多元文化照護支援

#### 功能描述
整合原住民、新住民、不同宗教信仰的臨終習俗資料庫，依家屬文化背景提供符合其傳統的照護建議。

#### 支援的文化背景

**A. 原住民**
- 支援多個原住民族群（阿美族、泰雅族、布農族等）
- 提供各族群的喪葬習俗說明
- 文化敏感度考量

**B. 新住民**
- 支援多個國家（越南、印尼、泰國、菲律賓等）
- 提供各國喪葬習俗說明
- 語言支援（部分國家語言）

**C. 不同宗教信仰**
- 佛教、基督教、天主教、伊斯蘭教等
- 提供各宗教的臨終儀式說明
- 尊重宗教自由

**D. 本土族群**
- 客家
- 閩南（台語）
- 其他本土文化

#### 功能特色

**A. 個人化建議**
- 依家屬填寫的文化背景問卷，提供相關習俗建議
- 主動提供符合文化的照護資源連結

**B. 文化資源庫**
- 整合文化資源資料庫
- 提供文化相關組織聯絡資訊
- 提供文化諮詢服務連結

**C. 語言支援**
- 支援客語、台語語音輸入
- 提供多語言介面（部分功能）

---

### 2.5 語音輸入支援

#### 功能描述
支援多語言語音輸入，降低使用門檻，特別適合年長家屬或不熟悉文字輸入的使用者。

#### 支援的語言

**A. 國語（標準中文）**
- 使用 OpenAI Whisper API
- 高準確度語音辨識

**B. 台語（閩南語）**
- 使用 FormoSpeech 模型（whisper-large-v3-taiwanese-hakka）
- 專為台灣方言優化

**C. 客語**
- 使用 FormoSpeech 模型
- 支援客家話語音辨識

#### 技術實作
- **語音錄製：** 透過 LINE LIFF 頁面錄製語音
- **語音辨識：** 自動選擇適當的辨識模型
- **文字轉換：** 將語音轉換為文字，用於後續查詢

#### 使用流程
1. 家屬點擊「語音輸入」按鈕
2. 開啟 LIFF 語音錄製頁面
3. 錄製語音訊息
4. 系統自動辨識並轉換為文字
5. 執行查詢或功能

---

### 2.6 情緒分析與主動關懷

#### 功能描述
運用情感分析模型，自動偵測家屬對話中的負面情緒，適時提供心理支持資源或建議聯繫社工。

#### 情緒偵測

**A. 情緒標籤**
- 憂鬱、焦慮、憤怒、恐懼、悲傷等
- 每個情緒標籤都有對應的強度分數（0-1）

**B. 情緒時間軸**
- 追蹤對話中的情緒變化
- 識別關鍵情緒時刻

**C. 情緒摘要**
- 生成情緒分析摘要
- 提供整體情緒狀態評估

#### 主動介入機制

**A. 高壓力偵測**
- 系統偵測到高壓力訊號時，主動提供心理支持資源
- 建議聯繫社工或心理諮商師

**B. 陪伴式回應**
- 運用溫暖、同理的語調回應
- 使用適當的表情符號（🕊️ 🕯️ 🤍 ❤️）
- 避免過度樂觀或冷漠的語氣

**C. 資源連結**
- 提供心理支持熱線
- 提供社工聯絡資訊
- 提供相關支援團體資訊

---

### 2.7 週報功能

#### 功能描述
自動生成並發送週報，協助家屬追蹤病患狀況變化，包括疼痛、心情、用藥等資訊。

#### 週報內容

**A. 病患基本資訊**
- 姓名、年齡
- 本週日期範圍

**B. 疼痛觀察**
- 本週疼痛評分統計
- 疼痛趨勢分析
- 疼痛管理建議

**C. 心情觀察**
- 本週心情評分統計
- 心情趨勢分析
- 整合遺言錄製的情緒資料

**D. 用藥資訊**
- 目前用藥清單
- 用藥變化（新增、調整、停用）

**E. 臨床條件**
- 目前診斷
- 病情變化說明

**F. 調解建議**
- 如偵測到決策衝突，提供調解建議
- 連結調解服務

#### 發送機制

**A. 自動排程**
- 每週日晚上 8:00 自動生成並發送
- 使用 cron job 排程

**B. 手動查詢**
- 家屬可隨時透過 LINE Bot 查詢週報
- 支援查詢特定日期範圍的週報

**C. 家屬通知**
- 自動發送給所有註冊的家屬成員
- 支援多個家屬接收同一份週報

---

### 2.8 遺言錄製與守門人認證

#### 功能描述
提供安全的遺言錄製功能，並透過守門人（Gatekeeper）TOTP 雙重驗證機制，確保遺言內容僅在適當時機被解鎖。

#### 遺言錄製功能

**A. 錄製方式**
- 語音錄製（支援多種音訊格式）
- 影片錄製（未來功能）

**B. 處理流程**
1. 上傳錄音檔
2. 自動轉錄為文字
3. 進行情緒分析
4. 加密儲存
5. 建立區塊鏈存證

**C. 內容管理**
- 加密儲存，確保隱私
- 支援多段錄製
- 支援編輯與刪除

#### 守門人認證機制

**A. 守門人註冊**
- 指定信任的守門人（如配偶、子女）
- 記錄守門人 LINE User ID
- 可選記錄電話號碼（加密儲存）

**B. TOTP 雙重驗證**
- 使用 Google Authenticator 或類似 App
- 生成 QR Code 供守門人掃描
- 6 位數驗證碼驗證

**C. 解鎖流程**
1. 守門人提供遺言 ID
2. 輸入 TOTP 驗證碼
3. 系統驗證身份
4. 解鎖遺言內容
5. 記錄所有存取記錄（審計用）

#### 安全性
- 所有認證嘗試都記錄在資料庫中
- 包含 IP 位址、使用者代理等資訊
- 支援停用/啟用守門人

---

### 2.9 區塊鏈存證

#### 功能描述
將遺言錄音檔的 SHA-256 雜湊值存證於區塊鏈，確保檔案完整性與不可篡改性。

#### 技術實作

**A. 雜湊計算**
- 使用 SHA-256 演算法計算檔案雜湊值
- 支援檔案與緩衝區兩種輸入方式

**B. 區塊鏈存證**
- 支援多種區塊鏈網路（Ethereum、Polygon 等）
- 目前使用 testnet 模式
- 生產環境可切換至主網

**C. 驗證機制**
- 提供驗證 API，確認檔案完整性
- 比對檔案雜湊值與區塊鏈記錄

#### 使用場景
- 遺言錄音檔存證
- 重要文件存證
- 確保資料完整性與法律效力

---

## 3. 技術架構

### 3.1 系統架構圖

```
┌─────────────────────────────────────────────────────────────┐
│                        LINE 使用者                           │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    LINE Messaging API                        │
│                  (Webhook, Flex Messages)                    │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              Express.js 伺服器 (Node.js)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Webhook     │  │   API       │  │    LIFF     │      │
│  │  路由處理    │  │   路由      │  │   應用      │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└──────────────────────┬──────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        ▼              ▼              ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│  FHIR 伺服器 │ │  OpenAI API  │ │  ChromaDB    │
│ (SMART on    │ │ (GPT-4,      │ │ (向量資料庫) │
│  FHIR)       │ │  Whisper)    │ │              │
└──────────────┘ └──────────────┘ └──────────────┘
        │
        ▼
┌──────────────┐
│  SQLite      │
│  資料庫      │
│ (使用者狀態) │
└──────────────┘
```

### 3.2 技術堆疊

#### 後端技術
- **運行環境：** Node.js (ES Modules)
- **Web 框架：** Express.js 4.18.2
- **資料庫：** SQLite (better-sqlite3 9.6.0)
- **向量資料庫：** ChromaDB 3.2.0
- **任務排程：** node-cron 3.0.3

#### FHIR 整合
- **FHIR 客戶端：** fhirclient 2.6.3
- **標準：** FHIR R4、SMART on FHIR v2.2.0
- **認證：** OAuth 2.0 + PKCE

#### AI 服務
- **語言模型：** OpenAI GPT-4 (openai 6.15.0)
- **語音辨識：** OpenAI Whisper、FormoSpeech
- **嵌入模型：** OpenAI Embeddings

#### LINE 整合
- **LINE SDK：** @line/bot-sdk 9.3.0
- **認證：** Channel Access Token v2.1 + JWT Assertion

#### 安全性
- **加密：** crypto (Node.js 內建模組)
- **TOTP：** otplib 12.0.1
- **安全標頭：** helmet 7.1.0

### 3.3 資料流程

#### 醫療資訊查詢流程
```
使用者 → LINE Bot → LIFF App → SMART on FHIR 授權
  → FHIR 伺服器 → 取得病歷 → AI 解析 → Flex Message → 使用者
```

#### 法律查詢流程
```
使用者 → LINE Bot → RAG 服務 → ChromaDB 向量搜尋
  → OpenAI GPT-4 生成解釋 → Flex Message → 使用者
```

#### 調解服務流程
```
使用者對話 → 衝突偵測 → FHIR 資料查詢 → 選項比較
  → AI 生成建議 → 調解結果 → Flex Message → 使用者
```

### 3.4 資料儲存架構

#### SQLite 資料庫表結構

**使用者相關**
- `user_profiles` - 使用者基本資料
- `user_sessions` - FHIR 認證會話
- `ethnic_profiles` - 族群背景資料
- `cultural_profiles` - 文化背景資料

**功能相關**
- `mediation_logs` - 調解記錄
- `weekly_reports` - 週報記錄
- `legacy_recordings` - 遺言錄製記錄
- `transcription_analysis` - 轉錄與情緒分析
- `gatekeepers` - 守門人資料
- `gatekeeper_auth_logs` - 守門人認證記錄
- `blockchain_proofs` - 區塊鏈存證記錄

**系統相關**
- `emotion_labels` - 情緒標籤定義
- `legal_documents` - 法律文件索引（部分）

#### ChromaDB 向量資料庫
- `legal_documents` - 法律文件向量索引
- 支援語意搜尋與相似度計算

---

## 4. API 文件

### 4.1 LINE Webhook API

#### POST /webhook
接收 LINE Webhook 事件

**請求格式：**
```json
{
  "events": [
    {
      "type": "message",
      "replyToken": "reply_token",
      "source": {
        "userId": "user_id",
        "type": "user"
      },
      "message": {
        "type": "text",
        "text": "使用者訊息"
      }
    }
  ]
}
```

**回應：** 200 OK

---

### 4.2 FHIR 相關 API

#### POST /api/session
建立或更新使用者會話（SMART on FHIR 認證後）

**請求：**
```json
{
  "lineUserId": "U1234567890",
  "patientId": "patient_123",
  "fhirAccessToken": "access_token",
  "fhirRefreshToken": "refresh_token",
  "fhirServerUrl": "https://fhir-server.com/fhir"
}
```

**回應：**
```json
{
  "success": true,
  "sessionId": "session_123"
}
```

#### GET /api/session/:lineUserId
查詢使用者會話

**回應：**
```json
{
  "lineUserId": "U1234567890",
  "patientId": "patient_123",
  "fhirServerUrl": "https://fhir-server.com/fhir",
  "expiresAt": "2024-12-31T23:59:59Z"
}
```

---

### 4.3 法律查詢 API

#### POST /api/legal/query
查詢法律文件

**請求：**
```json
{
  "query": "什麼是預立醫療決定？",
  "userId": "U1234567890",
  "lawFilter": "PatientAutonomyAct",
  "topK": 5
}
```

**回應：**
```json
{
  "results": [
    {
      "content": "法條內容...",
      "lawName": "PatientAutonomyAct",
      "similarity": 0.95,
      "explanation": "AI 生成的解釋..."
    }
  ]
}
```

---

### 4.4 調解服務 API

#### POST /api/mediation/analyze
分析調解請求

**請求：**
```json
{
  "userId": "U1234567890",
  "message": "家人對醫療決策意見分歧...",
  "patientId": "patient_123"
}
```

**回應：**
```json
{
  "status": "conflict_detected",
  "confidence": 0.85,
  "mediationId": "mediation_123",
  "mediationResult": {
    "prognosisData": {...},
    "optionsComparison": {...},
    "legalReferences": [...]
  }
}
```

---

### 4.5 週報 API

#### GET /api/weekly-report/:patientId
取得週報

**查詢參數：**
- `weekStartDate` (optional): 週開始日期 (ISO 8601)

**回應：**
```json
{
  "patientId": "patient_123",
  "patientName": "王小明",
  "weekStartDate": "2024-12-01",
  "weekEndDate": "2024-12-07",
  "painObservations": [...],
  "moodObservations": [...],
  "medications": [...],
  "conditions": [...]
}
```

---

### 4.6 語音辨識 API

#### POST /api/speech/recognize
語音轉文字

**請求：** multipart/form-data
- `audio`: 音訊檔案
- `language`: 語言代碼 (zh-TW, nan, hak)

**回應：**
```json
{
  "transcription": "轉錄的文字內容",
  "language": "zh-TW",
  "confidence": 0.95
}
```

---

### 4.7 守門人 API

#### POST /api/gatekeeper/register
註冊守門人

**請求：**
```json
{
  "patientId": "patient_123",
  "lineUserId": "U1234567890",
  "phoneNumber": "+886912345678"
}
```

**回應：**
```json
{
  "gatekeeperId": "gatekeeper_123",
  "lineUserId": "U1234567890",
  "totpSetupUrl": "/api/security/totp/setup?gatekeeperId=..."
}
```

#### POST /api/gatekeeper/authenticate
守門人認證（解鎖遺言）

**請求：**
```json
{
  "legacyId": "legacy_123",
  "totpCode": "123456",
  "lineUserId": "U1234567890"
}
```

**回應：**
```json
{
  "authenticated": true,
  "gatekeeperId": "gatekeeper_123",
  "legacyUrl": "/api/legacy/legacy_123"
}
```

---

### 4.8 區塊鏈存證 API

#### POST /api/blockchain/proof/create
建立區塊鏈存證

**請求：**
```json
{
  "recordingId": "recording_123",
  "hashValue": "sha256_hash_value"
}
```

**回應：**
```json
{
  "proofId": "proof_123",
  "recordingId": "recording_123",
  "hashValue": "sha256_hash_value",
  "transactionId": "tx_123",
  "blockNumber": 12345,
  "timestamp": "2024-12-01T00:00:00Z"
}
```

---

## 5. 安全性說明

### 5.1 認證與授權

#### SMART on FHIR 認證
- **標準：** SMART on FHIR v2.2.0 Standalone Launch
- **協議：** OAuth 2.0 Authorization Code Flow + PKCE
- **安全性：** PKCE 提供額外安全保護，防止授權碼攔截攻擊

#### LINE Bot 認證
- **Channel Access Token v2.1：** 使用 JWT Assertion
- **Webhook 驗證：** LINE 簽章驗證，確保請求來自 LINE 伺服器

#### 守門人認證
- **TOTP 雙重驗證：** 使用 Google Authenticator 或類似 App
- **加密儲存：** TOTP 密鑰使用 AES-256-GCM 加密
- **審計記錄：** 所有認證嘗試都記錄在資料庫中

### 5.2 資料保護

#### 醫療資料
- **不儲存原則：** 醫療資料不儲存在 Bot 伺服器
- **即時取得：** 所有醫療資料均從 FHIR 伺服器即時取得
- **符合 PDPA：** 符合台灣個人資料保護法要求

#### 敏感資料加密
- **TOTP 密鑰：** AES-256-GCM 加密
- **電話號碼：** 可選加密儲存
- **遺言錄音：** 加密儲存

#### 傳輸安全
- **HTTPS：** 所有 API 請求均透過 HTTPS 加密傳輸
- **TLS：** 使用 TLS 1.2 或更高版本

### 5.3 安全標頭

使用 helmet 中介層設定安全標頭：
- Content-Security-Policy
- X-Frame-Options
- X-Content-Type-Options
- Strict-Transport-Security (生產環境)

### 5.4 錯誤處理

- **不暴露敏感資訊：** 錯誤訊息不暴露內部錯誤或堆疊追蹤
- **使用者友善訊息：** 所有錯誤訊息均轉換為繁體中文
- **記錄與監控：** 所有錯誤都記錄在日誌中，供系統管理員檢視

---

## 6. 部署指南

### 6.1 環境需求

#### 系統需求
- **Node.js：** 18.0.0 或更高版本
- **作業系統：** Linux、macOS、Windows
- **記憶體：** 建議 2GB 以上
- **硬碟空間：** 建議 10GB 以上

#### 環境變數

建立 `.env` 檔案，設定以下環境變數：

```bash
# LINE Bot 設定
LINE_CHANNEL_SECRET=your_channel_secret
LINE_CHANNEL_ID=your_channel_id
LINE_PRIVATE_KEY_PATH=keys/private-key.pem
LINE_KEY_ID=your_key_id
LIFF_ID=your_liff_id

# FHIR 伺服器設定
FHIR_SERVER_URL=https://fhir-server.com/fhir
FHIR_CLIENT_ID=your_fhir_client_id
FHIR_REDIRECT_URI=https://your-domain.com/liff

# OpenAI API
OPENAI_API_KEY=your_openai_api_key

# ChromaDB
CHROMA_URL=http://localhost:8000

# 加密金鑰
ENCRYPTION_MASTER_KEY=base64_encoded_32_byte_key

# 應用程式設定
APP_URL=https://your-domain.com
PORT=3000
NODE_ENV=production
```

### 6.2 安裝步驟

#### 1. 安裝依賴
```bash
npm install
```

#### 2. 設定環境變數
```bash
cp .env.example .env
# 編輯 .env 檔案，填入實際值
```

#### 3. 產生 JWT 金鑰（如需要）
```bash
npm run generate-jwt-keys
```

#### 4. 初始化資料庫
資料庫會在首次啟動時自動建立。

#### 5. 啟動伺服器
```bash
npm start
```

### 6.3 LINE Bot 設定

#### 1. 建立 LINE Channel
- 在 LINE Developers Console 建立 Provider 和 Channel
- 取得 Channel Secret 和 Channel ID

#### 2. 設定 Webhook URL
```
https://your-domain.com/webhook
```

#### 3. 建立 LIFF App
- 在 LINE Developers Console 建立 LIFF App
- 設定 Endpoint URL：`https://your-domain.com/liff`
- 取得 LIFF ID

#### 4. 設定 Channel Access Token v2.1
- 在 LINE Developers Console 產生私鑰對
- 下載私鑰檔案（.pem 格式）
- 記錄 Key ID

### 6.4 FHIR 伺服器設定

#### 1. 註冊應用程式
- 在 FHIR 伺服器註冊應用程式
- 取得 Client ID
- 設定 Redirect URI

#### 2. 設定授權範圍
- `patient/Patient.read`
- `patient/Observation.read`
- `patient/MedicationStatement.read`
- `patient/Encounter.read`
- `patient/Condition.read`

### 6.5 生產環境部署

#### 使用 PM2（建議）
```bash
npm install -g pm2
pm2 start server.js --name "palliative-care-bot"
pm2 save
pm2 startup
```

#### 使用 Docker（未來功能）
```bash
docker build -t palliative-care-bot .
docker run -d -p 3000:3000 --env-file .env palliative-care-bot
```

### 6.6 監控與維護

#### 日誌管理
- 日誌檔案：`server.log`
- 錯誤日誌：記錄所有錯誤與例外
- 存取日誌：記錄所有 API 請求

#### 效能監控
- 使用 `/api/metrics` 端點監控系統效能
- 監控資料庫大小與效能
- 監控 API 回應時間

#### 備份策略
- 定期備份 SQLite 資料庫
- 備份加密金鑰（安全儲存）
- 備份環境變數設定

---

## 7. 使用流程圖

### 7.1 醫療資訊查詢流程

```
使用者發送「查詢病歷」
    ↓
Bot 回傳 LIFF URL
    ↓
使用者點擊連結，開啟 LIFF App
    ↓
LIFF App 啟動 SMART on FHIR 授權
    ↓
使用者授權應用程式存取病歷
    ↓
系統從 FHIR 伺服器取得病歷資料
    ↓
AI 解析並以易懂方式呈現
    ↓
以 Flex Message 回傳給使用者
```

### 7.2 法律查詢流程

```
使用者發送法律問題
    ↓
系統進行語意搜尋（ChromaDB）
    ↓
找出相關法條
    ↓
AI 生成易懂的解釋
    ↓
以 Flex Message 回傳給使用者
```

### 7.3 調解服務流程

```
使用者對話包含衝突訊號
    ↓
系統偵測到衝突
    ↓
從 FHIR 取得病患狀況
    ↓
比較不同醫療選項
    ↓
生成調解建議
    ↓
以 Flex Message 回傳給使用者
    ↓
記錄調解過程（供社工參考）
```

### 7.4 遺言錄製與解鎖流程

```
使用者發送「遺言錄製」
    ↓
Bot 回傳 LIFF URL
    ↓
使用者錄製遺言
    ↓
系統轉錄、情緒分析、加密儲存
    ↓
建立區塊鏈存證
    ↓
（未來）守門人認證解鎖
    ↓
守門人輸入 TOTP 驗證碼
    ↓
系統驗證並解鎖遺言
```

---

## 8. 系統需求

### 8.1 伺服器需求

#### 最低需求
- **CPU：** 2 核心
- **記憶體：** 2GB RAM
- **硬碟：** 10GB 可用空間
- **網路：** 穩定的網際網路連線

#### 建議需求
- **CPU：** 4 核心或更多
- **記憶體：** 4GB RAM 或更多
- **硬碟：** 20GB 可用空間（SSD 建議）
- **網路：** 100Mbps 或更快

### 8.2 外部服務需求

#### 必要服務
- **LINE Messaging API：** 用於 Bot 功能
- **FHIR 伺服器：** 用於醫療資料存取
- **OpenAI API：** 用於 AI 功能

#### 選用服務
- **ChromaDB 伺服器：** 如不使用本地檔案儲存
- **Redis：** 如需要分散式快取
- **雲端儲存：** 如需要儲存大量檔案

### 8.3 瀏覽器需求（LIFF App）

#### 支援的瀏覽器
- Chrome（最新版本）
- Safari（最新版本）
- LINE App 內建瀏覽器

#### 功能需求
- JavaScript 啟用
- Cookies 啟用
- Local Storage 支援

---

## 9. 參考資源

### 9.1 技術文件

- [FHIR R4 規格](https://hl7.org/fhir/R4/)
- [SMART on FHIR v2.2.0](https://hl7.org/fhir/smart-app-launch/)
- [台灣核心實作指引 (TW Core IG)](https://twcore.hl7.org.tw/ig/twcore/)
- [LINE Messaging API 文件](https://developers.line.biz/en/docs/messaging-api/)
- [LINE LIFF 文件](https://developers.line.biz/en/docs/liff/)

### 9.2 相關法規

- [病人自主權利法](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020186)
- [安寧緩和醫療條例](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020026)
- [個人資料保護法 (PDPA)](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=I0050021)

### 9.3 開發資源

- [專案 GitHub Repository](https://github.com/your-repo/palliative-care-bot)
- [技術文件目錄](./docs/)
- [API 文件](./docs/SPRINTS_1_2_3_INTEGRATION_API.md)

---

## 附錄

### A. 錯誤代碼說明

| 錯誤代碼 | 說明 | 解決方法 |
|---------|------|---------|
| FHIR_AUTH_ERROR | FHIR 認證失敗 | 重新進行 SMART on FHIR 授權 |
| FHIR_SERVER_ERROR | FHIR 伺服器錯誤 | 稍後再試或聯繫系統管理員 |
| RAG_QUERY_ERROR | 法律查詢錯誤 | 重新查詢或簡化問題 |
| MEDIATION_ERROR | 調解服務錯誤 | 稍後再試或聯繫社工 |
| SPEECH_RECOGNITION_ERROR | 語音辨識錯誤 | 重新錄製或使用文字輸入 |

### B. 常見問題

**Q: 如何重新進行 FHIR 授權？**  
A: 發送「登入」或「重新授權」給 Bot，系統會提供新的授權連結。

**Q: 法律查詢沒有結果怎麼辦？**  
A: 嘗試使用不同的關鍵字或簡化問題。如仍無結果，可聯繫客服。

**Q: 如何設定守門人？**  
A: 發送「註冊守門人」給 Bot，系統會引導您完成註冊流程。

**Q: 週報何時發送？**  
A: 每週日晚上 8:00 自動發送。您也可以隨時發送「週報」查詢。

---

**文件版本：** 1.0  
**最後更新：** 2024年  
**維護者：** 安寧寶開發團隊

---

*本文檔為申請文件附件，詳細說明安寧寶應用程式的功能與技術實作。*



