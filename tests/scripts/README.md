# FormoSpeech 測試腳本

本目錄包含 FormoSpeech 相關的測試腳本。

## 📋 測試腳本

### 0. 測試環境檢查 (`check-test-readiness.js`)

快速檢查測試環境是否準備就緒。

**使用方法**:
```bash
node tests/scripts/check-test-readiness.js
```

**檢查項目**:
- Node.js 版本
- 依賴套件（@xenova/transformers）
- 測試樣本數量
- 環境變數設定
- 模型快取狀態

**建議**: 在執行其他測試前先執行此腳本。

---

### 1. 準確率測試 (`formospeech-accuracy-test.js`)

測試 FormoSpeech 對台語和客語的辨識準確率。

**使用方法**:
```bash
# 測試台語和客語（需要準備測試樣本）
node tests/scripts/formospeech-accuracy-test.js

# 只測試台語
node tests/scripts/formospeech-accuracy-test.js --language=nan

# 只測試客語
node tests/scripts/formospeech-accuracy-test.js --language=hak

# 指定測試樣本目錄
node tests/scripts/formospeech-accuracy-test.js --samples-dir=/path/to/samples
```

**測試樣本準備**:
1. 建立目錄結構：
   ```
   storage/test-samples/
   ├── taiwanese/
   │   ├── sample1.mp3
   │   ├── sample1.txt  (預期轉錄文字)
   │   ├── sample2.mp3
   │   ├── sample2.txt
   │   └── ...
   └── hakka/
       ├── sample1.mp3
       ├── sample1.txt
       └── ...
   ```

2. 每個音訊檔案需要對應的 `.txt` 檔案，包含預期的轉錄文字。

3. 建議至少準備 10 個測試樣本（每種語言）。

**輸出範例**:
```
🧪 開始測試 FormoSpeech 台語 辨識準確率

📊 找到 10 個測試樣本

[1/10] 測試: sample1.mp3
  ✅ 準確率: 92% (處理時間: 3s)

...

📊 測試摘要 (台語)
============================================================
總樣本數: 10
平均準確率: 87%
目標準確率: 85%
測試結果: ✅ 通過
```

---

### 2. 效能測試 (`formospeech-performance-test.js`)

測試 FormoSpeech 模型載入時間、記憶體使用和轉錄效能。

**使用方法**:
```bash
# 使用預設測試音訊檔案
node tests/scripts/formospeech-performance-test.js

# 指定測試音訊檔案
node tests/scripts/formospeech-performance-test.js --audio-file=/path/to/audio.mp3
```

**測試項目**:
- 模型載入時間
- 記憶體使用（RSS, Heap）
- 單次轉錄處理時間
- 多次轉錄效能（模型已快取）

**輸出範例**:
```
🚀 FormoSpeech 效能測試

============================================================
🔄 測試模型載入效能...

模型 ID: formospeech/whisper-large-v3-taiwanese-hakka
載入時間: 45 秒

📊 模型載入效能結果
============================================================
載入時間: 45 秒
記憶體使用:
  RSS: 3200 MB (+2800 MB)
  Heap Total: 1500 MB (+1200 MB)
  Heap Used: 1200 MB (+1000 MB)

📊 單次轉錄效能結果
============================================================
處理時間: 5 秒
轉錄長度: 150 字元
音訊長度: 10 秒
準確度: 90%
```

---

## 🧪 端到端測試

端到端測試需要在 LINE 內建瀏覽器中手動執行。請參考：
- `tests/integration/voice-input-e2e-guide.md` - 詳細測試指南

---

## 📊 測試結果記錄

測試完成後，請記錄結果到：
- `.cursor/SPRINT5_UI_INTEGRATION_STATUS.md`
- 更新 `AGENT-005-sprint5-liff-ui.md` 的完成檢查清單

---

## ⚠️ 注意事項

1. **模型載入時間**: 首次載入模型可能需要 30-60 秒，後續使用會快很多。
2. **記憶體需求**: FormoSpeech 模型需要約 3-4GB RAM，確保系統有足夠記憶體。
3. **測試樣本**: 準確率測試需要真實的語音樣本，建議使用清晰的錄音。
4. **環境變數**: 確保 `FORMOSPEECH_DEVICE` 環境變數已設定（cpu 或 cuda）。

---

**最後更新**: 2025-01-24

