# Node.js 定時任務與 Queue 系統文件

本文件說明如何在 Node.js 中實作定時任務（Cron Jobs）與 Queue 系統，用於遺言定時觸發等功能。

---

## 方案選擇

### 1. 簡單定時任務：node-cron

適合簡單的定時任務，不需要複雜的 Queue 管理。

```javascript
import cron from 'node-cron';

// 每天午夜執行
cron.schedule('0 0 * * *', () => {
  console.log('執行每日任務');
});

// 每小時執行
cron.schedule('0 * * * *', () => {
  console.log('執行每小時任務');
});
```

### 2. 進階 Queue 系統：Bull / BullMQ

適合需要任務管理、重試、優先級、進度追蹤的場景。

**推薦**: BullMQ（Bull 的改進版本，支援 Redis 6+）

---

## node-cron 使用指南

### 安裝

```bash
npm install node-cron
```

### Cron 表達式

```
* * * * * *
│ │ │ │ │ │
│ │ │ │ │ └── 星期幾 (0-7, 0 和 7 都是星期日)
│ │ │ │ └──── 月份 (1-12)
│ │ │ └────── 日期 (1-31)
│ │ └──────── 小時 (0-23)
│ └────────── 分鐘 (0-59)
└──────────── 秒 (0-59) (可選)
```

### 範例

```javascript
import cron from 'node-cron';

// 每分鐘執行
cron.schedule('* * * * *', () => {
  console.log('每分鐘執行');
});

// 每天上午 9 點執行
cron.schedule('0 9 * * *', () => {
  console.log('每天 9 點執行');
});

// 每週一上午 9 點執行
cron.schedule('0 9 * * 1', () => {
  console.log('每週一 9 點執行');
});

// 特定日期和時間（例如：2024-12-25 10:00）
// 需要手動計算或使用更複雜的邏輯
```

### 檢查與觸發遺言

```javascript
import cron from 'node-cron';
import { checkAndSendLegacyRecordings } from './legacyService.js';

// 每分鐘檢查一次需要觸發的遺言
cron.schedule('* * * * *', async () => {
  try {
    await checkAndSendLegacyRecordings();
  } catch (error) {
    console.error('檢查遺言觸發失敗:', error);
  }
});
```

### 優點與缺點

**優點**:
- 簡單易用
- 無需額外服務（Redis）
- 適合簡單場景

**缺點**:
- 無法持久化任務（重啟後消失）
- 無法分散式執行
- 無法管理任務狀態
- 無法重試失敗的任務

---

## BullMQ 使用指南

### 安裝

```bash
npm install bullmq ioredis
```

### 基本使用

#### 1. 建立 Queue

```javascript
import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';

const connection = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD
});

// 建立 Queue
const legacyQueue = new Queue('legacy-triggers', { connection });
```

#### 2. 新增任務

```javascript
// 新增定時觸發任務
async function scheduleLegacyTrigger(recordingId, triggerDate, recipientIds) {
  const delay = triggerDate.getTime() - Date.now();
  
  await legacyQueue.add(
    'send-legacy',
    {
      recordingId,
      recipientIds,
      triggerDate: triggerDate.toISOString()
    },
    {
      delay, // 延遲執行
      attempts: 3, // 重試 3 次
      backoff: {
        type: 'exponential',
        delay: 5000 // 每次重試延遲 5 秒
      }
    }
  );
}
```

#### 3. 建立 Worker 處理任務

```javascript
import { Worker } from 'bullmq';
import { sendLegacyRecording } from './lineService.js';

const worker = new Worker(
  'legacy-triggers',
  async (job) => {
    const { recordingId, recipientIds } = job.data;
    
    try {
      // 發送遺言
      await sendLegacyRecording(recordingId, recipientIds);
      
      // 更新狀態
      await updateTriggerStatus(recordingId, 'sent');
      
      return { success: true };
    } catch (error) {
      console.error('發送遺言失敗:', error);
      throw error; // 重新拋出錯誤以觸發重試
    }
  },
  {
    connection,
    concurrency: 5, // 同時處理 5 個任務
    removeOnComplete: {
      count: 100, // 保留最近 100 個完成的任務
      age: 24 * 3600 // 保留 24 小時
    },
    removeOnFail: {
      count: 1000 // 保留最近 1000 個失敗的任務
    }
  }
);

// 監聽事件
worker.on('completed', (job) => {
  console.log(`任務完成: ${job.id}`);
});

worker.on('failed', (job, err) => {
  console.error(`任務失敗: ${job.id}`, err);
});
```

#### 4. 查詢與管理任務

```javascript
// 查詢等待中的任務
async function getPendingJobs() {
  const jobs = await legacyQueue.getWaiting();
  return jobs;
}

// 查詢已完成的任務
async function getCompletedJobs() {
  const jobs = await legacyQueue.getCompleted();
  return jobs;
}

// 取消任務
async function cancelJob(jobId) {
  const job = await legacyQueue.getJob(jobId);
  if (job) {
    await job.remove();
  }
}

// 重新執行失敗的任務
async function retryJob(jobId) {
  const job = await legacyQueue.getJob(jobId);
  if (job) {
    await job.retry();
  }
}
```

---

## 完整範例：遺言觸發系統

