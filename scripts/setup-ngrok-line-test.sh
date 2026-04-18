#!/bin/bash
# Setup ngrok for LINE LIFF testing with auto-update of APP_URL

set -e

echo "🚀 Setting up ngrok for LINE LIFF testing..."
echo ""

# Check if ngrok is installed
if ! command -v ngrok &> /dev/null; then
    echo "❌ ngrok is not installed"
    echo "💡 Install ngrok: brew install ngrok (macOS) or download from https://ngrok.com/download"
    exit 1
fi

# Check if ngrok is authenticated
if ! ngrok config check &> /dev/null; then
    echo "⚠️  ngrok is not authenticated"
    echo "💡 Run: ngrok config add-authtoken YOUR_AUTH_TOKEN"
    echo "   Get your authtoken from: https://dashboard.ngrok.com/get-started/your-authtoken"
    exit 1
fi

# Get the .env file path
ENV_FILE=".env"
if [ ! -f "$ENV_FILE" ]; then
    echo "❌ .env file not found"
    exit 1
fi

# Check if user has ngrok account (for static domains)
echo "📋 Checking ngrok configuration..."

# Start ngrok in background
echo "🌐 Starting ngrok tunnel..."
ngrok http 3000 > /tmp/ngrok.log 2>&1 &
NGROK_PID=$!

# Wait for ngrok to start
sleep 3

# Get ngrok URL from API
NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | grep -o '"public_url":"https://[^"]*' | head -1 | cut -d'"' -f4)

if [ -z "$NGROK_URL" ]; then
    echo "❌ Failed to get ngrok URL"
    kill $NGROK_PID 2>/dev/null || true
    exit 1
fi

echo "✅ Ngrok tunnel established: $NGROK_URL"
echo ""

# Update .env file
echo "📝 Updating .env file with ngrok URL..."
if grep -q "^APP_URL=" "$ENV_FILE"; then
    # Update existing APP_URL
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        sed -i '' "s|^APP_URL=.*|APP_URL=$NGROK_URL|" "$ENV_FILE"
    else
        # Linux
        sed -i "s|^APP_URL=.*|APP_URL=$NGROK_URL|" "$ENV_FILE"
    fi
else
    # Add new APP_URL
    echo "APP_URL=$NGROK_URL" >> "$ENV_FILE"
fi

echo "✅ Updated APP_URL in .env: $NGROK_URL"
echo ""

# Generate LIFF URL
LIFF_ID=$(grep "^LIFF_ID=" "$ENV_FILE" | cut -d'=' -f2)
if [ -n "$LIFF_ID" ]; then
    LIFF_URL="https://liff.line.me/$LIFF_ID"
    echo "🔗 LINE LIFF URL: $LIFF_URL"
    echo ""
fi

echo "📋 Next steps:"
echo "1. Update LINE Developers Console LIFF Endpoint URL to:"
echo "   $NGROK_URL/liff/totp-setup"
echo ""
echo "2. Restart your server to load new APP_URL"
echo ""
echo "3. Open in LINE app: $LIFF_URL"
echo ""
echo "⚠️  Note: This ngrok tunnel will run in the background"
echo "   To stop it, run: kill $NGROK_PID"
echo ""
echo "📝 Ngrok PID: $NGROK_PID (saved for cleanup)"
echo "$NGROK_PID" > /tmp/ngrok_pid.txt

echo "✅ Setup complete!"

