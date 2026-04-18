# 修復 LIFF 路由問題 - TOTP 不應該作為主頁面

## ❌ 問題描述

當用戶點擊 LIFF URL (`https://liff.line.me/2008759653-S4nNh92r`) 時，直接進入了 TOTP 設定頁面，而不是訊息或登入介面。

**期望行為**：
- 用戶點擊 LIFF URL → 應該看到主要的訊息/登入介面
- TOTP 設定應該只在需要時才訪問（例如，用戶主動請求或註冊流程中）

**當前行為**：
- 用戶點擊 LIFF URL → 直接進入 TOTP 設定頁面 (`/liff/totp-setup`)

## 🔍 問題原因

在 LINE Developers Console 中，LIFF App 的 **Endpoint URL** 被設置為：

```
https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup
```

這導致所有訪問該 LIFF ID 的請求都會被重定向到 TOTP 設定頁面。

## ✅ 解決方案

### 方案 1: 修改 LIFF Endpoint URL（推薦）

將 LIFF App 的 Endpoint URL 改為主要的 LIFF 入口點：

**當前設置**（錯誤）：
```
https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup
```

**應該改為**（正確）：
```
https://4d824d4ee3b6.ngrok-free.app/liff
```

或更具體地：
```
https://4d824d4ee3b6.ngrok-free.app/liff/index.html
```

### 方案 2: 使用不同的 LIFF ID 用於不同功能（更好的長期解決方案）

為不同的功能創建不同的 LIFF Apps：

1. **主要 LIFF App** (ID: `2008759653-S4nNh92r`)
   - Endpoint URL: `/liff` 或 `/liff/index.html`
   - 用途：主要登入/訊息介面

2. **TOTP 設定 LIFF App** (新建一個 LIFF ID)
   - Endpoint URL: `/liff/totp-setup`
   - 用途：僅用於 TOTP 設定
   - 只在用戶請求設定 TOTP 時才發送這個 LIFF URL

## 📝 實施步驟

### 步驟 1: 修改 LINE Developers Console 中的 Endpoint URL

1. 訪問 LINE Developers Console：
   ```
   https://developers.line.biz/console/channel/2008759653/liff/2008759653-S4nNh92r
   ```

2. 找到 "Endpoint URL" 欄位

3. 將 Endpoint URL 從：
   ```
   https://4d824d4ee3b6.ngrok-free.app/liff/totp-setup
   ```
   改為：
   ```
   https://4d824d4ee3b6.ngrok-free.app/liff
   ```

4. 點擊 "Update" 保存

### 步驟 2: 確保主要 LIFF 頁面存在

確認 `server.js` 中的 `/liff` 路由正確配置：

```javascript
// Serve LIFF HTML with injected FHIR configuration
app.get('/liff', (req, res) => {
  try {
    const htmlPath = join(__dirname, 'liff', 'index.html');
    // ... 現有代碼 ...
  }
});
```

### 步驟 3: 修改 TOTP 設定觸發邏輯

當需要引導用戶設定 TOTP 時，應該：

1. **發送訊息**引導用戶設定 TOTP
2. **提供按鈕或連結**，指向 TOTP 設定頁面（可能需要創建新的 LIFF ID，或使用查詢參數）

例如，在 `src/services/lineService.js` 中：

```javascript
// 當用戶需要設定 TOTP 時
const liffUrl = `https://liff.line.me/${process.env.LIFF_ID}?page=totp-setup`;
// 或使用新的 LIFF ID
const totpLiffUrl = `https://liff.line.me/${process.env.LIFF_ID_TOTP}`;
```

### 步驟 4: 更新主要 LIFF 頁面以支持路由

修改 `liff/index.html`，使其能夠根據查詢參數或狀態路由到不同的頁面：

```javascript
// 在 liff/index.html 中
const urlParams = new URLSearchParams(window.location.search);
const page = urlParams.get('page');

if (page === 'totp-setup') {
  // 重定向到 TOTP 設定頁面
  window.location.href = '/liff/totp-setup';
} else {
  // 顯示主要的登入/訊息介面
  // ... 現有代碼 ...
}
```

## 🎯 推薦的用戶流程

### 正常流程（用戶首次打開 LIFF）

1. 用戶點擊 LIFF URL：`https://liff.line.me/2008759653-S4nNh92r`
2. → 顯示主要登入介面（`/liff/index.html`）
3. 用戶完成登入後，看到主要功能介面

### TOTP 設定流程（需要時才觸發）

1. 用戶在 LINE 聊天中輸入「設定 TOTP」或類似關鍵字
2. Bot 發送訊息：「請點擊以下連結設定 TOTP」
3. 提供按鈕/連結：`https://liff.line.me/2008759653-S4nNh92r?page=totp-setup`
4. 用戶點擊後 → 主要 LIFF 頁面檢測到 `page=totp-setup` 參數
5. → 重定向到 `/liff/totp-setup`

或者使用獨立的 LIFF ID：

1. Bot 發送 TOTP 設定連結（使用專用的 LIFF ID）
2. 用戶點擊 → 直接進入 TOTP 設定頁面
3. 設定完成後，關閉 LIFF 並返回 LINE 聊天

## ⚠️ 注意事項

1. **Endpoint URL 更改後需要時間生效**：LINE 可能需要幾分鐘時間來更新配置

2. **確保所有相關的代碼都更新**：
   - 檢查是否有其他地方硬編碼了 TOTP 設定的 LIFF URL
   - 確保 `lineService.js` 中的 TOTP 設定邏輯正確

3. **測試所有流程**：
   - 測試主要 LIFF 入口是否正常顯示
   - 測試 TOTP 設定流程是否正常觸發
   - 測試其他 LIFF 功能是否受影響

## 🔧 快速修復

如果您想立即修復，最快的方法是：

1. 訪問 LINE Developers Console
2. 將 LIFF Endpoint URL 改為：`https://YOUR_NGROK_URL/liff`
3. 保存更改
4. 等待幾分鐘讓配置生效
5. 重新測試 LIFF URL

---

**相關文件**:
- `server.js` - 服務器路由配置
- `liff/index.html` - 主要 LIFF 入口頁面
- `liff/totp-setup.html` - TOTP 設定頁面
- `src/services/lineService.js` - LINE 服務邏輯