```javascript
// legacyTriggerService.js
import { Queue, Worker, QueueEvents } from 'bullmq';
import Redis from 'ioredis';
import { sendLegacyRecording } from './lineService.js';
import { updateTriggerStatus } from './legacyRepository.js';

const connection = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379
});

const legacyQueue = new Queue('legacy-triggers', { connection });

class LegacyTriggerService {
  constructor() {
    this.queue = legacyQueue;
    this.worker = null;
    this.queueEvents = null;
  }

  // 啟動 Worker
  startWorker() {
    this.worker = new Worker(
      'legacy-triggers',
      this.processTrigger.bind(this),
      {
        connection,
        concurrency: 5,
        removeOnComplete: { count: 100, age: 24 * 3600 },
        removeOnFail: { count: 1000 }
      }
    );

    // 監聽事件
    this.worker.on('completed', (job) => {
      console.log(`遺言觸發成功: ${job.id}`);
    });

    this.worker.on('failed', (job, err) => {
      console.error(`遺言觸發失敗: ${job.id}`, err);
    });

    // 監聽 Queue 事件
    this.queueEvents = new QueueEvents('legacy-triggers', { connection });
    this.queueEvents.on('completed', ({ jobId }) => {
      console.log(`任務完成: ${jobId}`);
    });
  }

  // 處理觸發任務
  async processTrigger(job) {
    const { recordingId, recipientIds, triggerDate } = job.data;

    try {
      // 驗證觸發日期
      const now = new Date();
      const trigger = new Date(triggerDate);
      
      if (trigger > now) {
        // 如果時間還沒到，重新排程
        const delay = trigger.getTime() - now.getTime();
        await this.scheduleTrigger(recordingId, trigger, recipientIds);
        return { status: 'rescheduled' };
      }

      // 發送遺言
      await sendLegacyRecording(recordingId, recipientIds);

      // 更新狀態
      await updateTriggerStatus(recordingId, 'sent');

      return { success: true };
    } catch (error) {
      console.error('處理觸發失敗:', error);
      throw error;
    }
  }

  // 排程觸發
  async scheduleTrigger(recordingId, triggerDate, recipientIds) {
    const delay = triggerDate.getTime() - Date.now();

    if (delay <= 0) {
      // 立即執行
      return await this.queue.add(
        'send-legacy',
        { recordingId, recipientIds, triggerDate: triggerDate.toISOString() },
        { attempts: 3, backoff: { type: 'exponential', delay: 5000 } }
      );
    }

    // 延遲執行
    return await this.queue.add(
      'send-legacy',
      { recordingId, recipientIds, triggerDate: triggerDate.toISOString() },
      {
        delay,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 }
      }
    );
  }

  // 取消觸發
  async cancelTrigger(jobId) {
    const job = await this.queue.getJob(jobId);
    if (job) {
      await job.remove();
      await updateTriggerStatus(job.data.recordingId, 'cancelled');
    }
  }

  // 查詢任務狀態
  async getJobStatus(jobId) {
    const job = await this.queue.getJob(jobId);
    if (!job) return null;

    const state = await job.getState();
    return {
      id: job.id,
      state,
      data: job.data,
      progress: job.progress,
      failedReason: job.failedReason
    };
  }
}

export default new LegacyTriggerService();
```

### 使用範例

```javascript
// 啟動服務
legacyTriggerService.startWorker();

// 設定觸發
await legacyTriggerService.scheduleTrigger(
  'recording-123',
  new Date('2024-12-25T10:00:00'),
  ['U1234567890', 'U0987654321']
);

// 取消觸發
await legacyTriggerService.cancelTrigger('job-456');

// 查詢狀態
const status = await legacyTriggerService.getJobStatus('job-456');
console.log(status);
```

---

## 最佳實踐

### 1. 錯誤處理與重試

```javascript
// 設定重試策略
{
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 5000
  }
}
```

### 2. 監控與日誌

```javascript
// 記錄所有任務事件
worker.on('completed', (job) => {
  logger.info('任務完成', { jobId: job.id, data: job.data });
});

worker.on('failed', (job, err) => {
  logger.error('任務失敗', { jobId: job.id, error: err.message });
});
```

### 3. 資源清理

```javascript
// 清理舊任務
await queue.clean(24 * 3600 * 1000, 100, 'completed'); // 清理 24 小時前的完成任務
await queue.clean(7 * 24 * 3600 * 1000, 1000, 'failed'); // 清理 7 天前的失敗任務
```

---

## 方案比較

| 特性 | node-cron | BullMQ |
|------|-----------|--------|
| 簡單性 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ |
| 持久化 | ❌ | ✅ |
| 分散式 | ❌ | ✅ |
| 任務管理 | ❌ | ✅ |
| 重試機制 | ❌ | ✅ |
| 需要 Redis | ❌ | ✅ |

**建議**:
- **簡單場景**（單機、少量任務）: 使用 `node-cron`
- **生產環境**（需要可靠性、可擴展性）: 使用 `BullMQ`

---

## 參考資源

- [node-cron Documentation](https://github.com/node-cron/node-cron)
- [BullMQ Documentation](https://docs.bullmq.io/)
- [Cron Expression Generator](https://crontab.guru/)

