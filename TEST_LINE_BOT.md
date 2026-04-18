# Testing Your LINE Bot

## ✅ Current Status: RUNNING

Your LINE bot is **fully operational** and ready to receive messages!

## 🧪 Quick Test Steps

### 1. Verify Webhook is Active
```bash
curl http://localhost:3000/webhook/health
```

Expected response:
```json
{
  "status": "ready",
  "checks": {
    "channelSecret": {"status": "ok"},
    "middleware": {"status": "ok"},
    "server": {"status": "ok"}
  },
  "webhookUrl": "https://4d824d4ee3b6.ngrok-free.app/webhook"
}
```

### 2. Test in LINE App

1. **Open LINE app** on your phone
2. **Add your bot as a friend** (scan QR code or search by LINE ID)
3. **Send a test message** - try:
   - "Hello"
   - "Help"
   - Any text message

### 3. Check Server Logs

Watch for incoming webhook events:
```bash
# If running in terminal, you'll see logs automatically
# Look for messages like:
# "Webhook event received: message"
# "Processing message from user: ..."
```

### 4. Test LIFF Apps

Open these URLs in LINE app (via rich menu or message):

- **FHIR Auth**: https://4d824d4ee3b6.ngrok-free.app/liff/fhir-auth.html
- **Main LIFF**: https://4d824d4ee3b6.ngrok-free.app/liff

## 🔍 Verify LINE Developer Console

1. Go to [LINE Developers Console](https://developers.line.biz/console/)
2. Select your channel
3. Go to **Messaging API** tab
4. Verify **Webhook URL** is set to:
   ```
   https://4d824d4ee3b6.ngrok-free.app/webhook
   ```
5. Ensure **Webhook** is **Enabled**
6. Click **Verify** to test webhook connection

## 🐛 Troubleshooting

### Bot Not Responding?

1. **Check ngrok is running**:
   ```bash
   curl http://localhost:4040/api/tunnels
   ```

2. **Verify webhook URL in LINE Console** matches ngrok URL

3. **Check server logs** for errors:
   - Look for webhook events
   - Check for authentication errors
   - Verify channel secret matches

4. **Test webhook manually**:
   ```bash
   curl -X POST http://localhost:3000/webhook \
     -H "Content-Type: application/json" \
     -H "X-Line-Signature: test" \
     -d '{"events":[]}'
   ```

### ngrok URL Changed?

If ngrok URL changes, update:
1. `APP_URL` in `.env` file
2. Webhook URL in LINE Developer Console
3. Restart server: `npm start`

## 📱 Rich Menu

If you have a rich menu configured, test buttons:
- Each button should open corresponding LIFF app
- Verify all LIFF apps load correctly

## 🔐 FHIR Authentication Test

1. Open FHIR auth LIFF: https://4d824d4ee3b6.ngrok-free.app/liff/fhir-auth.html
2. Click "下一步" (Next)
3. Should proceed to authorization step
4. Verify buttons work (we fixed this earlier!)

## ✅ Success Indicators

Your bot is working if:
- ✅ Server responds to health checks
- ✅ Webhook health shows "ready"
- ✅ LINE Developer Console shows webhook as verified
- ✅ Messages sent to bot appear in server logs
- ✅ Bot responds to messages (if handlers are implemented)

## 🚀 Next Steps

1. **Test message handling** - Send various message types
2. **Test rich menu** - Click buttons, verify LIFF apps open
3. **Test FHIR flow** - Complete authorization process
4. **Monitor logs** - Watch for any errors or issues

---

**Current ngrok URL**: `https://4d824d4ee3b6.ngrok-free.app`
**Server Port**: `3000`
**Status**: ✅ **RUNNING**



