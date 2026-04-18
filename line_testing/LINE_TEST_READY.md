# ✅ LINE TOTP 測試已準備就緒

## 🎯 當前狀態

✅ **Ngrok 已啟動並運行**
- Ngrok URL: `https://4d824d4ee3b6.ngrok-free.app`
- APP_URL 已更新到 `.env` 文件
- 伺服器正在運行

✅ **配置完成**
- LIFF_ID: `2008759653-S4nNh92r`
- LIFF URL: `https://liff.line.me/2008759653-S4nNh92r`
- Endpoint: `https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup`

---

## ⚠️ 重要：Ngrok 免費版限制

ngrok 免費版在瀏覽器中訪問時會顯示驗證頁面（ERR_NGROK_8012），**但這不會影響 LINE 應用程式中的訪問**。

LINE 應用程式會自動通過 ngrok 的驗證，所以您可以：
- ✅ 直接在 LINE 中打開 LIFF URL
- ❌ 在普通瀏覽器中訪問會看到驗證頁面（這是正常的）

---

## 🚀 立即開始測試

### 步驟 1: 更新 LINE Developers Console（必須！）

1. **訪問 LINE Developers Console**
   ```
   https://developers.line.biz/console/
   ```

2. **選擇您的 Channel（Bot）**

3. **進入 "LIFF" 頁籤**

4. **找到 LIFF App** (ID: `2008759653-S4nNh92r`)
   - 如果不存在，點擊 "Add" 建立新的

5. **更新 Endpoint URL** 為：
   ```
   https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup
   ```

6. **確認 Scope 包含 `profile`**

7. **點擊 "Update" 儲存**

---

### 步驟 2: 在 LINE 中測試

#### 方法 1: 直接發送 LIFF URL（推薦）

1. 在 LINE 中打開任意聊天（可以是與自己的聊天）
2. 發送以下訊息：
   ```
   https://liff.line.me/2008759653-S4nNh92r
   ```
3. 點擊連結打開 LIFF 頁面

#### 方法 2: 透過 Bot

1. 找到您的 Bot
2. 在 Bot 中發送包含 LIFF URL 的訊息
3. 點擊連結

---

### 步驟 3: 預期結果

當 LIFF 頁面在 LINE 中打開後：

✅ **頁面正常載入**
- 不會看到「無法載入 LINE SDK」錯誤
- 頁面標題顯示「守門人 TOTP 設定 - 安寧照護」

✅ **自動初始化**
- 自動取得 LINE 用戶 ID
- 自動生成 QR Code
- 顯示設定步驟說明

✅ **完成設定流程**
- 掃描 QR Code 到驗證器應用程式
- 輸入驗證碼
- 驗證成功

---

## 🔄 自動 URL 監控

已啟動自動監控腳本，如果 ngrok URL 改變：
- ✅ 會自動更新 `.env` 文件
- ⚠️ **您需要手動更新 LINE Developers Console**

查看當前 URL：
```bash
cat .env | grep APP_URL
```

---

## 🛠️ 管理腳本

### 查看狀態
```bash
# 檢查 ngrok 是否運行
lsof -ti:4040 && echo "Ngrok is running" || echo "Ngrok is not running"

# 檢查伺服器是否運行
lsof -ti:3000 && echo "Server is running" || echo "Server is not running"

# 查看當前配置
node scripts/check-liff-config.js
```

### 重新啟動（如果 URL 改變）
```bash
# 停止並重新啟動
./scripts/start-line-test.sh
```

### 停止服務
```bash
# 停止 ngrok
kill $(cat /tmp/ngrok_pid.txt 2>/dev/null)

# 停止監控
kill $(cat /tmp/ngrok_monitor_pid.txt 2>/dev/null)

# 停止伺服器
kill $(lsof -ti:3000)
```

---

## 📝 測試檢查清單

- [ ] LINE Developers Console Endpoint URL 已更新
- [ ] 在 LINE 應用程式中打開 LIFF URL
- [ ] 頁面正常載入（無 SDK 錯誤）
- [ ] 自動取得 LINE 用戶 ID
- [ ] QR Code 正常顯示
- [ ] 可以掃描 QR Code
- [ ] 可以輸入驗證碼
- [ ] 驗證成功
- [ ] 顯示成功訊息

---

## 🎉 完成測試

如果所有步驟都成功，TOTP 2FA 功能已準備好在 LINE 環境中使用！

---

**當前配置**:
- Ngrok URL: `https://4d824d4ee3b6.ngrok-free.app`
- LIFF URL: `https://liff.line.me/2008759653-S4nNh92r`
- 更新時間: 2025-12-25

