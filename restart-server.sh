#!/bin/bash
echo "🔄 重啟 Node.js 伺服器（保持 ngrok URL 不變）..."
echo ""

# 查找並停止舊的伺服器進程
OLD_PID=$(ps aux | grep "node server.js" | grep -v grep | awk '{print $2}')
if [ ! -z "$OLD_PID" ]; then
  echo "停止舊進程 (PID: $OLD_PID)..."
  kill $OLD_PID
  sleep 2
else
  echo "未找到運行中的伺服器"
fi

# 重新啟動伺服器
echo "🚀 啟動新伺服器..."
node server.js
