# 語音轉文字（Speech-to-Text）技術文件

> **注意：** 本文件為技術參考指南，整合多個官方文件來源。如需最新資訊，請直接參考各服務的官方文件。

## 概述

本文件說明語音轉文字技術，用於將遺言錄音轉換為文字逐字稿。內容整合自以下官方文件來源：

- [OpenAI Whisper API Documentation](https://platform.openai.com/docs/guides/speech-to-text)
- [Google Cloud Speech-to-Text Documentation](https://cloud.google.com/speech-to-text/docs)
- [Deepgram Documentation](https://developers.deepgram.com/)
- [AssemblyAI Documentation](https://www.assemblyai.com/docs)

## 技術選項

### 1. OpenAI Whisper API

**優點:**
- 高準確率（> 90%）
- 支援多語言（繁體中文、台語、客語）
- 成本：$0.006/分鐘
- API 簡單易用

**缺點:**
- 處理時間較長（約錄音時長的 1.5 倍）
- 不提供即時轉錄

**適用場景:**
- 需要高準確率
- 支援多語言
- 可接受處理時間

### 2. Google Cloud Speech-to-Text

**優點:**
- 高準確率（> 90%）
- 支援多語言
- 提供即時轉錄

**缺點:**
- 成本較高：$0.006/15秒（約 $0.024/分鐘）
- API 較複雜

**適用場景:**
- 需要即時轉錄
- 預算充足

### 3. Deepgram

**優點:**
- 快速處理
- 成本：$0.0043/分鐘
- 支援即時轉錄

**缺點:**
- 準確率可能略低於 Whisper
- 多語言支援較有限

**適用場景:**
- 需要快速處理
- 預算有限

### 4. AssemblyAI

**優點:**
- 高準確率
- 提供轉錄 + 情緒分析整合
- 支援多語言

**缺點:**
- 成本較高：$0.00025/秒（約 $0.015/分鐘）

**適用場景:**
- 需要轉錄 + 情緒分析整合
- 預算充足

## 推薦方案

**開發階段：** OpenAI Whisper API（高準確率，成本合理）
**生產階段：** OpenAI Whisper API 或 AssemblyAI（根據需求選擇）

## 實作範例

### 使用 OpenAI Whisper API

```javascript
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function transcribeAudio(audioFile) {
  const transcription = await openai.audio.transcriptions.create({
    file: audioFile,
    model: 'whisper-1',
    language: 'zh', // 繁體中文
    response_format: 'verbose_json',
    timestamp_granularities: ['segment'],
  });
  
  return transcription;
}
```

### 使用 Google Cloud Speech-to-Text

```javascript
import speech from '@google-cloud/speech';

const client = new speech.SpeechClient();

async function transcribeAudio(audioFile) {
  const config = {
    encoding: 'LINEAR16',
    sampleRateHertz: 16000,
    languageCode: 'zh-TW',
    enableAutomaticPunctuation: true,
    enableWordTimeOffsets: true,
  };
  
  const audio = {
    content: audioFile,
  };
  
  const [response] = await client.recognize({ config, audio });
  return response;
}
```

## 轉錄文字格式化

### 自動段落分割

```javascript
function formatTranscription(rawText) {
  // 根據停頓時間分割段落
  const sentences = rawText.split(/[。！？]/);
  const paragraphs = [];
  let currentParagraph = [];
  
  sentences.forEach((sentence, index) => {
    currentParagraph.push(sentence.trim());
    
    // 每 3-5 句形成一段落
    if (currentParagraph.length >= 3 || index === sentences.length - 1) {
      paragraphs.push(currentParagraph.join('。') + '。');
      currentParagraph = [];
    }
  });
  
  return paragraphs.join('\n\n');
}
```

### 標點符號補全

```javascript
function addPunctuation(text) {
  // 使用簡單規則補全標點
  text = text.replace(/([^，。！？])([，。！？])/g, '$1$2');
  text = text.replace(/([^，。！？])$/g, '$1。');
  return text;
}
```

## 多語言支援

### 語言偵測

```javascript
async function detectLanguage(audioFile) {
  // 使用 OpenAI Whisper 語言偵測
  const transcription = await openai.audio.transcriptions.create({
    file: audioFile,
    model: 'whisper-1',
    language: null, // 自動偵測
  });
  
  return transcription.language; // 'zh', 'nan', 'hak', etc.
}
```

### 語言對應

```javascript
const languageMap = {
  'zh': 'zh-TW', // 繁體中文
  'nan': 'nan-TW', // 台語
  'hak': 'hak-TW', // 客語
  'en': 'en-US', // 英文
};
```

## 品質評估

### 信心分數（Confidence Score）

```javascript
function calculateConfidence(transcription) {
  // 使用轉錄服務提供的信心分數
  // 或根據文字品質計算
  const avgWordConfidence = transcription.words
    .map(w => w.confidence)
    .reduce((a, b) => a + b, 0) / transcription.words.length;
  
  return avgWordConfidence;
}
```

## 效能優化

1. **批次處理：** 使用 Queue System（Bull）處理大量轉錄
2. **並發控制：** 限制同時轉錄數量（避免 API 限制）
3. **快取機制：** 快取轉錄結果（避免重複轉錄）
4. **Stream 處理：** 使用 Stream 處理大檔案

## 參考資源

- [OpenAI Whisper API Documentation](https://platform.openai.com/docs/guides/speech-to-text)
- [Google Cloud Speech-to-Text Documentation](https://cloud.google.com/speech-to-text/docs)
- [Deepgram Documentation](https://developers.deepgram.com/)
- [AssemblyAI Documentation](https://www.assemblyai.com/docs)

