# 遺言定時觸發機制

## 概述

遺言定時觸發機制允許病患設定在特定日期自動傳送遺言給指定收件人，實現「永恆的道別」核心價值。系統會在設定的時間自動發送遺言訊息，確保重要時刻準時送達。

## 功能特點

- ✅ **定時發送**：支援設定年/月/日/時/分的精確觸發時間
- ✅ **多收件人**：可同時發送給多個 LINE User ID
- ✅ **自動處理**：每分鐘自動檢查並發送待觸發的遺言
- ✅ **狀態追蹤**：完整的觸發狀態管理（pending, sent, cancelled, failed）
- ✅ **取消功能**：可隨時取消待發送的觸發設定
- ✅ **立即發送**：支援立即發送功能（測試用）
- ✅ **錯誤處理**：完善的錯誤處理與重試機制
- ✅ **繁體中文**：所有介面使用繁體中文（台灣）

## 系統架構

### 資料庫結構

使用 SQLite 資料庫（Sprint 1），Sprint 2 將升級為正式資料庫。

**資料表：`legacy_triggers`**

```sql
CREATE TABLE legacy_triggers (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL,
  user_id VARCHAR(255) NOT NULL,
  trigger_date DATETIME NOT NULL,
  recipient_ids TEXT NOT NULL,  -- JSON array: ["U1234", "U5678"]
  status VARCHAR(20) DEFAULT 'pending',  -- 'pending' | 'sent' | 'cancelled' | 'failed'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sent_at TIMESTAMP NULL,
  error_message TEXT NULL
);

-- 索引
CREATE INDEX idx_trigger_date ON legacy_triggers(trigger_date, status);
CREATE INDEX idx_user_id ON legacy_triggers(user_id);
CREATE INDEX idx_recording_id ON legacy_triggers(recording_id);
```

### 核心服務

#### 1. `triggerService.js`
處理所有觸發相關的業務邏輯：
- `createTrigger()` - 建立新觸發
- `getUserTriggers()` - 查詢用戶觸發列表
- `getTriggerById()` - 查詢單一觸發
- `cancelTrigger()` - 取消觸發
- `getPendingTriggers()` - 查詢待發送觸發
- `sendLegacyMessage()` - 發送遺言訊息
- `processPendingTriggers()` - 處理待發送觸發（cron 使用）
- `sendTriggerNow()` - 立即發送（測試用）

#### 2. `cronService.js`
定時任務服務：
- 每分鐘檢查待發送的觸發
- 自動發送遺言訊息
- 錯誤處理與日誌記錄

#### 3. 資料模型 (`legacyTrigger.js`)
- 資料結構定義
- 驗證函數
- 格式化函數

## API 端點

### 建立觸發

**POST** `/api/legacy/trigger`

建立新的遺言觸發設定。

**請求體：**
```json
{
  "userId": "U1234567890",
  "recordingId": "rec_123456",
  "triggerDate": "2024-12-25T10:00:00Z",
  "recipientIds": ["U1234567890", "U0987654321"]
}
```

**回應：**
```json
{
  "triggerId": "trigger_123456",
  "status": "pending",
  "triggerDate": "2024-12-25T10:00:00Z",
  "recipientIds": ["U1234567890", "U0987654321"]
}
```

**錯誤回應：**
- `400` - 無效的日期或收件人
- `404` - 錄製不存在
- `500` - 伺服器錯誤

### 查詢觸發列表

**GET** `/api/legacy/triggers?userId=U1234567890&status=pending`

查詢用戶的觸發設定列表。

**查詢參數：**
- `userId` (必填) - LINE User ID
- `status` (選填) - 狀態篩選：`pending`, `sent`, `cancelled`, `failed`

**回應：**
```json
{
  "triggers": [
    {
      "triggerId": "trigger_123456",
      "recordingId": "rec_123456",
      "triggerDate": "2024-12-25T10:00:00Z",
      "status": "pending",
      "recipientIds": ["U1234567890"],
      "createdAt": "2024-01-01T12:00:00Z",
      "sentAt": null
    }
  ]
}
```

### 查詢單一觸發

**GET** `/api/legacy/trigger/:id?userId=U1234567890`

查詢特定觸發的詳細資訊。

**回應：**
```json
{
  "triggerId": "trigger_123456",
  "recordingId": "rec_123456",
  "triggerDate": "2024-12-25T10:00:00Z",
  "status": "pending",
  "recipientIds": ["U1234567890"],
  "createdAt": "2024-01-01T12:00:00Z",
  "updatedAt": "2024-01-01T12:00:00Z",
  "sentAt": null,
  "errorMessage": null
}
```

