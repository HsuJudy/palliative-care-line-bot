# Testing Rich Menu Postback Buttons

## Quick Test Steps

### Step 1: Verify Server is Running

```bash
# Check if server is running
curl http://localhost:3000/health

# Should return: {"status":"ok","timestamp":"..."}
```

If not running:
```bash
npm start
```

### Step 2: Monitor Logs in Real-Time

Open a **new terminal window** and run:

```bash
tail -f server.log | grep -i "postback\|POSTBACK\|webhook\|ERROR"
```

### Step 3: Click a Rich Menu Button

While monitoring logs, click any button on your rich menu (e.g., "法律查詢").

### Step 4: Check What Appears in Logs

**✅ Expected Output (Working Correctly):**

```
[WEBHOOK] Request received: {...}
[WEBHOOK] Postback event detected: {
  data: 'action=legal_query',
  replyToken: 'present',
  ...
}
[POSTBACK] Postback received: {
  data: 'action=legal_query',
  replyToken: 'present',
  ...
}
```

Then the bot should send a reply message.

**❌ Problem Scenarios:**

**Scenario A: No logs appear**
- Webhook is not receiving events
- Check LINE Developers Console → Webhook URL is correct
- Verify webhook is enabled

**Scenario B: Logs show postback but no reply**
- Look for error messages after `[POSTBACK] Postback received`
- Check for `[ERROR]` or `Error processing postback event`
- Token might be expired or invalid

**Scenario C: "Duplicate event detected"**
- Events are being marked as duplicates incorrectly
- Restart server to clear duplicate tracking cache

**Scenario D: "Missing replyToken"**
- Reply token expired (shouldn't happen for fresh clicks)
- Check server response time (should be fast)

## Debugging Specific Buttons

### Button: "法律查詢" (Legal Query)
- Postback data: `action=legal_query`
- Should show: Legal query prompt message
- Check logs for: `[POSTBACK] Postback received: { data: 'action=legal_query' }`

### Button: "遺願清單" (Wish List)
- Postback data: `action=wish_list`
- Should show: Wish list menu with quick reply buttons
- Check logs for: `[POSTBACK] Postback received: { data: 'action=wish_list' }`

### Button: "週報功能" (Weekly Report)
- Postback data: `action=weekly_report`
- Should show: Weekly report or login prompt
- Check logs for: `[POSTBACK] Postback received: { data: 'action=weekly_report' }`

### Button: "設定/幫助" (Settings/Help)
- Postback data: `action=settings_help`
- Should show: Settings and help menu
- Check logs for: `[POSTBACK] Postback received: { data: 'action=settings_help' }`

## Quick Fixes

### Fix 1: Webhook URL Not Set Correctly

1. Check your `APP_URL` in `.env`:
```bash
cat .env | grep APP_URL
```

2. Go to LINE Developers Console → Your Channel → Messaging API
3. Set Webhook URL to: `https://[YOUR_APP_URL]/webhook`
4. Enable webhook (toggle should be ON)
5. Verify webhook (click "Verify" button)

### Fix 2: Token Invalid or Expired

1. Go to LINE Developers Console → Your Channel → Messaging API
2. Click "Issue" under Channel access token (long-lived)
3. Copy the new token
4. Update `.env` file:
```bash
LINE_CHANNEL_ACCESS_TOKEN=your_new_token_here
```
5. Restart server: `npm start`

### Fix 3: Server Not Processing Events

Check if server is actually processing:
```bash
# Check server process
ps aux | grep "node.*server"

# Check server logs for startup
tail -50 server.log | head -20
```

### Fix 4: Enable Debug Mode

For more detailed logging:
```bash
DEBUG_WEBHOOK=true npm start
```

Then click buttons and check logs again.

## Still Not Working?

1. **Check server.log for errors:**
```bash
tail -200 server.log | grep -i "error\|ERROR\|exception\|Exception"
```

2. **Test webhook endpoint directly:**
```bash
curl http://localhost:3000/webhook/health
curl http://localhost:3000/webhook/test
```

3. **Verify rich menu configuration:**
```bash
node diagnose-rich-menu.js
```

4. **Check LINE Developers Console:**
- Webhook URL matches your `APP_URL`
- Webhook is enabled
- Webhook shows as verified (green checkmark)
- Channel access token is active



