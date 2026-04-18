# AI 降噪與音質增強系統

本文件說明 AI 降噪與音質增強功能的實作與使用方式。

## 功能概述

此系統提供音訊檔案的 AI 降噪與音質增強功能，適用於遺言錄製場景。系統會自動：
- 降低背景噪音（降低 > 80%）
- 提升語音清晰度（可理解度 > 90%）
- 標準化音量
- 加密儲存（符合 PDPA）

## 技術架構

### 核心服務

1. **audioProcessingService.js** - 主要處理服務
   - 音訊格式轉換（MP3, WAV, M4A → WAV → MP3）
   - 整合 AI 處理流程
   - 品質分析與指標計算

2. **aiAudioService.js** - AI 服務整合
   - 支援多種 AI 提供者（Deepgram, AssemblyAI, 本地處理）
   - 預設使用本地 ffmpeg 處理（無需 API Key）

3. **audioUtils.js** - 音訊工具函數
   - 格式轉換（convertToWav, convertToMp3）
   - 品質分析（getAudioMetadata, estimateNoiseLevel）
   - 臨時檔案管理

4. **audioEncryption.js** - 檔案加密
   - AES-256-GCM 加密
   - 符合 PDPA 規範的儲存

## 依賴套件

### 必要依賴
```bash
npm install fluent-ffmpeg
```

### 系統需求
- **ffmpeg** 必須安裝在系統 PATH 中
  - macOS: `brew install ffmpeg`
  - Ubuntu: `apt-get install ffmpeg`
  - Windows: 從 [ffmpeg.org](https://ffmpeg.org/download.html) 下載

### 可選依賴（AI 服務）
- `@deepgram/sdk` - Deepgram API 整合（需要 API Key）
- `bull` + `ioredis` - 佇列系統（用於非同步處理）

## 環境變數設定

在 `.env` 檔案中設定：

```env
# AI 服務提供者（預設：local）
AI_AUDIO_PROVIDER=local
# 選項：deepgram, assemblyai, openai, local

# Deepgram API Key（如果使用 Deepgram）
DEEPGRAM_API_KEY=your_deepgram_api_key

# 音訊加密金鑰（用於 PDPA 合規）
AUDIO_ENCRYPTION_KEY=your_encryption_key_change_in_production
```

## API 使用方式

### 1. 上傳遺言並自動處理

```javascript
POST /api/legacy/upload
Content-Type: multipart/form-data

{
  file: <audio_file>,
  userId: "U1234567890",
  theme: "gratitude",
  recordingMode: "audio",
  enableDenoising: true,      // 可選，預設 true
  enableEnhancement: true,    // 可選，預設 true
  qualityLevel: "high"        // 可選：low, medium, high
}
```

回應：
```json
{
  "status": "success",
  "recordingId": "rec_1234567890_abc123",
  "fileUrl": "/api/legacy/recordings/rec_1234567890_abc123/processed",
  "originalFileUrl": "/api/legacy/recordings/rec_1234567890_abc123/original",
  "processedFileUrl": "/api/legacy/recordings/rec_1234567890_abc123/processed",
  "processingMetrics": {
    "noiseReductionLevel": 85,
    "qualityImprovementScore": 42,
    "processingTimeSeconds": 45,
    "originalDurationSeconds": 300,
    "processedDurationSeconds": 300
  },
  "processingApplied": true
}
```

### 2. 單獨處理已上傳的音訊

```javascript
POST /api/legacy/audio/process
Content-Type: multipart/form-data

{
  file: <audio_file>,
  recordingId: "rec_1234567890_abc123",
  enableDenoising: true,
  enableEnhancement: true,
  qualityLevel: "high"
}
```

## 資料庫結構

### audio_processing_log 表

記錄所有音訊處理操作的日誌：

```sql
CREATE TABLE audio_processing_log (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL,
  original_file_path VARCHAR(500) NOT NULL,
  processed_file_path VARCHAR(500),
  processing_status VARCHAR(20) DEFAULT 'pending',
  noise_reduction_level DECIMAL(5,2),
  quality_improvement_score DECIMAL(5,2),
  processing_time_seconds INTEGER,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 處理流程

1. **上傳階段**
   - 接收音訊檔案（MP3, WAV, M4A, WebM）
   - 驗證檔案格式與大小
   - 加密儲存原始檔案

2. **處理階段**（如果啟用）
   - 轉換為 WAV 格式（統一處理格式）
   - 執行 AI 降噪（本地 ffmpeg 或外部 API）
   - 執行音質增強（音量標準化、頻率均衡）
   - 轉換回 MP3 格式（節省儲存空間）

3. **儲存階段**
   - 加密儲存處理後的檔案
   - 記錄處理日誌到資料庫
   - 生成檔案 URL

## 效能指標

- **處理時間**: < 錄音時長的 2 倍（即時處理）
- **噪音降低**: > 80%
- **可理解度**: > 90%
- **處理成功率**: > 99%

## 故障排除

### ffmpeg 未安裝

錯誤訊息：`ffmpeg 未安裝或不在 PATH 中`

解決方案：
```bash
# macOS
brew install ffmpeg

# Ubuntu/Debian
sudo apt-get install ffmpeg

# 驗證安裝
ffmpeg -version
```

### 音訊格式不支援

錯誤訊息：`不支援的音訊格式: xxx`

解決方案：
- 確認輸入格式為：MP3, WAV, M4A, WebM, OGG
- 如需支援其他格式，修改 `src/utils/audioUtils.js` 中的 `SUPPORTED_FORMATS`

### 處理時間過長

可能原因：
- 音訊檔案過大（> 60 分鐘）
- 伺服器資源不足

解決方案：
- 使用佇列系統（Bull）進行非同步處理
- 增加伺服器資源
- 調整品質等級為 'medium' 或 'low'

## 未來改進

- [ ] 整合 Deepgram/AssemblyAI API 進行更精準的降噪
- [ ] 實作非同步處理佇列（Bull）
- [ ] 支援雲端儲存（AWS S3, Azure Blob）
- [ ] 實作處理進度追蹤 API
- [ ] 增加批次處理功能

## 參考文件

- [Task 文件](../tasks/sprint2-task1-ai-denoising-audio-enhancement.md)
- [FFmpeg 文件](https://ffmpeg.org/documentation.html)
- [Deepgram API](https://developers.deepgram.com/)