**錯誤回應：**
- `404` - 觸發不存在
- `403` - 無權限查看

### 取消觸發

**POST** `/api/legacy/trigger/:id/cancel`

取消待發送的觸發設定。

**請求體：**
```json
{
  "userId": "U1234567890"
}
```

**回應：**
```json
{
  "triggerId": "trigger_123456",
  "status": "cancelled"
}
```

**錯誤回應：**
- `400` - 只能取消待發送的觸發
- `403` - 無權限取消
- `404` - 觸發不存在

### 立即發送（測試用）

**POST** `/api/legacy/trigger/:id/send-now`

立即發送觸發（用於測試）。

**請求體：**
```json
{
  "userId": "U1234567890"
}
```

**回應：**
```json
{
  "triggerId": "trigger_123456",
  "status": "sent",
  "sentAt": "2024-01-01T12:00:00Z"
}
```

## LINE Bot 使用方式

### 設定觸發

1. 在 LINE Bot 中輸入「設定觸發」或「定時發送」
2. 系統會顯示設定說明
3. 依格式輸入以下資訊（用換行分隔）：
   ```
   rec_123456
   2024-12-25 10:00
   U1234567890,U0987654321
   ```

**格式說明：**
- 第一行：錄製 ID（遺言錄製的編號）
- 第二行：發送日期（格式：`YYYY-MM-DD HH:mm`）
- 第三行：收件人 LINE User ID（可多個，用逗號分隔）

### 查看觸發列表

輸入「查看觸發」或「觸發列表」，系統會顯示所有觸發設定。

### 取消觸發

在觸發列表中點擊「取消觸發」按鈕，即可取消該觸發設定。

## 定時任務系統

### Cron 設定

系統使用 `node-cron` 每分鐘檢查一次待發送的觸發：

```javascript
// 每分鐘執行：* * * * *
cron.schedule('* * * * *', async () => {
  const processedCount = await processPendingTriggers();
  // ...
}, {
  scheduled: true,
  timezone: 'Asia/Taipei'
});
```

### 處理流程

1. **檢查待發送觸發**：查詢 `trigger_date <= now()` 且 `status = 'pending'` 的觸發
2. **發送遺言訊息**：使用 LINE Messaging API 發送 Flex Message 給所有收件人
3. **更新狀態**：
   - 成功：`status = 'sent'`, `sent_at = now()`
   - 失敗：`status = 'failed'`, `error_message = error.message`

### 時區設定

所有時間使用 `Asia/Taipei` 時區。

## Flex Message 模板

### 遺言通知訊息（收件人收到）

當觸發時間到達時，收件人會收到以下 Flex Message：

```javascript
{
  type: 'flex',
  altText: '您收到一份遺言訊息',
  contents: {
    type: 'bubble',
    header: {
      // 🕯️ 永恆的道別
    },
    body: {
      // 遺言說明
    },
    footer: {
      // 🎧 聆聽遺言 按鈕
      // 📞 聯繫社工師 按鈕
    }
  }
}
```

### 觸發設定確認

設定完成後，用戶會收到確認訊息：

```javascript
{
  type: 'flex',
  altText: '觸發設定確認',
  contents: {
    // ✅ 觸發設定完成
    // 顯示：發送時間、收件人數量、狀態
  }
}
```

### 觸發狀態列表

查詢觸發列表時顯示：

```javascript
{
  type: 'flex',
  altText: '觸發設定列表',
  contents: {
    type: 'carousel',
    contents: [
      // 每個觸發一個 bubble
      // 顯示：日期、狀態、收件人、取消按鈕（如為 pending）
    ]
  }
}
```

## 資料驗證

### 觸發日期驗證

- 必須是有效的 ISO 8601 格式
- 不能是過去時間
- 支援時分設定（可選）

### 收件人驗證

- 至少需要一個收件人
- 所有收件人 ID 必須是有效的字串
- 收件人 ID 格式：LINE User ID（例如：`U1234567890`）

### 錄製 ID 驗證

- 必須提供有效的錄製 ID
- 錄製必須存在（未來可整合錄製服務驗證）

## 錯誤處理

### 發送失敗處理

當發送失敗時：
1. 更新觸發狀態為 `failed`
2. 記錄錯誤訊息到 `error_message`
3. 記錄錯誤日誌

### 重試機制

目前版本不支援自動重試。Sprint 2 將實作：
- 自動重試（最多 3 次）
- 指數退避策略
- 失敗通知給用戶

## 安全性考量

### 權限驗證

