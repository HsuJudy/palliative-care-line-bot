# LINE Desktop App 測試指引

## 📥 安裝 LINE Desktop App

### macOS

1. **從官方網站下載**：
   - 訪問：https://line.me/en/download
   - 選擇 macOS 版本
   - 或使用 App Store：https://apps.apple.com/app/line/id539883307

2. **安裝**：
   ```bash
   # 下載後，將 LINE.app 拖到 Applications 資料夾
   # 或使用命令行安裝（如果下載的是 .dmg）
   ```

3. **啟動 LINE**：
   ```bash
   open -a LINE
   ```

### Windows

1. 訪問：https://line.me/en/download
2. 下載 Windows 版本並安裝

---

## 🧪 測試 LIFF App

### 方法 1: 直接在聊天中發送 URL

1. **打開 LINE Desktop App**
2. **登入您的帳號**
3. **選擇任一聊天**（建議發送給自己）
4. **發送 LIFF URL**：
   ```
   https://liff.line.me/2008759653-S4nNh92r
   ```
5. **點擊該 URL**，LINE 會打開 LIFF 應用程式視窗

### 方法 2: 使用命令列打開

由於我無法直接控制桌面應用程式，您可以手動執行：

```bash
# macOS
open "https://liff.line.me/2008759653-S4nNh92r"
```

但這會在預設瀏覽器中打開，不會在 LINE 中打開。LIFF 應用必須通過 LINE 應用程式的連結才能正確運行。

---

## ⚠️ 限制說明

### 我無法直接控制桌面應用程式

- ❌ 無法自動下載和安裝 LINE Desktop App
- ❌ 無法控制 LINE Desktop App 的操作
- ❌ 無法自動點擊或輸入
- ✅ 可以提供測試步驟和驗證方法
- ✅ 可以協助檢查伺服器狀態和配置
- ✅ 可以協助分析測試結果

### LIFF 應用的特殊性

- LIFF 應用**必須**在 LINE 應用程式環境中運行
- 無法在一般網頁瀏覽器中測試（會顯示「無法載入 LINE SDK」）
- 需要在 LINE 聊天中點擊 LIFF URL 連結

---

## ✅ 我可以協助的部分

1. **檢查伺服器狀態**：
   ```bash
   ./line_testing/scripts/ensure-line-test-ready.sh
   ```

2. **驗證 Endpoint URL**：
   - 確認 ngrok URL 是否正確
   - 確認伺服器是否正常運行

3. **提供測試檢查清單**：
   - 見 `LINE_APP_TEST_INSTRUCTIONS.md`

4. **分析測試結果**：
   - 如果您提供錯誤訊息或測試結果，我可以協助分析

---

## 📝 手動測試步驟

### 完整測試流程

1. **安裝 LINE Desktop App**（如尚未安裝）

2. **登入 LINE 帳號**

3. **發送 LIFF URL**：
   - 在任一聊天中發送：`https://liff.line.me/2008759653-S4nNh92r`
   - 點擊該 URL

4. **驗證 LIFF 應用載入**：
   - ✅ 應該打開一個新視窗
   - ✅ 標題：守門人 TOTP 設定 - 安寧照護
   - ✅ 顯示 QR Code

5. **測試 TOTP 設定流程**：
   - 使用驗證器應用程式掃描 QR Code
   - 輸入驗證碼
   - 確認設定成功

6. **檢查錯誤**：
   - 如果出現錯誤，記錄錯誤訊息
   - 檢查瀏覽器控制台（如果可用）

---

## 🔍 除錯建議

如果 LIFF 應用無法載入：

1. **檢查 Endpoint URL 是否正確**：
   ```bash
   ./line_testing/scripts/ensure-line-test-ready.sh
   ```

2. **確認伺服器運行**：
   ```bash
   curl https://4d824d4ee3b6.ngrok-free.app/health
   ```

3. **確認 LINE Developers Console 設定**：
   - Endpoint URL 應該匹配當前 ngrok URL
   - 參見：`CONSOLE_SETUP_GUIDE.md`

---

## 📞 需要協助？

如果您在測試過程中遇到問題，請提供：

1. **錯誤訊息**
2. **測試步驟**
3. **截圖**（如果可能）

我可以協助：
- 分析問題原因
- 提供解決方案
- 檢查伺服器配置

---

**最後更新**: 2025-12-25

