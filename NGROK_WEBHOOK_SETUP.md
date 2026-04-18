# Ngrok Webhook 設置指南

## 當前狀態

### Ngrok URL
**當前運行中的 ngrok URL:** `https://734ecebc51f6.ngrok-free.app`

### 問題診斷
1. ✅ Ngrok 已啟動並運行
2. ✅ 伺服器正在監聽端口 3000
3. ⚠️ LINE webhook URL 可能需要更新

## 解決步驟

### 1. 確認 Ngrok URL

```bash
# 查看當前 ngrok URL
curl -s http://localhost:4040/api/tunnels | python3 -c "import sys, json; data = json.load(sys.stdin); tunnels = data.get('tunnels', []); https = [t for t in tunnels if t.get('proto') == 'https']; print(https[0]['public_url'] if https else 'No HTTPS tunnel')"
```

### 2. 更新 LINE Developers Console

1. 前往 [LINE Developers Console](https://developers.line.biz/console/)
2. 選擇你的 Channel
3. 進入 **Messaging API** 標籤
4. 找到 **Webhook URL** 設定
5. 更新為：`https://734ecebc51f6.ngrok-free.app/webhook`
6. 點擊 **Update**
7. 點擊 **Verify** 測試連線

### 3. 驗證 Webhook 連線

```bash
# 測試 webhook 端點（會失敗簽名驗證，但應該返回適當的錯誤）
curl -X POST https://734ecebc51f6.ngrok-free.app/webhook \
  -H "Content-Type: application/json" \
  -d '{"events":[]}'
```

### 4. 檢查伺服器日誌

```bash
# 查看伺服器日誌
tail -f server.log | grep -E "WEBHOOK|POST|signature"
```

## 自動更新 Ngrok URL

已啟動的自動更新腳本會：
- ✅ 監控 ngrok URL 變化
- ✅ 自動更新 `.env` 文件中的 `APP_URL`
- ⚠️ **需要手動重啟伺服器**以載入新的 `APP_URL`

## 常見問題

### Ngrok URL 改變了怎麼辦？

如果 ngrok URL 改變（免費版會定期改變）：
1. 運行自動更新腳本會自動更新 `.env`
2. 更新 LINE Developers Console 中的 Webhook URL
3. 重啟伺服器（如果使用 APP_URL）

### 如何保持 URL 不變？

使用 ngrok 付費版可以設置靜態域名：
```bash
ngrok http 3000 --domain=your-static-domain.ngrok.io
```

### 測試本地連線

```bash
# 測試本地 webhook
curl -X POST http://localhost:3000/webhook/health
```

## 下一步

1. ✅ 確認 ngrok 運行中
2. ⏳ 更新 LINE Developers Console Webhook URL
3. ⏳ 測試 postback 按鈕
4. ⏳ 檢查伺服器日誌確認請求到達

