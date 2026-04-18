#!/bin/bash
# Start cloudflared tunnel for LINE LIFF testing
# This is an alternative to ngrok that doesn't show browser warnings

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$PROJECT_ROOT"

ENV_FILE="$PROJECT_ROOT/.env"
PORT=${PORT:-3000}

echo "🌐 啟動 Cloudflare Tunnel (替代 ngrok)"
echo "================================"
echo ""

# Check if cloudflared is installed
if ! command -v cloudflared &> /dev/null; then
    echo "❌ cloudflared 未安裝"
    echo ""
    echo "📥 安裝方法："
    echo "macOS: brew install cloudflared"
    echo "Linux: 訪問 https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/"
    echo ""
    exit 1
fi

# Check if server is running
if ! curl -s "http://localhost:${PORT}/health" > /dev/null 2>&1; then
    echo "⚠️  本地服務器似乎沒有運行在 http://localhost:${PORT}"
    echo "請先啟動服務器："
    echo "  npm start"
    echo ""
    read -p "是否繼續？(y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

echo "🚀 啟動 Cloudflare Tunnel..."
echo "   本地端口: ${PORT}"
echo ""
echo "⚠️  重要提示："
echo "   1. Cloudflare 會提供一個新的 URL"
echo "   2. 請將該 URL 更新到 LINE Developers Console 的 LIFF Endpoint URL"
echo "   3. 請將該 URL 更新到 .env 文件中的 APP_URL"
echo ""
echo "📋 生成的 URL 將顯示在下面："
echo ""

# Start cloudflared tunnel
# The URL will be printed to stdout
cloudflared tunnel --url "http://localhost:${PORT}"

