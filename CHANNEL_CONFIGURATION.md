# LINE Channel Configuration Reference

## 📱 Single Channel Setup

**You have ONE LINE channel configured** for this bot.

### Required Environment Variables

All configuration is stored in your `.env` file:

| Variable | Description | Where to Find |
|----------|-------------|---------------|
| `LINE_CHANNEL_SECRET` | Channel secret (32+ characters) | LINE Developers Console → Your Channel → Basic settings → Channel secret |
| `LINE_CHANNEL_ACCESS_TOKEN` | Channel access token (long-lived) | LINE Developers Console → Your Channel → Messaging API → Channel access token (long-lived) |

### Optional but Recommended

| Variable | Description | Where to Find |
|----------|-------------|---------------|
| `LIFF_ID` | LIFF App ID (for web views) | LINE Developers Console → LIFF → Your LIFF App → LIFF ID |
| `APP_URL` | Your public URL (e.g., ngrok) | Your ngrok URL or domain (e.g., `https://xxxxx.ngrok-free.app`) |

## 🔍 How to Check Your Configuration

### Quick Check

```bash
# Check if environment variables are set correctly
node check-line-setup.js

# Diagnose rich menu status
node diagnose-rich-menu.js
```

### Manual Check

```bash
# View your .env file (be careful not to commit secrets!)
cat .env | grep LINE_CHANNEL
```

## 📋 Channel Information Summary

- **Number of Channels**: 1
- **Configuration Method**: Environment variables in `.env` file
- **Token Method**: 
  - Primary: Channel Access Token v2.1 (JWT assertion) - if configured
  - Fallback: Direct `LINE_CHANNEL_ACCESS_TOKEN` from `.env`

## ⚠️ Common Issues

### Issue: "JWT header must contain kid"

This means the token service is trying to use JWT assertion but `LINE_KEY_ID` is missing. 

**Solution**: The app will automatically fallback to using `LINE_CHANNEL_ACCESS_TOKEN` directly. Make sure this is set in your `.env` file.

### Issue: Rich Menu Not Showing

1. Check if rich menu is deployed: `node diagnose-rich-menu.js`
2. If not deployed: `node deploy-rich-menu-updated.js`
3. Wait 1-2 minutes after deployment
4. Close and reopen LINE chat

### Issue: Webhook Not Receiving Messages

1. Check webhook URL in LINE Developers Console matches your `APP_URL`
2. Verify webhook is enabled in LINE Developers Console
3. Check server is running: `curl http://localhost:3000/health`
4. Check webhook health: `curl http://localhost:3000/webhook/health`

## 📞 Getting Help

1. Run `node check-line-setup.js` to verify configuration
2. Run `node diagnose-rich-menu.js` to check rich menu status
3. Check server logs for errors
4. Verify settings in LINE Developers Console match your `.env` file

## 🔗 Important URLs

- **LINE Developers Console**: https://developers.line.biz/console/
- **Your Channel**: https://developers.line.biz/console/channel/{YOUR_CHANNEL_ID}/
- **Webhook Settings**: LINE Developers Console → Your Channel → Messaging API → Webhook URL



