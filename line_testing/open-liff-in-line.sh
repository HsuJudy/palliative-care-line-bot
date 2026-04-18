#!/bin/bash
# Script to help open LIFF app in LINE Desktop App
# Note: This script cannot automatically control LINE app, but provides instructions

set -e

LIFF_URL="https://liff.line.me/2008759653-S4nNh92r"

echo "📱 LINE LIFF App 測試助手"
echo "=========================="
echo ""

# Check if LINE is installed
if [ -d "/Applications/LINE.app" ]; then
    echo "✅ LINE Desktop App 已安裝"
    
    # Try to open LINE (may already be running)
    echo "🚀 嘗試啟動 LINE..."
    open -a LINE 2>/dev/null || echo "⚠️  LINE 可能已經在運行中"
    
    sleep 2
    
    echo ""
    echo "📋 下一步操作："
    echo ""
    echo "1. 在 LINE 中選擇任一聊天"
    echo "2. 複製並發送這個 URL："
    echo ""
    echo "   $LIFF_URL"
    echo ""
    echo "3. 點擊該 URL 連結"
    echo ""
    echo "💡 提示：可以發送給自己或測試帳號"
    echo ""
    
    # Try to copy URL to clipboard (macOS)
    if command -v pbcopy >/dev/null 2>&1; then
        echo "$LIFF_URL" | pbcopy
        echo "✅ LIFF URL 已複製到剪貼板"
        echo ""
    fi
    
else
    echo "❌ LINE Desktop App 未安裝"
    echo ""
    echo "📥 安裝方法："
    echo ""
    echo "1. 訪問官方下載頁面："
    echo "   https://line.me/en/download"
    echo ""
    echo "2. 或使用 App Store："
    echo "   https://apps.apple.com/app/line/id539883307"
    echo ""
    echo "3. 安裝完成後，重新運行此腳本"
    echo ""
fi

echo "📝 詳細測試指引："
echo "   參見 line_testing/LINE_APP_TEST_INSTRUCTIONS.md"
echo ""

