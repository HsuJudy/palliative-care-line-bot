# 🚀 Rapid LINE Bot Development Workflow

本指南說明如何快速迭代開發 LINE Bot，**無需在實際 LINE App 和程式碼之間切換**。

---

## 📋 目錄

1. [核心策略](#核心策略)
2. [方法 1: Webhook 模擬測試](#方法-1-webhook-模擬測試)
3. [方法 2: LINE API 直接測試](#方法-2-line-api-直接測試)
4. [方法 3: 自動化測試腳本](#方法-3-自動化測試腳本)
5. [方法 4: 開發工具整合](#方法-4-開發工具整合)
6. [最佳實踐](#最佳實踐)

---

## 🎯 核心策略

### 為什麼要避免在 App 和程式碼之間切換？

- ⏱️ **節省時間**: 每次切換需要 10-30 秒
- 🔄 **保持專注**: 減少上下文切換，提高開發效率
- 🐛 **快速除錯**: 立即看到程式碼變更的結果
- 🧪 **自動化測試**: 可以寫入 CI/CD 流程

### 推薦工作流程

```
程式碼變更 → 自動重載 → 測試腳本執行 → 查看結果 → 繼續開發
     ↑                                                      ↓
     └─────────────────── 快速迭代循環 ───────────────────┘
```

---

## 方法 1: Webhook 模擬測試

### 1.1 使用 curl 直接測試 Webhook

最快速的方法，直接在終端機測試：

```bash
# 測試文字訊息
curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -H "X-Line-Signature: $(echo -n 'test' | openssl dgst -sha256 -hmac "$CHANNEL_SECRET" -binary | base64)" \
  -d '{
    "events": [{
      "type": "message",
      "replyToken": "test_reply_token",
      "source": {
        "type": "user",
        "userId": "test_user_123"
      },
      "timestamp": 1234567890,
      "message": {
        "type": "text",
        "id": "test_msg_123",
        "text": "你好"
      }
    }]
  }'
```

### 1.2 建立測試腳本

建立 `line_testing/scripts/test-webhook.js`:

```javascript
/**
 * 快速測試 LINE Webhook 的腳本
 * 用法: node line_testing/scripts/test-webhook.js "你的訊息"
 */

import crypto from 'crypto';
import { readFileSync } from 'fs';
import { config } from 'dotenv';

config();

const WEBHOOK_URL = process.env.APP_URL 
  ? `${process.env.APP_URL}/webhook` 
  : 'http://localhost:3000/webhook';
const CHANNEL_SECRET = process.env.CHANNEL_SECRET || '';

function generateSignature(body) {
  if (!CHANNEL_SECRET) {
    console.warn('⚠️  CHANNEL_SECRET not set, signature will be invalid');
    return 'test_signature';
  }
  return crypto
    .createHmac('sha256', CHANNEL_SECRET)
    .update(body)
    .digest('base64');
}

async function testWebhook(message, userId = 'test_user_123') {
  const event = {
    type: 'message',
    replyToken: `test_reply_${Date.now()}`,
    source: {
      type: 'user',
      userId: userId
    },
    timestamp: Date.now(),
    message: {
      type: 'text',
      id: `test_msg_${Date.now()}`,
      text: message
    }
  };

  const body = JSON.stringify({ events: [event] });
  const signature = generateSignature(body);

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Line-Signature': signature
      },
      body: body
    });

    const result = await response.text();
    console.log(`✅ Status: ${response.status}`);
    console.log(`📝 Response: ${result.substring(0, 200)}...`);
    
    return { status: response.status, body: result };
  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  }
}

// 執行測試
const message = process.argv[2] || '測試訊息';
testWebhook(message)
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
```

### 1.3 使用 Postman/Insomnia

建立 Postman Collection，包含常見的測試場景：

- 文字訊息
- 圖片訊息
- 位置訊息
- Follow 事件
- Postback 事件

**優點**: 可視化介面，容易管理多個測試案例

---

## 方法 2: LINE API 直接測試

### 2.1 使用 LINE Messaging API 發送測試訊息

建立 `line_testing/scripts/send-test-message.js`:

```javascript
/**
 * 直接使用 LINE API 發送測試訊息到你的 Bot
 * 這會觸發真實的 Webhook，但不需要手動在 App 中輸入
 */

import { Client } from '@line/bot-sdk';
import { config } from 'dotenv';

config();

const client = new Client({
  channelAccessToken: process.env.CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.CHANNEL_SECRET
});

// 你的測試用戶 ID（從 LINE Developers Console 取得，或使用你自己的 User ID）
const TEST_USER_ID = process.env.TEST_USER_ID || 'YOUR_USER_ID';

async function sendTestMessage(text) {
  try {
    await client.pushMessage(TEST_USER_ID, {
      type: 'text',
      text: text
    });
    console.log(`✅ 已發送測試訊息: "${text}"`);
  } catch (error) {
    console.error('❌ 錯誤:', error.message);
    if (error.statusCode === 400) {
      console.error('💡 提示: 確認 TEST_USER_ID 是否正確');
    }
  }
}

const message = process.argv[2] || '測試訊息';
sendTestMessage(message);
```

**使用方式**:
```bash
# 設定你的 User ID
export TEST_USER_ID=U1234567890abcdef

# 發送測試訊息
node line_testing/scripts/send-test-message.js "你好"
```

### 2.2 使用 LINE Notify（開發用）

如果你有 LINE Notify Token，可以快速發送測試訊息：

```bash
curl -X POST https://notify-api.line.me/api/notify \
  -H "Authorization: Bearer YOUR_NOTIFY_TOKEN" \
  -d "message=測試訊息"
```

---

## 方法 3: 自動化測試腳本

### 3.1 建立完整的測試套件

建立 `line_testing/scripts/rapid-test.js`:

```javascript
/**
 * 快速測試腳本 - 模擬常見的用戶互動場景
 * 用法: node line_testing/scripts/rapid-test.js
 */

import crypto from 'crypto';
import { config } from 'dotenv';

config();

const WEBHOOK_URL = process.env.APP_URL 
  ? `${process.env.APP_URL}/webhook` 
  : 'http://localhost:3000/webhook';
const CHANNEL_SECRET = process.env.CHANNEL_SECRET || '';

const TEST_USER_ID = 'test_user_rapid_dev';

function generateSignature(body) {
  if (!CHANNEL_SECRET) return 'test';
  return crypto.createHmac('sha256', CHANNEL_SECRET)
    .update(body).digest('base64');
}

async function sendWebhookEvent(event) {
  const body = JSON.stringify({ events: [event] });
  const signature = generateSignature(body);
  
  const response = await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Line-Signature': signature
    },
    body
  });
  
  return { status: response.status, ok: response.ok };
}

// 測試場景
const testScenarios = [
  {
    name: '文字訊息 - 問候',
    event: {
      type: 'message',
      replyToken: `test_${Date.now()}`,
      source: { type: 'user', userId: TEST_USER_ID },
      timestamp: Date.now(),
      message: { type: 'text', id: `msg_${Date.now()}`, text: '你好' }
    }
  },
  {
    name: '文字訊息 - 遺願清單',
    event: {
      type: 'message',
      replyToken: `test_${Date.now()}`,
      source: { type: 'user', userId: TEST_USER_ID },
      timestamp: Date.now(),
      message: { type: 'text', id: `msg_${Date.now()}`, text: '我想設定遺願清單' }
    }
  },
  {
    name: 'Follow 事件',
    event: {
      type: 'follow',
      replyToken: `test_${Date.now()}`,
      source: { type: 'user', userId: TEST_USER_ID },
      timestamp: Date.now()
    }
  },
  {
    name: 'Postback 事件',
    event: {
      type: 'postback',
      replyToken: `test_${Date.now()}`,
      source: { type: 'user', userId: TEST_USER_ID },
      timestamp: Date.now(),
      postback: {
        data: 'action=view_legacy&id=123'
      }
    }
  }
];

async function runTests() {
  console.log('🧪 開始快速測試...\n');
  
  for (const scenario of testScenarios) {
    console.log(`📋 測試: ${scenario.name}`);
    try {
      const result = await sendWebhookEvent(scenario.event);
      if (result.ok) {
        console.log(`   ✅ 成功 (${result.status})\n`);
      } else {
        console.log(`   ⚠️  狀態碼: ${result.status}\n`);
      }
      // 等待一下，避免請求過快
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.log(`   ❌ 錯誤: ${error.message}\n`);
    }
  }
  
  console.log('✅ 測試完成！');
}

runTests();
```

### 3.2 使用 Watch Mode

結合 `nodemon` 或 `chokidar` 自動執行測試：

```bash
# 安裝 nodemon
npm install -D nodemon

# 建立 nodemon.json
{
  "watch": ["src"],
  "ext": "js",
  "exec": "node line_testing/scripts/rapid-test.js"
}
```

---

## 方法 4: 開發工具整合

### 4.1 VS Code Tasks

在 `.vscode/tasks.json` 中建立快速測試任務：

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Test Webhook: Hello",
      "type": "shell",
      "command": "node line_testing/scripts/test-webhook.js '你好'",
      "problemMatcher": []
    },
    {
      "label": "Run Rapid Tests",
      "type": "shell",
      "command": "node line_testing/scripts/rapid-test.js",
      "problemMatcher": []
    }
  ]
}
```

**使用**: `Cmd+Shift+P` → "Run Task" → 選擇任務

### 4.2 終端機別名

在 `~/.zshrc` 或 `~/.bashrc` 中加入：

```bash
# LINE Bot 快速測試別名
alias line-test='node line_testing/scripts/test-webhook.js'
alias line-rapid='node line_testing/scripts/rapid-test.js'
alias line-send='node line_testing/scripts/send-test-message.js'
```

**使用**:
```bash
line-test "測試訊息"
line-rapid
line-send "直接發送到 Bot"
```

### 4.3 使用 Makefile

建立 `Makefile`:

```makefile
.PHONY: test-webhook test-rapid test-send

test-webhook:
	@node line_testing/scripts/test-webhook.js $(MSG)

test-rapid:
	@node line_testing/scripts/rapid-test.js

test-send:
	@node line_testing/scripts/send-test-message.js $(MSG)

# 使用: make test-webhook MSG="你好"
```

---

## 最佳實踐

### ✅ 推薦工作流程

1. **開發階段**:
   ```bash
   # 終端機 1: 啟動伺服器（使用 nodemon 自動重載）
   npm run dev
   
   # 終端機 2: 執行快速測試
   line-test "你的測試訊息"
   ```

2. **除錯階段**:
   - 使用 `console.log` 或除錯器
   - 測試腳本會立即顯示結果
   - 不需要切換到 LINE App

3. **整合測試**:
   - 定期在實際 LINE App 中測試（每 10-20 次迭代）
   - 使用自動化測試腳本進行日常開發

### 🎯 測試覆蓋建議

| 測試類型 | 頻率 | 工具 |
|---------|------|------|
| 單元測試 | 每次提交 | Jest |
| Webhook 模擬 | 每次變更 | `test-webhook.js` |
| 快速整合測試 | 每 5-10 次變更 | `rapid-test.js` |
| 實際 App 測試 | 每 20-30 次變更 | LINE App |

### 📊 效能監控

在測試腳本中加入時間測量：

```javascript
const startTime = Date.now();
await sendWebhookEvent(event);
const duration = Date.now() - startTime;
console.log(`⏱️  回應時間: ${duration}ms`);
```

### 🔒 安全注意事項

1. **不要將真實的 `CHANNEL_SECRET` 提交到 Git**
2. **測試環境使用測試用的 User ID**
3. **生產環境前務必在實際 App 中測試**

---

## 🚀 快速開始

1. **建立測試腳本**:
   ```bash
   # 複製上面的腳本到 line_testing/scripts/
   ```

2. **設定環境變數**:
   ```bash
   # .env
   CHANNEL_SECRET=your_secret
   CHANNEL_ACCESS_TOKEN=your_token
   TEST_USER_ID=your_user_id  # 可選
   ```

3. **開始使用**:
   ```bash
   # 測試單一訊息
   node line_testing/scripts/test-webhook.js "你好"
   
   # 執行完整測試套件
   node line_testing/scripts/rapid-test.js
   ```

---

## 📚 相關資源

### 外部資源
- [LINE Messaging API 文件](https://developers.line.biz/en/docs/messaging-api/)
- [Webhook 事件參考](https://developers.line.biz/en/reference/messaging-api/#webhook-event-objects)
- [Flex Message Simulator](https://developers.line.biz/flex-simulator/)

### 專案內部文檔 ⭐ **重要參考**

本專案在 `.docs/line-api/` 目錄中保存了完整的官方 LINE API 文檔，這些文檔與本工作流程完全相容：

- **[LINE API 總覽](../.docs/line-api/README.md)** - 完整的 API 文件索引
- **[Webhook 接收訊息](../.docs/line-api/messaging-api/webhooks/recieve_messages.md)** - 詳細的 Webhook 處理說明
  - 包含所有事件類型（Message、Follow、Unfollow、Join、Leave、Postback 等）
  - Webhook 重送機制說明
  - 取得用戶內容的方法
- **[Webhook 簽名驗證](../.docs/line-api/messaging-api/webhooks/verify_webhook_signature.md)** - 安全驗證實作指南
  - HMAC-SHA256 簽名驗證流程
  - 常見錯誤與解決方案
  - 本工作流程的測試腳本已正確實作此驗證
- **[對話式介面設計模式](../.docs/line-api/conversational-patterns.md)** - 狀態機與對話流程設計
  - 適用於測試複雜的多步驟對話流程
- **[Messaging API 參考](../.docs/line-api/messaging-api/)** - 完整的 API 參考文件

### 測試腳本與官方文檔的對應

本工作流程的測試腳本完全遵循 `.docs/line-api/` 中的規範：

| 功能 | 官方文檔 | 測試腳本實作 |
|------|---------|------------|
| Webhook 簽名驗證 | `verify_webhook_signature.md` | ✅ `test-webhook.js` 使用 HMAC-SHA256 |
| Message 事件 | `recieve_messages.md` | ✅ 支援文字訊息測試 |
| Follow 事件 | `recieve_messages.md` | ✅ `rapid-test.js` 包含 Follow 測試 |
| Postback 事件 | `recieve_messages.md` | ✅ 支援 Postback 測試 |
| 事件結構 | 官方參考文件 | ✅ 完全符合官方格式 |

### 專案測試文檔
- [專案測試文檔](./README.md) - LINE 測試總覽

---

**最後更新**: 2025-01-XX

