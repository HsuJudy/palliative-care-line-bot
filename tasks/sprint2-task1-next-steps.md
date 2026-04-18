# Sprint 2 Task 1: AI 降噪與音質增強 - 後續步驟計劃

## 執行摘要

本文件針對 Sprint 2 Task 1（AI 降噪與音質增強）的現況，制定後續開發計劃以完成功能實作。目前核心功能已完成約 70%，主要待完成項目包括前端 UI、測試、非同步處理與品質驗證。

---

## 1. 現況評估

### 已完成項目 ✅
- [x] 核心服務實作（audioProcessingService.js, aiAudioService.js, audioUtils.js）
- [x] 資料庫架構（audio_processing_log 表）
- [x] API 端點（/api/legacy/upload, /api/legacy/audio/process）
- [x] 後端整合（legacyRecordingService.js）
- [x] 檔案加密與儲存
- [x] 基礎文件（README-AUDIO-PROCESSING.md）

### 待完成項目 ❌
- [ ] LIFF 前端 UI（降噪選項、進度顯示）
- [ ] 測試套件（單元測試、整合測試、品質測試）
- [ ] 非同步處理佇列（Bull）
- [ ] 處理進度追蹤 API
- [ ] 品質指標驗證（達到 > 80% 噪音降低）
- [ ] LINE Bot 處理完成通知（Flex Message）

---

## 2. 優先級與時程規劃

### Phase A: 立即修復（高優先級）— Week 1
**目標**: 讓基本功能可在生產環境使用

#### A1. LIFF 前端 UI 實作
- **預估時間**: 2 天
- **負責人**: Frontend Developer
- **任務清單**:
  - [ ] 在 `liff/legacy-recording.html` 添加處理選項 UI
    - 在預覽畫面（`previewScreen`）中添加處理選項區塊
    - 僅在 audio 模式下顯示處理選項
    - 添加「啟用降噪」開關（預設勾選）
    - 添加「音質增強」開關（預設勾選）
    - 添加品質等級選擇器（low/medium/high）
  - [ ] 新增處理狀態畫面（`processingStatusScreen`）
    - 顯示處理進度條
    - 顯示處理狀態訊息
    - 支援輪詢更新進度
  - [ ] 在 `liff/js/legacy-recording.js` 實作狀態管理
    - 修改 `showPreview()` 以條件顯示處理選項（僅 audio 模式）
    - 更新 `uploadRecording()` 以包含處理選項參數
    - 實作處理狀態輪詢函數 `pollProcessingStatus()`
    - 實作處理完成顯示函數 `showProcessingComplete()`
    - 處理完成後顯示成功訊息

#### A2. 處理完成通知（LINE Bot）
- **預估時間**: 1 天
- **負責人**: Backend Developer
- **任務清單**:
  - [ ] 更新 `src/routes/webhook.js` 或建立通知服務
  - [ ] 實作處理完成後的 LINE 推送通知
  - [ ] 使用 Flex Message 顯示處理結果
    - 顯示處理指標（噪音降低%、品質提升%）
    - 提供播放/下載按鈕

#### A3. 處理進度查詢 API
- **預估時間**: 1 天
- **負責人**: Backend Developer
- **任務清單**:
  - [ ] 新增 `GET /api/legacy/audio/process/:recordingId/status` 端點（或使用 `/api/legacy/:recordingId/audio/status` 以保持一致）
  - [ ] 從 `audio_processing_log` 表查詢處理狀態
  - [ ] 實作進度百分比計算邏輯（基於處理狀態）
  - [ ] 回傳處理進度、狀態與指標
  - [ ] 更新 `src/routes/legacy.js`
  - [ ] 測試狀態 API 端點

### Phase B: 品質與可靠性（高優先級）— Week 2
**目標**: 確保處理品質達到標準並提升可靠性

