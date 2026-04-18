# 🔄 LINE Bot 用戶流程映射

本文檔說明用戶從加入 Bot 到使用各功能的完整流程，包括 SMART Launch 和各 LIFF 應用程式的使用時機。

---

## 📊 完整用戶流程圖

```
用戶加入 Bot
    │
    ├─→ [首次使用] 歡迎訊息
    │       │
    │       ├─→ 需要 FHIR 資料的功能？
    │       │       │
    │       │       └─→ SMART Launch (/liff) - 一次性設定
    │       │               │
    │       │               └─→ 儲存 LINE User ID ↔ Patient ID 對應
    │       │
    │       └─→ 不需要 FHIR 的功能 → 直接使用
    │
    ├─→ [日常使用] 主要功能
    │       │
    │       ├─→ EPIC-5: 遺言錄製
    │       │       └─→ /liff/legacy-recording
    │       │               │
    │       │               ├─→ 選擇主題（感念/叮嚀/回憶）
    │       │               ├─→ 錄音/錄影
    │       │               ├─→ AI 降噪處理
    │       │               ├─→ 情緒分析
    │       │               └─→ 設定觸發時機
    │       │
    │       ├─→ EPIC-6.2: 守門人設定
    │       │       └─→ /liff/totp-setup
    │       │               │
    │       │               ├─→ 掃描 QR Code
    │       │               ├─→ 設定 TOTP 2FA
    │       │               └─→ 完成認證設定
    │       │
    │       ├─→ EPIC-1: 法律諮詢 (RAG)
    │       │       └─→ 直接對話（不需 LIFF）
    │       │
    │       ├─→ EPIC-2: 家庭決策支援
    │       │       └─→ 直接對話 + Flex Messages
    │       │
    │       ├─→ EPIC-3: 遺願清單
    │       │       └─→ 直接對話
    │       │
    │       └─→ EPIC-4: 多語系語音輸入
    │               └─→ /liff/voice-input (輔助功能)
```

---

## 🔐 SMART Launch 流程詳解

### 什麼時候需要 SMART Launch？

**需要 FHIR 資料的功能**：
- EPIC-1.2: 臨床條件查詢（需要 FHIR Patient 資源）
- EPIC-2.1: 中立調解（需要 FHIR Observation/Condition 資源）
- EPIC-2.2: 週報生成（需要 FHIR Observation 資源）

**不需要 FHIR 的功能**（可直接使用）：
- EPIC-5: 遺言錄製（本地儲存）
- EPIC-6.2: TOTP 設定（本地資料庫）
- EPIC-1.1: 法律條文查詢（RAG 向量資料庫）
- EPIC-1.3: 族群習俗提示（本地知識庫）
- EPIC-3: 遺願清單（本地資料庫）

### SMART Launch 流程

```
1. 用戶首次使用需要 FHIR 的功能
   │
   ├─→ Bot 發送 LIFF URL: https://liff.line.me/{LIFF_ID}
   │    (路由: /liff → index.html)
   │
   ├─→ 用戶點擊，開啟 LIFF 頁面
   │    │
   │    ├─→ LIFF SDK 初始化
   │    │       └─→ 取得 LINE User ID
   │    │
   │    └─→ SMART on FHIR Launch (smart-launch.js)
   │            │
   │            ├─→ OAuth 2.0 + PKCE 授權流程
   │            │       │
   │            │       ├─→ 導向 FHIR 伺服器授權頁
   │            │       ├─→ 用戶授權
   │            │       └─→ 取得 Access Token
   │            │
   │            ├─→ 取得 Patient 資源
   │            │       └─→ 顯示病患資訊
   │            │
   │            └─→ 儲存對應關係
   │                    └─→ POST /api/session
   │                            {
   │                              lineUserId: "...",
   │                              patientId: "...",
   │                              fhirServerUrl: "..."
   │                            }
   │
   └─→ [完成] 之後使用需要 FHIR 的功能時，從 Session 取得 Patient ID
```

### SMART Launch 是否只執行一次？

**答案：不一定，取決於實作方式**

**方案 A：Session 永久有效**
- SMART Launch 執行一次
- Session 儲存 LINE User ID ↔ Patient ID 對應
- 之後直接從 Session 取得資料
- **問題**：Access Token 可能過期

**方案 B：Token 刷新機制**
- SMART Launch 執行一次，取得 Refresh Token
- Access Token 過期時自動刷新
- Session 永久有效

