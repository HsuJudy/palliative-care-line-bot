# 在 LINE 應用程式中測試 TOTP LIFF App

## 📱 當前配置

- **LIFF URL**: `https://liff.line.me/2008759653-S4nNh92r`
- **Endpoint URL**: `https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup`
- **LIFF ID**: `2008759653-S4nNh92r`

---

## 🚀 在 LINE 中打開的方法

### 方法 1: 直接在聊天中發送 URL（最簡單）

1. **打開 LINE 應用程式**（手機或桌面版）
2. **選擇任一聊天**（可以發送給自己或測試帳號）
3. **發送這個 URL**：
   ```
   https://liff.line.me/2008759653-S4nNh92r
   ```
4. **點擊該 URL**，LINE 會自動打開 LIFF 應用程式

### 方法 2: 使用 LINE 掃描 QR Code

1. **生成 QR Code**：
   - 使用任何 QR Code 生成工具
   - 內容：`https://liff.line.me/2008759653-S4nNh92r`
2. **在 LINE 中掃描**：
   - 打開 LINE → 「加入好友」→ 「行動條碼」
   - 掃描 QR Code

### 方法 3: 從 LINE Bot 發送連結

如果您的 Bot 已設置，可以在 Bot 中發送包含此 URL 的訊息。

---

## ✅ 測試檢查清單

測試時請確認：

- [ ] LIFF 應用程式正確載入
- [ ] 顯示 QR Code（Step 1）
- [ ] 可以使用驗證器應用程式掃描 QR Code
- [ ] 可以輸入驗證碼（Step 2）
- [ ] 驗證成功後顯示成功訊息（Step 3）
- [ ] 所有 UI 元素正常顯示
- [ ] 錯誤處理正常工作

---

## 🔍 預期行為

### Step 1: QR Code 顯示
- 應該顯示一個 QR Code
- 下方有說明文字：「使用您的驗證器應用程式（如 Google Authenticator）掃描下方 QR Code」
- 「下一步：驗證設定」按鈕應該是禁用的（disabled）

### Step 2: 輸入驗證碼
- 掃描 QR Code 後，驗證器應用程式會顯示 6 位數驗證碼
- 在頁面上輸入驗證碼
- 點擊「下一步：驗證設定」
- 系統會驗證碼並完成設定

### Step 3: 成功頁面
- 顯示設定成功的訊息
- 提供後續操作選項

---

## ⚠️ 常見問題

### 1. 頁面無法載入

**可能原因**：
- Ngrok URL 已改變
- 伺服器未運行
- Endpoint URL 未更新

**解決方法**：
```bash
# 檢查當前配置
./line_testing/scripts/ensure-line-test-ready.sh

# 如果 ngrok URL 改變，需要更新 LINE Developers Console
# 參見：line_testing/CONSOLE_SETUP_GUIDE.md
```

### 2. 顯示「無法載入 LINE SDK」

**這在瀏覽器中是正常的**，因為 LIFF SDK 只能在 LINE 應用程式環境中載入。

### 3. QR Code 無法掃描

**檢查**：
- 確保 QR Code 清晰可見
- 使用支援 TOTP 的驗證器應用程式（如 Google Authenticator、Microsoft Authenticator）

### 4. 驗證碼錯誤

**檢查**：
- 確保系統時間正確
- 驗證碼應該是 6 位數
- 確保在驗證碼有效期內輸入（通常 30 秒）

---

## 📝 測試記錄

測試時建議記錄：

- ✅ 測試時間
- ✅ 使用的裝置（iOS/Android/Desktop）
- ✅ 測試結果
- ✅ 遇到的問題
- ✅ 錯誤訊息（如果有）

---

## 🔄 如果 Ngrok URL 改變

如果 ngrok 重啟導致 URL 改變：

1. **查看新的 URL**：
   ```bash
   ./line_testing/scripts/ensure-line-test-ready.sh
   ```

2. **更新 LINE Developers Console**：
   - 訪問：https://developers.line.biz/console/channel/2008759653/liff/2008759653-S4nNh92r
   - 點擊 Endpoint URL 的「Edit」按鈕
   - 更新為新的 ngrok URL + `/liff/totp-setup`
   - 點擊「Update」

---

**最後更新**: 2025-12-25  
**當前 Endpoint**: `https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup`

