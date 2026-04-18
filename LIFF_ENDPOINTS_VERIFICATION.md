# ✅ LIFF Endpoints Verification

**Date:** $(date)
**Base URL:** `https://4d824d4ee3b6.ngrok-free.app`

---

## ✅ Verified Active LIFF Endpoints

### 1. 登入頁 (FHIR Auth / Login Page)
- **URL:** `https://4d824d4ee3b6.ngrok-free.app/liff/fhir-auth.html`
- **Status:** ✅ Accessible (HTTP 200)
- **File:** `liff/fhir-auth.html`
- **Purpose:** FHIR authentication and login page
- **LIFF ID:** Check LINE Developers Console for associated LIFF ID

### 2. 遺言錄製 (Legacy Recording)
- **URL:** `https://4d824d4ee3b6.ngrok-free.app/liff/legacy-recording.html`
- **Status:** ✅ Accessible (HTTP 200)
- **File:** `liff/legacy-recording.html`
- **Purpose:** Digital legacy recording (遺言錄製)
- **LIFF ID:** `2008759653-PrNcLbQG` (from .env: `LIFF_ID_LEGACY_RECORDING`)

---

## 📋 LINE Developers Console Configuration

### For 登入頁 (fhir-auth.html)
1. Go to: https://developers.line.biz/console/
2. Select your channel
3. Go to "LIFF" tab
4. Find or create LIFF app for login
5. Set **Endpoint URL** to:
   ```
   https://4d824d4ee3b6.ngrok-free.app/liff/fhir-auth.html
   ```
6. Set **Scope** to include: `profile`, `openid`
7. Save settings

### For 遺言錄製 (legacy-recording.html)
1. Go to: https://developers.line.biz/console/
2. Select your channel
3. Go to "LIFF" tab
4. Find LIFF app with ID: `2008759653-PrNcLbQG`
5. Verify **Endpoint URL** is:
   ```
   https://4d824d4ee3b6.ngrok-free.app/liff/legacy-recording.html
   ```
6. If different, update to match above URL
7. Save settings

---

## 🔍 Verification Commands

### Test FHIR Auth Endpoint:
```bash
curl -I https://4d824d4ee3b6.ngrok-free.app/liff/fhir-auth.html
```

### Test Legacy Recording Endpoint:
```bash
curl -I https://4d824d4ee3b6.ngrok-free.app/liff/legacy-recording.html
```

### Expected Response:
Both should return `HTTP/1.1 200 OK`

---

## ⚠️ Important Notes

1. **URL Changes:** If ngrok restarts, these URLs will change
   - Update `.env` file with new `APP_URL`
   - Update LINE Developers Console LIFF endpoint URLs
   - Restart Node.js server

2. **Static File Serving:** These HTML files are served as static files
   - Route: `/liff/*` serves files from `liff/` directory
   - Files are accessible directly via URL path

3. **LIFF ID Mapping:**
   - Each LIFF app in LINE Console has a unique LIFF ID
   - LIFF ID is used to access via: `https://liff.line.me/{LIFF_ID}`
   - Endpoint URL must match the server route

---

## 📝 Summary

✅ **Both LIFF endpoints are verified and accessible:**
- 登入頁: `https://4d824d4ee3b6.ngrok-free.app/liff/fhir-auth.html`
- 遺言錄製: `https://4d824d4ee3b6.ngrok-free.app/liff/legacy-recording.html`

**Next Steps:**
1. Verify these URLs are set correctly in LINE Developers Console
2. Test accessing via LINE app using LIFF URLs
3. Monitor for any errors when users access these pages

