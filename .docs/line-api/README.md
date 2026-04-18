# LINE Messaging API & LIFF Documentation

本目錄包含 LINE Messaging API 與 LIFF (LINE Front-end Framework) 的技術文件。

## 來源

- **官方網站**: https://developers.line.biz/
- **Messaging API**: https://developers.line.biz/en/docs/messaging-api/
- **LIFF**: https://developers.line.biz/en/docs/liff/

## 目錄結構

```
line-api/
├── README.md (本檔案)
├── messaging-api/ (Messaging API 文件)
│   ├── messaging-api-overview.html
│   ├── messaging-api-getting-started.html
│   ├── messaging-api-webhook.html
│   ├── messaging-api-message-types.html
│   ├── messaging-api-flex-message.html
│   ├── messaging-api-sending-messages.html
│   └── messaging-api-basics.html
└── liff/ (LIFF 文件)
    ├── liff-overview.html
    ├── liff-getting-started.html
    ├── liff-api-reference.html
    └── liff-initialize.html
```

## Messaging API

### 核心功能

1. **Webhook 設定** (`messaging-api-webhook.html`)
   - 接收使用者訊息
   - 事件處理
   - 驗證機制

2. **訊息類型** (`messaging-api-message-types.html`)
   - 文字訊息
   - 圖片、影片、音訊
   - 位置資訊
   - 貼圖

3. **Flex Messages** (`messaging-api-flex-message.html`)
   - 豐富的訊息格式
   - 用於顯示臨床資料
   - 可包含按鈕與快速回覆

4. **發送訊息** (`messaging-api-sending-messages.html`)
   - Push 訊息
   - Reply 訊息
   - Multicast 訊息

### 本專案應用

- **Flex Messages**: 用於顯示病患資訊、檢驗結果等臨床資料
- **Webhook**: 接收家屬的訊息與請求
- **快速回覆**: 提供常用選項（如「查看病況」、「聯絡社工」）

## LIFF (LINE Front-end Framework)

### 用途

LIFF 用於在 LINE 內開啟網頁，本專案中主要用於：

1. **SMART on FHIR 授權流程**
   - 在 LINE 內開啟授權頁面
   - 處理 OAuth 2.0 + PKCE 流程
   - 取得 access token

2. **資料輸入表單**
   - 家屬填寫資訊
   - 情緒評估問卷

### 核心 API

- **liff.init()**: 初始化 LIFF 應用
- **liff.login()**: 登入流程
- **liff.openWindow()**: 開啟外部網頁
- **liff.closeWindow()**: 關閉視窗

## SDK

### 官方 SDK

- **Python**: `line-bot-sdk`
- **Node.js**: `@line/bot-sdk`

### 安裝

```bash
# Python
pip install line-bot-sdk

# Node.js
npm install @line/bot-sdk
```

## 安全考量

1. **Channel Secret**: 使用環境變數儲存，絕不硬編碼
2. **Channel Access Token**: 定期更新
3. **Webhook 驗證**: 驗證請求來源
4. **HTTPS**: 所有通訊使用 HTTPS

## 本專案實作要點

### 1. LIFF Bridge for SMART Launch

```javascript
// 在 LIFF 頁面中啟動 SMART 授權
liff.init({ liffId: 'YOUR_LIFF_ID' })
  .then(() => {
    // 啟動 SMART on FHIR Standalone Launch
    const authUrl = buildSMARTLaunchUrl();
    liff.openWindow({ url: authUrl });
  });
```

### 2. Flex Message for Clinical Data

使用 Flex Messages 顯示：
- 病患基本資訊
- 生命徵象
- 檢驗結果
- 用藥資訊

每個醫療資料視圖都應包含「協助」或「聯絡社工」按鈕。

### 3. Webhook 處理

```javascript
import express from 'express';
import { lineMiddleware } from '../middleware/lineAuth.js';
import { handleWebhook } from '../services/lineService.js';

const router = express.Router();

router.post('/', lineMiddleware, async (req, res) => {
  try {
    const events = req.body.events || [];
    
    // Process events (text messages, postbacks, etc.)
    for (const event of events) {
      if (event.type === 'message' && event.message.type === 'text') {
        // 處理使用者訊息
        // 呼叫 FHIR API 取得資料
        // 回傳 Flex Message
        await handleWebhook(event);
      }
    }
    
    res.status(200).send('OK');
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).send('Internal Server Error');
  }
});
```

## 參考資源

- [LINE Developers 官方文件](https://developers.line.biz/)
- [Flex Message Simulator](https://developers.line.biz/flex-simulator/)
- [LIFF API Reference](https://developers.line.biz/en/reference/liff/)

## 注意事項

- 部分文件可能因網站限制無法自動下載，請參考線上文件
- Flex Message 規格已另存於 `.docs/line-flex-messages-spec.md`

