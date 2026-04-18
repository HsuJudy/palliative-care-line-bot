# Rich Menu Button Debugging Guide

## Issue: Rich Menu Buttons Not Responding

### Potential Causes

1. **Webhook Not Receiving Events**
   - Check if webhook URL is correctly configured in LINE Developer Console
   - Verify ngrok tunnel is active and URL matches `APP_URL` in `.env`
   - Test webhook endpoint: `curl https://YOUR_NGROK_URL/webhook/test`

2. **Duplicate Detection Filtering Events**
   - The new duplicate detection might be incorrectly marking events as duplicates
   - Check server logs for `[WEBHOOK] Duplicate event detected (skipping)` messages
   - If you see your postback events being marked as duplicates, the `webhookEventId` tracking might be too aggressive

3. **Missing or Expired ReplyToken**
   - ReplyTokens expire after ~30 seconds
   - If processing takes too long, the token might expire before response is sent
   - Check logs for `replyToken: 'missing'` in postback events

4. **Postback Handler Errors**
   - Errors in `handlePostback()` might be silently caught
   - Check server logs for `[WEBHOOK] Error processing postback event` messages
   - Verify all postback actions are handled: `action=legal_query`, `action=wish_list`, `action=weekly_report`, `action=settings_help`

### Debugging Steps

1. **Check Webhook Logs**
   ```bash
   tail -f server.log | grep -i "postback\|webhook"
   ```

2. **Test Webhook Endpoint**
   ```bash
   curl https://YOUR_NGROK_URL/webhook/test
   ```

3. **Verify Rich Menu Configuration**
   - Check `src/services/richMenuService.js` for correct postback data values
   - Verify rich menu is set as default: `node -e "import('./src/services/richMenuService.js').then(m => m.getDefaultRichMenuId().then(id => console.log('Default Rich Menu ID:', id)))"`

4. **Check LINE Developer Console**
   - Webhook URL should be: `https://YOUR_NGROK_URL/webhook`
   - Webhook should be enabled
   - Verify webhook is verified (green checkmark)

5. **Test Postback Manually**
   - Use LINE Developer Console's "Send test message" feature
   - Or use curl to send a test postback event

### Recent Changes

- Added duplicate detection using `webhookEventId` (per LINE docs)
- Added redelivery detection using `deliveryContext.isRedelivery`
- Improved logging for postback events
- Events without `webhookEventId` are still processed (can't detect duplicates)

### Next Steps

1. Check server logs when clicking rich menu buttons
2. Verify webhook events are being received
3. Check if events are being marked as duplicates incorrectly
4. Verify replyToken is present and not expired
5. Check for errors in postback handler