#### B1. 測試套件實作
- **預估時間**: 3 天
- **負責人**: QA/Developer
- **任務清單**:
  - [ ] **單元測試**
    - [ ] `tests/services/audioProcessingService.test.js`
      - 測試音訊格式轉換
      - 測試處理選項驗證
      - 測試錯誤處理
    - [ ] `tests/services/aiAudioService.test.js`
      - 測試本地處理
      - 測試 Deepgram 整合（Mock）
      - 測試錯誤處理
    - [ ] `tests/utils/audioUtils.test.js`
      - 測試格式轉換函數
      - 測試品質分析函數
      - 測試噪音等級估算
  - [ ] **整合測試**
    - [ ] `tests/integration/audioProcessing.e2e.test.js`
      - 測試完整上傳流程
      - 測試處理流程
      - 測試 API 端點
  - [ ] **品質測試**
    - [ ] 測試噪音降低指標（使用測試音訊）
    - [ ] 測試 SNR/PESQ 提升（需要測試工具）
    - [ ] 可理解度測試（需要人工評估）

#### B2. 處理品質改善
- **預估時間**: 2 天
- **負責人**: Backend Developer
- **任務清單**:
  - [ ] 評估並實作更好的降噪演算法
    - [ ] 研究並測試 ffmpeg 進階降噪濾鏡（如 `arnndn`, `afftdn`）
    - [ ] 評估 AssemblyAI 降噪 API（如果成本可接受）
    - [ ] 評估使用 `@xenova/transformers` 本地模型
  - [ ] 調整處理參數以達到 > 80% 噪音降低
  - [ ] 進行品質測試並驗證指標
  - [ ] 更新 `src/services/aiAudioService.js` 的本地處理邏輯

### Phase C: 效能優化（中優先級）— Week 3
**目標**: 提升處理效能與用戶體驗

#### C1. 非同步處理佇列實作
- **預估時間**: 2 天
- **負責人**: Backend Developer
- **任務清單**:
  - [ ] 安裝並設定 Bull + Redis
    - [ ] 確認 Redis 已安裝並運行
    - [ ] 更新 `package.json` 依賴
  - [ ] 建立 `src/queues/audioProcessingQueue.js`
    - [ ] 定義處理作業類型
    - [ ] 設定作業優先級與重試策略
    - [ ] 實作作業處理器
  - [ ] 整合佇列到 `legacyRecordingService.js`
    - [ ] 將處理作業加入佇列（非同步）
    - [ ] 實作處理進度更新
    - [ ] 實作錯誤處理與重試
  - [ ] 更新 API 端點以支援非同步處理
    - [ ] 立即回傳作業 ID
    - [ ] 透過狀態 API 查詢進度

#### C2. 處理進度即時更新
- **預估時間**: 1 天
- **負責人**: Backend Developer
- **任務清單**:
  - [ ] 在處理過程中更新 `audio_processing_log` 狀態
  - [ ] 實作進度百分比計算（基於處理階段）
  - [ ] 更新狀態查詢 API 以回傳進度百分比
  - [ ] 前端輪詢狀態 API 以更新進度顯示

#### C3. 效能優化
- **預估時間**: 1 天
- **負責人**: Backend Developer
- **任務清單**:
  - [ ] 優化音訊格式轉換流程
    - [ ] 減少不必要的轉換步驟
    - [ ] 使用更高效的編碼參數
  - [ ] 實作檔案清理機制
    - [ ] 處理完成後清理臨時檔案
    - [ ] 定期清理舊的臨時檔案
  - [ ] 進行效能測試
    - [ ] 測試不同長度的音訊處理時間
    - [ ] 測試並發處理能力
    - [ ] 驗證處理時間 < 錄音時長的 2 倍

### Phase D: 進階功能（低優先級）— Week 4（可選）
**目標**: 提升功能完整性與擴展性

#### D1. 批次處理功能
- **預估時間**: 2 天
- **任務清單**:
  - [ ] 實作批次處理 API
  - [ ] 支援多檔案上傳與處理
  - [ ] 批次狀態查詢

#### D2. 雲端儲存整合
- **預估時間**: 2 天
- **任務清單**:
  - [ ] 評估雲端儲存選項（AWS S3, Azure Blob, GCS）
  - [ ] 實作雲端儲存適配器
  - [ ] 更新檔案儲存服務以支援雲端

#### D3. 處理歷史與分析
- **預估時間**: 1 天
- **任務清單**:
  - [ ] 實作處理歷史查詢 API
  - [ ] 實作處理統計分析（成功率、平均處理時間等）
  - [ ] 建立管理後台顯示（可選）

