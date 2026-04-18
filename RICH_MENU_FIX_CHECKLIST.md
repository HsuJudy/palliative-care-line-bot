# Rich Menu Postback Fix Checklist

## ✅ Current Status

- ✅ Server is running (PID: 88221)
- ✅ Rich menu is deployed and visible
- ✅ Postback handlers are configured correctly
- ❓ Postback events may not be reaching webhook or processing is failing

## 🔍 Immediate Actions to Take

### 1. Check if Webhook is Receiving Postback Events

**In a new terminal, run:**
```bash
cd /Users/creator/安寧
tail -f server.log | grep -i "postback\|POSTBACK\|ERROR"
```

**Then click a rich menu button** (e.g., "法律查詢") and watch for logs.

**Expected:** You should see:
```
[WEBHOOK] Postback event detected: {...}
[POSTBACK] Postback received: {...}
```

**If you see these:** Webhook is working, check for errors after them.

**If you DON'T see these:** Webhook is not receiving events. Go to Fix #1 below.

### 2. Check Webhook Configuration

```bash
# Check webhook health
curl http://localhost:3000/webhook/health

# Check your APP_URL
cat .env | grep APP_URL
```

### 3. Verify LINE Developers Console Settings

1. Go to: https://developers.line.biz/console/
2. Select your channel
3. Go to: Messaging API → Webhook URL
4. **Verify:**
   - Webhook URL matches: `https://[YOUR_APP_URL]/webhook`
   - Webhook is **Enabled** (toggle ON)
   - Webhook shows as **Verified** (green checkmark)

## 🔧 Common Fixes

### Fix #1: Webhook URL Not Set or Wrong

**Problem:** LINE is not sending events to your server.

**Solution:**
1. Get your current `APP_URL` from `.env`:
   ```bash
   cat .env | grep APP_URL
   ```
2. In LINE Developers Console → Messaging API:
   - Set Webhook URL to: `https://[YOUR_APP_URL]/webhook`
   - Click "Verify" button
   - Enable webhook (toggle ON)
3. Test by clicking a button again

### Fix #2: Token Expired or Invalid

**Problem:** Server can't authenticate with LINE API.

**Symptoms in logs:**
- `401 Unauthorized`
- `Failed to issue channel access token`
- `JWT header must contain kid`

**Solution:**
1. Go to LINE Developers Console → Messaging API
2. Click "Issue" under "Channel access token (long-lived)"
3. Copy the new token
4. Update `.env`:
   ```bash
   LINE_CHANNEL_ACCESS_TOKEN=your_new_token_here
   ```
5. Restart server:
   ```bash
   # Stop current server (Ctrl+C or kill process)
   npm start
   ```

### Fix #3: Server Not Processing Events Fast Enough

**Problem:** Reply tokens expire (~30 seconds), server responds too slowly.

**Symptoms:**
- Events received but no reply
- "Missing replyToken" errors

**Solution:**
- This is less likely if server just started
- Check server logs for processing time
- Verify server isn't overloaded

### Fix #4: Events Being Marked as Duplicates

**Problem:** Duplicate detection incorrectly filtering events.

**Symptoms in logs:**
- `[WEBHOOK] Duplicate event detected (skipping)`

**Solution:**
```bash
# Restart server to clear duplicate tracking cache
# Stop server (Ctrl+C) then:
npm start
```

## 📋 Verification Steps

After applying fixes, verify everything works:

1. **Start monitoring logs:**
   ```bash
   tail -f server.log | grep -i "postback\|ERROR"
   ```

2. **Click each rich menu button:**
   - 法律查詢 (Legal Query)
   - 遺願清單 (Wish List)
   - 週報功能 (Weekly Report)
   - 設定/幫助 (Settings/Help)

3. **Expected result:**
   - See postback events in logs
   - Receive reply messages in LINE app
   - No error messages in logs

## 🆘 Still Not Working?

1. **Share the log output** when clicking a button
2. **Check these diagnostics:**
   ```bash
   node check-line-setup.js
   node diagnose-rich-menu.js
   curl http://localhost:3000/webhook/health
   ```

3. **Enable debug mode:**
   ```bash
   DEBUG_WEBHOOK=true npm start
   ```

## 📝 Notes

- Rich menu buttons send postback events with data like `action=legal_query`
- Webhook must respond with 200 OK quickly (within seconds)
- Reply tokens expire, so responses must be sent promptly
- Server currently uses async processing (responds first, then processes)



