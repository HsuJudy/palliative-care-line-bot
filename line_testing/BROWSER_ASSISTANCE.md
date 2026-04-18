# 瀏覽器協助設置指南

本文件說明如何使用瀏覽器工具協助設置 LINE LIFF App。

---

## 🎯 我能協助的範圍

我可以使用瀏覽器工具幫您：

1. ✅ **訪問 LINE Developers Console 頁面**
   - 查看當前 LIFF App 設定
   - 確認配置狀態

2. ✅ **填寫和更新表單**
   - 更新 LIFF Endpoint URL
   - 修改 LIFF App 設定

3. ✅ **驗證和測試**
   - 確認設定是否正確
   - 測試 URL 是否可訪問

---

## 🔐 需要您先完成的步驟

由於安全限制，以下操作需要您手動完成：

1. ⚠️ **登入 LINE Developers Console**
   - 訪問：https://developers.line.biz/console/
   - 使用您的 LINE Business Account 登入
   - 完成雙因素認證（如果需要）

2. ⚠️ **導航到 LIFF 設定頁面**
   - 選擇您的 Provider 和 Channel
   - 進入 "LIFF" 頁籤

3. ⚠️ **提供當前頁面 URL**
   - 複製瀏覽器地址欄中的 URL
   - 告訴我您在哪個頁面

---

## 🤖 我可以協助的操作

一旦您提供了頁面 URL，我可以：

### 1. 查看當前設定

```markdown
請提供：
- LINE Developers Console 的當前頁面 URL
- 或者告訴我您想設置哪個 Channel 的 LIFF App

我可以：
- 訪問該頁面
- 截圖顯示當前設定
- 檢查配置是否正確
```

### 2. 更新 LIFF Endpoint URL

```markdown
步驟：
1. 您先運行：./line_testing/scripts/ensure-line-test-ready.sh
2. 腳本會顯示當前的 ngrok URL
3. 提供給我 URL 和 LINE Developers Console 頁面 URL
4. 我可以：
   - 訪問設定頁面
   - 更新 Endpoint URL
   - 提交更改
```

### 3. 驗證設定

```markdown
我可以：
- 訪問 LIFF App 設定頁面
- 確認 Endpoint URL 是否正確
- 檢查 Scope 設定
- 驗證其他設定選項
```

---

## 📋 協助請求範例

### 範例 1: 查看當前設定

```
請協助我查看 LINE Developers Console 中的 LIFF App 設定。

我的 Console URL：
https://developers.line.biz/console/channel/1234567890/liff
```

我可以：
- 訪問該頁面
- 截圖顯示當前設定
- 指出需要更新的地方

### 範例 2: 更新 Endpoint URL

```
請協助我更新 LIFF Endpoint URL。

1. 我已經運行腳本，當前 ngrok URL 是：
   https://xxxxx.ngrok-free.app

2. 我的 Console 頁面 URL 是：
   https://developers.line.biz/console/channel/1234567890/liff/2008759653-S4nNh92r

請協助我更新 Endpoint URL 為：
   https://xxxxx.ngrok-free.app/liff/totp-setup
```

我可以：
- 訪問該頁面
- 找到 Endpoint URL 欄位
- 更新為新的 URL
- 提交更改

---

## 🔒 安全說明

### 我不會存儲的資訊

- ❌ 您的登入憑證
- ❌ Channel Secret
- ❌ Channel Access Token
- ❌ 任何敏感資訊

### 我需要的資訊

- ✅ 公開的 Console 頁面 URL（您已經登入的頁面）
- ✅ 需要設定的公開 URL（ngrok URL）
- ✅ 設定選項的值

### 建議的工作流程

1. **您先登入** LINE Developers Console
2. **導航到** 需要設定的頁面
3. **提供頁面 URL** 給我
4. **我協助填寫和提交** 表單
5. **您確認** 更改是否正確

---

## 📝 快速檢查清單

在請求協助前，確認：

- [ ] 您已經登入 LINE Developers Console
- [ ] 您已經導航到正確的頁面
- [ ] 您已經運行 `ensure-line-test-ready.sh` 取得 ngrok URL
- [ ] 您已經提供頁面 URL 給我

---

## 🚀 開始協助

要開始設置，請告訴我：

1. **您當前的狀態**：
   - 是否已經登入 Console？
   - 在哪個頁面？

2. **您需要協助的內容**：
   - 查看設定？
   - 更新 URL？
   - 其他操作？

3. **相關資訊**：
   - Console 頁面 URL
   - 需要設定的值（如 ngrok URL）

然後我就可以使用瀏覽器工具協助您完成設置！

---

**最後更新**: 2025-12-25

