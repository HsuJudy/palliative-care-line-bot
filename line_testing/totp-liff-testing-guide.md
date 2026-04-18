# TOTP 2FA LIFF 測試指南

本指南說明如何在 LINE 應用程式環境中測試 TOTP 2FA 功能。

---

## 📋 前置需求

### 1. LINE Developers 設定

1. **登入 LINE Developers Console**
   - 訪問：https://developers.line.biz/console/
   - 選擇您的 Provider 和 Channel

2. **建立 LIFF App**
   - 進入 Channel 的 "LIFF" 頁籤
   - 點擊 "Add" 建立新的 LIFF App
   - 設定如下：
     - **LIFF app name**: `TOTP Setup` (或自訂名稱)
     - **Size**: `Full` 或 `Tall`
     - **Endpoint URL**: `https://your-domain.com/liff/totp-setup`
       - 注意：必須是 HTTPS
       - 本地測試可使用 ngrok 等工具
     - **Scope**: 至少選擇 `profile` (需要取得 userId)
     - **Bot feature**: 選擇您的主要 Bot

3. **取得 LIFF ID**
   - 建立後會顯示 LIFF ID (格式：`1234567890-ABCDEFGH`)
   - 複製此 ID

### 2. 環境變數設定

在 `.env` 文件中設定：

```bash
# LIFF Configuration
LIFF_ID=your-liff-id-here

# Application URL (必須是 HTTPS，用於 LINE 環境)
APP_URL=https://your-domain.com

# Server Port (可選，預設 3000)
PORT=3000
```

**注意**：
- `APP_URL` 必須是公開可訪問的 HTTPS URL
- 本地開發可使用 ngrok 等工具建立 HTTPS 隧道

### 3. 本地開發設定（使用 ngrok）

如果需要在本地測試：

```bash
# 1. 安裝 ngrok (如果尚未安裝)
# macOS: brew install ngrok
# 或從 https://ngrok.com/download 下載

# 2. 啟動您的應用程式
npm start
# 或
node server.js

# 3. 在另一個終端中啟動 ngrok
ngrok http 3000

# 4. 複製 ngrok 提供的 HTTPS URL (例如: https://abc123.ngrok.io)
# 5. 更新 .env 中的 APP_URL
APP_URL=https://abc123.ngrok.io

# 6. 更新 LINE Developers Console 中的 LIFF Endpoint URL
# 設定為: https://abc123.ngrok.io/liff/totp-setup

# 7. 重啟應用程式以載入新的環境變數
```

---

## 🧪 測試步驟

### 步驟 1: 驗證伺服器配置

確認伺服器正在運行並正確配置：

```bash
# 檢查健康狀態
curl https://your-domain.com/health

# 預期回應：
# {"status":"ok","timestamp":"..."}

# 檢查 TOTP 設定頁面是否可訪問
curl -I https://your-domain.com/liff/totp-setup

# 預期回應：
# HTTP/1.1 200 OK
```

### 步驟 2: 在 LINE 應用程式中測試

1. **開啟 LINE 應用程式** (手機或桌面版)

2. **找到您的 Bot**
   - 在 LINE 中加入您的 Bot 為好友
   - 或使用 Bot 的 LIFF URL

3. **打開 TOTP 設定頁面**
   - 方法 1：透過 Bot 發送包含 LIFF URL 的訊息
   - 方法 2：在 Bot 選單中點擊「設定 TOTP」選項
   - 方法 3：直接訪問 LIFF URL：
     ```
     https://liff.line.me/YOUR_LIFF_ID
     ```

4. **預期行為**：
   - ✅ 頁面正常載入（不會看到「無法載入 LINE SDK」錯誤）
   - ✅ 自動取得 LINE 用戶 ID
   - ✅ 顯示 QR Code
   - ✅ 顯示設定步驟說明

### 步驟 3: 完成 TOTP 設定流程

1. **掃描 QR Code**
   - 使用驗證器應用程式（如 Google Authenticator、Microsoft Authenticator）掃描 QR Code
   - 確認成功添加到驗證器

2. **輸入驗證碼**
   - 點擊「下一步：驗證設定」按鈕
   - 輸入驗證器應用程式顯示的 6 位數驗證碼
   - 點擊「驗證並完成設定」

3. **預期結果**：
   - ✅ 顯示「TOTP 雙重驗證已成功設定！」訊息
   - ✅ 顯示「關閉」按鈕
   - ✅ 資料庫中已建立 gatekeeper 記錄

### 步驟 4: 驗證 TOTP 功能

1. **測試驗證功能**
   - 使用 API 測試驗證端點：
   ```bash
   curl -X POST https://your-domain.com/api/security/totp/verify \
     -H "Content-Type: application/json" \
     -d '{
       "userId": "YOUR_LINE_USER_ID",
       "token": "123456"
     }'
   ```
   - 使用驗證器應用程式生成的當前驗證碼
   - 預期回應：`{"status":"success","verified":true}`