- 所有操作都需要驗證 `userId`
- 只能查看和操作自己的觸發設定
- 取消觸發時驗證所有權

### 資料保護

- 觸發記錄符合 PDPA 規範
- 不永久儲存敏感資料
- 錯誤訊息不暴露敏感資訊

### 時區處理

- 所有時間使用 `Asia/Taipei` 時區
- 資料庫儲存 UTC 時間
- 顯示時轉換為本地時區

## 效能考量

### 資料庫索引

- `idx_trigger_date` - 加速查詢待發送觸發
- `idx_user_id` - 加速查詢用戶觸發
- `idx_recording_id` - 加速查詢錄製相關觸發

### Cron 效能

- 每分鐘執行一次，查詢效率高
- 使用索引加速查詢
- 批次處理多個觸發

## 測試指南

### 單元測試

```javascript
// src/services/triggerService.test.js
describe('Trigger Service', () => {
  it('should create a trigger', async () => {
    const trigger = await createTrigger(userId, {
      recordingId: 'rec_123',
      triggerDate: '2024-12-25T10:00:00Z',
      recipientIds: ['U123']
    });
    expect(trigger.status).toBe('pending');
  });
  
  it('should validate trigger date', () => {
    const result = validateTriggerRequest({
      recordingId: 'rec_123',
      triggerDate: '2023-01-01T10:00:00Z', // 過去時間
      recipientIds: ['U123']
    });
    expect(result.valid).toBe(false);
  });
});
```

### 整合測試

```javascript
// tests/integration/trigger.e2e.test.js
describe('Trigger API', () => {
  it('should create and send trigger', async () => {
    // 1. 建立觸發（設定未來 1 分鐘）
    const trigger = await createTrigger(...);
    
    // 2. 等待 1 分鐘
    await sleep(61000);
    
    // 3. 檢查觸發狀態
    const updated = await getTriggerById(trigger.triggerId);
    expect(updated.status).toBe('sent');
  });
});
```

### 立即發送測試

使用立即發送功能進行快速測試：

```bash
# 建立觸發
curl -X POST http://localhost:3000/api/legacy/trigger \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "U1234567890",
    "recordingId": "rec_123456",
    "triggerDate": "2024-12-25T10:00:00Z",
    "recipientIds": ["U1234567890"]
  }'

# 立即發送（測試用）
curl -X POST http://localhost:3000/api/legacy/trigger/trigger_123456/send-now \
  -H "Content-Type: application/json" \
  -d '{"userId": "U1234567890"}'
```

## 未來改進（Sprint 2+）

### 功能增強

- [ ] 守門人認證整合
- [ ] 觸發前 7 天提醒功能
- [ ] 自動重試機制
- [ ] 失敗通知給用戶
- [ ] 觸發歷史記錄
- [ ] 批次觸發管理

### 技術升級

- [ ] 升級為 BullMQ + Redis（更可靠的隊列系統）
- [ ] 遷移到正式資料庫（PostgreSQL/MySQL）
- [ ] 實作觸發優先級
- [ ] 實作觸發分組
- [ ] 實作觸發模板

### 整合功能

- [ ] 與區塊鏈存證整合（Sprint 6）
- [ ] 與守門人系統整合（Sprint 2）
- [ ] 與錄製服務深度整合
- [ ] 與通知系統整合

## 相關文件

- [定時任務系統文件](../backend/cron-jobs-queue.md)
- [LINE Messaging API](../line-api/messaging-api/messaging_api.md)
- [Flex Message 規格](../line-api/flex_messages/flex_message_layout.md)
- [PDPA 合規指南](../security/encryption-pdpa-compliance.md)

## 維護與監控

### 日誌記錄

系統會記錄以下事件：
- 觸發建立
- 觸發發送成功/失敗
- 觸發取消
- Cron 任務執行

### 監控指標

建議監控以下指標：
- 觸發準確性（應 > 99.9%）
- 發送成功率
- 平均發送延遲
- 失敗觸發數量

### 故障排除

**觸發未發送：**
1. 檢查 Cron 任務是否運行
2. 檢查觸發狀態
3. 檢查錯誤訊息
4. 檢查 LINE Messaging API 狀態

**發送失敗：**
1. 檢查 LINE Channel Access Token
2. 檢查收件人 ID 是否有效
3. 檢查網路連線
4. 查看錯誤日誌

## 授權與合規

- ✅ 符合台灣個人資料保護法 (PDPA)
- ✅ 符合 LINE Messaging API 使用規範
- ✅ 符合醫療資料隱私要求
- ✅ 所有操作都有日誌記錄

