# 🤖 LINE 測試自動化指南

本指南說明如何確保每次 LINE 測試時環境都正確設置。

---

## 🚀 快速開始（每次測試前運行）

**執行以下命令確保測試環境準備就緒：**

```bash
./scripts/ensure-line-test-ready.sh
```

這個腳本會自動：
- ✅ 檢查並啟動伺服器（如果未運行）
- ✅ 檢查並啟動 ngrok（如果未運行）
- ✅ 自動更新 `.env` 中的 `APP_URL`
- ✅ 啟動 URL 監控腳本（自動檢測 URL 變化）
- ✅ 顯示所有必要的配置資訊

---

## 📋 腳本功能說明

### `scripts/ensure-line-test-ready.sh`

**功能**：
1. 檢查伺服器狀態（端口 3000）
2. 檢查 ngrok 狀態（端口 4040）
3. 自動啟動缺失的服務
4. 同步 ngrok URL 到 `.env` 文件
5. 啟動 URL 監控腳本
6. 顯示配置摘要

**使用場景**：
- 每次開始 LINE 測試前
- 伺服器或 ngrok 重啟後
- URL 改變後需要更新配置

---

### `scripts/monitor-ngrok-url.js`

**功能**：
- 每 10 秒檢查 ngrok URL 是否改變
- 自動更新 `.env` 文件
- 提醒更新 LINE Developers Console

**自動啟動**：
- 由 `ensure-line-test-ready.sh` 自動啟動
- 在背景運行
- 停止：`kill $(cat /tmp/ngrok_monitor_pid.txt)`

---

## 🔄 完整測試流程

### 1. 準備環境

```bash
# 運行準備腳本
./scripts/ensure-line-test-ready.sh
```

### 2. 更新 LINE Developers Console

腳本會顯示需要更新的 URL，例如：
```
LIFF Endpoint: https://xxxxx.ngrok-free.app/liff/totp-setup
```

訪問 https://developers.line.biz/console/ 並更新 LIFF Endpoint URL。

### 3. 在 LINE 中測試

腳本會顯示 LIFF URL，例如：
```
LIFF URL: https://liff.line.me/2008759653-S4nNh92r
```

在 LINE 應用程式中打開此 URL。

---

## 🔍 檢查狀態

### 查看當前配置

```bash
# 查看保存的配置
cat /tmp/line_test_config.txt

# 或運行配置檢查
node scripts/check-liff-config.js
```

### 查看服務狀態

```bash
# 檢查伺服器
lsof -ti:3000 && echo "Server running" || echo "Server not running"

# 檢查 ngrok
lsof -ti:4040 && echo "Ngrok running" || echo "Ngrok not running"

# 檢查監控腳本
ps -p $(cat /tmp/ngrok_monitor_pid.txt 2>/dev/null) > /dev/null 2>&1 && echo "Monitor running" || echo "Monitor not running"
```

---

## 🛠️ 手動管理

### 停止服務

```bash
# 停止 ngrok
kill $(cat /tmp/ngrok_pid.txt 2>/dev/null)

# 停止監控
kill $(cat /tmp/ngrok_monitor_pid.txt 2>/dev/null)

# 停止伺服器
kill $(lsof -ti:3000)
```

### 重新啟動

```bash
# 完全重新啟動
./scripts/ensure-line-test-ready.sh
```

---

## 📝 自動化整合

### 在 package.json 中添加腳本

```json
{
  "scripts": {
    "line-test:setup": "./scripts/ensure-line-test-ready.sh",
    "line-test:check": "node scripts/check-liff-config.js"
  }
}
```

### 使用 npm 運行

```bash
npm run line-test:setup
npm run line-test:check
```

---

## ⚠️ 注意事項

1. **Ngrok URL 會變化**
   - 每次重啟 ngrok 可能會得到新的 URL
   - 監控腳本會自動更新 `.env`
   - **您需要手動更新 LINE Developers Console**

2. **伺服器必須運行**
   - 確保伺服器在端口 3000 運行
   - 腳本會嘗試自動啟動，但可能需要手動處理錯誤

3. **環境變數**
   - 確保 `.env` 文件存在
   - 確保 `LIFF_ID` 已設定
   - `APP_URL` 會自動更新，無需手動設定

---

## 🎯 最佳實踐

1. **每次測試前運行準備腳本**
   ```bash
   ./scripts/ensure-line-test-ready.sh
   ```

2. **檢查配置摘要**
   - 確認 Ngrok URL
   - 確認 LIFF Endpoint URL
   - 確認 LIFF URL

3. **更新 LINE Developers Console**
   - 如果 URL 改變，更新 Endpoint URL

4. **在 LINE 中測試**
   - 使用顯示的 LIFF URL
   - 確認頁面正常載入

5. **測試完成後檢查**
   ```bash
   cat /tmp/line_test_config.txt
   ```

---

## 🔧 故障排除

### 伺服器無法啟動

```bash
# 查看錯誤日誌
tail -50 /tmp/server.log

# 手動啟動並查看錯誤
node server.js
```

### Ngrok 無法啟動

```bash
# 檢查 ngrok 配置
ngrok config check

# 查看 ngrok 日誌
tail -50 /tmp/ngrok.log
```

### URL 監控不工作

```bash
# 檢查監控進程
ps aux | grep monitor-ngrok-url

# 查看監控日誌
tail -50 /tmp/ngrok_monitor.log

# 重新啟動監控
node scripts/monitor-ngrok-url.js &
```

---

**最後更新**: 2025-12-25

