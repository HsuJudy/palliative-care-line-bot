#!/bin/bash
# Ensure LINE test environment is ready - run this before every LINE test

set -e

# Get the project root (two levels up from this script)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$PROJECT_ROOT"

ENV_FILE=".env"
NGROK_PORT=4040
SERVER_PORT=3000

echo "🔧 Ensuring LINE test environment is ready..."
echo "=" | head -c 60 && echo ""

# 1. Check if server is running
if ! lsof -ti:$SERVER_PORT > /dev/null 2>&1; then
    echo "⚠️  Server is not running on port $SERVER_PORT"
    echo "🚀 Starting server..."
    npm start > /tmp/server.log 2>&1 &
    SERVER_PID=$!
    sleep 3
    if lsof -ti:$SERVER_PORT > /dev/null 2>&1; then
        echo "✅ Server started (PID: $SERVER_PID)"
        echo "$SERVER_PID" > /tmp/server_pid.txt
    else
        echo "❌ Failed to start server"
        exit 1
    fi
else
    echo "✅ Server is running on port $SERVER_PORT"
fi

# 2. Check if ngrok is running
if lsof -ti:$NGROK_PORT > /dev/null 2>&1; then
    echo "✅ Ngrok is already running"
    
    # Get current ngrok URL
    CURRENT_URL=$(curl -s http://localhost:$NGROK_PORT/api/tunnels 2>/dev/null | grep -o '"public_url":"https://[^"]*' | head -1 | cut -d'"' -f4 || echo "")
    
    if [ -n "$CURRENT_URL" ]; then
        echo "   Current URL: $CURRENT_URL"
        
        # Check if .env has the same URL
        ENV_URL=$(grep "^APP_URL=" "$ENV_FILE" | cut -d'=' -f2 || echo "")
        if [ "$ENV_URL" != "$CURRENT_URL" ]; then
            echo "⚠️  .env APP_URL is different, updating..."
            if [[ "$OSTYPE" == "darwin"* ]]; then
                sed -i '' "s|^APP_URL=.*|APP_URL=$CURRENT_URL|" "$ENV_FILE"
            else
                sed -i "s|^APP_URL=.*|APP_URL=$CURRENT_URL|" "$ENV_FILE"
            fi
            echo "✅ Updated .env with: $CURRENT_URL"
        else
            echo "✅ .env APP_URL matches ngrok URL"
        fi
    fi
else
    echo "⚠️  Ngrok is not running"
    echo "🚀 Starting ngrok..."
    
    # Check for static domain in ngrok config
    NGROK_CONFIG="$HOME/.ngrok2/ngrok.yml"
    if [ -f "$NGROK_CONFIG" ]; then
        STATIC_DOMAIN=$(grep -A 10 "tunnels:" "$NGROK_CONFIG" 2>/dev/null | grep "domain:" | head -1 | awk '{print $2}' || echo "")
    fi
    
    if [ -n "$STATIC_DOMAIN" ]; then
        echo "   Using static domain: $STATIC_DOMAIN"
        ngrok http --domain="$STATIC_DOMAIN" $SERVER_PORT > /tmp/ngrok.log 2>&1 &
    else
        ngrok http $SERVER_PORT > /tmp/ngrok.log 2>&1 &
    fi
    
    NGROK_PID=$!
    sleep 4
    
    # Get ngrok URL
    NGROK_URL=$(curl -s http://localhost:$NGROK_PORT/api/tunnels 2>/dev/null | grep -o '"public_url":"https://[^"]*' | head -1 | cut -d'"' -f4 || echo "")
    
    if [ -z "$NGROK_URL" ]; then
        echo "❌ Failed to get ngrok URL"
        kill $NGROK_PID 2>/dev/null || true
        exit 1
    fi
    
    echo "$NGROK_PID" > /tmp/ngrok_pid.txt
    echo "✅ Ngrok started (PID: $NGROK_PID)"
    echo "   URL: $NGROK_URL"
    
    # Update .env
    echo "📝 Updating .env file..."
    if grep -q "^APP_URL=" "$ENV_FILE"; then
        if [[ "$OSTYPE" == "darwin"* ]]; then
            sed -i '' "s|^APP_URL=.*|APP_URL=$NGROK_URL|" "$ENV_FILE"
        else
            sed -i "s|^APP_URL=.*|APP_URL=$NGROK_URL|" "$ENV_FILE"
        fi
    else
        echo "APP_URL=$NGROK_URL" >> "$ENV_FILE"
    fi
    echo "✅ Updated APP_URL: $NGROK_URL"
fi

# 3. Verify .env has LIFF_ID
LIFF_ID=$(grep "^LIFF_ID=" "$ENV_FILE" | cut -d'=' -f2 || echo "")
if [ -z "$LIFF_ID" ]; then
    echo "⚠️  LIFF_ID not found in .env"
    echo "💡 Please add LIFF_ID to .env file"
else
    echo "✅ LIFF_ID found: $LIFF_ID"
fi

# 4. Get final URLs
FINAL_NGROK_URL=$(curl -s http://localhost:$NGROK_PORT/api/tunnels 2>/dev/null | grep -o '"public_url":"https://[^"]*' | head -1 | cut -d'"' -f4 || echo "")
if [ -n "$LIFF_ID" ] && [ -n "$FINAL_NGROK_URL" ]; then
    LIFF_URL="https://liff.line.me/$LIFF_ID"
    # Main app LIFF (server.js GET /liff) — not TOTP-only path
    ENDPOINT_URL="$FINAL_NGROK_URL/liff"
    
    echo ""
    echo "📋 Configuration Summary:"
    echo "=" | head -c 60 && echo ""
    echo "  Ngrok URL:      $FINAL_NGROK_URL"
    echo "  Webhook URL:    $FINAL_NGROK_URL/webhook"
    echo "  LIFF Endpoint:  $ENDPOINT_URL"
    echo "  LIFF URL:       $LIFF_URL"
    echo ""
    
    # Save to file for easy access
    cat > /tmp/line_test_config.txt << EOF
Ngrok URL: $FINAL_NGROK_URL
Webhook URL: $FINAL_NGROK_URL/webhook
LIFF Endpoint: $ENDPOINT_URL
LIFF URL: $LIFF_URL
EOF
    echo "💾 Configuration saved to /tmp/line_test_config.txt"
fi

# 5. Start monitor if not running
MONITOR_PID=$(cat /tmp/ngrok_monitor_pid.txt 2>/dev/null || echo "")
if [ -n "$MONITOR_PID" ] && ps -p $MONITOR_PID > /dev/null 2>&1; then
    echo "✅ URL monitor is running"
else
    echo "🔄 Starting URL monitor..."
    node line_testing/scripts/monitor-ngrok-url.js > /tmp/ngrok_monitor.log 2>&1 &
    echo $! > /tmp/ngrok_monitor_pid.txt
    sleep 1
    echo "✅ URL monitor started"
fi

# 6. Test server health
echo ""
echo "🔍 Testing server health..."
if curl -s http://localhost:$SERVER_PORT/health > /dev/null 2>&1; then
    echo "✅ Server health check passed"
else
    echo "⚠️  Server health check failed (may still be starting)"
fi

echo ""
echo "✅ LINE test environment is ready!"
echo ""
echo "📝 Next steps:"
echo "1. LINE Console → Messaging API → Webhook: ${FINAL_NGROK_URL:-}/webhook (enable + Verify)"
echo "2. LINE Console → LIFF → Endpoint URL (main):"
if [ -n "$ENDPOINT_URL" ]; then
    echo "   $ENDPOINT_URL"
fi
echo ""
echo "3. Open in LINE app:"
if [ -n "$LIFF_URL" ]; then
    echo "   $LIFF_URL"
fi
echo ""
echo "4. If APP_URL changed: restart bot (npm start) so server picks up .env"
echo "💡 To view configuration: cat /tmp/line_test_config.txt"
echo "💡 Full checklist: ./recreate-line-dev-setup.sh"

