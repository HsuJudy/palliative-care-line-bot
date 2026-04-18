# 語音辨識 API 文件

本目錄包含台灣安寧照護 LINE Bot 專案所需的語音辨識 API 文件，重點支援台語與客語。

## 目錄

- [Google Cloud Speech-to-Text](#google-cloud-speech-to-text)
- [Azure Speech Services](#azure-speech-services)
- [語言代碼參考](#語言代碼參考)
- [整合指南](#整合指南)

---

## Google Cloud Speech-to-Text

### 概述

Google Cloud Speech-to-Text 提供高準確率的語音辨識服務，支援多種語言與方言。

### 支援的台灣語言

- **繁體中文（台灣）**: `zh-TW`
- **台語（台灣）**: `zh-TW-TW` (Taiwanese Hokkien)
- **客語（台灣）**: `zh-TW-HAK` (Taiwanese Hakka)

### API 端點

```
POST https://speech.googleapis.com/v1/speech:recognize
POST https://speech.googleapis.com/v1/speech:longrunningrecognize (長時間錄音)
```

### 認證

使用 Service Account Key 或 OAuth 2.0 進行認證。

```javascript
// 環境變數設定
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account-key.json
```

### 基本使用範例

```javascript
const speech = require('@google-cloud/speech');
const client = new speech.SpeechClient();

async function recognizeSpeech(audioBuffer, languageCode) {
  const request = {
    audio: {
      content: audioBuffer.toString('base64'),
    },
    config: {
      encoding: 'WEBM_OPUS', // 或 'LINEAR16', 'MP3' 等
      sampleRateHertz: 16000,
      languageCode: languageCode, // 'zh-TW-TW' 或 'zh-TW-HAK'
      alternativeLanguageCodes: ['zh-TW'], // 備用語言
    },
  };

  const [response] = await client.recognize(request);
  return response.results
    .map(result => result.alternatives[0].transcript)
    .join('\n');
}
```

### 語言代碼

- `zh-TW-TW`: 台語（台灣）
- `zh-TW-HAK`: 客語（台灣）
- `zh-TW`: 繁體中文（台灣，備用）

### 官方文件連結

- **主要文件**: [Google Cloud Speech-to-Text Documentation](https://cloud.google.com/speech-to-text/docs)
- **快速開始**: [Quickstart Guide](https://cloud.google.com/speech-to-text/docs/quickstart-client-libraries)
- **支援語言**: [Language Support List](https://cloud.google.com/speech-to-text/docs/languages)
- **Node.js SDK**: [@google-cloud/speech npm package](https://www.npmjs.com/package/@google-cloud/speech)
- **API 參考**: [REST API Reference](https://cloud.google.com/speech-to-text/docs/reference/rest)
- **定價**: [Pricing Information](https://cloud.google.com/speech-to-text/pricing)
- **最佳實踐**: [Best Practices Guide](https://cloud.google.com/speech-to-text/docs/best-practices)

---

## Azure Speech Services

### 概述

Azure Cognitive Services Speech 提供語音辨識與語音合成服務。

### 支援的台灣語言

- **繁體中文（台灣）**: `zh-TW`
- **台語（台灣）**: `zh-TW-TW` (需確認最新支援狀況)
- **客語（台灣）**: `zh-TW-HAK` (需確認最新支援狀況)

### API 端點

```
POST https://{region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1
```

### 認證

使用 Subscription Key 或 Azure AD 進行認證。

```javascript
// 環境變數設定
AZURE_SPEECH_KEY=your-subscription-key
AZURE_SPEECH_REGION=your-region (例如: eastasia)
```

### 基本使用範例

```javascript
const sdk = require('microsoft-cognitiveservices-speech-sdk');

function recognizeSpeech(audioStream, languageCode) {
  const speechConfig = sdk.SpeechConfig.fromSubscription(
    process.env.AZURE_SPEECH_KEY,
    process.env.AZURE_SPEECH_REGION
  );
  speechConfig.speechRecognitionLanguage = languageCode;

  const audioConfig = sdk.AudioConfig.fromStreamInput(audioStream);
  const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);

  return new Promise((resolve, reject) => {
    recognizer.recognizeOnceAsync(
      (result) => {
        if (result.reason === sdk.ResultReason.RecognizedSpeech) {
          resolve(result.text);
        } else {
          reject(new Error(result.errorDetails));
        }
      },
      (error) => reject(error)
    );
  });
}
```

### 官方文件連結

- **主要文件**: [Azure Speech Services Documentation](https://docs.microsoft.com/azure/cognitive-services/speech-service/)
- **快速開始**: [Quickstart: Node.js](https://docs.microsoft.com/azure/cognitive-services/speech-service/quickstart-nodejs)
- **支援語言**: [Language Support](https://docs.microsoft.com/azure/cognitive-services/speech-service/language-support)
- **Node.js SDK**: [Speech SDK for JavaScript](https://docs.microsoft.com/azure/cognitive-services/speech-service/speech-sdk)
- **API 參考**: [REST API Reference](https://docs.microsoft.com/azure/cognitive-services/speech-service/rest-speech-to-text)
- **定價**: [Pricing Information](https://azure.microsoft.com/pricing/details/cognitive-services/speech-services/)
- **範例程式碼**: [GitHub Samples](https://github.com/Azure-Samples/cognitive-services-speech-sdk)

---

## 語言代碼參考

### 台灣語言代碼對照表

| 語言 | Google Cloud | Azure Speech | 備註 |
|------|--------------|--------------|------|
| 繁體中文（台灣） | `zh-TW` | `zh-TW` | 標準支援 |
| 台語（台灣） | `zh-TW-TW` | `zh-TW-TW` | 需確認支援狀況 |
| 客語（台灣） | `zh-TW-HAK` | `zh-TW-HAK` | 需確認支援狀況 |

### 注意事項

1. **語言代碼可能變更**: 各 API 提供商的語言代碼可能隨版本更新而變更，請定期查閱最新文件。
2. **方言支援**: 台語與客語的方言支援可能有限，建議測試實際使用場景。
3. **準確率**: 方言辨識準確率可能低於標準語言，建議提供備用語言選項。

---

## 整合指南

### 選擇 API 提供商

**建議考量因素：**
1. **成本**: 比較各提供商的定價方案
2. **準確率**: 針對台語、客語的實際測試結果
3. **延遲**: API 回應時間
4. **支援**: 技術支援與文件完整性

### 實作建議

1. **環境變數管理**: 所有 API Key 必須儲存於 `.env`，不得硬編碼
2. **錯誤處理**: 實作完善的錯誤處理與重試機制
3. **快取機制**: 可考慮快取常見語音的辨識結果（需注意隱私）
4. **限流**: 實作 API 呼叫限流，避免超額費用

### 測試策略

1. **準確率測試**: 使用真實台語、客語語音進行測試
2. **延遲測試**: 測試不同長度語音的辨識時間
3. **錯誤處理測試**: 測試網路錯誤、API 錯誤等情況
4. **跨瀏覽器測試**: 測試不同瀏覽器的錄音功能

---

## 相關文件

- [LINE Messaging API 文件](../line-api/README.md)
- [LIFF 文件](../line-api/liff/README.md)
- [MediaRecorder API 文件](../web-apis/mediarecorder-api.md)
- [專案 README](../README.md)

## 重要注意事項

### 語言支援確認

⚠️ **重要**: 台語（`zh-TW-TW`）與客語（`zh-TW-HAK`）的支援狀況可能因 API 提供商而異：

1. **Google Cloud Speech-to-Text**: 
   - 需確認最新版本是否支援 `zh-TW-TW` 和 `zh-TW-HAK`
   - 建議先進行小規模測試驗證準確率
   - 參考: [Language Support List](https://cloud.google.com/speech-to-text/docs/languages)

2. **Azure Speech Services**:
   - 需確認最新版本是否支援 `zh-TW-TW` 和 `zh-TW-HAK`
   - 建議先進行小規模測試驗證準確率
   - 參考: [Language Support](https://docs.microsoft.com/azure/cognitive-services/speech-service/language-support)

3. **備用方案**:
   - 如果官方 API 不支援，可考慮使用開源模型（如 Whisper）進行本地部署
   - 參考: [Whisper-Hakka Project](https://github.com/yfliao/whisper-hakka)

### 實作建議

1. **測試優先**: 在正式整合前，先進行小規模測試驗證準確率
2. **備用語言**: 設定 `alternativeLanguageCodes` 為 `zh-TW` 作為備用
3. **用戶回饋**: 收集用戶回饋，持續優化辨識準確率
4. **成本監控**: 監控 API 使用成本，實作快取機制降低費用

---

**最後更新**: 2024-12-19  
**維護者**: 安寧照護 LINE Bot 開發團隊

