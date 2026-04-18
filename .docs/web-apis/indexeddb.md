# IndexedDB 文件

本文件說明如何使用 IndexedDB 在瀏覽器中儲存大量結構化資料，用於離線錄製暫存等功能。

## 概述

IndexedDB 是一個低階 API，用於在瀏覽器中儲存大量結構化資料（包括檔案/Blob）。

---

## 瀏覽器相容性

| 瀏覽器 | 支援版本 |
|--------|---------|
| Chrome | 24+ |
| Firefox | 16+ |
| Safari | 10+ |
| Edge | 12+ |

---

## 基本使用

### 1. 開啟資料庫

```javascript
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('LegacyRecordings', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      
      // 建立 object store
      if (!db.objectStoreNames.contains('recordings')) {
        const objectStore = db.createObjectStore('recordings', {
          keyPath: 'id',
          autoIncrement: true
        });
        
        // 建立索引
        objectStore.createIndex('timestamp', 'timestamp', { unique: false });
        objectStore.createIndex('status', 'status', { unique: false });
      }
    };
  });
}
```

### 2. 儲存資料

```javascript
async function saveRecording(recordingData) {
  const db = await openDB();
  const tx = db.transaction('recordings', 'readwrite');
  const store = tx.objectStore('recordings');
  
  const recording = {
    blob: recordingData.blob,
    metadata: recordingData.metadata,
    status: 'pending',
    timestamp: new Date()
  };
  
  return new Promise((resolve, reject) => {
    const request = store.add(recording);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
```

### 3. 讀取資料

```javascript
async function getRecording(id) {
  const db = await openDB();
  const tx = db.transaction('recordings', 'readonly');
  const store = tx.objectStore('recordings');
  
  return new Promise((resolve, reject) => {
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// 取得所有待上傳的錄製
async function getPendingRecordings() {
  const db = await openDB();
  const tx = db.transaction('recordings', 'readonly');
  const store = tx.objectStore('recordings');
  const index = store.index('status');
  
  return new Promise((resolve, reject) => {
    const request = index.getAll('pending');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
```

### 4. 更新資料

```javascript
async function updateRecordingStatus(id, status) {
  const db = await openDB();
  const tx = db.transaction('recordings', 'readwrite');
  const store = tx.objectStore('recordings');
  
  const recording = await getRecording(id);
  recording.status = status;
  
  return new Promise((resolve, reject) => {
    const request = store.put(recording);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
```

### 5. 刪除資料

```javascript
async function deleteRecording(id) {
  const db = await openDB();
  const tx = db.transaction('recordings', 'readwrite');
  const store = tx.objectStore('recordings');
  
  return new Promise((resolve, reject) => {
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
```

---

## 完整範例：錄製暫存管理器

```javascript
class RecordingStorage {
  constructor() {
    this.dbName = 'LegacyRecordings';
    this.version = 1;
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };
      
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // 建立 recordings store
        if (!db.objectStoreNames.contains('recordings')) {
          const objectStore = db.createObjectStore('recordings', {
            keyPath: 'id',
            autoIncrement: true
          });
          
          objectStore.createIndex('timestamp', 'timestamp', { unique: false });
          objectStore.createIndex('status', 'status', { unique: false });
          objectStore.createIndex('userId', 'userId', { unique: false });
        }
      };
    });
  }

  async saveRecording(blob, metadata) {
    const tx = this.db.transaction('recordings', 'readwrite');
    const store = tx.objectStore('recordings');
    
    const recording = {
      blob: blob,
      metadata: metadata,
      status: 'pending',
      timestamp: new Date()
    };
    
    return new Promise((resolve, reject) => {
      const request = store.add(recording);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getPendingRecordings() {
    const tx = this.db.transaction('recordings', 'readonly');
    const store = tx.objectStore('recordings');
    const index = store.index('status');
    
    return new Promise((resolve, reject) => {
      const request = index.getAll('pending');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async markAsUploaded(id) {
    return this.updateRecordingStatus(id, 'uploaded');
  }

  async updateRecordingStatus(id, status) {
    const tx = this.db.transaction('recordings', 'readwrite');
    const store = tx.objectStore('recordings');
    
    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const recording = getRequest.result;
        if (!recording) {
          reject(new Error('Recording not found'));
          return;
        }
        
        recording.status = status;
        const putRequest = store.put(recording);
        putRequest.onsuccess = () => resolve(recording);
        putRequest.onerror = () => reject(putRequest.error);
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  async deleteRecording(id) {
    const tx = this.db.transaction('recordings', 'readwrite');
    const store = tx.objectStore('recordings');
    
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clearOldRecordings(daysOld = 30) {
    const tx = this.db.transaction('recordings', 'readwrite');
    const store = tx.objectStore('recordings');
    const index = store.index('timestamp');
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);
    
    return new Promise((resolve, reject) => {
      const request = index.openCursor(IDBKeyRange.upperBound(cutoffDate));
      const deletePromises = [];
      
      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          deletePromises.push(this.deleteRecording(cursor.value.id));
          cursor.continue();
        } else {
          Promise.all(deletePromises).then(resolve).catch(reject);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }
}
```

