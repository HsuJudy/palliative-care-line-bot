# 🚀 TOTP 2FA LINE 測試快速指南

快速指南：如何在 LINE 應用程式中測試 TOTP 2FA 功能。

---

## ✅ 當前狀態

根據配置檢查：
- ✅ **LIFF_ID**: 已設定 (`2008759653-S4nNh92r`)
- ❌ **APP_URL**: 需要設定
- ✅ **LIFF 頁面**: 已實作 (`/liff/totp-setup`)
- ✅ **API 端點**: 已實作 (`/api/security/totp/*`)

---

## 🎯 快速開始（使用 ngrok 進行本地測試）

### 步驟 1: 安裝並啟動 ngrok

```bash
# 如果還沒有安裝 ngrok
# macOS:
brew install ngrok

# 或從官網下載: https://ngrok.com/download

# 啟動 ngrok（假設伺服器運行在 3000 端口）
ngrok http 3000
```

ngrok 會顯示類似這樣的輸出：
```
Forwarding  https://abc123def456.ngrok.io -> http://localhost:3000
```

**複製 HTTPS URL**（例如：`https://abc123def456.ngrok.io`）

### 步驟 2: 更新環境變數

編輯 `.env` 文件，添加或更新 `APP_URL`：

```bash
APP_URL=https://abc123def456.ngrok.io
```

### 步驟 3: 更新 LINE Developers Console

1. 訪問：https://developers.line.biz/console/
2. 選擇您的 Channel
3. 進入 "LIFF" 頁籤
4. 找到您的 LIFF App（或建立新的）
5. 編輯 "Endpoint URL"，設定為：
   ```
   https://abc123def456.ngrok.io/liff/totp-setup
   ```
6. 儲存設定

### 步驟 4: 重啟伺服器

```bash
# 停止當前伺服器（Ctrl+C）
# 然後重新啟動
npm start
# 或
node server.js
```

### 步驟 5: 在 LINE 中測試

1. **開啟 LINE 應用程式**（手機或桌面版）

2. **打開您的 Bot**
   - 找到您的 Bot 並加入為好友
   - 或在 Bot 中發送包含 LIFF URL 的訊息

3. **訪問 LIFF URL**
   - 方法 1：透過 Bot 選單
   - 方法 2：直接訪問：`https://liff.line.me/2008759653-S4nNh92r`

4. **預期結果**：
   - ✅ 頁面正常載入（不會看到「無法載入 LINE SDK」錯誤）
   - ✅ 自動取得 LINE 用戶 ID
   - ✅ 顯示 QR Code
   - ✅ 可以完成 TOTP 設定流程

---

## 🧪 測試流程

### 1. TOTP 設定

- 頁面載入後自動生成 QR Code
- 使用驗證器應用程式（Google Authenticator、Microsoft Authenticator）掃描 QR Code
- 點擊「下一步：驗證設定」
- 輸入驗證器顯示的 6 位數驗證碼
- 點擊「驗證並完成設定」
- ✅ 應該顯示「TOTP 雙重驗證已成功設定！」

### 2. 驗證功能

可以透過 API 測試驗證功能：

```bash
# 取得您的 LINE User ID（從 LIFF 頁面的控制台或資料庫）

# 測試驗證端點
curl -X POST https://your-ngrok-url.ngrok.io/api/security/totp/verify \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "YOUR_LINE_USER_ID",
    "token": "123456"
  }'
```

### 3. 狀態查詢

```bash
curl "https://your-ngrok-url.ngrok.io/api/security/totp/status?userId=YOUR_LINE_USER_ID"
```

---

## 🔍 疑難排解

### 問題：頁面顯示「無法載入 LINE SDK」

**解決方法**：
- ✅ 確認在 LINE 應用程式中打開（不是在瀏覽器）
- ✅ 確認 LIFF_ID 正確設定
- ✅ 確認 Endpoint URL 設定正確

### 問題：無法取得 userId

**解決方法**：
- ✅ 確認 LINE Developers Console 中 LIFF App 的 Scope 包含 `profile`
- ✅ 確認用戶已登入 LINE

### 問題：API 請求失敗

**解決方法**：
- ✅ 確認 APP_URL 與 ngrok URL 一致
- ✅ 確認伺服器正在運行
- ✅ 檢查伺服器日誌錯誤訊息

### 問題：QR Code 無法顯示

**解決方法**：
- ✅ 檢查伺服器日誌
- ✅ 確認 `ENCRYPTION_MASTER_KEY` 已正確設定
- ✅ 測試 API 端點是否正常

---

## 📝 檢查清單

測試前確認：

- [ ] ngrok 正在運行並顯示 HTTPS URL
- [ ] `.env` 中的 `APP_URL` 已更新為 ngrok URL
- [ ] LINE Developers Console 中的 LIFF Endpoint URL 已更新
- [ ] 伺服器已重啟並載入新的環境變數
- [ ] 伺服器可以訪問（測試：`curl https://your-ngrok-url.ngrok.io/health`）

測試時確認：

- [ ] 在 LINE 應用程式中打開 LIFF URL
- [ ] 頁面正常載入（無 SDK 錯誤）
- [ ] QR Code 正常顯示
- [ ] 可以掃描 QR Code
- [ ] 可以輸入驗證碼
- [ ] 驗證成功
- [ ] 顯示成功訊息

---

## 🎉 下一步

測試完成後，您可以：

1. **部署到生產環境**
   - 使用真實的 HTTPS 域名
   - 更新 `APP_URL` 為生產 URL
   - 更新 LINE Developers Console 中的 Endpoint URL

2. **整合到 Bot 流程**
   - 在 Bot 選單中添加「設定 TOTP」選項
   - 或透過訊息發送 LIFF URL

3. **測試完整流程**
   - 測試守門人解鎖遺言時的 TOTP 驗證
   - 測試 TOTP 停用功能
   - 測試認證記錄功能

---

## 📚 相關文件

- 詳細測試指南：`tests/integration/totp-liff-testing-guide.md`
- LIFF 官方文件：https://developers.line.biz/en/docs/liff/
- ngrok 文件：https://ngrok.com/docs

---

**需要幫助？** 執行 `node scripts/check-liff-config.js` 檢查配置狀態。

