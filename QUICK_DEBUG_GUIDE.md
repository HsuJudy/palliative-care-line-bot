# Quick Debug Guide - LINE Bot & Rich Menu

## 🎯 Overview

This guide helps you quickly debug your LINE bot and rich menu issues.

## 📱 Channel Configuration

**You have ONE LINE channel configured** with these environment variables:

1. `LINE_CHANNEL_SECRET` - Your channel secret (from LINE Developers Console)
2. `LINE_CHANNEL_ACCESS_TOKEN` - Your channel access token (from LINE Developers Console)
3. `LIFF_ID` - Your LIFF app ID (for web views in LINE)
4. `APP_URL` - Your public URL (e.g., ngrok URL for development)

## ✅ Step 1: Check Your Environment Variables

Run this command to check if your environment is set up correctly:

```bash
node check-setup.js
```

Or manually check your `.env` file:

```bash
cat .env | grep -E "LINE_CHANNEL|LIFF_ID|APP_URL"
```

**Expected variables:**
- `LINE_CHANNEL_SECRET` - Should be 32+ characters
- `LINE_CHANNEL_ACCESS_TOKEN` - Should start with a long token
- `LIFF_ID` - Should be a number like `2008759653-S4nNh92r`
- `APP_URL` - Should be your ngrok URL (e.g., `https://xxxxx.ngrok-free.app`)

## ✅ Step 2: Check Server Status

```bash
# Check if server is running
curl http://localhost:3000/health

# Check webhook health
curl http://localhost:3000/webhook/health
```

If the server isn't running:
```bash
npm start
```

## ✅ Step 3: Check Rich Menu Status

Run the diagnostic script:

```bash
node diagnose-rich-menu.js
```

This will show you:
- Current default rich menu ID (if any)
- All rich menus in your channel
- Whether images are uploaded
- Current rich menu configuration

## ✅ Step 4: Deploy/Update Rich Menu

If you need to deploy or update your rich menu:

```bash
# Deploy rich menu (this will delete old one and create new one)
node deploy-rich-menu-updated.js
```

**What this script does:**
1. Deletes old default rich menu (if exists)
2. Creates new rich menu configuration
3. Uploads image from `assets/images/rich-menu-default.png`
4. Sets it as default rich menu

## ✅ Step 5: Verify in LINE App

After deploying:

