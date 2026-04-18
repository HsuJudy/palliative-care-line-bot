# LINE Developers Console 設置指南

## 🔐 當前狀態

LINE Developers Console 需要登入才能訪問。我無法代替您登入，但可以指導您完成設置。

---

## 📋 設置步驟

### 步驟 1: 登入 LINE Developers Console

1. **訪問登入頁面**
   - URL: https://account.line.biz/login
   - 或直接訪問：https://developers.line.biz/console/ （會自動重定向到登入頁）

2. **選擇登入方式**
   - **LINE account**: 如果您使用個人 LINE 帳號
   - **Business account**: 如果您使用企業帳號
   - **Use SSO**: 如果您的組織使用單一登入

3. **完成登入**
   - 輸入帳號和密碼
   - 完成雙因素認證（如果需要）

### 步驟 2: 導航到您的 Channel

登入後：

1. **選擇 Provider**
   - 在頂部選擇您的 Provider

2. **選擇 Channel**
   - 在 Channel 列表中選擇您要設置的 Bot/Channel
   - 或點擊 "Create" 建立新的 Channel

### 步驟 3: 進入 LIFF 設定頁面

1. **在 Channel 設定中**
   - 點擊左側選單的 **"LIFF"** 頁籤

2. **找到或建立 LIFF App**
   - 如果 LIFF ID `2008759653-S4nNh92r` 已存在，點擊編輯
   - 如果不存在，點擊 **"Add"** 建立新的 LIFF App

### 步驟 4: 設定 LIFF App

根據當前配置，需要設置以下資訊：

**當前配置**（運行 `./line_testing/scripts/ensure-line-test-ready.sh` 查看最新值）：

```
Ngrok URL: https://4d824d4ee3b6.ngrok-free.app
LIFF Endpoint: https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup
LIFF ID: 2008759653-S4nNh92r
```

**設定項目**：

1. **LIFF app name**: `TOTP Setup`（或自訂名稱）

2. **Size**: `Full` 或 `Tall`
   - Full: 全螢幕
   - Tall: 高螢幕（推薦，適合手機）

3. **Endpoint URL**: 
   ```
   https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup
   ```
   ⚠️ **注意**：此 URL 會在 ngrok 重啟時改變，需要重新更新

4. **Scope**: 至少選擇 `profile`
   - 需要取得 LINE User ID

5. **Bot feature**: 選擇您的主要 Bot

6. **LIFF ID**: 如果建立新 App，系統會自動生成
   - 如果已存在 `2008759653-S4nNh92r`，確認是否使用相同的

7. **點擊 "Add" 或 "Update"** 儲存設定

---

## 🤖 我可以協助的範圍

一旦您登入並導航到 LIFF 設定頁面後，我可以：

1. ✅ **訪問設定頁面**
   - 如果您提供頁面 URL，我可以訪問並查看當前設定

2. ✅ **填寫表單**
   - 更新 Endpoint URL
   - 修改其他設定選項

3. ✅ **驗證設定**
   - 確認設定是否正確
   - 檢查是否有遺漏的項目

### 如何讓我協助

1. **登入並導航到 LIFF 設定頁面**

2. **複製當前頁面 URL**，例如：
   ```
   https://developers.line.biz/console/channel/1234567890/liff
   ```
   或編輯頁面：
   ```
   https://developers.line.biz/console/channel/1234567890/liff/2008759653-S4nNh92r
   ```

3. **告訴我您需要協助的內容**：
   - "幫我更新 Endpoint URL"
   - "幫我檢查設定是否正確"
   - "幫我建立新的 LIFF App"

4. **提供最新的 ngrok URL**（如果已改變）：
   ```bash
   ./line_testing/scripts/ensure-line-test-ready.sh
   ```

然後我就可以使用瀏覽器工具協助您完成設置！

---

## 🔄 如果 Ngrok URL 改變

如果 ngrok URL 改變（例如重新啟動 ngrok），需要更新 Endpoint URL：

1. **取得新的 URL**：
   ```bash
   ./line_testing/scripts/ensure-line-test-ready.sh
   ```
   或查看：
   ```bash
   cat /tmp/line_test_config.txt
   ```

2. **更新 LINE Developers Console**
   - 進入 LIFF 設定頁面
   - 更新 Endpoint URL 為新的 ngrok URL + `/liff/totp-setup`
   - 儲存

3. **或者我可以協助您**
   - 提供新的 ngrok URL 給我
   - 提供 Console 頁面 URL 給我
   - 我可以幫您更新

---

## 📝 設置檢查清單

- [ ] 已登入 LINE Developers Console
- [ ] 已選擇 Provider 和 Channel
- [ ] 已進入 LIFF 設定頁面
- [ ] 已找到或建立 LIFF App
- [ ] 已設置 Endpoint URL（當前：`https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup`）
- [ ] 已選擇 Scope（至少包含 `profile`）
- [ ] 已選擇 Size（Full 或 Tall）
- [ ] 已儲存設定

---

## 🎯 快速指令

### 查看當前配置

```bash
./line_testing/scripts/ensure-line-test-ready.sh
```

或

```bash
cat /tmp/line_test_config.txt
```

### 測試 LIFF URL

在 LINE 應用程式中訪問：
```
https://liff.line.me/2008759653-S4nNh92r
```

---

## 📞 需要協助？

一旦您完成登入並導航到設定頁面，請告訴我：

1. **您當前的頁面 URL**
2. **您需要協助的內容**（更新 URL、檢查設定等）
3. **最新的 ngrok URL**（如果已改變）

我就可以使用瀏覽器工具協助您完成設置！

---

**最後更新**: 2025-12-25  
**當前 Ngrok URL**: `https://4d824d4ee3b6.ngrok-free.app`  
**LIFF Endpoint**: `https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup`  
**LIFF URL**: `https://liff.line.me/2008759653-S4nNh92r`

