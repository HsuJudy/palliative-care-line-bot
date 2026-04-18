# MediaRecorder API 文件

本文件說明如何使用 MediaRecorder API 在瀏覽器中錄製音訊與視訊。

## 概述

MediaRecorder API 是 Web API 的一部分，用於在瀏覽器中錄製媒體（音訊、視訊）。

---

## 瀏覽器相容性

### 音訊錄製

| 瀏覽器 | 支援版本 |
|--------|---------|
| Chrome | 47+ |
| Firefox | 25+ |
| Safari | 14.1+ |
| Edge | 79+ |

### 視訊錄製

| 瀏覽器 | 支援版本 | 備註 |
|--------|---------|------|
| Chrome | 47+ | 完整支援 |
| Firefox | 25+ | 完整支援 |
| Safari | 14.1+ | iOS 14.5+ 支援，但格式限制較多 |
| Edge | 79+ | 完整支援 |

**重要注意事項**:
- Safari 僅支援 `video/mp4` 格式，不支援 `video/webm`
- LINE 內建瀏覽器使用 iOS WKWebView / Android WebView，需測試實際支援情況
- 建議在實作時使用 `MediaRecorder.isTypeSupported()` 檢查支援的格式

---

## 基本使用

### 1. 取得媒體串流

```javascript
// 音訊錄製
async function startAudioRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,      // 回音消除
      noiseSuppression: true,       // 降噪
      autoGainControl: true         // 自動增益
    }
  });
  return stream;
}

// 視訊錄製
async function startVideoRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: true,
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      facingMode: 'user'            // 前置鏡頭
    }
  });
  return stream;
}
```

### 2. 建立 MediaRecorder

```javascript
const stream = await startAudioRecording();
const mediaRecorder = new MediaRecorder(stream, {
  mimeType: 'audio/webm;codecs=opus',  // 或 'audio/mp4'
  audioBitsPerSecond: 128000           // 音訊位元率
});

// 視訊
const videoRecorder = new MediaRecorder(stream, {
  mimeType: 'video/webm;codecs=vp8,opus',
  videoBitsPerSecond: 2500000          // 視訊位元率
});
```

### 3. 錄製控制

```javascript
const chunks = [];

// 錄製資料事件
mediaRecorder.ondataavailable = (event) => {
  if (event.data.size > 0) {
    chunks.push(event.data);
  }
};

// 錄製結束事件
mediaRecorder.onstop = () => {
  const blob = new Blob(chunks, { type: 'audio/webm' });
  // 處理錄製檔案
  handleRecording(blob);
};

// 開始錄製
mediaRecorder.start();

// 暫停
mediaRecorder.pause();

// 繼續
mediaRecorder.resume();

// 停止
mediaRecorder.stop();

// 停止媒體串流
stream.getTracks().forEach(track => track.stop());
```

---

## 完整範例

### 音訊錄製組件

```javascript
class AudioRecorder {
  constructor() {
    this.mediaRecorder = null;
    this.stream = null;
    this.chunks = [];
    this.isRecording = false;
  }

  async start() {
    try {
      // 取得音訊串流
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      // 檢查支援的 MIME 類型
      const options = { mimeType: 'audio/webm;codecs=opus' };
      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        options.mimeType = 'audio/webm';
      }

      // 建立 MediaRecorder
      this.mediaRecorder = new MediaRecorder(this.stream, options);
      this.chunks = [];

      // 設定事件處理
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.chunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: options.mimeType });
        this.onRecordingComplete(blob);
        this.stream.getTracks().forEach(track => track.stop());
      };

      // 開始錄製（每 1 秒儲存一次資料）
      this.mediaRecorder.start(1000);
      this.isRecording = true;
    } catch (error) {
      console.error('錄製失敗:', error);
      throw error;
    }
  }

  pause() {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.pause();
      this.isRecording = false;
    }
  }

  resume() {
    if (this.mediaRecorder && !this.isRecording) {
      this.mediaRecorder.resume();
      this.isRecording = true;
    }
  }

  stop() {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop();
      this.isRecording = false;
    }
  }

  onRecordingComplete(blob) {
    // 覆寫此方法處理錄製完成
    console.log('錄製完成:', blob);
  }
}
```

### 使用範例

