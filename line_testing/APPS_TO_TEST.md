# 📱 LINE LIFF Apps 測試清單

本文檔列出所有需要在 LINE 環境中測試的 LIFF 應用程式。

---

## 🎯 核心 LINE LIFF 應用程式（根據 Product Backlog）

根據 `.cursor/product_backlog.md` 和實際實現，主要有 **2 個核心 LIFF 應用程式**需要測試：

| # | LIFF App 名稱 | 路由路徑 | HTML 文件 | Epic | 功能描述 | 測試狀態 |
|---|--------------|---------|-----------|------|----------|---------|
| 1 | **遺言錄製** | `/liff/legacy-recording` | `legacy-recording.html` | EPIC-5 | 數位遺言導引（錄音/錄影、AI 降噪、情緒分析、定時觸發） | ⚠️ 需測試 |
| 2 | **TOTP 設定** | `/liff/totp-setup` | `totp-setup.html` | EPIC-6.2 | 守門人 TOTP 2FA 雙重驗證設定 | ✅ 有完整測試文檔 |

---

## 📋 其他輔助路由（技術實現細節）

`server.js` 中還定義了其他輔助路由，這些是技術實現的一部分，**不需要單獨在 LINE 中測試**：

- `/liff` - FHIR SMART Launch 主頁（技術入口，根據 `.cursor/execution-readiness-check.md` 可能是登入頁）
- `/liff/speech` - 語音錄製（可能與遺言錄製整合）
- `/liff/cultural-profile` - 文化背景檔案（EPIC-1.3，可能整合在主流程中）
- `/liff/voice-input` - 語音輸入（EPIC-4.1，多語系支援功能，Sprint 5 已實作，但屬於輔助功能）

---

## 📋 主要應用程式詳細說明

### 1. ⚠️ 遺言錄製 (`/liff/legacy-recording`) - **EPIC-5: 數位遺言導引**

**優先級**: MUST（MVP 核心功能）

**狀態**: 需要測試（核心功能）

**功能**（根據 Product Backlog EPIC-5）:
- 沉浸式 LIFF 全螢幕介面
- 多模態錄製（錄音/錄影）
- 主題選擇（感念篇、叮嚀篇、回憶篇）
- AI 降噪與音質增強
- 情緒分析與逐字稿生成
- 定時觸發設定機制

**相關 Story**:
- Story 5.1: LIFF 沉浸式介面設計 ✅
- Story 5.2: 主題選擇與多模態錄製功能 ✅
- Story 5.3: AI 降噪與音質增強 ✅
- Story 5.4: 智慧合成與情緒分析 ✅
- Story 5.5: 定時觸發設定機制 ✅

**HTML 文件**: `liff/legacy-recording.html`

**JavaScript**: `liff/js/legacy-recording.js`

**CSS**: `liff/css/legacy-recording.css`

**LIFF ID**: 
- 優先使用 `LIFF_ID_LEGACY_RECORDING`
- 如果未設定，使用 `LIFF_ID`

**環境變數**:
- `LIFF_ID_LEGACY_RECORDING` - 遺言錄製專用 LIFF ID（可選）
- `LIFF_ID` - 備用 LIFF ID

**測試需求**:
- [ ] 確認頁面在 LINE 中正常載入（全螢幕模式）
- [ ] 確認主題選擇功能正常
- [ ] 確認錄音/錄影功能正常
- [ ] 確認 AI 降噪功能正常
- [ ] 確認情緒分析功能正常
- [ ] 確認定時觸發設定正常
- [ ] 確認資料加密儲存正常

**參考文件**:
- `.cursor/sprints.md` - Task 1.3 和 Task 1.4 相關內容
- `.cursor/execution-readiness-check.md` - LIFF App 配置說明

---

### 2. ✅ TOTP 設定 (`/liff/totp-setup`) - **EPIC-6.2: 守門人認證流程**

**優先級**: SHOULD

**狀態**: 已有完整測試文檔和指南

**功能**:
- TOTP 2FA 雙重驗證設定
- QR Code 生成與掃描
- 驗證碼驗證流程

**相關 Story**:
- Story 6.2: 守門人認證流程 ✅

**測試文檔**:
- `QUICK_START_LINE_TEST.md` - 快速開始指南
- `totp-liff-testing-guide.md` - 完整測試指南
- `LINE_TEST_STEPS.md` - 詳細測試步驟

**HTML 文件**: `liff/totp-setup.html`

**LIFF ID**: `2008759653-S4nNh92r` (使用 `LIFF_ID`)

**環境變數**:
- `LIFF_ID` - LIFF App ID
- `APP_URL` - 應用程式 URL（ngrok URL）

**測試 URL**: `https://liff.line.me/2008759653-S4nNh92r`

**參考文件**:
- `.cursor/agents/AGENT-006-sprint6-totp-2fa.md` - TOTP 實作細節

---

## 🔧 測試準備

### 1. 環境設置

運行測試準備腳本：

```bash
./line_testing/scripts/ensure-line-test-ready.sh
```

這個腳本會：
- ✅ 檢查並啟動伺服器（如果未運行）
- ✅ 檢查並啟動 ngrok（如果未運行）
- ✅ 自動更新 `.env` 中的 `APP_URL`
- ✅ 啟動 URL 監控腳本
- ✅ 顯示所有配置資訊

