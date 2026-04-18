# Google Cloud Speech-to-Text API 詳細文件

## 快速開始

### 安裝

```bash
npm install @google-cloud/speech
```

### 基本設定

```javascript
import speech from '@google-cloud/speech';

const client = new speech.SpeechClient({
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
  projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
});
```

## 台語與客語辨識

### 語言代碼

- **台語（台灣）**: `zh-TW-TW`
- **客語（台灣）**: `zh-TW-HAK`
- **繁體中文（台灣，備用）**: `zh-TW`

### 完整範例

```javascript
import fs from 'fs';
import speech from '@google-cloud/speech';

const client = new speech.SpeechClient();

async function recognizeTaiwanese(audioFilePath) {
  const audioBytes = fs.readFileSync(audioFilePath).toString('base64');

  const request = {
    audio: {
      content: audioBytes,
    },
    config: {
      encoding: 'LINEAR16', // 或 'WEBM_OPUS', 'MP3'
      sampleRateHertz: 16000,
      languageCode: 'zh-TW-TW', // 台語
      alternativeLanguageCodes: ['zh-TW'], // 備用語言
      enableAutomaticPunctuation: true,
      enableWordTimeOffsets: true,
      model: 'latest_long', // 長時間錄音使用
    },
  };

  try {
    const [response] = await client.recognize(request);
    const transcription = response.results
      .map(result => result.alternatives[0].transcript)
      .join('\n');
    
    return {
      transcription,
      confidence: response.results[0].alternatives[0].confidence,
    };
  } catch (error) {
    console.error('語音辨識錯誤:', error);
    throw error;
  }
}
```

## 長時間錄音（Long-Running Recognition）

對於超過 60 秒的錄音，使用 `longRunningRecognize`：

```javascript
async function recognizeLongAudio(audioFilePath, languageCode) {
  const audioBytes = fs.readFileSync(audioFilePath).toString('base64');

  const request = {
    audio: {
      content: audioBytes,
    },
    config: {
      encoding: 'LINEAR16',
      sampleRateHertz: 16000,
      languageCode: languageCode,
      alternativeLanguageCodes: ['zh-TW'],
    },
  };

  const [operation] = await client.longRunningRecognize(request);
  const [response] = await operation.promise();

  return response.results
    .map(result => result.alternatives[0].transcript)
    .join('\n');
}
```

## 串流辨識（Streaming Recognition）

適用於即時語音辨識：

```javascript
import { PassThrough } from 'stream';

function createRecognizeStream(languageCode) {
  const recognizeStream = client
    .streamingRecognize({
      config: {
        encoding: 'LINEAR16',
        sampleRateHertz: 16000,
        languageCode: languageCode,
        alternativeLanguageCodes: ['zh-TW'],
      },
      interimResults: true, // 即時結果
    })
    .on('error', console.error)
    .on('data', (data) => {
      if (data.results[0] && data.results[0].isFinalTranscript) {
        console.log('辨識結果:', data.results[0].alternatives[0].transcript);
      }
    });

  return recognizeStream;
}
```

## 音訊格式支援

### 支援的編碼格式

- `LINEAR16` (PCM 16-bit)
- `FLAC`
- `MULAW`
- `AMR`
- `AMR_WB`
- `OGG_OPUS`
- `SPEEX_WITH_HEADER_BYTE`
- `WEBM_OPUS`
- `MP3`

### 取樣率建議

- 最低: 16000 Hz
- 建議: 16000 Hz 或 44100 Hz

## 錯誤處理

```javascript
async function recognizeWithErrorHandling(audioBuffer, languageCode) {
  try {
    const [response] = await client.recognize({
      audio: { content: audioBuffer.toString('base64') },
      config: {
        encoding: 'LINEAR16',
        sampleRateHertz: 16000,
        languageCode: languageCode,
      },
    });

    if (response.results.length === 0) {
      throw new Error('無法辨識語音，請重新錄製');
    }

    return response.results[0].alternatives[0].transcript;
  } catch (error) {
    if (error.code === 3) {
      throw new Error('音訊格式不支援');
    } else if (error.code === 4) {
      throw new Error('語音辨識服務暫時無法使用');
    } else {
      throw new Error('語音辨識失敗，請稍後再試');
    }
  }
}
```

## 成本考量

### 定價（2024 參考）

- 標準模式: $0.006 per 15 seconds
- 增強模式: $0.009 per 15 seconds

### 成本優化建議

1. 使用標準模式（除非需要更高準確率）
2. 實作快取機制（避免重複辨識相同語音）
3. 限制錄音長度（建議最大 5 分鐘）
4. 實作請求限流

## 最佳實踐

1. **使用備用語言**: 設定 `alternativeLanguageCodes` 提升辨識準確率
2. **音訊預處理**: 確保音訊品質良好（降噪、音量標準化）
3. **錯誤重試**: 實作指數退避重試機制
4. **日誌記錄**: 記錄辨識結果與錯誤（不記錄敏感資訊）

## 官方文件資源

### 核心文件
- **主要文件**: [Google Cloud Speech-to-Text Documentation](https://cloud.google.com/speech-to-text/docs)
- **快速開始**: [Quickstart: Using Client Libraries](https://cloud.google.com/speech-to-text/docs/quickstart-client-libraries)
- **Node.js 客戶端**: [@google-cloud/speech npm package](https://www.npmjs.com/package/@google-cloud/speech)
- **API 參考**: [REST API Reference](https://cloud.google.com/speech-to-text/docs/reference/rest)

### 技術文件
- **支援語言**: [Language Support List](https://cloud.google.com/speech-to-text/docs/languages)
- **音訊格式**: [Audio Encoding Guide](https://cloud.google.com/speech-to-text/docs/encoding)
- **最佳實踐**: [Best Practices Guide](https://cloud.google.com/speech-to-text/docs/best-practices)
- **錯誤處理**: [Error Handling Guide](https://cloud.google.com/speech-to-text/docs/error-handling)

### 資源與支援
- **定價資訊**: [Pricing Information](https://cloud.google.com/speech-to-text/pricing)
- **配額與限制**: [Quotas and Limits](https://cloud.google.com/speech-to-text/quotas)
- **GitHub 範例**: [Google Cloud Speech-to-Text Samples](https://github.com/googleapis/nodejs-speech)
- **社群支援**: [Stack Overflow - google-cloud-speech](https://stackoverflow.com/questions/tagged/google-cloud-speech)

---

**最後更新**: 2024-12-19

