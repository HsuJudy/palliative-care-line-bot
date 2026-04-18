#!/bin/bash
# Start ngrok with static domain or auto-update for LINE LIFF testing

set -e

ENV_FILE=".env"
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

echo "🚀 Starting LINE LIFF Test Environment"
echo "=" | head -c 50 && echo ""

# Check if server is running
if ! lsof -ti:3000 > /dev/null 2>&1; then
    echo "⚠️  Server is not running on port 3000"
    echo "💡 Starting server in background..."
    npm start > /tmp/server.log 2>&1 &
    SERVER_PID=$!
    sleep 3
    echo "✅ Server started (PID: $SERVER_PID)"
else
    echo "✅ Server is already running"
fi

# Check if ngrok is running
if lsof -ti:4040 > /dev/null 2>&1; then
    echo "⚠️  Ngrok is already running"
    echo "💡 Using existing ngrok tunnel"
    NGROK_RUNNING=true
else
    NGROK_RUNNING=false
fi

# Try to use static domain first (if configured in ngrok.yml)
NGROK_DOMAIN=$(grep -A 5 "tunnels:" ~/.ngrok2/ngrok.yml 2>/dev/null | grep "domain:" | head -1 | awk '{print $2}' || true)

if [ -n "$NGROK_DOMAIN" ]; then
    echo "✅ Found static domain: $NGROK_DOMAIN"
    NGROK_URL="https://$NGROK_DOMAIN"
    
    if [ "$NGROK_RUNNING" = false ]; then
        echo "🚀 Starting ngrok with static domain..."
        ngrok http --domain="$NGROK_DOMAIN" 3000 > /tmp/ngrok.log 2>&1 &
        NGROK_PID=$!
        sleep 3
        echo "$NGROK_PID" > /tmp/ngrok_pid.txt
    fi
else
    # Use dynamic domain with auto-update
    echo "📝 Using dynamic ngrok domain (will auto-update)"
    
    if [ "$NGROK_RUNNING" = false ]; then
        echo "🚀 Starting ngrok..."
        ngrok http 3000 > /tmp/ngrok.log 2>&1 &
        NGROK_PID=$!
        sleep 3
        echo "$NGROK_PID" > /tmp/ngrok_pid.txt
        
        # Get URL from ngrok API
        sleep 2
        NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | grep -o '"public_url":"https://[^"]*' | head -1 | cut -d'"' -f4)
    else
        # Get URL from existing ngrok
        NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | grep -o '"public_url":"https://[^"]*' | head -1 | cut -d'"' -f4)
    fi
    
    if [ -z "$NGROK_URL" ]; then
        echo "❌ Failed to get ngrok URL"
        exit 1
    fi
fi

echo "✅ Ngrok URL: $NGROK_URL"
echo ""

# Update .env file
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
echo ""

# Get LIFF_ID
LIFF_ID=$(grep "^LIFF_ID=" "$ENV_FILE" | cut -d'=' -f2)
if [ -z "$LIFF_ID" ]; then
    echo "⚠️  LIFF_ID not found in .env"
else
    LIFF_URL="https://liff.line.me/$LIFF_ID"
    echo "🔗 LINE LIFF URL: $LIFF_URL"
    echo ""
fi

echo "📋 Configuration Summary:"
echo "  Ngrok URL: $NGROK_URL"
echo "  Webhook URL: $NGROK_URL/webhook"
echo "  LIFF Endpoint (main): $NGROK_URL/liff"
if [ -n "$LIFF_ID" ]; then
    echo "  LIFF URL: $LIFF_URL"
fi
echo ""

echo "📝 Next Steps:"
echo "1. Update LINE Developers Console:"
echo "   - Messaging API → Webhook: $NGROK_URL/webhook"
echo "   - LIFF tab → Endpoint URL: $NGROK_URL/liff"
echo ""
if [ -n "$LIFF_ID" ]; then
    echo "2. Open in LINE app:"
    echo "   $LIFF_URL"
    echo ""
fi
echo "3. If APP_URL changed, restart: npm start"
echo ""

# Start monitoring script if using dynamic domain
if [ -z "$NGROK_DOMAIN" ]; then
    echo "🔄 Starting URL monitor (will update if URL changes)..."
    node line_testing/scripts/monitor-ngrok-url.js &
    MONITOR_PID=$!
    echo "$MONITOR_PID" > /tmp/ngrok_monitor_pid.txt
    echo ""
fi

echo "✅ Setup complete!"
echo ""
echo "💡 To stop ngrok: kill \$(cat /tmp/ngrok_pid.txt)"
echo "💡 To stop monitor: kill \$(cat /tmp/ngrok_monitor_pid.txt)"

