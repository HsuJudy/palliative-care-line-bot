# Azure Speech Services API 詳細文件

## 快速開始

### 安裝

```bash
npm install microsoft-cognitiveservices-speech-sdk
```

### 基本設定

```javascript
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';

const speechConfig = sdk.SpeechConfig.fromSubscription(
  process.env.AZURE_SPEECH_KEY,
  process.env.AZURE_SPEECH_REGION // 例如: 'eastasia'
);
```

## 台語與客語辨識

### 語言代碼

- **台語（台灣）**: `zh-TW-TW` (需確認最新支援狀況)
- **客語（台灣）**: `zh-TW-HAK` (需確認最新支援狀況)
- **繁體中文（台灣，備用）**: `zh-TW`

**注意**: Azure Speech Services 對台語、客語的支援可能有限，建議先進行測試確認。

### 完整範例

```javascript
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';
import fs from 'fs';

function recognizeFromFile(audioFilePath, languageCode) {
  const speechConfig = sdk.SpeechConfig.fromSubscription(
    process.env.AZURE_SPEECH_KEY,
    process.env.AZURE_SPEECH_REGION
  );
  speechConfig.speechRecognitionLanguage = languageCode;

  const audioConfig = sdk.AudioConfig.fromWavFileInput(
    fs.readFileSync(audioFilePath)
  );

  const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);

  return new Promise((resolve, reject) => {
    recognizer.recognizeOnceAsync(
      (result) => {
        if (result.reason === sdk.ResultReason.RecognizedSpeech) {
          resolve({
            transcription: result.text,
            confidence: result.json ? JSON.parse(result.json).Confidence : null,
          });
        } else if (result.reason === sdk.ResultReason.NoMatch) {
          reject(new Error('無法辨識語音，請重新錄製'));
        } else {
          reject(new Error(result.errorDetails));
        }
        recognizer.close();
      },
      (error) => {
        recognizer.close();
        reject(error);
      }
    );
  });
}
```

## 連續辨識（Continuous Recognition）

適用於長時間錄音：

```javascript
function recognizeContinuous(audioStream, languageCode, onResult) {
  const speechConfig = sdk.SpeechConfig.fromSubscription(
    process.env.AZURE_SPEECH_KEY,
    process.env.AZURE_SPEECH_REGION
  );
  speechConfig.speechRecognitionLanguage = languageCode;

  const audioConfig = sdk.AudioConfig.fromStreamInput(audioStream);
  const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);

  recognizer.recognizing = (s, e) => {
    // 即時辨識結果
    if (e.result.reason === sdk.ResultReason.RecognizingSpeech) {
      onResult(e.result.text, false); // false = 非最終結果
    }
  };

  recognizer.recognized = (s, e) => {
    // 最終辨識結果
    if (e.result.reason === sdk.ResultReason.RecognizedSpeech) {
      onResult(e.result.text, true); // true = 最終結果
    }
  };

  recognizer.canceled = (s, e) => {
    console.error('辨識取消:', e.errorDetails);
    recognizer.stopContinuousRecognitionAsync();
  };

  recognizer.sessionStopped = (s, e) => {
    recognizer.stopContinuousRecognitionAsync();
  };

  recognizer.startContinuousRecognitionAsync();
  
  return () => {
    recognizer.stopContinuousRecognitionAsync();
  };
}
```

## 音訊格式支援

### 支援的格式

- WAV (PCM)
- MP3
- OGG
- FLAC

### 取樣率建議

- 最低: 16000 Hz
- 建議: 16000 Hz 或 44100 Hz

## 錯誤處理

```javascript
function recognizeWithErrorHandling(audioBuffer, languageCode) {
  return new Promise((resolve, reject) => {
    const speechConfig = sdk.SpeechConfig.fromSubscription(
      process.env.AZURE_SPEECH_KEY,
      process.env.AZURE_SPEECH_REGION
    );
    speechConfig.speechRecognitionLanguage = languageCode;

    const pushStream = sdk.AudioInputStream.createPushStream();
    pushStream.write(audioBuffer);
    pushStream.close();

    const audioConfig = sdk.AudioConfig.fromStreamInput(pushStream);
    const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);

    recognizer.recognizeOnceAsync(
      (result) => {
        if (result.reason === sdk.ResultReason.RecognizedSpeech) {
          resolve(result.text);
        } else if (result.reason === sdk.ResultReason.NoMatch) {
          reject(new Error('無法辨識語音，請重新錄製'));
        } else {
          reject(new Error('語音辨識失敗，請稍後再試'));
        }
        recognizer.close();
      },
      (error) => {
        recognizer.close();
        if (error.errorCode === sdk.CancellationErrorCode.ServiceError) {
          reject(new Error('語音辨識服務暫時無法使用'));
        } else {
          reject(new Error('語音辨識失敗，請稍後再試'));
        }
      }
    );
  });
}
```

## 成本考量

### 定價（2024 參考）

- 標準模式: $1 per hour
- 自訂模式: $6 per hour

### 成本優化建議

1. 使用標準模式（除非需要自訂模型）
2. 實作快取機制
3. 限制錄音長度
4. 實作請求限流

## 最佳實踐

1. **區域選擇**: 使用 `eastasia` 區域以降低延遲
2. **錯誤重試**: 實作指數退避重試機制
3. **日誌記錄**: 記錄辨識結果與錯誤（不記錄敏感資訊）
4. **測試方言支援**: 針對台語、客語進行實際測試

## 官方文件資源

### 核心文件
- **主要文件**: [Azure Speech Services Documentation](https://docs.microsoft.com/azure/cognitive-services/speech-service/)
- **快速開始**: [Quickstart: Recognize speech from a microphone](https://docs.microsoft.com/azure/cognitive-services/speech-service/quickstart-nodejs)
- **Node.js SDK**: [Speech SDK for JavaScript](https://docs.microsoft.com/azure/cognitive-services/speech-service/speech-sdk)
- **API 參考**: [REST API Reference](https://docs.microsoft.com/azure/cognitive-services/speech-service/rest-speech-to-text)

### 技術文件
- **支援語言**: [Language Support](https://docs.microsoft.com/azure/cognitive-services/speech-service/language-support)
- **音訊格式**: [Audio Input Formats](https://docs.microsoft.com/azure/cognitive-services/speech-service/how-to-use-codec-compressed-audio-input-streams)
- **最佳實踐**: [Best Practices](https://docs.microsoft.com/azure/cognitive-services/speech-service/how-to-recognize-speech)
- **錯誤處理**: [Error Handling](https://docs.microsoft.com/azure/cognitive-services/speech-service/how-to-handle-errors)

### 資源與支援
- **定價資訊**: [Pricing Information](https://azure.microsoft.com/pricing/details/cognitive-services/speech-services/)
- **配額與限制**: [Quotas and Limits](https://docs.microsoft.com/azure/cognitive-services/speech-service/speech-services-quotas-and-limits)
- **GitHub 範例**: [Azure Speech SDK Samples](https://github.com/Azure-Samples/cognitive-services-speech-sdk)
- **社群支援**: [Stack Overflow - azure-cognitive-services](https://stackoverflow.com/questions/tagged/azure-cognitive-services)

---

**最後更新**: 2024-12-19  
**注意**: Azure Speech Services 對台語、客語的支援可能有限，建議先進行測試確認實際支援狀況。

