# 語音辨識功能 LINE API 合規性檢查

## ✅ 符合規範的部分

### 1. LIFF 初始化
- ✅ 正確使用 `liff.init({ liffId })`
- ✅ 檢查 `liff.isLoggedIn()` 並呼叫 `liff.login()` 如需要
- ✅ 使用 `liff.getProfile()` 取得使用者資訊
- ✅ 檢查 `liff.isInClient()` 判斷是否在 LINE 內

### 2. Flex Message 結構
- ✅ 正確的 Flex Message 格式（type: 'flex', altText, contents）
- ✅ 使用 Bubble 佈局
- ✅ 按鈕使用 `type: 'uri'` 開啟 LIFF URL
- ✅ 符合溫暖色調設計（#8B7D6B）

### 3. Postback 處理
- ✅ 正確處理 `action=speech_input` postback 事件
- ✅ 使用 `replyToken` 回覆訊息
- ✅ 正確的 LIFF URL 格式

### 4. 錯誤處理
- ✅ 使用 try-catch 處理錯誤
- ✅ 提供友善的錯誤訊息（繁體中文）

## ⚠️ 需要修正的部分

### 1. **重要：`liff.sendMessages()` 需要 Scope 設定**

**問題：**
`liff.sendMessages()` 需要 `chat_message.write` scope，但程式碼中沒有檢查或提示。

**文件依據：**
- `.docs/line-api/liff/LIFF v2 API reference`: "`chat_message.write`: Scope required to use `liff.sendMessages()`"
- `.docs/line-api/liff/server-api.md`: 預設 scope 為 `["profile", "chat_message.write"]`

**修正建議：**

```javascript
// liff/js/speech-recording.js
async function confirmTranscription() {
  try {
    if (!appState.transcriptionResult) {
      showError('沒有辨識結果可以發送');
      return;
    }
    
    const transcription = appState.transcriptionResult.transcription || appState.transcriptionResult.raw;
    
    // Send to LINE Bot via LIFF
    if (window.liff && window.liff.isInClient()) {
      try {
        // 檢查是否有 sendMessages 權限
        const context = window.liff.getContext();
        const hasPermission = context?.scope?.includes('chat_message.write');
        
        if (!hasPermission) {
          showError('需要授權才能發送訊息。請在 LINE Developers Console 中為此 LIFF App 啟用 chat_message.write scope。');
          return;
        }
        
        // 檢查 API 是否可用
        if (!window.liff.isApiAvailable('sendMessages')) {
          showError('目前無法發送訊息，請稍後再試。');
          return;
        }
        
        // Send message back to LINE
        await window.liff.sendMessages([{
          type: 'text',
          text: transcription,
        }]);
        
        // Close LIFF window after a short delay
        setTimeout(() => {
          if (window.liff.isInClient()) {
            window.liff.closeWindow();
          }
        }, 1000);
        
        showScreen('successScreen');
      } catch (error) {
        console.error('Send message error:', error);
        
        // 處理特定錯誤
        if (error.code === 'FORBIDDEN' || error.message?.includes('permission')) {
          showError('發送訊息需要授權。請確認 LIFF App 已啟用 chat_message.write scope。');
        } else {
          showError('發送失敗：' + (error.message || '未知錯誤'));
        }
        
        // 即使發送失敗，也顯示成功畫面（用戶可以複製文字）
        showScreen('successScreen');
      }
    } else {
      // Fallback: show success message
      showScreen('successScreen');
    }
    
  } catch (error) {
    console.error('Send transcription error:', error);
    showError('發送失敗：' + (error.message || '未知錯誤'));
  }
}
```

### 2. **LIFF App 重新載入問題**

**問題：**
如果 LIFF App 從「最近使用的服務」重新載入，`liff.sendMessages()` 會失敗。

**文件依據：**
`.docs/line-api/liff/overview.md`: "If you use the `liff.sendMessages()` method in a LIFF app that has been reloaded from the recently used services section, an error will occur."

**修正建議：**

```javascript
// 在初始化時檢查是否為重新載入
async function initializeApp() {
  try {
    showLoading();
    
    // Initialize LIFF
    if (window.liff) {
      const urlParams = new URLSearchParams(window.location.search);
      appState.liffId = urlParams.get('liffId') || window.LIFF_ID;
      
      if (appState.liffId) {
        await window.liff.init({ liffId: appState.liffId });
        
        // 檢查是否為重新載入（從最近使用的服務）
        // 如果是，提示用戶需要重新開啟
        const context = window.liff.getContext();
        if (context?.type === 'utou' && !context?.accessTokenHash) {
          // 可能是重新載入的情況
          console.warn('LIFF app may have been reloaded from recently used services');
        }
        
        // ... 其餘初始化邏輯
      }
    }
  } catch (error) {
    // ...
  }
}
```

### 3. **`liff.closeWindow()` 在外部瀏覽器的限制**

**問題：**
程式碼已正確處理，但可以加強錯誤處理。

**文件依據：**
`.docs/line-api/liff/developing-liff-apps.md`: "`liff.closeWindow()` isn't guaranteed to work in an external browser."

**目前實作：** ✅ 已正確檢查 `isInClient()`

### 4. **LIFF URL 格式**

**問題：**
目前使用 `?path=/liff/speech`，但這不是標準的 LIFF URL 格式。

**文件依據：**
標準 LIFF URL 格式為：`https://liff.line.me/{liffId}`

**修正建議：**

```javascript
// src/services/lineService.js
if (data === 'action=speech_input') {
  const speechLiffId = process.env.LIFF_ID_SPEECH || process.env.LIFF_ID;
  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  
  // 標準 LIFF URL 格式（不帶 path 參數）
  const liffUrl = speechLiffId 
    ? `https://liff.line.me/${speechLiffId}`
    : `${appUrl}/liff/speech`; // Fallback for development
  
  const speechMessage = createSpeechInputMessage(liffUrl);
  await client.replyMessage(replyToken, speechMessage);
  return;
}
```

然後在 `server.js` 中，根據 LIFF ID 路由到正確的頁面：

```javascript
// server.js
app.get('/liff/speech', (req, res) => {
  // 這個路由會被 LIFF App 的 Endpoint URL 指向
  // Endpoint URL 應設為: https://your-domain.com/liff/speech
  // ...
});
```

## 📋 設定檢查清單

在 LINE Developers Console 中確認：

- [ ] LIFF App 已建立並設定 Endpoint URL 為 `https://your-domain.com/liff/speech`
- [ ] **重要：** 在 LIFF App 的 Scope 設定中，已勾選 `chat_message.write`
- [ ] 已勾選 `profile` scope（用於 `liff.getProfile()`）
- [ ] 已勾選 `openid` scope（如需要 ID Token）

## 🔍 測試建議

1. **測試 sendMessages 權限：**
   - 在沒有 `chat_message.write` scope 的情況下測試
   - 確認錯誤訊息正確顯示

2. **測試外部瀏覽器：**
   - 在外部瀏覽器開啟 LIFF URL
   - 確認 `closeWindow()` 不會造成錯誤

3. **測試重新載入：**
   - 從「最近使用的服務」重新載入 LIFF App
   - 確認 `sendMessages()` 的錯誤處理正確

## 參考文件

- [LIFF API Reference - sendMessages](https://developers.line.biz/en/reference/liff/#send-messages)
- [LIFF API Reference - closeWindow](https://developers.line.biz/en/reference/liff/#close-window)
- [Adding the LIFF app to your channel](https://developers.line.biz/en/docs/liff/registering-liff-apps/)



