# Postback Token Error Fix

## 問題診斷

### ✅ 成功的部分
1. ✅ Ngrok 運行正常
2. ✅ Postback 事件成功接收：`action=legal_query` 和 `action=wish_list`
3. ✅ 事件正確路由到 `handlePostback`
4. ✅ 簽名驗證通過

### ❌ 問題：Channel Access Token 獲取失敗

**錯誤訊息：**
```
Failed to issue channel access token: Cannot find channel key that satisfies the conditions
```

**錯誤位置：**
- `src/services/tokenService.js:93` - `issueChannelAccessToken()`
- LINE API 拒絕了 JWT assertion

## 根本原因

系統嘗試使用 JWT assertion 方式（v2.1 API）獲取 channel access token，但：
- JWT assertion 驗證失敗
- LINE API 返回 "Cannot find channel key that satisfies the conditions"

**可能的原因：**
1. `LINE_KEY_ID` 與 LINE Developers Console 中註冊的 key ID 不匹配
2. 私鑰文件與公鑰不匹配
3. Channel ID 配置錯誤
4. Private key 格式問題

## 已實施的修復

### 1. 改進 Fallback 機制 (`src/services/lineService.js`)

**之前的問題：**
- Fallback 只在 `clientInstance` 不存在時才使用環境變數 token
- 如果已經有無效的 client 實例，不會切換到 fallback

**修復後：**
- 當 JWT token 服務失敗時，總是創建新的 client 實例使用 `LINE_CHANNEL_ACCESS_TOKEN`
- 添加了警告日誌以便追蹤
- 如果 fallback token 也不存在，拋出明確錯誤

## 解決方案選項

### 選項 1：使用環境變數 Token（快速修復）

如果 `LINE_CHANNEL_ACCESS_TOKEN` 環境變數中有有效的 token：
1. ✅ 系統現在會自動 fallback 到這個 token
2. ⏳ 重啟伺服器以應用更改

**檢查 token 是否有效：**
```bash
# 測試 token
curl -X GET https://api.line.me/v2/bot/info \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 選項 2：修復 JWT Assertion（長期解決方案）

如果需要使用 JWT assertion 方式（推薦用於生產環境）：

1. **檢查 LINE_KEY_ID**
   ```bash
   grep LINE_KEY_ID .env
   ```
   確保與 LINE Developers Console 中的 Key ID 一致

2. **驗證私鑰文件**
   ```bash
   ls -la keys/private-key.pem
   cat keys/private-key.pem | head -1
   # 應該顯示: -----BEGIN PRIVATE KEY----- 或 -----BEGIN RSA PRIVATE KEY-----
   ```

3. **確認公鑰已正確上傳到 LINE Developers Console**
   - 前往 LINE Developers Console
   - Channel settings → Messaging API
   - 檢查 "Channel access token" 設定
   - 確認公鑰已上傳且 Key ID 匹配

4. **測試 JWT 生成**
   ```bash
   node -e "
   require('dotenv').config();
   const { generateJWTAssertion } = require('./src/services/tokenService.js');
   try {
     const assertion = generateJWTAssertion();
     console.log('✅ JWT assertion generated successfully');
     console.log('Length:', assertion.length);
   } catch (e) {
     console.error('❌ Error:', e.message);
   }
   "
   ```

## 測試步驟

1. **重啟伺服器**
   ```bash
   # 停止當前伺服器
   # 重新啟動
   node server.js
   ```

2. **查看啟動日誌**
   - 應該看到 `[LINE_AUTH] Middleware initialized successfully`
   - 如果看到 `[GET_CLIENT] Using fallback token`，表示正在使用環境變數 token

3. **測試 Postback 按鈕**
   - 點擊「法律諮詢」按鈕
   - 檢查伺服器日誌是否顯示成功

4. **檢查錯誤日誌**
   ```bash
   tail -f server.log | grep -E "ERROR|GET_CLIENT|token"
   ```

## 預期行為

**如果 fallback token 有效：**
- ✅ Postback 事件處理成功
- ✅ 用戶收到預期的回應訊息
- ✅ 日誌顯示：`[GET_CLIENT] Using fallback token from LINE_CHANNEL_ACCESS_TOKEN`

**如果 fallback token 也無效：**
- ❌ LINE API 返回 401 錯誤
- 需要更新 `LINE_CHANNEL_ACCESS_TOKEN` 環境變數
- 或修復 JWT assertion 配置

## 下一步

1. ⏳ 重啟伺服器
2. ⏳ 測試 postback 按鈕
3. ⏳ 檢查日誌確認使用哪個 token 方式
4. ⏳ 如果仍然失敗，檢查並更新 `LINE_CHANNEL_ACCESS_TOKEN`

