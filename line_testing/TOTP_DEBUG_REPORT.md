# TOTP LIFF App 調試報告

**調試時間**: 2025-12-25

## 🔍 調試結果

### ✅ 正常項目

1. **環境變數配置**
   - ✅ LIFF_ID: `2008759653-S4nNh92r` (已設定)
   - ✅ APP_URL: `https://4d824d4ee3b6.ngrok-free.app` (已設定)

2. **伺服器狀態**
   - ✅ 伺服器運行中 (PID: 8292)
   - ✅ Health check 正常

3. **LIFF 頁面**
   - ✅ LIFF_ID 正確注入到 HTML
   - ✅ SDK 腳本標籤存在
   - ✅ APP_URL 正確注入

4. **API 端點**
   - ✅ `/api/security/totp/setup` 正常運作
   - ✅ QR Code 生成正常

5. **SDK 腳本**
   - ✅ `https://static.line-scdn.net/liff/edge/2/sdk.js` 可訪問
   - ✅ 伺服器 CSP 配置已包含 `static.line-scdn.net`

### ⚠️ 已知問題

**問題**: 5 秒超時錯誤 - "無法載入 LINE SDK，請重新整理頁面"

**可能原因**:
1. **伺服器未重啟** - CSP 變更需要重啟伺服器才能生效
2. **瀏覽器快取** - 舊版本的 HTML 可能被快取
3. **網路延遲** - 在 LINE 應用中載入 SDK 可能較慢

## 🔧 已實施的修正

### 1. CSP 設定修正 (`server.js`)
```javascript
scriptSrc: ["'self'", "'unsafe-inline'", "https://liff.line.me", "https://static.line-scdn.net"]
```
✅ 已更新，允許從 `static.line-scdn.net` 載入腳本

### 2. SDK 載入改進 (`liff/totp-setup.html`)
- ✅ 增加超時時間：從 5 秒增加到 15 秒
- ✅ 加入腳本載入狀態檢測 (`onload`/`onerror`)
- ✅ 改進錯誤診斷和日誌
- ✅ 加入重試按鈕

### 3. 錯誤處理改進
- ✅ 更詳細的錯誤訊息
- ✅ 區分腳本載入失敗和初始化失敗
- ✅ 顯示載入進度

## 📋 下一步行動

### 立即執行

1. **重啟伺服器** (重要！)
   ```bash
   # 停止當前伺服器
   kill 8292
   
   # 重新啟動
   node server.js
   ```

2. **清除快取**
   - 在 LINE 應用中清除快取
   - 或使用無痕模式測試

3. **重新測試**
   - 在 LINE 中打開 LIFF 應用
   - 觀察是否仍有超時錯誤
   - 檢查瀏覽器控制台錯誤訊息

### 如果問題持續

1. **檢查瀏覽器控制台**
   - 打開 LINE 應用
   - 查看是否有 CSP 錯誤
   - 查看是否有腳本載入錯誤

2. **測試 SDK 腳本載入**
   - 在手機瀏覽器中直接訪問 SDK URL
   - 確認網路可以訪問

3. **檢查 ngrok 狀態**
   ```bash
   # 確認 ngrok 正在運行
   curl http://localhost:4040/api/tunnels
   ```

## 🛠️ 調試工具

使用以下腳本進行調試：
```bash
./line_testing/scripts/debug-totp-app.js
```

## 📝 測試檢查清單

- [ ] 伺服器已重啟
- [ ] CSP 設定已更新
- [ ] LIFF 頁面可以訪問
- [ ] SDK 腳本可以載入
- [ ] 在 LINE 中測試無超時錯誤
- [ ] QR Code 正常顯示
- [ ] TOTP 設定流程完整

## 🔗 相關檔案

- `server.js` - 伺服器配置和 CSP 設定
- `liff/totp-setup.html` - LIFF 頁面
- `src/routes/security.js` - TOTP API 路由
- `line_testing/scripts/debug-totp-app.js` - 調試腳本

---

**最後更新**: 2025-12-25