---

## 3. 詳細實作指南

### 3.1 LIFF UI 實作細節

#### 位置：`liff/legacy-recording.html`

**重要**: 處理選項應顯示在預覽畫面（`previewScreen`）中，且僅在 audio 模式下顯示。

在預覽畫面中添加處理選項區塊（在現有預覽內容之後、操作按鈕之前）：

```html
<!-- Preview Screen (修改現有 previewScreen) -->
<div id="previewScreen" class="screen">
  <div class="screen-header">
    <h2>預覽錄製內容</h2>
  </div>
  
  <div class="preview-content">
    <div class="media-preview" id="previewMedia">
      <video id="previewVideo" controls style="display: none;"></video>
      <audio id="previewAudio" controls style="display: none;"></audio>
    </div>
    
    <!-- Audio Processing Options (僅在 audio 模式下顯示) -->
    <div id="audioProcessingOptions" class="processing-options" style="display: none;">
      <h3>音訊處理選項</h3>
      <div class="option-item">
        <label class="switch">
          <input type="checkbox" id="enableDenoising" checked>
          <span class="slider"></span>
        </label>
        <div class="option-text">
          <strong>啟用降噪</strong>
          <p>自動移除背景噪音（建議開啟）</p>
        </div>
      </div>
      
      <div class="option-item">
        <label class="switch">
          <input type="checkbox" id="enableEnhancement" checked>
          <span class="slider"></span>
        </label>
        <div class="option-text">
          <strong>音質增強</strong>
          <p>提升語音清晰度與音量標準化</p>
        </div>
      </div>
      
      <div class="option-item">
        <label>品質等級</label>
        <select id="qualityLevel">
          <option value="low">標準品質（處理速度快）</option>
          <option value="medium" selected>平衡品質</option>
          <option value="high">最佳品質（處理時間較長）</option>
        </select>
      </div>
    </div>
    
    <div class="preview-actions">
      <button class="btn-secondary" onclick="goBackToRecording()">
        ← 重新錄製
      </button>
      <button class="btn-secondary" onclick="saveDraft()">
        💾 儲存草稿
      </button>
      <button class="btn-primary" onclick="uploadRecording()">
        ✓ 確認上傳
      </button>
    </div>
  </div>
</div>

<!-- Processing Status Screen (新建) -->
<div id="processingStatusScreen" class="screen">
  <div class="screen-header">
    <h2>正在處理音訊</h2>
  </div>
  
  <div class="processing-content">
    <div class="processing-spinner">🔄</div>
    <p id="processingMessage">正在降噪與增強音質...</p>
    <div class="progress-bar">
      <div id="processingProgress" class="progress-fill" style="width: 0%"></div>
    </div>
    <p class="processing-hint">這可能需要一些時間，請稍候...</p>
  </div>
</div>
```

#### 位置：`liff/js/legacy-recording.js`

**1. 修改 `showPreview()` 函數以顯示處理選項（僅 audio 模式）：**

```javascript
function showPreview() {
  // ... 現有預覽邏輯 ...
  
  // 顯示處理選項（僅 audio 模式）
  const processingOptions = document.getElementById('audioProcessingOptions');
  if (processingOptions) {
    processingOptions.style.display = appState.recordingMode === 'audio' ? 'block' : 'none';
  }
  
  showScreen('previewScreen');
}
```

**2. 更新 `uploadRecording()` 函數以包含處理選項：**

