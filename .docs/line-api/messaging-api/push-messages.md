# LINE Messaging API - Push Messages 文件

本文件說明如何使用 LINE Messaging API 發送 Push Messages（主動推送訊息給用戶）。

## 概述

Push Messages 允許 LINE Bot 主動發送訊息給已加入好友的用戶，無需等待用戶先發送訊息。這對於週報自動推送功能非常重要。

## 基本概念

### Push Message vs Reply Message

- **Reply Message**: 回應用戶的訊息（需在 Webhook 事件處理中，1 秒內回覆）
- **Push Message**: 主動推送訊息給用戶（可在任何時間發送，但需用戶已加入 Bot 為好友）

### 限制

- 免費方案：每月可發送 500 則 Push Messages
- 付費方案：依方案不同，有更高的發送額度
- 需用戶已加入 Bot 為好友
- 需取得用戶的 LINE User ID

## API 端點

### 發送 Push Message

```
POST https://api.line.me/v2/bot/message/push
```

### Headers

```
Authorization: Bearer {channel_access_token}
Content-Type: application/json
```

### Request Body

```json
{
  "to": "U1234567890abcdef1234567890abcdef",
  "messages": [
    {
      "type": "text",
      "text": "這是推播訊息"
    }
  ]
}
```

### 發送 Flex Message

```json
{
  "to": "U1234567890abcdef1234567890abcdef",
  "messages": [
    {
      "type": "flex",
      "altText": "週報",
      "contents": {
        "type": "bubble",
        "body": {
          "type": "box",
          "layout": "vertical",
          "contents": [
            {
              "type": "text",
              "text": "本週週報",
              "weight": "bold",
              "size": "xl"
            }
          ]
        }
      }
    }
  ]
}
```

## 實作範例

### Node.js 範例

```javascript
const line = require('@line/bot-sdk');

const client = new line.Client({
  channelAccessToken: process.env.CHANNEL_ACCESS_TOKEN
});

// 發送 Push Message
async function sendPushMessage(userId, message) {
  try {
    await client.pushMessage(userId, message);
    console.log('Push message sent successfully');
  } catch (error) {
    console.error('Error sending push message:', error);
    throw error;
  }
}

// 發送週報給家屬
async function sendWeeklyReportToFamily(familyMemberIds, reportFlexMessage) {
  const promises = familyMemberIds.map(userId => 
    sendPushMessage(userId, reportFlexMessage)
  );
  
  try {
    await Promise.all(promises);
    console.log(`Weekly report sent to ${familyMemberIds.length} family members`);
  } catch (error) {
    console.error('Error sending weekly reports:', error);
    throw error;
  }
}
```

### 批次發送

LINE Messaging API 支援批次發送（Multicast），可一次發送給多個用戶：

```javascript
// 批次發送給多個用戶
async function sendMulticastMessage(userIds, message) {
  try {
    await client.multicast(userIds, message);
    console.log(`Multicast message sent to ${userIds.length} users`);
  } catch (error) {
    console.error('Error sending multicast message:', error);
    throw error;
  }
}
```

## 錯誤處理

### 常見錯誤

1. **400 Bad Request**: 請求格式錯誤
2. **401 Unauthorized**: Channel Access Token 無效
3. **403 Forbidden**: 用戶未加入 Bot 為好友
4. **429 Too Many Requests**: 超過發送速率限制
5. **500 Internal Server Error**: LINE 伺服器錯誤

### 重試機制

建議實作重試機制，處理暫時性錯誤：

```javascript
async function sendPushMessageWithRetry(userId, message, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await client.pushMessage(userId, message);
      return;
    } catch (error) {
      if (error.statusCode === 429) {
        // 速率限制，等待後重試
        const retryAfter = error.response?.headers['retry-after'] || 60;
        await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
        continue;
      }
      if (i === maxRetries - 1) {
        throw error;
      }
      // 其他錯誤，等待後重試
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}
```

## 排程發送

### 使用 node-cron

```javascript
const cron = require('node-cron');

// 每週日晚上 8:00 發送週報
cron.schedule('0 20 * * 0', async () => {
  console.log('Starting weekly report generation...');
  // 生成週報並發送給所有家屬
  await generateAndSendWeeklyReports();
});
```

### 使用 Bull/BullMQ

```javascript
const Queue = require('bull');
const weeklyReportQueue = new Queue('weekly-reports', {
  redis: { host: 'localhost', port: 6379 }
});

// 每週日晚上 8:00 加入任務
cron.schedule('0 20 * * 0', () => {
  weeklyReportQueue.add('generate-and-send', {}, {
    repeat: { cron: '0 20 * * 0' }
  });
});

// 處理任務
weeklyReportQueue.process('generate-and-send', async (job) => {
  await generateAndSendWeeklyReports();
});
```

## 最佳實踐

1. **批次處理**: 使用 Multicast 發送給多個用戶，減少 API 呼叫次數
2. **錯誤處理**: 實作完整的錯誤處理與重試機制
3. **速率限制**: 遵守 LINE API 的速率限制（每秒最多 200 則訊息）
4. **用戶體驗**: 避免過度推送，確保訊息內容有價值
5. **監控**: 記錄發送成功/失敗次數，監控 API 使用量

## 參考資源

- [LINE Messaging API 官方文件](https://developers.line.biz/en/docs/messaging-api/)
- [LINE Messaging API Reference](https://developers.line.biz/en/reference/messaging-api/)
- [LINE Bot SDK for Node.js](https://github.com/line/line-bot-sdk-nodejs)

## 相關文件

- `.docs/line-api/messaging-api/send_messages.md` - 發送訊息基本說明
- `.docs/line-api/messaging-api/webhooks/` - Webhook 處理
- `.docs/line-flex-messages-spec.md` - Flex Message 規格

