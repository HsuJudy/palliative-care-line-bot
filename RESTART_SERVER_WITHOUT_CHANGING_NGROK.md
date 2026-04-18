# 如何重啟伺服器而不改變 Ngrok 地址

## 關鍵概念

**ngrok 和 Node.js 伺服器是分開的進程！**

- ✅ **ngrok** 會繼續運行（指向端口 3000）
- ✅ **只重啟 Node.js 伺服器**（監聽端口 3000）
- ✅ **URL 保持不變**

## 當前狀態

### 正在運行的進程

1. **ngrok** (PID: 54890)
   - 運行中：`ngrok http 3000`
   - 當前 URL：`https://734ecebc51f6.ngrok-free.app`
   - ⚠️ **不要停止這個進程！**

2. **Node.js 伺服器** (PID: 53566)
   - 運行中：`node server.js`
   - 監聽端口：3000
   - ✅ **只重啟這個進程**

## 如何檢查伺服器是否在運行

```bash
# 方法 1：檢查進程
ps aux | grep "node server.js" | grep -v grep

# 方法 2：檢查端口
lsof -i :3000 | grep LISTEN

# 方法 3：測試連接
curl http://localhost:3000/webhook/health
```

**如果沒有找到進程或端口未被佔用**：
- ✅ 伺服器沒有在運行
- ✅ **不需要 kill 任何東西**
- ✅ 直接啟動：`node server.js`

## 重啟步驟

### 方法 1：使用終端（推薦）

1. **找到運行伺服器的終端視窗**
   - 查看終端標題或使用 `ps aux | grep "node server.js"`

2. **停止伺服器**
   ```bash
   # 在運行伺服器的終端按 Ctrl+C
   # 或使用 kill 命令
   kill 53566
   ```

3. **重新啟動伺服器**
   ```bash
   node server.js
   ```

4. **確認**
   - ngrok URL 保持不變：`https://734ecebc51f6.ngrok-free.app`
   - 伺服器在新的進程中運行

### 方法 2：使用腳本

創建一個重啟腳本：

```bash
#!/bin/bash
# restart-server.sh

echo "🔄 重啟 Node.js 伺服器..."

# 停止舊的伺服器
pkill -f "node server.js"

# 等待進程完全停止
sleep 2

# 重新啟動伺服器（在後台運行並記錄日誌）
nohup node server.js > server.log 2>&1 &

echo "✅ 伺服器已重啟"
echo "📝 日誌文件: server.log"
echo "🌐 Ngrok URL: https://734ecebc51f6.ngrok-free.app (保持不變)"
```

### 方法 3：只重啟特定進程

```bash
# 查看 Node.js 伺服器進程
ps aux | grep "node server.js" | grep -v grep

# 停止特定進程（使用實際的 PID）
kill <PID>

# 重新啟動
node server.js
```

## 驗證

### 1. 檢查 ngrok 狀態
```bash
curl -s http://localhost:4040/api/tunnels | python3 -c "import sys, json; data = json.load(sys.stdin); tunnels = data.get('tunnels', []); https = [t for t in tunnels if t.get('proto') == 'https']; print('Ngrok URL:', https[0]['public_url'] if https else '未找到')"
```

應該顯示相同的 URL：`https://734ecebc51f6.ngrok-free.app`

### 2. 檢查伺服器狀態
```bash
# 檢查伺服器是否在運行
curl http://localhost:3000/webhook/health

# 或檢查進程
ps aux | grep "node server.js" | grep -v grep
```

### 3. 檢查日誌
```bash
tail -f server.log
```

## 注意事項

### ⚠️ 不要停止 ngrok

如果停止 ngrok：
- URL 會改變
- 需要更新 LINE Developers Console 中的 Webhook URL
- 需要更新 `.env` 中的 `APP_URL`

### ✅ 保持 ngrok 運行

只要 ngrok 繼續運行：
- URL 保持不變
- 不需要更新任何配置
- 只需重啟 Node.js 伺服器

### 🔄 自動更新腳本

如果 `start-ngrok-auto-update.js` 正在運行：
- 它會監控 ngrok URL 變化
- 如果 URL 改變，會自動更新 `.env`
- 但這不會在只重啟 Node.js 伺服器時觸發

## 長期解決方案

### 選項 1：使用 Ngrok 靜態域名（付費）

```bash
ngrok http 3000 --domain=your-static-domain.ngrok.io
```

這樣 URL 永遠不會改變。

### 選項 2：使用 Ngrok 配置文件

創建 `~/.ngrok2/ngrok.yml`：

```yaml
version: "2"
authtoken: YOUR_AUTH_TOKEN
tunnels:
  webhook:
    proto: http
    addr: 3000
```

然後使用：
```bash
ngrok start webhook
```

### 選項 3：使用 PM2 管理進程

```bash
# 安裝 PM2
npm install -g pm2

# 啟動伺服器
pm2 start server.js --name "line-bot"

# 重啟（不影響 ngrok）
pm2 restart line-bot

# 查看狀態
pm2 status
```

## 快速重啟命令

```bash
# 一鍵重啟（保持 ngrok 運行）
pkill -f "node server.js" && sleep 1 && node server.js
```

## 總結

✅ **只重啟 Node.js 伺服器（`node server.js`）**  
✅ **保持 ngrok 運行（`ngrok http 3000`）**  
✅ **URL 保持不變**  

就是這麼簡單！🎉