```javascript
async function uploadRecording() {
  try {
    if (!appState.recordedBlob) {
      showError('沒有錄製內容可以上傳');
      return;
    }
    
    // 取得處理選項（僅 audio 模式）
    const processingOptions = appState.recordingMode === 'audio' ? {
      enableDenoising: document.getElementById('enableDenoising')?.checked ?? true,
      enableEnhancement: document.getElementById('enableEnhancement')?.checked ?? true,
      qualityLevel: document.getElementById('qualityLevel')?.value || 'medium',
    } : {
      enableDenoising: false,
      enableEnhancement: false,
      qualityLevel: 'medium',
    };
    
    // 顯示處理中畫面（如果是 audio 模式且啟用處理）
    if (appState.recordingMode === 'audio' && (processingOptions.enableDenoising || processingOptions.enableEnhancement)) {
      showScreen('processingStatusScreen');
      startProcessingStatusPolling(); // 開始輪詢處理狀態
    } else {
      showError('正在上傳...', 'info');
    }
    
    const formData = new FormData();
    formData.append('file', appState.recordedBlob, `recording_${Date.now()}.webm`);
    formData.append('userId', appState.userId);
    formData.append('theme', appState.selectedTheme.id);
    formData.append('recordingMode', appState.recordingMode);
    formData.append('enableDenoising', processingOptions.enableDenoising);
    formData.append('enableEnhancement', processingOptions.enableEnhancement);
    formData.append('qualityLevel', processingOptions.qualityLevel);
    
    const response = await fetch('/api/legacy/upload', {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error('上傳失敗');
    }
    
    const result = await response.json();
    
    // 如果處理是同步完成的，直接顯示成功
    if (result.status === 'success') {
      if (result.processingApplied && appState.recordingMode === 'audio') {
        // 等待輪詢完成或直接顯示結果
        stopProcessingStatusPolling();
        showProcessingComplete(result);
      } else {
        // 非 audio 模式或未啟用處理，直接顯示成功
        showScreen('successScreen');
      }
    }
    
    // Clear draft
    localStorage.removeItem('legacy_recording_draft');
    await clearIndexedDBDraft();
    
  } catch (error) {
    console.error('Upload error:', error);
    stopProcessingStatusPolling(); // 停止輪詢
    showError('上傳失敗：' + (error.message || '未知錯誤'));
    showScreen('previewScreen'); // 返回預覽畫面
  }
}

// 新增：處理狀態輪詢
let processingStatusInterval = null;
let processingRecordingId = null;

function startProcessingStatusPolling() {
  // 將在收到上傳回應後設定 recordingId
}

async function pollProcessingStatus(recordingId) {
  if (!recordingId) return;
  
  processingRecordingId = recordingId;
  
  processingStatusInterval = setInterval(async () => {
    try {
      const response = await fetch(`/api/legacy/audio/process/${recordingId}/status`);
      if (!response.ok) return;
      
      const status = await response.json();
      
      // 更新進度條
      const progressBar = document.getElementById('processingProgress');
      const progress = status.progress || 0;
      if (progressBar) {
        progressBar.style.width = `${progress}%`;
      }
      
      // 更新訊息
      const messageEl = document.getElementById('processingMessage');
      if (messageEl) {
        const statusMessages = {
          'pending': '等待處理...',
          'processing': '正在降噪與增強音質...',
          'completed': '處理完成！',
          'failed': '處理失敗',
        };
        messageEl.textContent = statusMessages[status.processingStatus] || '處理中...';
      }
      
      // 如果完成或失敗，停止輪詢
      if (status.processingStatus === 'completed' || status.processingStatus === 'failed') {
        stopProcessingStatusPolling();
        if (status.processingStatus === 'completed') {
          showProcessingComplete(status);
        } else {
          showError('音訊處理失敗：' + (status.errorMessage || '未知錯誤'));
          showScreen('previewScreen');
        }
      }
    } catch (error) {
      console.error('Error polling processing status:', error);
    }
  }, 2000); // 每 2 秒輪詢一次
}

function stopProcessingStatusPolling() {
  if (processingStatusInterval) {
    clearInterval(processingStatusInterval);
    processingStatusInterval = null;
  }
  processingRecordingId = null;
}

function showProcessingComplete(result) {
  // 顯示處理結果
  const metrics = result.processingMetrics || result.metrics;
  if (metrics) {
    showError(`處理完成！噪音降低 ${metrics.noiseReductionLevel || 0}%，品質提升 ${metrics.qualityImprovementScore || 0}%`, 'success');
  }
  
  // 延遲後顯示成功畫面
  setTimeout(() => {
    showScreen('successScreen');
  }, 2000);
}
```

**3. 將新函數加入全域範圍（在檔案末尾）：**

```javascript
window.pollProcessingStatus = pollProcessingStatus;
```

### 3.2 處理進度 API 實作

#### 位置：`src/routes/legacy.js`