**方案 C：每次需要時重新授權**
- 如果沒有有效的 Access Token，重新執行 SMART Launch
- 用戶體驗較差，但最安全

**建議實作**（根據 `smart-launch.js`）：
- 第一次執行 SMART Launch
- 儲存 LINE User ID ↔ Patient ID 對應到 Session
- 如果後續 Access Token 過期，提示用戶重新授權
- **實際上，SMART Launch 可能需要在 Token 過期時重新執行**

---

## 📱 LIFF 應用程式使用流程

### 1. 遺言錄製 (`/liff/legacy-recording`)

**觸發時機**：
- 用戶發送關鍵字（如「錄製遺言」、「數位遺言」）
- 用戶點擊 Rich Menu 按鈕
- 用戶點擊 Bot 訊息中的 LIFF URL

**流程**：
```
用戶觸發遺言錄製
    │
    ├─→ Bot 發送 LIFF URL: https://liff.line.me/{LIFF_ID}/legacy-recording
    │
    ├─→ 用戶點擊，開啟 LIFF 全螢幕頁面
    │    │
    │    ├─→ LIFF SDK 初始化
    │    │       └─→ 取得 LINE User ID
    │    │
    │    ├─→ 顯示主題選擇（感念/叮嚀/回憶）
    │    │
    │    ├─→ 用戶選擇主題並開始錄製
    │    │       │
    │    │       ├─→ 錄音/錄影（MediaRecorder API）
    │    │       ├─→ 預覽錄製內容
    │    │       ├─→ 上傳到伺服器
    │    │       ├─→ AI 降噪處理
    │    │       ├─→ 語音轉文字
    │    │       ├─→ 情緒分析
    │    │       └─→ 加密儲存
    │    │
    │    ├─→ 設定觸發時機
    │    │       ├─→ 選擇日期/事件
    │    │       └─→ 指定收件人
    │    │
    │    └─→ 完成，返回 Bot 對話
    │
    └─→ Bot 確認訊息：「遺言已成功儲存...」
```

**是否需 SMART Launch**：❌ 不需要（本地儲存，不需 FHIR）

---

### 2. TOTP 設定 (`/liff/totp-setup`)

**觸發時機**：
- 用戶被指定為守門人（Gatekeeper）
- 用戶發送關鍵字（如「設定守門人」、「TOTP」）
- 用戶點擊 Rich Menu 按鈕

**流程**：
```
用戶觸發 TOTP 設定
    │
    ├─→ Bot 發送 LIFF URL: https://liff.line.me/{LIFF_ID}/totp-setup
    │
    ├─→ 用戶點擊，開啟 LIFF 頁面
    │    │
    │    ├─→ LIFF SDK 初始化
    │    │       └─→ 取得 LINE User ID
    │    │
    │    ├─→ 檢查是否已設定
    │    │       ├─→ 已設定 → 顯示「已設定」訊息
    │    │       └─→ 未設定 → 繼續流程
    │    │
    │    ├─→ 生成 TOTP Secret 和 QR Code
    │    │       └─→ POST /api/security/totp/setup
    │    │
    │    ├─→ 顯示 QR Code
    │    │       └─→ 用戶使用驗證器 App 掃描
    │    │
    │    ├─→ 驗證設定
    │    │       ├─→ 用戶輸入 6 位數驗證碼
    │    │       └─→ POST /api/security/totp/verify
    │    │
    │    └─→ 完成，返回 Bot 對話
    │
    └─→ Bot 確認訊息：「TOTP 雙重驗證已成功設定！」
```

**是否需 SMART Launch**：❌ 不需要（本地資料庫，不需 FHIR）

---

### 3. 語音輸入 (`/liff/voice-input`) - 輔助功能

**觸發時機**：
- 用戶選擇使用語音輸入（多語系支援）
- 整合在其他流程中（如遺言錄製、法律諮詢）

**流程**：
```
用戶觸發語音輸入
    │
    ├─→ Bot 發送 LIFF URL: https://liff.line.me/{LIFF_ID}/voice-input
    │
    ├─→ 用戶點擊，開啟 LIFF 頁面
    │    │
    │    ├─→ 選擇語言（台語/客語/繁體中文）
    │    │
    │    ├─→ 錄製語音
    │    │
    │    ├─→ 上傳並轉錄
    │    │       ├─→ 台語/客語 → FormoSpeech
    │    │       └─→ 中文 → OpenAI Whisper
    │    │
    │    └─→ 返回轉錄結果
    │
    └─→ 結果用於後續流程（如法律諮詢、遺言錄製等）
```

