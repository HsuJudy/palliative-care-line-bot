# AI 音訊降噪與音質增強技術文件

> **注意：** 本文件為技術參考指南，整合多個官方文件來源。如需最新資訊，請直接參考各服務的官方文件。

## 概述

本文件說明 AI 驅動的音訊降噪與音質增強技術，用於提升遺言錄製品質。內容整合自以下官方文件來源：

- [OpenAI Whisper API Documentation](https://platform.openai.com/docs/guides/speech-to-text)
- [Deepgram Documentation](https://developers.deepgram.com/)
- [AssemblyAI Documentation](https://www.assemblyai.com/docs)

## 技術選項

### 1. Deepgram

**優點:**
- 提供 Speech-to-Text + 降噪整合服務
- API 簡單易用
- 支援即時處理
- 成本：$0.0043/分鐘

**缺點:**
- 降噪效果可能不如專業降噪工具
- 主要專注於轉錄，降噪為附加功能

**適用場景:**
- 需要轉錄 + 降噪整合
- 預算有限
- 快速開發

### 2. AssemblyAI

**優點:**
- 提供轉錄 + 降噪 + 情緒分析整合
- 高準確率
- 支援多語言

**缺點:**
- 成本較高：$0.00025/秒（約 $0.015/分鐘）
- API 較複雜

**適用場景:**
- 需要完整功能（轉錄 + 降噪 + 情緒分析）
- 預算充足
- 高品質要求

### 3. OpenAI Whisper

**優點:**
- 高準確率轉錄
- 支援多語言
- 成本：$0.006/分鐘

**缺點:**
- 不提供降噪功能，需額外整合
- 主要專注於轉錄

**適用場景:**
- 需要高準確率轉錄
- 降噪可透過其他工具處理

### 4. 本地模型（@xenova/transformers）

**優點:**
- 無 API 成本
- 完全控制
- 隱私保護

**缺點:**
- 需要較強計算資源
- 開發複雜度高
- 品質可能不如雲端服務

**適用場景:**
- 預算極有限
- 隱私要求極高
- 有充足計算資源

## 推薦方案

**開發階段：** Deepgram（快速開發，成本低）
**生產階段：** AssemblyAI（完整功能，高品質）

## 實作範例

### 使用 Deepgram

```javascript
import { createClient } from '@deepgram/sdk';

const deepgram = createClient(process.env.DEEPGRAM_API_KEY);

async function denoiseAudio(audioFile) {
  const response = await deepgram.listen.prerecorded.transcribeFile(
    audioFile,
    {
      model: 'nova-2',
      language: 'zh-TW',
      smart_format: true,
      punctuate: true,
      diarize: false,
      // 降噪選項
      enhance: true,
      multichannel: false,
    }
  );
  
  return response;
}
```

### 使用 AssemblyAI

```javascript
import { AssemblyAI } from 'assemblyai';

const client = new AssemblyAI({
  apiKey: process.env.ASSEMBLYAI_API_KEY,
});

async function processAudio(audioFile) {
  const transcript = await client.transcripts.transcribe({
    audio: audioFile,
    language_code: 'zh',
    // 降噪與增強選項
    audio_start_from: 0,
    audio_end_at: null,
    punctuate: true,
    format_text: true,
    // 情緒分析（Task 2.2）
    sentiment_analysis: true,
    entity_detection: true,
  });
  
  return transcript;
}
```

## 音訊格式處理

### 使用 fluent-ffmpeg

```javascript
import ffmpeg from 'fluent-ffmpeg';

async function convertAudioFormat(inputPath, outputPath, format = 'wav') {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .toFormat(format)
      .audioCodec('pcm_s16le')
      .audioFrequency(16000) // 16kHz 適合語音
      .audioChannels(1) // 單聲道
      .on('end', resolve)
      .on('error', reject)
      .save(outputPath);
  });
}
```

## 品質評估指標

### SNR (Signal-to-Noise Ratio)

```javascript
function calculateSNR(signal, noise) {
  const signalPower = calculatePower(signal);
  const noisePower = calculatePower(noise);
  return 10 * Math.log10(signalPower / noisePower);
}
```

### PESQ (Perceptual Evaluation of Speech Quality)

- 使用專業工具評估（如 PESQ 軟體）
- 目標：處理後 PESQ > 3.5（良好品質）

## 效能優化

1. **批次處理：** 使用 Queue System（Bull）處理大量音訊
2. **並發控制：** 限制同時處理數量（避免資源耗盡）
3. **快取機制：** 快取處理結果（避免重複處理）
4. **Stream 處理：** 使用 Stream 處理大檔案（避免記憶體溢出）

## 參考資源

- [Deepgram Documentation](https://developers.deepgram.com/)
- [AssemblyAI Documentation](https://www.assemblyai.com/docs)
- [OpenAI Whisper API](https://platform.openai.com/docs/guides/speech-to-text)
- [FFmpeg Documentation](https://ffmpeg.org/documentation.html)