**注意**: 為保持一致的路由模式，建議使用 `/api/legacy/:recordingId/audio/status`。但如果要保持與現有 `/api/legacy/audio/process` 的一致性，使用 `/api/legacy/audio/process/:recordingId/status` 也可以。

```javascript
/**
 * GET /api/legacy/audio/process/:recordingId/status
 * Get audio processing status
 * 替代方案: GET /api/legacy/:recordingId/audio/status (與現有路由模式一致)
 */
router.get('/audio/process/:recordingId/status', async (req, res) => {
  try {
    const { recordingId } = req.params;
    const { getProcessingLogByRecordingId } = await import('../services/audioProcessingLogService.js');
    
    const log = await getProcessingLogByRecordingId(recordingId);
    
    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: '找不到處理記錄',
      });
    }
    
    res.json({
      status: 'success',
      recordingId: recordingId,
      processingStatus: log.processing_status,
      progress: calculateProgress(log.processing_status),
      metrics: {
        noiseReductionLevel: log.noise_reduction_level,
        qualityImprovementScore: log.quality_improvement_score,
        processingTimeSeconds: log.processing_time_seconds,
      },
      errorMessage: log.error_message || null,
    });
  } catch (error) {
    console.error('Error getting processing status:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || '取得處理狀態失敗',
    });
  }
});

function calculateProgress(status) {
  const progressMap = {
    'pending': 0,
    'processing': 50,
    'completed': 100,
    'failed': 0,
  };
  return progressMap[status] || 0;
}
```

### 3.3 非同步處理佇列實作（Phase C，可選）

#### 位置：`src/queues/audioProcessingQueue.js` (新建)

**注意**: 此實作為 Phase C 的內容，非 Phase A 的必要項目。Phase A 可以先使用同步處理，後續再升級為非同步。

```javascript
import Queue from 'bull';
import { processAudioFile } from '../services/audioProcessingService.js';
import { updateProcessingLog } from '../services/audioProcessingLogService.js';

// 建立處理佇列
export const audioProcessingQueue = new Queue('audio-processing', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

// 處理作業
audioProcessingQueue.process(async (job) => {
  const { recordingId, audioFile, mimeType, options, logId } = job.data;
  
  try {
    // 更新狀態為 processing
    await updateProcessingLog(logId, {
      processingStatus: 'processing',
    });
    
    // 更新作業進度（可選）
    await job.progress(25);
    
    // 執行處理
    const result = await processAudioFile({
      recordingId,
      audioFile: Buffer.from(audioFile, 'base64'),
      mimeType,
      options,
    });
    
    await job.progress(90);
    
    // 更新處理結果
    await updateProcessingLog(logId, {
      processingStatus: result.success ? 'completed' : 'failed',
      processedFilePath: result.processedFilePath,
      noiseReductionLevel: result.processingMetrics?.noiseReductionLevel,
      qualityImprovementScore: result.processingMetrics?.qualityImprovementScore,
      processingTimeSeconds: result.processingMetrics?.processingTimeSeconds,
      errorMessage: result.errorMessage,
    });
    
    await job.progress(100);
    return result;
  } catch (error) {
    await updateProcessingLog(logId, {
      processingStatus: 'failed',
      errorMessage: error.message,
    });
    throw error;
  }
});

// 佇列事件監聽
audioProcessingQueue.on('completed', (job, result) => {
  console.log(`Audio processing completed for ${job.data.recordingId}`);
});

audioProcessingQueue.on('failed', (job, err) => {
  console.error(`Audio processing failed for ${job.data.recordingId}:`, err);
});

audioProcessingQueue.on('progress', (job, progress) => {
  console.log(`Job ${job.id} progress: ${progress}%`);
});
```

---

## 4. 測試計劃

### 4.1 單元測試結構

```
tests/
  services/
    audioProcessingService.test.js
    aiAudioService.test.js
  utils/
    audioUtils.test.js
  integration/
    audioProcessing.e2e.test.js
```

### 4.2 測試資料準備

- 建立測試音訊檔案目錄：`tests/fixtures/audio/`
- 包含不同品質的測試音訊：
  - 高噪音音訊（病房環境模擬）
  - 低噪音音訊
  - 不同格式（MP3, WAV, M4A）
  - 不同長度（10秒, 1分鐘, 5分鐘）

