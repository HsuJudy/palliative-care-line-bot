# Sprint 5 UI 整合測試執行指南

**日期**: 2025-01-24  
**任務**: TASK-005 測試與驗證

---

## ✅ 測試準備檢查清單

在執行測試前，請確認：

- [ ] Node.js 版本 ≥ 18（當前: `node --version`）
- [ ] 已安裝所有依賴（`npm install`）
- [ ] 環境變數已設定（`.env` 檔案）
- [ ] FormoSpeech 模型可載入（首次需要下載）
- [ ] 測試樣本已準備（準確率測試需要）
- [ ] 系統有足夠記憶體（至少 4GB 可用）

**快速檢查**:
```bash
# 檢查 Node.js 版本
node --version

# 檢查依賴
npm list @xenova/transformers

# 檢查測試樣本
ls storage/test-samples/taiwanese/
ls storage/test-samples/hakka/
```

---

## 🔍 測試環境檢查

**快速檢查測試環境**:
```bash
node tests/scripts/check-test-readiness.js
```

此腳本會檢查：
- Node.js 版本
- 依賴套件
- 測試樣本數量
- 環境變數設定
- 模型快取狀態

---

## 🚀 快速開始

### 1. 端到端測試（LINE 內建瀏覽器）

**步驟**:
1. 開啟測試指南：`tests/integration/voice-input-e2e-guide.md`
2. 在 LINE 應用程式中開啟 LIFF 頁面
3. 按照指南執行測試場景
4. 記錄測試結果

**注意**: 此測試需要真實的 LINE 環境，無法自動化執行。

---

### 2. FormoSpeech 準確率驗證

**前置準備**:
```bash
# 1. 準備測試樣本目錄（已自動建立）
# storage/test-samples/taiwanese/
# storage/test-samples/hakka/

# 2. 放置音訊檔案和對應的文字檔案
# 範例：
#   storage/test-samples/taiwanese/sample1.mp3  (音訊檔案)
#   storage/test-samples/taiwanese/sample1.txt  (預期轉錄文字，繁體中文)
#   storage/test-samples/taiwanese/sample2.mp3
#   storage/test-samples/taiwanese/sample2.txt
#   ...

# 建議至少準備 10 個測試樣本（每種語言）
```

**執行測試**:
```bash
# 測試台語和客語
node tests/scripts/formospeech-accuracy-test.js

# 只測試台語
node tests/scripts/formospeech-accuracy-test.js --language=nan

# 只測試客語
node tests/scripts/formospeech-accuracy-test.js --language=hak

# 指定測試樣本目錄
node tests/scripts/formospeech-accuracy-test.js --samples-dir=/path/to/samples
```

**預期輸出**:
- 每個樣本的準確率
- 平均準確率
- 是否達到目標（≥ 85%）
- 詳細測試結果

**注意**: 如果沒有測試樣本，腳本會顯示友善的錯誤訊息和準備指南。

---

### 3. 效能測試

**執行測試**:
```bash
# 使用預設測試音訊檔案（storage/test/test-audio.mp3）
node tests/scripts/formospeech-performance-test.js

# 指定測試音訊檔案
node tests/scripts/formospeech-performance-test.js --audio-file=/path/to/audio.mp3
```

**測試項目**:
- 模型載入時間（首次載入）
- 記憶體使用（RSS, Heap Total, Heap Used, External）
- 單次轉錄處理時間
- 多次轉錄效能（模型已快取）
- 效能建議

**注意**: 
- 首次執行會下載模型（約 1.5GB），需要網路連線
- 模型載入可能需要 30-60 秒
- 如果測試音訊檔案不存在，腳本會使用模擬測試

---

## 📊 測試結果記錄

測試完成後，請更新以下文件：

1. **`.cursor/SPRINT5_UI_INTEGRATION_STATUS.md`**
   - 更新測試結果
   - 記錄準確率數據
   - 記錄效能數據

2. **`.cursor/agents/AGENT-005-sprint5-liff-ui.md`**
   - 更新完成檢查清單
   - 標記已完成的測試項目

3. **`.cursor/PM_DASHBOARD.md`**
   - 更新 Sprint 5 狀態
   - 記錄測試結果

---

## ⚠️ 注意事項

1. **模型載入**: 首次載入模型可能需要 30-60 秒
2. **記憶體需求**: 確保系統有至少 4GB 可用記憶體
3. **測試樣本**: 準確率測試需要真實的語音樣本
4. **環境變數**: 確認 `FORMOSPEECH_DEVICE` 已設定

---

## 🔍 故障排除

### 模型載入失敗
- 檢查網路連線（首次下載模型需要網路）
- 檢查磁碟空間（模型約 1.5GB）
- 檢查記憶體是否足夠

### 準確率測試失敗
- 確認測試樣本格式正確
- 確認 `.txt` 檔案存在且格式正確
- 檢查音訊檔案是否可讀取

### 效能測試異常
- 檢查系統資源使用情況
- 確認沒有其他程序佔用大量記憶體
- 檢查音訊檔案是否存在

---

**最後更新**: 2025-01-24

