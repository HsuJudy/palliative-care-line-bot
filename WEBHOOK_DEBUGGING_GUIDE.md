# Rich Menu Postback Debugging Guide

## Problem: Rich menu buttons don't respond when clicked

## Step 1: Verify Webhook is Accessible

1. **Test webhook endpoint directly:**
   ```bash
   curl https://4d824d4ee3b6.ngrok-free.app/webhook/test
   ```
   Should return: `{"status":"ok","message":"Webhook endpoint is accessible",...}`

2. **Check LINE Developers Console:**
   - Go to https://developers.line.biz/console/
   - Select your channel
   - Go to "Messaging API" tab
   - Verify "Webhook URL" is set to: `https://4d824d4ee3b6.ngrok-free.app/webhook`
   - Click "Verify" button - should show "Success"
   - Make sure "Use webhook" toggle is **ON** (enabled)

## Step 2: Verify Rich Menu is Set

Run the diagnostic script:
```bash
node test-rich-menu-postback.js
```

This should show:
- ✅ Default Rich Menu ID exists
- ✅ 4 Postback actions configured
- ✅ Postback data: `action=legal_query`, `action=wish_list`, etc.

## Step 3: Test Postback Events

1. **Start your server** and watch the console logs
2. **Open LINE app** and go to your bot chat
3. **Click a rich menu button** (e.g., "法律查詢")
4. **Check server console** - you should see:

```
[WEBHOOK] Received events: 1
[WEBHOOK] Postback event detected
[WEBHOOK] Postback data: action=legal_query
[WEBHOOK] Postback replyToken: present
[WEBHOOK] Postback source: user U1234567890...
[DEBUG] Postback received: action=legal_query
[DEBUG] Reply token: present
[DEBUG] Event source: user U1234567890...
```

## Step 4: Troubleshooting

### If you DON'T see any webhook logs:

**Problem:** LINE isn't sending events to your webhook

**Solutions:**
1. ✅ Verify webhook URL in LINE Developers Console matches your ngrok URL
2. ✅ Click "Verify" button in LINE Developers Console - must show "Success"
3. ✅ Make sure "Use webhook" is enabled
4. ✅ Check ngrok is running: `curl https://4d824d4ee3b6.ngrok-free.app/webhook/test`
5. ✅ Restart your server
6. ✅ Try clicking the button again

### If you see webhook logs but NO response:

**Problem:** Postback is received but reply fails

**Check logs for:**
- `[ERROR] Postback action requires replyToken but it is missing` - Reply token expired
- `[WEBHOOK] Error processing postback event:` - Error in handler
- `Invalid reply token` - Token expired (must reply within 30 seconds)

**Solutions:**
1. Check error messages in console
2. Verify `createLegalQueryPrompt()` function works
3. Check LINE channel access token is valid

### If webhook verification fails:

**Problem:** LINE can't reach your webhook

**Solutions:**
1. ✅ Make sure ngrok is running
2. ✅ Check ngrok URL hasn't changed (free tier URLs change on restart)
3. ✅ Update webhook URL in LINE Developers Console if ngrok URL changed
4. ✅ Verify ngrok tunnel is active: Check ngrok dashboard

## Step 5: Common Issues

### Issue: "Webhook verification failed"
- **Cause:** LINE can't reach your server
- **Fix:** 
  - Check ngrok is running
  - Update webhook URL in LINE Console
  - Verify firewall/network settings

### Issue: "No postback events received"
- **Cause:** Rich menu not set as default, or webhook not enabled
- **Fix:**
  - Run `node deploy-rich-menu-final.js` to set default rich menu
  - Enable "Use webhook" in LINE Console

### Issue: "Reply token expired"
- **Cause:** Too much delay between receiving event and sending reply
- **Fix:** Already fixed - webhook now processes postbacks immediately

### Issue: "Rich menu buttons don't appear"
- **Cause:** Rich menu not set as default, or user needs to refresh
- **Fix:**
  - Run `node deploy-rich-menu-final.js`
  - User should close and reopen LINE chat

## Quick Test Commands

```bash
# Test webhook endpoint
curl https://4d824d4ee3b6.ngrok-free.app/webhook/test

# Check rich menu configuration
node test-rich-menu-postback.js

# Deploy/update rich menu
node deploy-rich-menu-final.js

# Check webhook configuration
node diagnose-webhook.js
```

## Expected Behavior

When you click "法律查詢" button:
1. ✅ Webhook receives postback event
2. ✅ Server logs show postback data
3. ✅ Bot sends legal query prompt message
4. ✅ User sees response in LINE chat

If any step fails, check the logs and follow troubleshooting steps above.