### 4.3 測試指標

- **單元測試覆蓋率**: > 70%
- **整合測試**: 所有主要流程
- **品質測試**: 
  - 噪音降低 > 80%
  - SNR 提升 > 30%
  - 可理解度 > 90%（人工評估）

---

## 5. 驗收標準

### 5.1 功能驗收

- [ ] 用戶可以在 LIFF 介面選擇降噪選項
- [ ] 上傳後顯示處理進度
- [ ] 處理完成後收到 LINE 通知
- [ ] 處理後的音訊品質明顯提升

### 5.2 品質驗收

- [ ] 噪音降低 > 80%
- [ ] 可理解度 > 90%（人工評估）
- [ ] 處理成功率 > 99%
- [ ] 處理時間 < 錄音時長的 2 倍

### 5.3 測試驗收

- [ ] 單元測試覆蓋率 > 70%
- [ ] 整合測試全部通過
- [ ] 品質測試指標達成

---

## 6. 風險與緩解措施

### 6.1 技術風險

| 風險 | 影響 | 緩解措施 |
|------|------|---------|
| 處理品質未達標 | 高 | 評估多種降噪方案，測試不同參數組合 |
| 處理時間過長 | 中 | 實作非同步處理，提供進度顯示 |
| Redis 依賴問題 | 中 | 提供同步處理的 fallback 機制 |

### 6.2 資源風險

| 風險 | 影響 | 緩解措施 |
|------|------|---------|
| ffmpeg 未安裝 | 高 | 提供明確的安裝指南與錯誤訊息 |
| AI API 成本過高 | 中 | 優先使用本地處理，AI API 為可選 |

---

## 7. 文件更新清單

- [ ] 更新 `README-AUDIO-PROCESSING.md`（新增 UI 使用說明）
- [ ] 更新 API 文件（新增狀態查詢 API）
- [ ] 更新開發者指南（新增測試說明）
- [ ] 更新部署文件（新增 Redis 設定說明）

---

## 8. 時程總覽

| Phase | 時間 | 重點交付項目 |
|-------|------|------------|
| Phase A | Week 1 | LIFF UI、處理通知、狀態 API |
| Phase B | Week 2 | 測試套件、品質改善 |
| Phase C | Week 3 | 非同步處理、效能優化 |
| Phase D | Week 4 | 進階功能（可選） |

**總預估時間**: 3-4 週（不含 Phase D）

---

## 9. 下一步行動

### 立即開始（本週）
1. 指派 Phase A 任務負責人
2. 建立開發分支：`feature/sprint2-task1-completion`
3. 開始實作 LIFF UI（A1）
4. 同時進行處理通知實作（A2）

### 下週準備
1. 準備測試環境與測試資料
2. 評估降噪方案改進選項
3. 規劃非同步處理架構

---

## 10. 聯繫與支援

- **技術負責人**: [待指派]
- **產品負責人**: [待指派]
- **文件**: [參考 README-AUDIO-PROCESSING.md](../README-AUDIO-PROCESSING.md)
- **任務追蹤**: GitHub Issues / Project Board

---

**文件版本**: 1.1  
**最後更新**: 2024-12-19  
**狀態**: 待執行

---

## 11. 已知問題與修正記錄

### v1.1 修正（2024-12-19）
- ✅ 修正處理選項畫面位置：改為在預覽畫面中顯示（而非獨立畫面）
- ✅ 修正函數名稱：移除不存在的 `proceedToGuide()` 引用
- ✅ 修正程式碼範例：對齊現有程式碼結構，添加缺失的函數實作
- ✅ 添加處理狀態畫面定義與輪詢機制
- ✅ 說明處理選項僅在 audio 模式下顯示
- ✅ 修正 API 路由說明，提供替代方案
- ✅ 添加完整的狀態輪詢實作範例

### 待確認項目
- [ ] 確認 API 路由命名慣例（`/:recordingId/...` vs `/audio/process/:recordingId/...`）
- [ ] 確認處理選項的 UI/UX 設計（預覽畫面 vs 獨立畫面）
- [ ] 確認輪詢頻率是否合適（目前建議 2 秒）