### 使用範例

```javascript
// 初始化
const storage = new RecordingStorage();
await storage.init();

// 儲存錄製
const blob = await recorder.stop();
await storage.saveRecording(blob, {
  userId: 'U1234567890',
  topic: '感念篇',
  duration: 120
});

// 上傳待處理的錄製
const pendingRecordings = await storage.getPendingRecordings();
for (const recording of pendingRecordings) {
  try {
    await uploadToServer(recording.blob);
    await storage.markAsUploaded(recording.id);
  } catch (error) {
    console.error('上傳失敗:', error);
  }
}

// 清理舊資料
await storage.clearOldRecordings(30); // 刪除 30 天前的資料
```

---

## 最佳實踐

### 1. 錯誤處理

```javascript
async function safeOperation(operation) {
  try {
    return await operation();
  } catch (error) {
    if (error.name === 'QuotaExceededError') {
      // 儲存空間不足，清理舊資料
      await clearOldRecordings();
      // 重試
      return await operation();
    }
    throw error;
  }
}
```

### 2. 儲存空間管理

```javascript
// 檢查可用儲存空間
async function getStorageEstimate() {
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    const estimate = await navigator.storage.estimate();
    return {
      quota: estimate.quota,
      usage: estimate.usage,
      available: estimate.quota - estimate.usage
    };
  }
  return null;
}

// 定期清理
async function manageStorage() {
  const estimate = await getStorageEstimate();
  if (estimate && estimate.usage / estimate.quota > 0.8) {
    // 使用超過 80%，清理舊資料
    await clearOldRecordings(7); // 刪除 7 天前的資料
  }
}
```

### 3. 交易處理

```javascript
// 使用交易確保資料一致性
async function atomicOperation() {
  const db = await openDB();
  const tx = db.transaction(['recordings', 'metadata'], 'readwrite');
  
  try {
    const recordingsStore = tx.objectStore('recordings');
    const metadataStore = tx.objectStore('metadata');
    
    // 執行多個操作
    await Promise.all([
      recordingsStore.add(recording),
      metadataStore.put(metadata)
    ]);
    
    // 提交交易
    await tx.complete;
  } catch (error) {
    // 錯誤時自動回滾
    throw error;
  }
}
```

---

## 常見問題

### Q: IndexedDB 有大小限制嗎？

A: 通常瀏覽器會限制每個來源的儲存空間（例如 Chrome 約 60% 的可用磁碟空間），但可以透過 `navigator.storage.estimate()` 查詢。

### Q: 如何處理結構變更？

A: 在 `onupgradeneeded` 事件中處理資料庫版本升級，遷移舊資料結構。

### Q: 可以跨瀏覽器同步嗎？

A: 不行，IndexedDB 是本地儲存。需要手動上傳到伺服器實現同步。

---

## 參考資源

- [MDN IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [IndexedDB Best Practices](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB)
- [IDB Library](https://github.com/jakearchibald/idb) - IndexedDB 的 Promise 包裝

