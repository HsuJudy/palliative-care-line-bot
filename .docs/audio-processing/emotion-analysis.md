# 情緒分析技術文件

> **注意：** 本文件為技術參考指南，整合多個官方文件來源。如需最新資訊，請直接參考各服務的官方文件。

## 概述

本文件說明情緒分析技術，用於分析遺言錄製中的情緒狀態。內容整合自以下官方文件來源：

- [OpenAI GPT-4 Documentation](https://platform.openai.com/docs/models/gpt-4)
- [AssemblyAI Sentiment Analysis](https://www.assemblyai.com/docs/guides/sentiment-analysis)
- [Transformers.js Documentation](https://huggingface.co/docs/transformers.js)

## 技術選項

### 1. 使用轉錄文字進行情緒分析（NLP-based）

**優點:**
- 成本較低
- 可完全控制
- 隱私保護

**缺點:**
- 可能遺漏音調、語速等資訊
- 需要訓練模型或使用預訓練模型

**適用場景:**
- 預算有限
- 隱私要求高
- 有充足計算資源

### 2. 使用音訊特徵進行情緒分析（Audio-based）

**優點:**
- 可捕捉音調、語速、停頓等資訊
- 更準確的情緒分析

**缺點:**
- 需要專業音訊處理
- 成本較高

**適用場景:**
- 需要高準確率
- 預算充足

### 3. 整合方案（文字 + 音訊）

**優點:**
- 最準確的情緒分析
- 可捕捉多種情緒線索

**缺點:**
- 成本最高
- 處理時間較長

**適用場景:**
- 需要最高準確率
- 預算充足

## 推薦方案

**開發階段：** 使用轉錄文字 + OpenAI GPT-4（快速開發）
**生產階段：** 整合方案（文字 + 音訊，使用 AssemblyAI 或自建模型）

## 實作範例

### 使用 OpenAI GPT-4 進行情緒分析

```javascript
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function analyzeEmotion(transcriptionText) {
  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: `你是一個專業的情緒分析專家，專門分析安寧照護情境下的遺言錄製。
請分析以下文字的情緒狀態，並提供：
1. 整體情緒分佈（平靜、感激、愛、希望、不捨等）
2. 情緒時間軸（每 30 秒的情緒變化）
3. 關鍵時刻（情緒最強烈的時刻）
4. 情緒總結（一段話描述整體情緒）

請使用繁體中文回應，並以 JSON 格式輸出。`,
      },
      {
        role: 'user',
        content: transcriptionText,
      },
    ],
    response_format: { type: 'json_object' },
  });
  
  return JSON.parse(response.choices[0].message.content);
}
```

### 使用 AssemblyAI 進行情緒分析

```javascript
import { AssemblyAI } from 'assemblyai';

const client = new AssemblyAI({
  apiKey: process.env.ASSEMBLYAI_API_KEY,
});

async function analyzeEmotion(audioFile) {
  const transcript = await client.transcripts.transcribe({
    audio: audioFile,
    language_code: 'zh',
    sentiment_analysis: true,
    entity_detection: true,
    // 情緒分析選項
    auto_chapters: true,
    summarization: true,
  });
  
  return {
    overallEmotions: transcript.sentiment_analysis_results,
    emotionTimeline: transcript.chapters,
    summary: transcript.summary,
  };
}
```

### 使用本地模型（@xenova/transformers）

```javascript
import { pipeline } from '@xenova/transformers';

const emotionClassifier = await pipeline(
  'text-classification',
  'Xenova/distilbert-base-uncased-finetuned-emotion'
);

async function analyzeEmotion(transcriptionText) {
  const result = await emotionClassifier(transcriptionText);
  return result;
}
```

## 情緒標籤定義

### 安寧照護情境情緒標籤

```javascript
const emotionLabels = [
  {
    label: 'calm',
    labelZhTw: '平靜',
    category: 'neutral',
    description: '平靜、安詳的情緒',
  },
  {
    label: 'grateful',
    labelZhTw: '感激',
    category: 'positive',
    description: '感謝、感恩的情緒',
  },
  {
    label: 'love',
    labelZhTw: '愛',
    category: 'caring',
    description: '愛、關懷的情緒',
  },
  {
    label: 'hope',
    labelZhTw: '希望',
    category: 'positive',
    description: '希望、期待的情緒',
  },
  {
    label: 'nostalgia',
    labelZhTw: '不捨',
    category: 'caring',
    description: '不捨、懷念的情緒',
  },
  {
    label: 'peaceful',
    labelZhTw: '安詳',
    category: 'neutral',
    description: '安詳、寧靜的情緒',
  },
];
```

## 情緒時間軸

```javascript
function generateEmotionTimeline(transcription, emotionAnalysis) {
  const timeline = [];
  const segmentDuration = 30; // 每 30 秒一個時間點
  
  transcription.segments.forEach((segment, index) => {
    const timestamp = segment.start;
    const emotions = emotionAnalysis.segments[index]?.emotions || [];
    
    timeline.push({
      timestamp,
      text: segment.text,
      emotions: emotions.map(e => ({
        label: e.label,
        score: e.score,
      })),
    });
  });
  
  return timeline;
}
```

## 關鍵時刻識別

```javascript
function identifyKeyMoments(emotionTimeline) {
  const keyMoments = [];
  
  emotionTimeline.forEach((entry, index) => {
    // 找出情緒分數最高的時刻
    const maxEmotion = entry.emotions.reduce((a, b) => 
      a.score > b.score ? a : b
    );
    
    if (maxEmotion.score > 0.8) {
      keyMoments.push({
        timestamp: entry.timestamp,
        text: entry.text,
        emotion: maxEmotion.label,
        significance: maxEmotion.score > 0.9 ? 'high' : 'medium',
      });
    }
  });
  
  return keyMoments.sort((a, b) => b.significance.localeCompare(a.significance));
}
```

## 情緒分析報告生成

```javascript
function generateEmotionReport(emotionAnalysis) {
  const { overallEmotions, emotionTimeline, keyMoments } = emotionAnalysis;
  
  // 計算整體情緒分佈
  const emotionDistribution = calculateEmotionDistribution(overallEmotions);
  
  // 生成情緒總結
  const summary = generateEmotionSummary(emotionDistribution, keyMoments);
  
  return {
    overallEmotions: emotionDistribution,
    emotionTimeline,
    keyMoments,
    summary,
  };
}
```

## 參考資源

- [OpenAI GPT-4 Documentation](https://platform.openai.com/docs/models/gpt-4)
- [AssemblyAI Sentiment Analysis](https://www.assemblyai.com/docs/guides/sentiment-analysis)
- [Transformers.js Documentation](https://huggingface.co/docs/transformers.js)
- [Emotion Recognition Research](https://www.researchgate.net/topic/Emotion-Recognition)

