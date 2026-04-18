#!/usr/bin/env bash
# Recreates the documented LINE test environment (ngrok, APP_URL, printed Console URLs).
# See also: QUICK_DEBUG_GUIDE.md, TEST_LINE_BOT.md

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$PROJECT_ROOT"

echo ""
echo "══════════════════════════════════════════════════════════════"
echo "  LINE dev setup — ngrok + APP_URL + Console URLs (安寧專案)"
echo "══════════════════════════════════════════════════════════════"
echo ""

bash "$SCRIPT_DIR/ensure-line-test-ready.sh"

FINAL_URL=$(curl -s http://localhost:4040/api/tunnels 2>/dev/null | grep -o '"public_url":"https://[^"]*' | head -1 | cut -d'"' -f4 || echo "")
if [ -z "$FINAL_URL" ]; then
  echo "⚠️  Could not read ngrok URL. Start ngrok: ngrok http 3000"
  exit 1
fi

LIFF_ID=$(grep "^LIFF_ID=" .env 2>/dev/null | cut -d'=' -f2- | tr -d '\r' || echo "")

echo ""
echo "┌─────────────────────────────────────────────────────────────"
echo "│ Paste these into LINE Developers (same Messaging API channel)"
echo "└─────────────────────────────────────────────────────────────"
echo ""
echo "  Messaging API → Webhook URL (enable + Verify):"
echo "    ${FINAL_URL}/webhook"
echo ""
echo "  LIFF → Endpoint URL (main SMART / 登入 — server route GET /liff):"
echo "    ${FINAL_URL}/liff"
echo ""
echo "  Optional second LIFF (遺言錄製, if you use LIFF_ID_LEGACY_RECORDING):"
echo "    ${FINAL_URL}/liff/legacy-recording"
echo ""

if [ -n "$LIFF_ID" ]; then
  echo "  Open in LINE app (LIFF browser):"
  echo "    https://liff.line.me/${LIFF_ID}"
  echo ""
fi

echo "┌─────────────────────────────────────────────────────────────"
echo "│ Important"
echo "└─────────────────────────────────────────────────────────────"
echo "  • If APP_URL in .env changed, restart the bot: Ctrl+C then npm start"
echo "  • Redeploy rich menu after URL change: node deploy-rich-menu-updated.js"
echo "  • Channel “Developing” limits who can open LIFF → line_testing/FIX_DEVELOPING_STATUS.md"
echo ""

cat > /tmp/line_console_urls.txt << EOF
Webhook URL:
${FINAL_URL}/webhook

LIFF Endpoint (main):
${FINAL_URL}/liff

LIFF Endpoint (legacy recording, optional):
${FINAL_URL}/liff/legacy-recording
EOF
echo "💾 Saved: /tmp/line_console_urls.txt"
echo ""
