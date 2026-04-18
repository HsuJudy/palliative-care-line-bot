# ✅ How to Verify Webhook URL in LINE Developers Console

## 🔍 Quick Check Steps

### Step 1: Access LINE Developers Console
1. Go to: **https://developers.line.biz/console/**
2. Log in with your LINE account
3. Select your **Provider** (if you have multiple)
4. Select your **Channel** (Bot)

### Step 2: Navigate to Messaging API Settings
1. Click on **"Messaging API"** tab (left sidebar)
2. Scroll down to **"Webhook settings"** section

### Step 3: Check Webhook URL
Look for the **"Webhook URL"** field. It should show:
```
https://4d824d4ee3b6.ngrok-free.app/webhook
```

### Step 4: Verify Connection
1. Click the **"Verify"** button next to the webhook URL
2. You should see one of these results:
   - ✅ **"Success"** - Webhook is correctly configured
   - ❌ **"Failed"** - There's a problem (see troubleshooting below)

### Step 5: Enable Webhook
1. Find the **"Use webhook"** toggle switch
2. Make sure it's **ON** (enabled)
   - If it's OFF, LINE won't send events to your webhook

---

## ✅ What You Should See

### Correct Configuration:
```
Webhook URL: https://4d824d4ee3b6.ngrok-free.app/webhook
[Verify] button → Shows "Success"
Use webhook: [ON]
```

### If Webhook is NOT Set:
```
Webhook URL: (empty or different URL)
[Verify] button → Not available or shows error
Use webhook: [OFF]
```

---

## 🧪 Test if Webhook is Working

### Method 1: Check Server Logs
1. Open your server console/terminal
2. Click a rich menu button (e.g., "法律查詢")
3. You should see logs like:
   ```
   [WEBHOOK] Received events: 1
   [WEBHOOK] Postback event detected
   [WEBHOOK] Postback data: action=legal_query
   ```

### Method 2: Send a Test Message
1. Open LINE app
2. Send a message to your bot
3. Check server logs for:
   ```
   [WEBHOOK] Received events: 1
   [WEBHOOK] Processing event type: message
   ```

### Method 3: Use LINE Webhook Test Tool
LINE Developers Console has a "Test webhook" feature:
1. Go to Messaging API tab
2. Look for "Test webhook" or "Send test event"
3. Send a test event
4. Check if your server receives it

---

## ⚠️ Troubleshooting

### Problem: "Verify" shows "Failed"
**Possible causes:**
1. ❌ Webhook URL is incorrect
   - **Fix:** Update to: `https://4d824d4ee3b6.ngrok-free.app/webhook`
2. ❌ Server is not running
   - **Fix:** Start your server: `npm start`
3. ❌ ngrok is not running
   - **Fix:** Start ngrok: `ngrok http 3000`
4. ❌ Webhook endpoint not accessible
   - **Fix:** Test with: `curl https://4d824d4ee3b6.ngrok-free.app/webhook/test`

### Problem: "Use webhook" is OFF
**Fix:**
1. Toggle it to **ON**
2. Save settings
3. LINE will start sending events

### Problem: No events received
**Check:**
1. ✅ Webhook URL is correct
2. ✅ "Use webhook" is ON
3. ✅ "Verify" shows "Success"
4. ✅ Server is running
5. ✅ Check server logs for incoming requests

---

## 📋 Verification Checklist

- [ ] Webhook URL is set to: `https://4d824d4ee3b6.ngrok-free.app/webhook`
- [ ] "Verify" button shows "Success"
- [ ] "Use webhook" toggle is ON
- [ ] Server is running on port 3000
- [ ] ngrok is running and tunnel is active
- [ ] Test message sent to bot appears in server logs

---

## 🔗 Quick Links

- **LINE Developers Console:** https://developers.line.biz/console/
- **Webhook Test Endpoint:** https://4d824d4ee3b6.ngrok-free.app/webhook/test
- **Health Check:** https://4d824d4ee3b6.ngrok-free.app/health

---

## 💡 Note

**I cannot directly check LINE Console for you** because:
- It requires your LINE account login
- It's an external service I cannot access
- You need to verify this yourself

**But I can help you:**
- ✅ Verify the webhook endpoint is accessible (done above)
- ✅ Check server configuration
- ✅ Test if webhook receives events
- ✅ Troubleshoot any issues

**To confirm it's set correctly, please:**
1. Follow the steps above in LINE Console
2. Or test by clicking a rich menu button and checking server logs