**是否需 SMART Launch**：❌ 不需要（語音轉文字服務，不需 FHIR）

---

## 🎯 用戶流程總結表

| 功能 | LIFF App | 路由 | 需 SMART Launch? | 觸發時機 | 使用頻率 |
|------|----------|------|------------------|----------|----------|
| **FHIR 登入** | 主頁 | `/liff` | ✅ 是（首次或 Token 過期時） | 需要 FHIR 資料時 | 一次性或 Token 過期時 |
| **遺言錄製** | 遺言錄製 | `/liff/legacy-recording` | ❌ 否 | 用戶想要錄製遺言 | 多次（可錄製多個） |
| **TOTP 設定** | TOTP 設定 | `/liff/totp-setup` | ❌ 否 | 被指定為守門人時 | 一次性 |
| **語音輸入** | 語音輸入 | `/liff/voice-input` | ❌ 否 | 需要使用語音時 | 按需使用 |

---

## 🔄 典型用戶旅程範例

### 旅程 1：新用戶（病患）- 遺言錄製

```
1. 用戶加入 Bot
   └─→ 收到歡迎訊息

2. 用戶想要錄製遺言
   └─→ 發送「我想錄製遺言」
   └─→ Bot 發送 LIFF URL: /liff/legacy-recording
   └─→ 用戶點擊，進入全螢幕錄製介面
   └─→ 完成錄製、設定觸發時機
   └─→ 返回 Bot，收到確認訊息

3. 用戶想要指定守門人
   └─→ 發送「設定守門人」
   └─→ Bot 引導輸入守門人 LINE ID
   └─→ Bot 通知守門人
   └─→ 守門人收到 TOTP 設定連結: /liff/totp-setup
   └─→ 守門人完成 TOTP 設定
```

### 旅程 2：照顧者 - 需要 FHIR 資料

```
1. 用戶加入 Bot
   └─→ 收到歡迎訊息

2. 用戶查詢臨床條件決策權力
   └─→ 發送「我想了解末期病人的權利」
   └─→ Bot 需要 FHIR Patient 資料
   └─→ Bot 發送 SMART Launch 連結: /liff
   └─→ 用戶點擊，完成 SMART Launch
   └─→ 儲存 LINE User ID ↔ Patient ID 對應

3. 之後查詢臨床條件
   └─→ 直接從 Session 取得 Patient ID
   └─→ 查詢 FHIR 資源
   └─→ 返回 RAG 結果 + Flex Message
```

---

## 📝 測試流程建議

### 測試場景 1：SMART Launch（一次性）

1. **首次使用需要 FHIR 的功能**
   - 觸發需要 FHIR 的功能（如臨床條件查詢）
   - 確認 Bot 發送 `/liff` URL
   - 點擊進入，完成 SMART Launch
   - 確認 Session 已儲存對應關係

2. **之後使用相同功能**
   - 再次觸發需要 FHIR 的功能
   - 確認不需要重新 SMART Launch（從 Session 取得資料）

3. **Token 過期情況**
   - 模擬 Access Token 過期
   - 確認系統提示重新授權或自動刷新

### 測試場景 2：遺言錄製（可多次使用）

1. **首次錄製**
   - 觸發遺言錄製
   - 完成完整流程（選擇主題、錄製、設定觸發）
   - 確認資料已加密儲存

2. **再次錄製**
   - 可以錄製多個遺言
   - 每個遺言獨立設定觸發時機

### 測試場景 3：TOTP 設定（一次性）

1. **首次設定**
   - 被指定為守門人
   - 收到 TOTP 設定連結
   - 完成 QR Code 掃描和驗證

2. **已設定情況**
   - 再次訪問 TOTP 設定頁面
   - 確認顯示「已設定」訊息

---

## 🔗 相關文檔

- `APPS_TO_TEST.md` - LIFF 應用程式測試清單
- `SETUP_LINE_CREDENTIALS.md` - LINE 憑證設置
- `.cursor/product_backlog.md` - 產品待辦清單（Epic 定義）
- `liff/js/smart-launch.js` - SMART Launch 實作
- `src/routes/webhook.js` - Bot 訊息處理

---

**最後更新**: 2025-12-25

