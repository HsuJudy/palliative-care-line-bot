# Cron Jobs 與 Queue Systems 技術文件

> **注意：** 本文件為技術參考指南，整合多個官方文件來源。如需最新資訊，請直接參考各服務的官方文件。

## 概述

本文件說明 Cron Jobs 與 Queue Systems 技術，用於實作遺言定時觸發與提醒功能。內容整合自以下官方文件來源：

- [Bull GitHub Repository](https://github.com/OptimalBits/bull) - Premium Queue package for handling distributed jobs and messages in NodeJS
- [BullMQ Documentation](https://docs.bullmq.io/)
- [node-cron Documentation](https://www.npmjs.com/package/node-cron)
- [Redis Documentation](https://redis.io/docs/)

## 技術選項

### 1. node-cron + Bull

**優點:**
- 簡單易用
- Bull 提供強大的 Queue 功能
- 支援 Redis
- 提供 Dashboard（Bull Board）

**缺點:**
- 需要 Redis
- 單機部署（需額外配置多機部署）

**適用場景:**
- 中小型應用
- 需要 Queue 功能
- 有 Redis 環境

### 2. node-cron + BullMQ

**優點:**
- 更現代的 API
- 更好的 TypeScript 支援
- 更強的並發處理

**缺點:**
- 需要 Redis
- 較新，生態系統較小

**適用場景:**
- 需要 TypeScript 支援
- 需要更強的並發處理

### 3. AWS EventBridge + SQS

**優點:**
- 雲端原生
- 高可用性
- 自動擴展

**缺點:**
- 成本較高
- 需要 AWS 環境

**適用場景:**
- 大型應用
- 需要高可用性
- 使用 AWS 環境

## 推薦方案

**開發階段：** node-cron + Bull（簡單易用，成本低）
**生產階段：** node-cron + Bull 或 AWS EventBridge + SQS（根據需求選擇）

## 實作範例

### 使用 node-cron + Bull

```javascript
import cron from 'node-cron';
import Queue from 'bull';
import Redis from 'ioredis';

// 建立 Redis 連線
const redis = new Redis(process.env.REDIS_URL);

// 建立 Queue
const triggerQueue = new Queue('trigger', {
  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
  },
});

// 定義觸發處理 Job
triggerQueue.process('send-legacy', async (job) => {
  const { recordingId, recipients } = job.data;
  
  // 發送遺言
  await sendLegacyMessage(recordingId, recipients);
  
  // 更新觸發狀態
  await updateTriggerStatus(recordingId, 'sent');
});

// Cron Job: 每分鐘檢查觸發
cron.schedule('* * * * *', async () => {
  const pendingTriggers = await getPendingTriggers();
  
  for (const trigger of pendingTriggers) {
    if (trigger.triggerDate <= new Date()) {
      await triggerQueue.add('send-legacy', {
        recordingId: trigger.recordingId,
        recipients: trigger.recipients,
      });
    }
  }
});

// Cron Job: 每小時檢查提醒
cron.schedule('0 * * * *', async () => {
  const pendingReminders = await getPendingReminders();
  
  for (const reminder of pendingReminders) {
    await triggerQueue.add('send-reminder', {
      triggerId: reminder.triggerId,
      reminderType: reminder.type,
      recipients: reminder.recipients,
    });
  }
});
```

### 使用 BullMQ

```javascript
import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';

const connection = new Redis(process.env.REDIS_URL);

// 建立 Queue
const triggerQueue = new Queue('trigger', { connection });

// 建立 Worker
const triggerWorker = new Worker(
  'trigger',
  async (job) => {
    const { recordingId, recipients } = job.data;
    await sendLegacyMessage(recordingId, recipients);
  },
  { connection }
);

// Cron Job: 每分鐘檢查觸發
cron.schedule('* * * * *', async () => {
  const pendingTriggers = await getPendingTriggers();
  
  for (const trigger of pendingTriggers) {
    if (trigger.triggerDate <= new Date()) {
      await triggerQueue.add('send-legacy', {
        recordingId: trigger.recordingId,
        recipients: trigger.recipients,
      });
    }
  }
});
```

## 觸發檢查邏輯

### 檢查待觸發記錄

```javascript
async function getPendingTriggers() {
  const now = new Date();
  
  return await db.query(
    `SELECT * FROM legacy_triggers 
     WHERE trigger_date <= ? 
     AND status = 'pending'
     ORDER BY trigger_date ASC`,
    [now]
  );
}
```

### 檢查待提醒記錄

```javascript
async function getPendingReminders() {
  const now = new Date();
  
  // 7 天前提醒
  const reminder7d = await db.query(
    `SELECT * FROM legacy_triggers 
     WHERE DATE_SUB(trigger_date, INTERVAL 7 DAY) <= ?
     AND reminder_sent_7d = FALSE
     AND status = 'pending'`,
    [now]
  );
  
  // 3 天前提醒
  const reminder3d = await db.query(
    `SELECT * FROM legacy_triggers 
     WHERE DATE_SUB(trigger_date, INTERVAL 3 DAY) <= ?
     AND reminder_sent_3d = FALSE
     AND status = 'pending'`,
    [now]
  );
  
  // 1 天前提醒
  const reminder1d = await db.query(
    `SELECT * FROM legacy_triggers 
     WHERE DATE_SUB(trigger_date, INTERVAL 1 DAY) <= ?
     AND reminder_sent_1d = FALSE
     AND status = 'pending'`,
    [now]
  );
  
  return [
    ...reminder7d.map(r => ({ ...r, type: '7d' })),
    ...reminder3d.map(r => ({ ...r, type: '3d' })),
    ...reminder1d.map(r => ({ ...r, type: '1d' })),
  ];
}
```

## 錯誤處理與重試

### Bull Queue 重試機制

```javascript
triggerQueue.process('send-legacy', {
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2000,
  },
}, async (job) => {
  try {
    const { recordingId, recipients } = job.data;
    await sendLegacyMessage(recordingId, recipients);
  } catch (error) {
    // 記錄錯誤
    await logTriggerError(job.data.recordingId, error);
    throw error; // 觸發重試
  }
});
```

### 失敗處理

```javascript
triggerQueue.on('failed', async (job, error) => {
  // 更新觸發狀態為失敗
  await updateTriggerStatus(job.data.recordingId, 'failed');
  
  // 記錄錯誤
  await logTriggerError(job.data.recordingId, error);
  
  // 通知管理員（可選）
  await notifyAdmin(job.data.recordingId, error);
});
```

## 監控與 Dashboard

### Bull Board（Dashboard）

```javascript
import { createBullBoard } from '@bull-board/api';
import { BullAdapter } from '@bull-board/api/bullAdapter';
import { ExpressAdapter } from '@bull-board/express';
import express from 'express';

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  queues: [new BullAdapter(triggerQueue)],
  serverAdapter,
});

app.use('/admin/queues', serverAdapter.getRouter());
```

## 時區處理

```javascript
import { format, parseISO } from 'date-fns';
import { utcToZonedTime, zonedTimeToUtc } from 'date-fns-tz';

// 轉換為台灣時區
function toTaiwanTime(date) {
  return utcToZonedTime(date, 'Asia/Taipei');
}

// 轉換為 UTC
function toUTC(date) {
  return zonedTimeToUtc(date, 'Asia/Taipei');
}

// 檢查觸發時間（考慮時區）
async function checkTriggerTime(triggerDate) {
  const taiwanTime = toTaiwanTime(new Date());
  const triggerTaiwanTime = toTaiwanTime(triggerDate);
  
  return triggerTaiwanTime <= taiwanTime;
}
```

## 參考資源

- [node-cron Documentation](https://www.npmjs.com/package/node-cron)
- [Bull Documentation](https://github.com/OptimalBits/bull)
- [BullMQ Documentation](https://docs.bullmq.io/)
- [Redis Documentation](https://redis.io/docs/)
- [date-fns Documentation](https://date-fns.org/)

