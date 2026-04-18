# 安寧照護 LINE Bot

![CI](https://github.com/HsuJudy/palliative-care-line-bot/actions/workflows/ci.yml/badge.svg)
![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)
![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen)

一個整合 SMART on FHIR 的安寧病房陪伴機器人，提供醫療資訊查詢、臨終照護衛教、行政事項協助與心理支持。

## 🏗️ 專案架構

```
.
├── server.js                 # Express 伺服器主程式
├── src/
│   ├── routes/
│   │   ├── webhook.js        # LINE Webhook 路由處理
│   │   └── token.js          # Channel Access Token 管理路由
│   ├── services/
│   │   ├── lineService.js    # LINE Bot 服務邏輯
│   │   ├── fhirService.js    # FHIR 客戶端服務
│   │   └── tokenService.js   # Channel Access Token v2.1 服務
│   ├── middleware/
│   │   ├── lineAuth.js       # LINE 簽章驗證中間件
│   │   └── errorHandler.js   # 錯誤處理中間件
│   └── utils/
│       └── flexMessages.js   # LINE Flex Message 工具
├── liff/
│   ├── index.html            # LIFF 應用程式入口
│   └── js/
│       └── smart-launch.js   # SMART on FHIR 登入邏輯
├── .env.example              # 環境變數範例
└── package.json              # 專案依賴
```

## 🚀 快速開始

> **🔍 Having trouble?** Check out our debugging guides:
> - **[Quick Debug Guide](./QUICK_DEBUG_GUIDE.md)** - Step-by-step debugging for common issues
> - **[Channel Configuration](./CHANNEL_CONFIGURATION.md)** - Understanding your LINE channel setup
> - **Rich Menu Issues?** Run `node diagnose-rich-menu.js` for diagnostics

### 1. 安裝依賴

```bash
npm install
```

### 2. 設定環境變數

複製 `.env.example` 並建立 `.env` 檔案：

```bash
cp .env.example .env
```

編輯 `.env` 並填入以下資訊：

- **LINE Bot 設定：**
  - `LINE_CHANNEL_SECRET`: LINE Developers Console 中的 Channel Secret
  - `LINE_CHANNEL_ID`: LINE Developers Console 中的 Channel ID
  - `LINE_CHANNEL_ACCESS_TOKEN`: (選用) 舊版 Channel Access Token，作為後備方案
  - `LINE_PRIVATE_KEY_PATH`: 私鑰檔案路徑（用於 JWT assertion，例如：`keys/private-key.pem`）
  - `LINE_KEY_ID`: (選用) LINE Developers Console 中的 Key ID
  - `LIFF_ID`: LINE Developers Console 中建立的 LIFF App ID

- **FHIR 伺服器設定：**
  - `FHIR_SERVER_URL`: FHIR 伺服器基礎 URL
  - `FHIR_CLIENT_ID`: FHIR 客戶端 ID
  - `FHIR_CLIENT_SECRET`: FHIR 客戶端密鑰（如需要）
  - `FHIR_REDIRECT_URI`: OAuth 重導向 URI（應指向 `/liff`）

### 3. 啟動伺服器

```bash
npm start
```

開發模式（自動重載）：

```bash
npm run dev
```

伺服器將在 `http://localhost:3000` 啟動。

## 📱 LINE Bot 設定

### Channel Access Token v2.1 設定

本專案使用 **Channel Access Token v2.1** 搭配 **JWT Assertion** 進行認證，提供更安全的 token 管理機制。

#### 1. 產生私鑰對

在 LINE Developers Console 中：
1. 進入您的 Channel 設定
2. 前往「Channel access token」頁籤
3. 點擊「Generate」產生私鑰對
4. 下載私鑰檔案（`.pem` 格式）
5. 將私鑰檔案放置在專案目錄中（例如：`keys/private-key.pem`）
6. 記錄 Key ID（如果提供）

#### 2. 設定環境變數

在 `.env` 檔案中設定：
```bash
LINE_CHANNEL_ID=your_channel_id
LINE_PRIVATE_KEY_PATH=keys/private-key.pem
LINE_KEY_ID=your_key_id  # 選用
```

#### 3. 發行 Channel Access Token

啟動伺服器後，可以透過以下方式發行 token：

**透過 API：**
```bash
# 發行新的 token
curl -X POST http://localhost:3000/token/issue

# 查看 token 資訊
curl http://localhost:3000/token/info

# 重新整理 token
curl -X POST http://localhost:3000/token/refresh
```

**自動管理：**
系統會自動在需要時發行和更新 token，無需手動操作。Token 會自動儲存並在到期前 5 分鐘自動更新。

#### 4. Token 儲存

- Token 和 Key ID 配對會儲存在記憶體中
- 生產環境建議使用資料庫或 Redis 進行持久化儲存
- 每次發行新 token 時，舊 token 會自動失效

### Webhook URL

在 LINE Developers Console 中設定 Webhook URL：

```
https://your-domain.com/webhook
```

### LIFF App 設定

1. 在 LINE Developers Console 建立 LIFF App
2. 設定 Endpoint URL 為：`https://your-domain.com/liff`
3. 將 LIFF ID 填入 `.env` 檔案

## 🔐 SMART on FHIR 整合

本專案使用 **SMART on FHIR Standalone Launch** 搭配 **OAuth 2.0 + PKCE** 進行安全認證。

### 認證流程

1. 使用者透過 LINE Bot 觸發登入
2. Bot 回傳 LIFF URL
3. 使用者在 LIFF App 中進行 SMART on FHIR 授權
4. 授權完成後，LIFF App 可存取 FHIR 資源

### FHIR 資源存取

所有醫療資料均從 FHIR 伺服器即時取得，不儲存在 Bot 伺服器上，符合台灣個人資料保護法 (PDPA) 要求。

## 🛡️ 安全性

- ✅ 使用環境變數管理敏感資訊
- ✅ Channel Access Token v2.1 搭配 JWT Assertion
- ✅ Token 和 Key ID 配對安全儲存
- ✅ 自動 token 更新機制（到期前 5 分鐘）
- ✅ LINE Webhook 簽章驗證
- ✅ OAuth 2.0 + PKCE 安全認證
- ✅ 符合 PDPA 資料保護規範
- ✅ 錯誤訊息不暴露敏感資訊

## 📝 開發規範

### 語言與語調

- 所有使用者介面文字使用**繁體中文（台灣）**
- 語調：同理、沉穩、專業
- 避免過度樂觀的語氣
- 使用溫暖的表情符號：🕊️ 🕯️ 🤍 ❤️

### FHIR 資料處理

- 使用安全的陣列索引：`name[0].text` 或 `name[0].family + name[0].given[0]`
- 檢查死亡狀態：`Patient.deceasedDateTime` 或 `Encounter.hospitalization.disposition`
- 使用 LOINC 代碼處理檢驗資料
- 使用 SNOMED CT 或 ICD-10-CM 處理診斷

### 錯誤處理

- 所有錯誤都應優雅處理
- 使用本地化回退訊息（如：「資料暫無更新」）
- 不在 LINE 訊息中暴露原始 JSON 錯誤

## 🧪 執行測試

執行完整測試套件：

```bash
npm test
```

執行測試並產生覆蓋率報告（輸出至 `coverage/`）：

```bash
npm run test:coverage
```

執行程式碼風格與品質檢查：

```bash
npm run lint
```

> **測試架構：** Jest（ESM 模式）+ Supertest。83 個測試檔案涵蓋服務、路由、中介層、安全性與效能。全域覆蓋率門檻：70%。

## 🤝 貢獻指南

歡迎提交 Pull Request 或回報 Issue。

### Commit 訊息規範

本專案遵循 [Conventional Commits](https://www.conventionalcommits.org/) 格式：

```
type(scope): description
```

| Type | 用途 |
|------|------|
| `feat` | 新功能 |
| `fix` | 錯誤修正 |
| `docs` | 文件更新 |
| `test` | 測試新增或修正 |
| `refactor` | 重構（不影響功能） |
| `chore` | 建置、工具或依賴更新 |
| `security` | 安全性修正 |

**範例：**
```
feat(fhir): add patient deceased status check
fix(encryption): handle missing encryption key gracefully
test(line): add webhook validation tests
security(totp): enforce TOTP on admin routes
```

### 版本與 Changelog

本專案遵循 [Semantic Versioning](https://semver.org/)。所有版本變更記錄於 [CHANGELOG.md](./CHANGELOG.md)。

### CI/CD

每次 Push 到 `main` 或建立 PR 時，GitHub Actions 會自動執行 Lint 與測試（Node 20.x / 22.x）。建立 GitHub Release 標籤（如 `v1.1.0`）時，會自動打包並附上 release artifact。

## 📚 參考資源

- [FHIR R4 規格](https://hl7.org/fhir/R4/)
- [台灣核心實作指引 (TW Core IG)](https://twcore.hl7.org.tw/ig/twcore/)
- [LINE Messaging API 文件](https://developers.line.biz/en/docs/messaging-api/)
- [SMART on FHIR 文件](http://docs.smarthealthit.org/)

## 📄 授權

ISC License

