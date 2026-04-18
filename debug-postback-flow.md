# Debug Rich Menu Postback Flow

## Issue: Rich Menu Buttons Not Responding

Your rich menu is showing correctly, but clicking buttons doesn't trigger responses.

## What Should Happen

1. User clicks rich menu button (e.g., "法律查詢")
2. LINE sends postback event to webhook: `/webhook`
3. Webhook handler processes postback event
4. `handlePostback()` function is called
5. Bot sends reply message back to user

## Current Configuration

✅ Rich menu is deployed correctly
✅ Postback data matches handlers:
- `action=legal_query` → handled
- `action=wish_list` → handled  
- `action=weekly_report` → handled
- `action=settings_help` → handled

## How to Debug

### Step 1: Check if Server is Running

```bash
# Check if server is running
curl http://localhost:3000/health

# Check webhook health
curl http://localhost:3000/webhook/health
```

If server isn't running:
```bash
npm start
```

### Step 2: Monitor Server Logs in Real-Time

Open a new terminal and run:

```bash
# Watch for postback events
tail -f server.log | grep -i "postback\|POSTBACK\|webhook"

# Or watch all webhook events
tail -f server.log | grep -i "WEBHOOK"
```

### Step 3: Click a Rich Menu Button

While monitoring logs, click a button on your rich menu. You should see:

```
[WEBHOOK] Postback event detected: {...}
[POSTBACK] Postback received: {...}
```

### Step 4: Check for Errors

Look for error messages like:
- `[ERROR] Postback event missing data`
- `[ERROR] Postback action requires replyToken`
- `Error processing postback event`

### Step 5: Enable Debug Mode

For more detailed logging:

```bash
DEBUG_WEBHOOK=true npm start
```

Then click buttons again and check logs.

## Common Issues

### Issue 1: No Postback Events in Logs

**Symptoms:** Nothing appears in logs when clicking buttons

**Possible Causes:**
- Webhook URL not configured in LINE Developers Console
- Webhook disabled in LINE Developers Console
- ngrok URL changed (if using ngrok)

**Solution:**
1. Check LINE Developers Console → Your Channel → Messaging API → Webhook URL
2. Should match your `APP_URL` + `/webhook`
3. Make sure webhook is enabled (green checkmark)
4. Verify webhook URL is verified in LINE console

### Issue 2: Postback Events Received but No Response

**Symptoms:** See `[POSTBACK] Postback received` in logs but no message sent

**Possible Causes:**
- ReplyToken expired (tokens expire after ~30 seconds)
- Error in `handlePostback()` function
- LINE API error when sending reply

**Solution:**
1. Check for error messages after `[POSTBACK] Postback received`
2. Look for `Error processing postback event` in logs
3. Verify `LINE_CHANNEL_ACCESS_TOKEN` is valid
4. Check if token has expired

### Issue 3: ReplyToken Missing

**Symptoms:** Error message about missing replyToken

**Possible Causes:**
- Postback event doesn't include replyToken (unlikely for rich menu)
- Event was processed too late

**Solution:**
- Postbacks should always have replyToken for rich menu clicks
- If missing, this is a LINE API issue

### Issue 4: Token Authentication Errors

**Symptoms:** JWT errors or 401 errors in logs

**Possible Causes:**
- `LINE_CHANNEL_ACCESS_TOKEN` expired
- Token invalid

**Solution:**
1. Get a new Channel Access Token from LINE Developers Console
2. Update `.env` file with new token
3. Restart server

## Quick Test

Test if webhook is working by sending a regular text message to the bot. If text messages work but postbacks don't, the issue is specific to postback handling.

## Expected Log Flow

When you click a rich menu button, you should see:

```
[WEBHOOK] Request received: {...}
[WEBHOOK] Received events: 1
[WEBHOOK] Postback event detected: {
  data: 'action=legal_query',
  replyToken: 'present',
  ...
}
[WEBHOOK] Response sent: { statusCode: 200 }
[POSTBACK] Postback received: {
  data: 'action=legal_query',
  replyToken: 'present',
  ...
}
```

Then the bot should send a reply message.

## Next Steps

1. Run the commands above to check logs
2. Click a button while monitoring logs
3. Share the log output to identify the issue



