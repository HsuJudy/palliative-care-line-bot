# LINE Business Account 憑證設置指南

本指南說明如何設置 LINE Business Account 憑證，以便進行 LIFF 應用程式測試。

---

## 🔐 所需憑證

### 1. LINE Channel 憑證

從 LINE Developers Console 取得：

- **Channel Access Token** - 用於 Bot API 調用
- **Channel Secret** - 用於驗證 webhook 請求
- **Channel ID** - Channel 識別碼

### 2. LIFF App 設定

- **LIFF ID** - LIFF 應用程式的 ID（已設置：`2008759653-S4nNh92r`）
- **LIFF Endpoint URL** - LIFF 頁面的 URL（由 ngrok 提供）

---

## 📝 設置步驟

### 步驟 1: 準備 .env 文件

在項目根目錄創建或編輯 `.env` 文件：

```bash
# LINE Channel Credentials
LINE_CHANNEL_ACCESS_TOKEN=your_channel_access_token_here
LINE_CHANNEL_SECRET=your_channel_secret_here
LINE_CHANNEL_ID=your_channel_id_here

# LIFF Configuration
LIFF_ID=2008759653-S4nNh92r

# Application URL (will be updated automatically by scripts)
APP_URL=https://your-ngrok-url.ngrok-free.app

# Other required environment variables
ENCRYPTION_MASTER_KEY=your_32_byte_base64_key_here
PORT=3000
NODE_ENV=development
```

### 步驟 2: 取得 LINE Channel 憑證

1. **登入 LINE Developers Console**
   - 訪問：https://developers.line.biz/console/
   - 使用您的 LINE Business Account 登入

2. **選擇您的 Channel**
   - 在 Provider 列表中選擇您的 Provider
   - 選擇要使用的 Channel（Bot）

3. **取得 Channel Access Token**
   - 進入 Channel 的 "Messaging API" 頁籤
   - 滾動到 "Channel access token" 部分
   - 點擊 "Issue" 生成新的 token（或使用現有的）
   - 複製 token 並添加到 `.env` 文件的 `LINE_CHANNEL_ACCESS_TOKEN`

4. **取得 Channel Secret**
   - 在 "Basic settings" 頁籤中
   - 找到 "Channel secret"
   - 點擊 "Show" 顯示 secret
   - 複製 secret 並添加到 `.env` 文件的 `LINE_CHANNEL_SECRET`

5. **取得 Channel ID**
   - 在 "Basic settings" 頁籤中
   - 找到 "Channel ID"
   - 複製 ID 並添加到 `.env` 文件的 `LINE_CHANNEL_ID`

### 步驟 3: 設置 LIFF App

1. **進入 LIFF 頁籤**
   - 在 Channel 設定中選擇 "LIFF" 頁籤

2. **建立或編輯 LIFF App**
   - 點擊 "Add" 建立新的 LIFF App
   - 或選擇現有的 LIFF App（ID: `2008759653-S4nNh92r`）

3. **設定 LIFF App**
   - **LIFF app name**: `TOTP Setup`（或自訂名稱）
   - **Size**: `Full` 或 `Tall`
   - **Endpoint URL**: `https://your-ngrok-url.ngrok-free.app/liff/totp-setup`
     - 注意：此 URL 會在每次 ngrok 重啟時改變
     - 運行 `./line_testing/scripts/ensure-line-test-ready.sh` 會顯示當前的 URL
   - **Scope**: 至少選擇 `profile`（需要取得 userId）
   - **Bot feature**: 選擇您的主要 Bot

4. **取得 LIFF ID**
   - 建立後會顯示 LIFF ID
   - 確認與 `.env` 文件中的 `LIFF_ID` 一致

---

## 🤖 自動化協助

### 我能協助的範圍

我可以使用瀏覽器工具協助您：

1. ✅ **訪問 LINE Developers Console 頁面**
   - 查看當前設定
   - 確認配置是否正確

2. ✅ **填寫表單**
   - 幫助填寫 LIFF App 設定
   - 更新 Endpoint URL

3. ✅ **驗證設定**
   - 檢查設定是否正確
   - 確認 URL 是否可訪問

### 需要您手動完成的

由於安全限制，以下操作需要您手動完成：

1. ⚠️ **登入 LINE Developers Console**
   - 需要您的 LINE 帳號登入
   - 可能需要雙因素認證

2. ⚠️ **生成 Channel Access Token**
   - 需要在 Console 中手動點擊 "Issue"

3. ⚠️ **顯示 Channel Secret**
   - 需要在 Console 中手動點擊 "Show"

---

## 🔒 安全注意事項

### ⚠️ 重要：不要提交憑證到版本控制

1. **確保 .env 在 .gitignore 中**
   ```bash
   # 檢查 .gitignore
   grep -q "^\.env$" .gitignore && echo "✅ .env is in .gitignore" || echo "⚠️  Need to add .env to .gitignore"
   ```

2. **不要將憑證分享給他人**
   - Channel Secret 和 Access Token 可以控制您的 Bot
   - 如果洩露，請立即重新生成

3. **使用環境變數**
   - 生產環境使用環境變數管理服務
   - 不要硬編碼在程式碼中

---

## 📋 憑證檢查清單

設置完成後，確認以下項目：

- [ ] `.env` 文件已創建
- [ ] `LINE_CHANNEL_ACCESS_TOKEN` 已設置
- [ ] `LINE_CHANNEL_SECRET` 已設置
- [ ] `LINE_CHANNEL_ID` 已設置（可選）
- [ ] `LIFF_ID` 已設置
- [ ] `.env` 已添加到 `.gitignore`
- [ ] LINE Developers Console 中的 LIFF Endpoint URL 已更新

---

## 🧪 測試憑證

### 檢查憑證是否正確設置

運行配置檢查腳本：

```bash
node line_testing/scripts/check-liff-config.js
```

### 測試 Channel Access Token

```bash
# 測試 token 是否有效
curl -H "Authorization: Bearer $LINE_CHANNEL_ACCESS_TOKEN" \
     https://api.line.me/v2/bot/info
```

預期回應應該包含 Bot 資訊，而不是錯誤訊息。

---

## 🔄 更新憑證

### 如果憑證洩露

1. **立即重新生成 Channel Access Token**
   - 進入 LINE Developers Console
   - Messaging API → Channel access token → Issue new token
   - 更新 `.env` 文件

2. **考慮更新 Channel Secret**
   - 這需要重新建立 Channel
   - 僅在嚴重安全問題時執行

---

## 📞 需要協助？

如果您需要我協助設置 LIFF App：

1. **提供必要的資訊**：
   - 您的 LINE Developers Console URL
   - 需要設定的 Endpoint URL（運行腳本後會顯示）

2. **我可以協助**：
   - 訪問 Console 頁面
   - 填寫表單欄位
   - 驗證設定

3. **您需要先完成**：
   - 登入 LINE Developers Console
   - 導航到 LIFF 設定頁面
   - 然後我可以協助填寫和提交

---

**最後更新**: 2025-12-25