1. **Open LINE app** on your phone
2. **Go to your Official Account** (the bot you're testing)
3. **Check the bottom of the chat screen** - you should see the rich menu
4. **If you don't see it:**
   - Wait 1-2 minutes (LINE may need time to propagate)
   - Close and reopen the chat
   - Check if you have internet connection
   - Verify webhook URL in LINE Developers Console matches your `APP_URL`

## ✅ Step 6: Test Webhook (Receiving Messages)

1. **Send a message to your LINE bot**
2. **Check server logs** - you should see the message being processed
3. **If no response:**
   - Check webhook URL in LINE Developers Console: `https://[YOUR_APP_URL]/webhook`
   - Verify ngrok is running (if using ngrok)
   - Check server logs for errors

## ✅ Step 7: Test Postback Actions (Rich Menu Buttons)

You can test postback actions (Rich Menu button clicks) using the test script:

```bash
# Test all main Rich Menu actions
node test-webhook-actions.js

# Test a specific action
node test-webhook-actions.js legal_query

# Test all available actions
node test-webhook-actions.js all

# Test with localhost (if server is running locally)
TEST_LOCAL=true node test-webhook-actions.js legal_query
```

**Available actions to test:**
- `legal_query` - 法律查詢
- `wish_list` - 遺願清單
- `weekly_report` - 週報功能
- `settings_help` - 設定/幫助
- `medical_consultation` - 醫療諮詢
- `speech_input` - 語音輸入
- And more...

**Note:** 
- The script automatically uses the `/webhook/test` endpoint in development mode, which **bypasses signature verification**
- This makes testing much easier - no need to worry about signature validation!
- The test endpoint is only available when `NODE_ENV !== 'production'` or `TEST_MODE=true`
- For local testing, use `TEST_LOCAL=true` to test against `localhost:3000`
- **Important:** After updating the webhook route, **restart the server** for changes to take effect:
  ```bash
  # Stop the server (Ctrl+C) and restart
  npm start
  ```

## 🔍 Troubleshooting: Rich Menu Buttons Not Responding

### Symptoms
- Rich menu is visible in LINE app
- Clicking buttons does nothing
- No response messages appear

### Quick Diagnosis Steps

**1. Check if webhook is receiving postback events:**

Open a terminal and run:
```bash
tail -f server.log | grep -i "postback\|POSTBACK"
```

Then click a rich menu button. You should see:
```
[WEBHOOK] Postback event detected: {...}
[POSTBACK] Postback received: {...}
```

**If you see these logs:**
- The webhook is working ✅
- The issue is likely in the reply message sending
- Check for errors after `[POSTBACK] Postback received`

**If you DON'T see these logs:**
- Webhook is not receiving events
- Check LINE Developers Console → Webhook URL
- Verify webhook is enabled (green checkmark)
- Check if `APP_URL` in `.env` matches webhook URL

**2. Check for errors in postback handler:**

Look for error messages in logs:
```bash
tail -f server.log | grep -i "error.*postback\|ERROR.*POSTBACK"
```

Common errors:
- `Missing replyToken` - Reply token expired or missing
- `Failed to issue channel access token` - Token authentication issue
- `Error processing postback event` - Handler error

**3. Test if server is running and webhook is accessible:**

```bash
# Check server health
curl http://localhost:3000/health

# Check webhook health
curl http://localhost:3000/webhook/health

# Test webhook endpoint
curl http://localhost:3000/webhook/test
```

**4. Verify LINE_CHANNEL_ACCESS_TOKEN is valid:**

```bash
# Check if token is set
node check-line-setup.js
```

If token is invalid or expired:
1. Go to LINE Developers Console → Your Channel → Messaging API
2. Generate new Channel Access Token (long-lived)
3. Update `.env` file with new token
4. Restart server: `npm start`

**5. Enable detailed debug logging:**

```bash
DEBUG_WEBHOOK=true npm start
```

Then click buttons and check logs for more details.

### Common Fixes

**Fix 1: Webhook URL Mismatch**
```bash
# Check your APP_URL
cat .env | grep APP_URL

# Make sure it matches LINE Developers Console webhook URL
# Should be: https://[your-url]/webhook
```

**Fix 2: Token Expired**
- Get new token from LINE Developers Console
- Update `.env` file
- Restart server

**Fix 3: Server Not Running**
```bash
npm start
```

**Fix 4: Events Being Marked as Duplicates**
Check logs for: `[WEBHOOK] Duplicate event detected (skipping)`
- This shouldn't happen for first clicks
- If you see this, restart server to clear duplicate tracking

## 🔍 Troubleshooting Common Issues

### Rich Menu Not Showing

**Possible causes:**
1. ✅ **Image not uploaded** - Run `node diagnose-rich-menu.js` to check
2. ✅ **Not set as default** - Check with `node diagnose-rich-menu.js`
3. ✅ **Wrong channel** - Make sure you're using the correct channel credentials
4. ✅ **Cached in LINE app** - Try closing and reopening the chat

**Solution:**
```bash
# Redeploy the rich menu
node deploy-rich-menu-updated.js
```

### Can't See Bot Responses

**Possible causes:**
1. ✅ **Webhook URL not configured** - Check LINE Developers Console
2. ✅ **Channel secret mismatch** - Verify `.env` matches LINE Developers Console
3. ✅ **Server not running** - Check `npm start`
4. ✅ **ngrok URL changed** - Update `APP_URL` in `.env` and LINE Developers Console

**Solution:**
1. Check webhook URL: Go to LINE Developers Console → Your Channel → Messaging API → Webhook URL
2. Update if needed to match your current `APP_URL`
3. Enable webhook if it's disabled
4. Test by sending a message to your bot

### Environment Variables Not Loading

**Check if `.env` file exists:**
```bash
ls -la .env
```

**Verify format** (no spaces around `=`):
```bash
LINE_CHANNEL_SECRET=your_secret_here
LINE_CHANNEL_ACCESS_TOKEN=your_token_here
```

## 📋 Quick Reference: File Locations

- **Rich Menu Config**: `src/services/richMenuService.js`
- **Rich Menu Image**: `assets/images/rich-menu-default.png`
- **Deploy Script**: `deploy-rich-menu-updated.js`
- **Server Config**: `server.js`
- **Webhook Handler**: `src/routes/webhook.js`
- **LINE Service**: `src/services/lineService.js`

## 📋 Quick Reference: Important Commands

```bash
# Start server
npm start

# Check setup
node check-setup.js

# Diagnose rich menu
node diagnose-rich-menu.js

# Deploy rich menu
node deploy-rich-menu-updated.js

# Test webhook actions (uses /webhook/test endpoint - bypasses signature)
node test-webhook-actions.js
node test-webhook-actions.js legal_query
TEST_LOCAL=true node test-webhook-actions.js legal_query

# Check health
curl http://localhost:3000/health
curl http://localhost:3000/webhook/health

# View logs (if server is running in background)
tail -f server.log
```

## 🎯 Most Common Workflow

When debugging rich menu issues, use this workflow:

1. **Check current state**: `node diagnose-rich-menu.js`
2. **Fix if needed**: `node deploy-rich-menu-updated.js`
3. **Verify in LINE app**: Open chat, check bottom for rich menu
4. **Test buttons**: Click buttons to see if they work

## 📞 Still Having Issues?

1. Check `server.log` for errors
2. Run `node diagnose-rich-menu.js` and share the output
3. Verify your LINE Developers Console settings match your `.env` file
4. Make sure your ngrok URL is updated in both `.env` and LINE Developers Console