2. **測試狀態查詢**
   ```bash
   curl "https://your-domain.com/api/security/totp/status?userId=YOUR_LINE_USER_ID"
   ```
   - 預期回應：`{"status":"success","isSetup":true,"isActive":true}`

---

## 🔍 疑難排解

### 問題 1: 頁面顯示「無法載入 LINE SDK」

**可能原因**：
- LIFF ID 未正確設定
- 頁面不在 LINE 應用程式環境中打開
- CSP (Content Security Policy) 設定問題

**解決方法**：
1. 確認在 LINE 應用程式中打開頁面（不是在瀏覽器中）
2. 檢查 `.env` 中的 `LIFF_ID` 是否正確
3. 確認 `server.js` 正確注入 LIFF_ID 到 HTML

### 問題 2: 無法取得 userId

**可能原因**：
- LIFF Scope 設定不正確
- 用戶未授權

**解決方法**：
1. 確認 LINE Developers Console 中 LIFF App 的 Scope 包含 `profile`
2. 確認用戶已登入 LINE
3. 檢查瀏覽器控制台錯誤訊息

### 問題 3: API 請求失敗（CORS 錯誤）

**可能原因**：
- `APP_URL` 設定不正確
- CORS 設定問題

**解決方法**：
1. 確認 `APP_URL` 與實際訪問的域名一致
2. 檢查 `server.js` 中的 CORS 設定
3. 確認允許 `https://liff.line.me` 作為來源

### 問題 4: QR Code 無法顯示

**可能原因**：
- API 端點返回錯誤
- 資料庫連接問題
- 加密金鑰設定問題

**解決方法**：
1. 檢查伺服器日誌錯誤訊息
2. 確認 `ENCRYPTION_MASTER_KEY` 已正確設定（32 字節 Base64）
3. 測試 API 端點是否正常：
   ```bash
   curl -X POST https://your-domain.com/api/security/totp/setup \
     -H "Content-Type: application/json" \
     -d '{"userId":"test_user"}'
   ```

### 問題 5: 驗證碼驗證失敗

**可能原因**：
- 時間不同步
- 驗證器應用程式未正確設定
- TOTP secret 儲存錯誤

**解決方法**：
1. 確認手機時間與伺服器時間同步
2. 重新掃描 QR Code
3. 檢查資料庫中的 `totp_secret` 是否正確加密儲存

---

## 📊 測試檢查清單

- [ ] LINE Developers Console 中已建立 LIFF App
- [ ] LIFF ID 已設定到 `.env` 文件
- [ ] `APP_URL` 已設定為公開 HTTPS URL
- [ ] 伺服器正在運行並可訪問
- [ ] 在 LINE 應用程式中打開頁面
- [ ] 頁面正常載入（無 SDK 載入錯誤）
- [ ] QR Code 正常顯示
- [ ] 可以掃描 QR Code 到驗證器應用程式
- [ ] 輸入驗證碼後可以成功驗證
- [ ] 設定完成後顯示成功訊息
- [ ] 資料庫中已建立記錄
- [ ] 可以查詢 TOTP 狀態
- [ ] 可以驗證 TOTP token
- [ ] 可以停用 TOTP

---

## 🔐 安全注意事項

1. **HTTPS 必須**
   - LINE LIFF 要求使用 HTTPS
   - 生產環境必須使用有效的 SSL 憑證

2. **環境變數保護**
   - 不要將 `.env` 文件提交到版本控制
   - 使用環境變數管理服務（如 AWS Secrets Manager）

3. **用戶 ID 驗證**
   - 確保 API 請求中的 userId 來自 LIFF 環境
   - 不要信任客戶端傳遞的 userId

4. **加密金鑰管理**
   - `ENCRYPTION_MASTER_KEY` 必須妥善保管
   - 使用強隨機生成的金鑰（32 字節）

---

## 📝 測試報告範本

測試日期：___________
測試人員：___________
測試環境：□ 開發環境 □ 測試環境 □ 生產環境

### 測試結果

| 測試項目 | 狀態 | 備註 |
|---------|------|------|
| LIFF 頁面載入 | ☐ 通過 ☐ 失敗 | |
| QR Code 顯示 | ☐ 通過 ☐ 失敗 | |
| QR Code 掃描 | ☐ 通過 ☐ 失敗 | |
| 驗證碼輸入 | ☐ 通過 ☐ 失敗 | |
| TOTP 驗證 | ☐ 通過 ☐ 失敗 | |
| 狀態查詢 | ☐ 通過 ☐ 失敗 | |
| 停用功能 | ☐ 通過 ☐ 失敗 | |

### 發現的問題

1. 
2. 
3. 

### 備註

---

**最後更新**: 2025-12-25