```javascript
const recorder = new AudioRecorder();

// 開始錄製
document.getElementById('startBtn').addEventListener('click', async () => {
  try {
    await recorder.start();
    console.log('錄製開始');
  } catch (error) {
    alert('無法開始錄製: ' + error.message);
  }
});

// 暫停
document.getElementById('pauseBtn').addEventListener('click', () => {
  recorder.pause();
});

// 停止
document.getElementById('stopBtn').addEventListener('click', () => {
  recorder.stop();
});

// 處理錄製完成
recorder.onRecordingComplete = (blob) => {
  // 上傳到伺服器
  uploadRecording(blob);
  
  // 或建立預覽連結
  const url = URL.createObjectURL(blob);
  const audio = document.createElement('audio');
  audio.src = url;
  audio.controls = true;
  document.body.appendChild(audio);
};
```

---

## 檔案格式與編碼

### 推薦格式

**音訊**:
- `audio/webm;codecs=opus` - 高品質，壓縮率高（推薦）
- `audio/mp4` - 相容性好
- `audio/ogg;codecs=opus` - 開源格式

**視訊**:
- `video/webm;codecs=vp8,opus` - 開源格式
- `video/webm;codecs=vp9,opus` - 更高壓縮率
- `video/mp4` - 相容性好（Safari）

### 檢查支援

```javascript
// 檢查 MIME 類型支援
const mimeTypes = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus'
];

const supportedMimeType = mimeTypes.find(type => 
  MediaRecorder.isTypeSupported(type)
);

console.log('支援的格式:', supportedMimeType);
```

---

## 最佳實踐

### 1. 錯誤處理

```javascript
async function getUserMedia() {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (error) {
    if (error.name === 'NotAllowedError') {
      alert('請允許使用麥克風權限');
    } else if (error.name === 'NotFoundError') {
      alert('找不到音訊輸入設備');
    } else {
      alert('無法取得媒體串流: ' + error.message);
    }
    throw error;
  }
}
```

### 2. 權限檢查

```javascript
// 檢查麥克風權限
async function checkMicrophonePermission() {
  const permission = await navigator.permissions.query({ name: 'microphone' });
  return permission.state; // 'granted', 'denied', 'prompt'
}
```

### 3. 錄製時間限制

```javascript
// 設定最大錄製時間（例如 10 分鐘）
const MAX_RECORDING_TIME = 10 * 60 * 1000; // 10 分鐘

let recordingStartTime;

mediaRecorder.start();
recordingStartTime = Date.now();

// 檢查時間
const checkInterval = setInterval(() => {
  if (Date.now() - recordingStartTime > MAX_RECORDING_TIME) {
    mediaRecorder.stop();
    clearInterval(checkInterval);
    alert('已達到最大錄製時間');
  }
}, 1000);
```

### 4. 記憶體管理

```javascript
// 定期清理 chunks（如果錄製時間很長）
mediaRecorder.ondataavailable = (event) => {
  if (event.data.size > 0) {
    chunks.push(event.data);
    
    // 如果 chunks 太大，只保留最近的資料
    const MAX_CHUNKS = 100;
    if (chunks.length > MAX_CHUNKS) {
      chunks.shift(); // 移除最舊的
    }
  }
};
```

### 5. 離線錄製（IndexedDB 暫存）

```javascript
// 使用 IndexedDB 暫存錄製
async function saveRecordingToIndexedDB(blob) {
  const db = await openDB();
  const tx = db.transaction('recordings', 'readwrite');
  const store = tx.objectStore('recordings');
  
  const recording = {
    id: Date.now(),
    blob: blob,
    timestamp: new Date()
  };
  
  await store.add(recording);
}

// 上傳時從 IndexedDB 讀取
async function uploadPendingRecordings() {
  const db = await openDB();
  const tx = db.transaction('recordings', 'readonly');
  const store = tx.objectStore('recordings');
  const recordings = await store.getAll();
  
  for (const recording of recordings) {
    try {
      await uploadRecording(recording.blob);
      // 上傳成功後刪除
      await store.delete(recording.id);
    } catch (error) {
      console.error('上傳失敗:', error);
    }
  }
}
```

---

## 常見問題

### Q: 為什麼錄製的檔案很大？

A: 調整 `audioBitsPerSecond` 或 `videoBitsPerSecond` 參數，降低位元率。但要注意品質平衡。

### Q: Safari 不支援某些格式？

A: Safari 14.1+ 僅支援 `video/mp4` 和 `audio/mp4`。需要轉換格式或使用後端轉換。

### Q: 如何處理錄製中斷（瀏覽器切換）？

A: 使用 `MediaRecorder.onerror` 處理錯誤，並在頁面重新載入時從 IndexedDB 恢復未完成的錄製。

---

## 參考資源

- [MDN MediaRecorder API](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder)
- [MediaRecorder API Specification](https://www.w3.org/TR/mediastream-recording/)
- [Web APIs - MediaDevices.getUserMedia()](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)

