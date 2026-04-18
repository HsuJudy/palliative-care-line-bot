# Rich Menu Postback Actions - Expected Behavior

## Overview
When users click buttons on the rich menu, postback events are sent to the webhook. Each action should trigger a specific response.

## Postback Actions

### 1. **法律查詢** (`action=legal_query`)
**Expected Behavior:**
- Calls `createLegalQueryPrompt()` function
- Sends a message prompting the user to ask legal questions
- User can then type legal queries which will be processed by the RAG system

**Code Location:** `src/services/lineService.js:1540-1561`

---

### 2. **遺願清單** (`action=wish_list`)
**Expected Behavior:**
- Sends a text message: "🕊️ 遺願清單功能"
- Shows quick reply buttons for:
  - 🎙️ 錄製遺言 (opens LIFF app)
  - 📝 回憶錄
  - ⚰️ 告別式
  - 💻 數位遺產

**Code Location:** `src/services/lineService.js:1563-1624`

---

### 3. **週報功能** (`action=weekly_report`)
**Expected Behavior:**
- **If user is logged in:**
  - Shows loading animation
  - Fetches patient data from FHIR server
  - Generates weekly clinical report
  - Sends Flex Message with report data
- **If user is NOT logged in:**
  - Prompts user to login first
  - Shows quick reply button to open LIFF login page

**Code Location:** `src/services/lineService.js:1626-1712`

---

### 4. **設定/幫助** (`action=settings_help`)
**Expected Behavior:**
- Sends a text message: "🕊️ 設定與幫助"
- Shows quick reply buttons for:
  - 📖 功能說明
  - 🌍 文化背景
  - 📞 聯絡社工 (phone link)
  - 🔐 登入

**Code Location:** `src/services/lineService.js:1714-1774`

---

## URI Actions (Working)

### 5. **數位遺言** (URI action)
- Opens LIFF app: `https://liff.line.me/{LIFF_ID_LEGACY_RECORDING}`
- ✅ **This one is working** (as you reported)

### 6. **聯絡護理站** (URI action)
- Opens LINE contact: `line://ti/p/@228jnbec`

---

## Troubleshooting

### If postback actions aren't working:

1. **Check webhook logs:**
   ```bash
   tail -100 server.log | grep -i postback
   ```

2. **Verify postback events are received:**
   - Postback events should appear in logs with `event.type === 'postback'`
   - Check for `event.postback.data` matching the action strings

3. **Common issues:**
   - Missing `replyToken` (should be in event object)
   - Errors in handler functions (check error logs)
   - Rich menu not properly deployed (needs redeployment after code changes)
   - Missing `displayText` (now fixed, but needs redeployment)

4. **To redeploy rich menu with fixes:**
   ```bash
   node deploy-rich-menu-updated.js
   ```

---

## Next Steps

1. ✅ Added `displayText` to all postback actions (for user feedback)
2. ⏳ **Need to redeploy rich menu** for changes to take effect
3. ⏳ Test each button after redeployment
4. ⏳ Check server logs when clicking buttons to see if postback events arrive

