# Postback Actions Not Responding - Root Cause & Fix

## Problem Summary
- User clicked "法律諮詢" button multiple times
- Received 200 webhook events but **no responses**
- Postback events have correct structure: `{"type": "postback", "postback": {"data": "action=legal_query"}}`

## Root Cause Identified
All webhook requests are being **blocked by LINE middleware** with error:
```
Error: no channel secret
    at middleware (node_modules/@line/bot-sdk/dist/middleware.js:17:15)
```

**What's happening:**
1. Webhook events arrive from LINE
2. LINE SDK middleware checks for `channelSecret` in config
3. Middleware throws "no channel secret" error
4. Error handler catches it and returns `200 OK` to LINE
5. LINE thinks request succeeded, but **event is never processed**
6. This causes LINE to redeliver events repeatedly (explains the 200 events)

## Why Middleware Fails
The LINE SDK middleware validates the signature using `channelSecret`. When it can't find the secret:
- It throws an error **before** the request reaches our webhook handler
- Our error handler returns `200 OK` to prevent LINE from retrying forever
- But the actual postback handler (`handlePostback`) never runs

## Issue #2: Signature Validation Failed

After restarting the server, you may see a new error:
```
Error: signature validation failed
```

**Root Cause:** Express body parser (`express.json()`) was parsing the request body BEFORE the LINE middleware, which needs the raw body to validate the signature.

**Solution Applied:**
1. ✅ Moved `/webhook` route registration BEFORE body parsers in `server.js`
2. ✅ Added raw body capture middleware in `src/routes/webhook.js` to save `req.rawBody` for LINE SDK

## Solution: Restart Server

The middleware is initialized **once when the server starts**. If:
- Server was started without `LINE_CHANNEL_SECRET` in `.env`
- Or `.env` file was modified after server started
- Or environment variables aren't being loaded correctly

Then the middleware will have incorrect config, even if `.env` file is correct now.

### Steps to Fix:

1. **Verify `.env` file has `LINE_CHANNEL_SECRET`:**
   ```bash
   grep LINE_CHANNEL_SECRET .env
   ```
   Should show: `LINE_CHANNEL_SECRET=...` (32+ characters)

2. **Stop the server** (Ctrl+C or kill process)

3. **Restart the server:**
   ```bash
   node server.js
   # or however you normally start it
   ```

4. **Check startup logs** - Should see:
   ```
   [LINE_AUTH] Middleware config initialized: {
     channelSecretPresent: true,
     channelSecretLength: 32,
     ...
   }
   [LINE_AUTH] Middleware initialized successfully
   ```

5. **Test postback button again** - Should now work!

## Enhanced Logging Added

I've added better error logging to `src/middleware/lineAuth.js`:
- Logs config state when middleware initializes
- Detects "no channel secret" errors and warns clearly
- Shows config state in error logs for debugging

## Verification

After restarting, test by clicking "法律諮詢" button. Check logs:

**Success logs should show:**
```
[WEBHOOK] Postback event detected: { data: 'action=legal_query', ... }
[HANDLE_WEBHOOK] Routing to handlePostback: { postbackData: 'action=legal_query', ... }
[POSTBACK] Postback received: { data: 'action=legal_query', ... }
[POSTBACK] handlePostback completed for data: action=legal_query
```

**If still failing, check for:**
- `[WEBHOOK] Middleware error: { message: 'no channel secret', ... }`
- If this appears, server needs restart OR `.env` file is incorrect

## Code Changes Made

1. ✅ Added debug logging to middleware initialization
2. ✅ Enhanced error handler to detect "no channel secret" specifically
3. ✅ Added config state logging in error handler

No changes needed to postback handler - it's working correctly, just never getting called due to middleware blocking.

