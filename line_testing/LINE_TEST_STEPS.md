# 🚀 LINE TOTP 測試步驟

## ✅ 當前狀態

- ✅ Ngrok 已啟動: `https://4d824d4ee3b6.ngrok-free.app`
- ✅ APP_URL 已更新到 .env
- ✅ 伺服器已重啟
- ✅ LIFF URL: `https://liff.line.me/2008759653-S4nNh92r`

---

## 📋 測試步驟

### 步驟 1: 更新 LINE Developers Console（必須）

1. 訪問 LINE Developers Console：
   ```
   https://developers.line.biz/console/
   ```

2. 選擇您的 Channel（Bot）

3. 點擊左側選單的 **"LIFF"**

4. 找到或建立 LIFF App（ID: `2008759653-S4nNh92r`）

5. 編輯 LIFF App，更新 **"Endpoint URL"** 為：
   ```
   https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup
   ```

6. 點擊 **"Update"** 儲存

**重要**：必須完成此步驟，否則 LINE 無法訪問您的應用程式！

---

### 步驟 2: 在 LINE 中打開 LIFF 頁面

有幾種方式：

#### 方法 1: 直接訪問 LIFF URL（最簡單）

在 LINE 聊天中輸入並發送：
```
https://liff.line.me/2008759653-S4nNh92r
```

然後點擊連結打開。

#### 方法 2: 透過 Bot

1. 找到您的 Bot
2. 在 Bot 中發送包含 LIFF URL 的訊息
3. 點擊連結

#### 方法 3: Bot 選單

如果您的 Bot 有設定選單，可以添加 LIFF URL 到選單中。

---

### 步驟 3: 測試 TOTP 設定流程

當 LIFF 頁面在 LINE 中打開後，您應該看到：

1. ✅ **頁面正常載入**（不會看到「無法載入 LINE SDK」錯誤）
2. ✅ **自動取得 LINE 用戶 ID**
3. ✅ **顯示 QR Code**
4. ✅ **顯示設定步驟說明**

#### 完成 TOTP 設定：

1. **掃描 QR Code**
   - 打開驗證器應用程式（Google Authenticator、Microsoft Authenticator 等）
   - 掃描頁面上顯示的 QR Code
   - 確認已成功添加到驗證器

2. **驗證設定**
   - 點擊「下一步：驗證設定」按鈕
   - 輸入驗證器應用程式顯示的 6 位數驗證碼
   - 點擊「驗證並完成設定」

3. **確認成功**
   - ✅ 應該顯示「TOTP 雙重驗證已成功設定！」
   - ✅ 顯示「關閉」按鈕

---

### 步驟 4: 驗證功能（可選）

#### 測試 API 端點

```bash
# 1. 查詢 TOTP 狀態
# 將 YOUR_LINE_USER_ID 替換為實際的 LINE User ID
curl "https://4d824d4ee3b6.ngrok-free.app/api/security/totp/status?userId=YOUR_LINE_USER_ID"

# 預期回應：
# {"status":"success","isSetup":true,"isActive":true}

# 2. 測試驗證功能
# 使用驗證器應用程式生成的當前驗證碼
curl -X POST https://4d824d4ee3b6.ngrok-free.app/api/security/totp/verify \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "YOUR_LINE_USER_ID",
    "token": "123456"
  }'

# 預期回應（正確的 token）：
# {"status":"success","verified":true,"message":"TOTP token 驗證成功"}
```

#### 檢查資料庫

```bash
# 檢查 gatekeepers 表
sqlite3 database/triggers.db "SELECT user_id, is_active, created_at FROM gatekeepers ORDER BY created_at DESC LIMIT 5;"

# 檢查認證日誌
sqlite3 database/triggers.db "SELECT * FROM gatekeeper_auth_logs ORDER BY created_at DESC LIMIT 5;"
```

---

## 🔄 如果 Ngrok URL 改變

如果 ngrok URL 改變（例如重新啟動 ngrok），監控腳本會自動更新 `.env` 文件。

**手動更新 LINE Developers Console**：
1. 執行：`cat .env | grep APP_URL` 查看當前 URL
2. 更新 LINE Developers Console 中的 Endpoint URL
3. 重啟伺服器：`npm start` 或 `node server.js`

---

## 🔍 疑難排解

### 問題：頁面顯示「無法載入 LINE SDK」

**檢查**：
- ✅ 確認在 LINE 應用程式中打開（不是在瀏覽器）
- ✅ 確認 LINE Developers Console 中的 Endpoint URL 已更新
- ✅ 確認 LIFF_ID 正確

### 問題：無法取得 userId

**檢查**：
- ✅ 確認 LIFF App 的 Scope 包含 `profile`
- ✅ 確認用戶已登入 LINE
- ✅ 檢查瀏覽器控制台錯誤訊息

### 問題：QR Code 無法顯示

**檢查**：
- ✅ 確認伺服器正在運行
- ✅ 檢查伺服器日誌：`tail -f /tmp/server.log`
- ✅ 確認 ENCRYPTION_MASTER_KEY 已設定
- ✅ 測試 API：`curl https://4d824d4ee3b6.ngrok-free.app/api/security/totp/setup -X POST -H "Content-Type: application/json" -d '{"userId":"test"}'`

### 問題：驗證碼驗證失敗

**檢查**：
- ✅ 確認手機時間與伺服器時間同步
- ✅ 確認輸入的是當前驗證碼（30 秒有效）
- ✅ 重新掃描 QR Code 試試

---

## 📊 測試檢查清單

- [ ] LINE Developers Console Endpoint URL 已更新
- [ ] 在 LINE 應用程式中打開 LIFF URL
- [ ] 頁面正常載入（無 SDK 錯誤）
- [ ] QR Code 正常顯示
- [ ] 可以掃描 QR Code 到驗證器應用程式
- [ ] 可以輸入驗證碼
- [ ] 驗證成功
- [ ] 顯示成功訊息
- [ ] 資料庫中有記錄
- [ ] API 狀態查詢正常

---

## 🎉 完成！

如果所有步驟都成功，您已經完成了 TOTP 2FA 在 LINE 環境中的測試！

**下一步**：
- 整合到實際的守門人解鎖流程
- 部署到生產環境（使用真實的 HTTPS 域名）
- 添加更多測試用例

---

**最後更新**: 2025-12-25
**Ngrok URL**: `https://4d824d4ee3b6.ngrok-free.app`
**LIFF URL**: `https://liff.line.me/2008759653-S4nNh92r`