### 2. LINE Developers Console 設置

根據 `.cursor/execution-readiness-check.md`，專案支援 **1-2 個 LIFF Apps**：

**方案 A（推薦 MVP）**: 使用 1 個 LIFF App
- Endpoint URL: `https://your-ngrok-url.ngrok-free.app/liff`
- 用於所有路由

**方案 B（推薦生產）**: 使用 2 個 LIFF Apps
- LIFF App 1: `https://taiwancares.com/liff` (登入頁/SMART Launch)
- LIFF App 2: `https://taiwancares.com/liff/legacy-recording` (遺言錄製頁)

對於每個需要測試的 LIFF App，需要在 LINE Developers Console 中設置：

1. **訪問**: https://developers.line.biz/console/
2. **選擇 Channel（Bot）**
3. **進入 "LIFF" 頁籤**
4. **為每個 App 建立或編輯 LIFF App**:
   - 設定 Endpoint URL（使用 ngrok URL + 路由路徑）
   - 設定 Scope（通常需要 `profile`）
   - 記錄 LIFF ID

### 3. 環境變數設置

在 `.env` 文件中設置：

```bash
# 主要 LIFF ID（用於多數 App）
LIFF_ID=2008759653-S4nNh92r

# 可選：專用 LIFF ID（如果需要分離）
# LIFF_ID_LEGACY_RECORDING=your-legacy-liff-id

# 應用程式 URL（ngrok URL）
APP_URL=https://your-ngrok-url.ngrok-free.app

# FHIR 配置（用於主頁/SMART Launch）
FHIR_SERVER_URL=your-fhir-server-url
FHIR_CLIENT_ID=your-fhir-client-id
```

---

## 🧪 測試流程

### 基本測試流程（適用於所有 App）

1. **更新 LINE Developers Console**
   - 設定 LIFF App 的 Endpoint URL
   - 確認 Scope 設定正確

2. **在 LINE 中打開 LIFF URL**
   - 方法 1: 直接發送 LIFF URL 到 LINE 聊天
   - 方法 2: 透過 Bot 選單
   - 方法 3: 透過 Bot 訊息中的連結

3. **基本功能測試**
   - ✅ 頁面正常載入（無 SDK 錯誤）
   - ✅ 自動取得 LINE 用戶 ID
   - ✅ 主要功能正常運作
   - ✅ API 請求成功

4. **進階功能測試**
   - 根據每個 App 的具體功能進行測試
   - 測試錯誤處理
   - 測試邊界情況

---

## 📊 測試狀態追蹤

| App | Epic | 優先級 | 測試文檔 | 測試腳本 | 測試狀態 | 備註 |
|-----|------|--------|---------|---------|---------|------|
| **遺言錄製** | EPIC-5 | MUST | ❌ | ❌ | ⚠️ 待測試 | 核心功能，需建立測試文檔 |
| **TOTP 設定** | EPIC-6.2 | SHOULD | ✅ | ✅ | ✅ 完整 | 有完整測試指南 |

---

## 🎯 下一步行動

### 優先級 1: 遺言錄製（EPIC-5）⚠️ **核心功能，需立即測試**
- ❌ 尚未有測試文檔
- ⚠️ 這是 MVP 核心功能（EPIC-5 為 MUST 優先級）
- 📝 需要建立完整的測試指南（參考 TOTP 測試文檔格式）
- 🎯 測試重點：
  - LIFF 全螢幕介面載入
  - 錄音/錄影功能
  - AI 降噪功能
  - 情緒分析功能
  - 定時觸發設定
  - 資料加密儲存

### 優先級 2: TOTP 設定（EPIC-6.2）✅ **已完成**
- ✅ 已完成測試文檔
- ✅ 可立即開始測試
- 參考: `QUICK_START_LINE_TEST.md`

---

## 📚 相關文檔

### 用戶流程文檔
- **`USER_FLOW_MAPPING.md`** ⭐ - **完整用戶流程映射**（SMART Launch、LIFF App 使用時機、用戶旅程）

### LINE 測試文檔
- `README.md` - LINE 測試文件夾概覽
- `QUICK_START_LINE_TEST.md` - 快速開始指南（TOTP）
- `totp-liff-testing-guide.md` - TOTP 完整測試指南
- `LINE_TEST_STEPS.md` - 詳細測試步驟
- `SETUP_LINE_CREDENTIALS.md` - 憑證設置指南
- `LINE_TEST_AUTOMATION.md` - 自動化測試指南

### 專案文檔（.cursor/）
- `.cursor/product_backlog.md` - 產品待辦清單（EPIC-5, EPIC-6.2）
- `.cursor/sprints.md` - Sprint 規劃與實作狀態
- `.cursor/execution-readiness-check.md` - 執行準備度檢查（LIFF App 配置說明）
- `.cursor/agents/AGENT-006-sprint6-totp-2fa.md` - TOTP 實作細節

### LINE API 文檔（.docs/line-api/）
- `.docs/line-api/liff/` - LIFF 官方文檔
- `.docs/line-api/README.md` - LINE API 總覽

---

**最後更新**: 2025-12-25
