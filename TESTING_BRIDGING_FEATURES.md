# Testing Guide: Sprint 1-2 Bridging Features

本指南說明如何測試 Sprint 1 與 Sprint 2 之間的橋接功能。

## 測試環境準備

### 1. 啟動伺服器

```bash
npm start
```

確認伺服器運行在 `http://localhost:3000`

### 2. 準備測試資料

- 準備一個測試音訊檔案（MP3, WAV, M4A）
- 準備一個有效的 LINE User ID（用於接收通知）

## 測試項目

### 1. 自動轉錄觸發測試

**目標**: 驗證上傳音訊後自動觸發轉錄作業

**步驟**:
1. 使用 LIFF 介面上傳音訊檔案
   - 訪問: `http://localhost:3000/liff/legacy-recording`
   - 選擇主題（感念篇、叮嚀篇、回憶篇）
   - 選擇錄音模式
   - 上傳音訊檔案

2. 檢查伺服器日誌
   ```
   應該看到：
   - "Recording uploaded: rec_xxx"
   - "📝 Starting transcription for recording rec_xxx"
   ```

3. 檢查資料庫
   ```sql
   SELECT * FROM transcription_analysis 
   WHERE recording_id = 'rec_xxx' 
   ORDER BY created_at DESC;
   ```
   應該看到狀態從 `processing` 變為 `completed`

**預期結果**:
- ✅ 上傳成功後自動排隊轉錄作業
- ✅ 轉錄狀態正確更新
- ✅ 轉錄結果加密儲存

---

### 2. 轉錄完成通知測試

**目標**: 驗證轉錄完成後發送 LINE 通知

**步驟**:
1. 等待轉錄完成（通常需要 1-5 分鐘，取決於音訊長度）

2. 檢查 LINE 訊息
   - 應該收到一個 Flex Message
   - 標題: "✅ 轉錄完成"
   - 包含轉錄文字預覽
   - 有「查看完整轉錄」按鈕

3. 檢查伺服器日誌
   ```
   應該看到：
   - "✅ Transcription completed for recording rec_xxx"
   - "📬 Transcription notification sent to user Uxxx"
   ```

**預期結果**:
- ✅ 轉錄完成後自動發送通知
- ✅ 通知包含轉錄預覽
- ✅ 可以點擊查看完整轉錄

**故障排除**:
- 如果沒有收到通知，檢查：
  1. `userId` 是否正確傳遞
  2. LINE Bot 是否正確配置
  3. 檢查 `access_logs` 表是否有記錄

---

### 3. 檔案解析測試（處理後 vs 原始）

**目標**: 驗證轉錄優先使用處理後的音訊

**步驟**:
1. 上傳音訊並啟用降噪處理
   ```bash
   curl -X POST http://localhost:3000/api/legacy/upload \
     -F "file=@test_audio.mp3" \
     -F "userId=U1234567890" \
     -F "theme=gratitude" \
     -F "recordingMode=audio" \
     -F "enableDenoising=true" \
     -F "enableEnhancement=true"
   ```

2. 檢查伺服器日誌
   ```
   應該看到：
   - "Processing audio..." (如果啟用降噪)
   - "📝 Starting transcription for recording rec_xxx"
   - 轉錄時應該優先使用處理後的音訊
   ```

3. 檢查檔案是否存在
   ```bash
   # 檢查處理後的音訊是否存在
   ls -la storage/encrypted/audio/ | grep "_processed"
   ```

**預期結果**:
- ✅ 如果有處理後的音訊，優先使用
- ✅ 如果處理失敗，回退到原始音訊
- ✅ 轉錄品質應該更好（使用處理後的音訊）

---

### 4. 加密儲存測試

**目標**: 驗證轉錄結果加密儲存

**步驟**:
1. 完成轉錄後，檢查加密檔案
   ```bash
   # 檢查轉錄文字是否加密儲存
   ls -la storage/encrypted/transcription/
   
   # 檢查情緒分析是否加密儲存
   ls -la storage/encrypted/emotion_analysis/
   ```

2. 檢查資料庫記錄
   ```sql
   SELECT * FROM encrypted_files 
   WHERE recording_id = 'rec_xxx' 
   AND file_type IN ('transcription', 'emotion_analysis');
   ```

3. 嘗試直接讀取加密檔案
   ```bash
   # 應該看到加密的內容（不可讀）
   cat storage/encrypted/transcription/rec_xxx.encrypted
   ```

**預期結果**:
- ✅ 轉錄文字加密儲存
- ✅ 情緒分析 JSON 加密儲存
- ✅ 資料庫記錄加密元資料（IV, Tag, Key ID）

---

### 5. 觸發發送前解密測試

**目標**: 驗證發送遺言前自動解密檔案

**步驟**:
1. 建立一個觸發設定（立即發送）
   ```bash
   curl -X POST http://localhost:3000/api/legacy/rec_xxx/trigger/now \
     -H "Content-Type: application/json" \
     -H "x-user-id: U1234567890" \
     -d '{}'
   ```

2. 檢查伺服器日誌
   ```
   應該看到：
   - "🔓 Decrypted file for sending: /path/to/temp/file"
   - "遺言訊息已發送給 X 位收件人"
   - "🧹 Cleaned up temporary file: /path/to/temp/file"
   ```

3. 檢查臨時檔案是否被清理
   ```bash
   # 發送後應該沒有臨時檔案
   ls -la storage/temp/sending/
   ```

4. 檢查存取日誌
   ```sql
   SELECT * FROM access_logs 
   WHERE recording_id = 'rec_xxx' 
   AND action = 'decrypt'
   ORDER BY created_at DESC;
   ```

**預期結果**:
- ✅ 發送前自動解密檔案
- ✅ 發送後立即清理臨時檔案
- ✅ 記錄解密存取日誌
- ✅ 即使發送失敗也會清理臨時檔案

---

### 6. 臨時檔案定期清理測試

**目標**: 驗證定期清理過期臨時檔案

**步驟**:
1. 手動創建一個過期的臨時檔案
   ```bash
   # 創建測試臨時檔案
   mkdir -p storage/temp/sending
   echo "test content" > storage/temp/sending/old_file_$(date +%s).tmp
   
   # 修改檔案時間為 2 小時前
   touch -t $(date -d '2 hours ago' +%Y%m%d%H%M) storage/temp/sending/old_file_*.tmp
   ```

2. 手動執行清理函數
   ```bash
   node -e "
   import('./src/services/fileStorageService.js').then(({ cleanupExpiredTemporaryFiles }) => {
     cleanupExpiredTemporaryFiles(1).then(count => {
       console.log('Cleaned up', count, 'files');
     });
   });
   "
   ```

3. 檢查檔案是否被刪除
   ```bash
   ls -la storage/temp/sending/
   # 應該看不到 old_file_*.tmp
   ```

4. 檢查 Cron Job 是否運行
   - 查看伺服器日誌，應該每 6 小時看到：
   ```
   "🧹 Cleaning up expired temporary files..."
   "✅ Cleaned up X expired temporary file(s)"
   ```

**預期結果**:
- ✅ 過期檔案（>1 小時）被自動清理
- ✅ Cron Job 每 6 小時執行一次
- ✅ 清理過程記錄在日誌中

---

## 自動化測試

### 運行單元測試

```bash
npm test tests/bridging-features.test.js
```

### 運行互動式測試腳本

```bash
node test-bridging-features.js
```

這個腳本提供互動式選單，可以逐一測試每個功能。

---

## 測試檢查清單

### 功能測試
- [ ] 上傳音訊後自動觸發轉錄
- [ ] 轉錄完成後發送 LINE 通知
- [ ] 優先使用處理後的音訊進行轉錄
- [ ] 轉錄結果加密儲存
- [ ] 發送前自動解密檔案
- [ ] 發送後清理臨時檔案
- [ ] 定期清理過期臨時檔案

### 錯誤處理測試
- [ ] 轉錄失敗時不影響上傳
- [ ] 通知發送失敗時不影響轉錄
- [ ] 解密失敗時正確處理錯誤
- [ ] 臨時檔案清理失敗時記錄錯誤

### 效能測試
- [ ] 轉錄作業不阻塞上傳流程
- [ ] 大量檔案時清理功能正常
- [ ] Cron Job 不影響主要功能

---

## 常見問題

### Q: 沒有收到轉錄通知
**A**: 檢查：
1. `userId` 是否正確傳遞
2. LINE Bot Channel Access Token 是否正確
3. 檢查 `access_logs` 表是否有記錄
4. 查看伺服器日誌中的錯誤訊息

### Q: 臨時檔案沒有被清理
**A**: 檢查：
1. Cron Job 是否正常運行
2. 檔案權限是否正確
3. 手動執行清理函數測試

### Q: 轉錄沒有自動觸發
**A**: 檢查：
1. 是否為音訊模式（`recordingMode === 'audio'`）
2. 伺服器日誌中是否有錯誤
3. 檢查 `queueTranscriptionJob` 是否被調用

---

## 測試報告模板

測試完成後，記錄以下資訊：

```
測試日期: YYYY-MM-DD
測試人員: [Name]
環境: Development/Staging/Production

測試結果:
1. 自動轉錄觸發: ✅/❌
2. 轉錄通知: ✅/❌
3. 檔案解析: ✅/❌
4. 加密儲存: ✅/❌
5. 解密發送: ✅/❌
6. 檔案清理: ✅/❌

發現的問題:
- [問題描述]

備註:
- [其他注意事項]
```

---

## 當前測試狀態 (2025-12-24)

**測試執行狀態**: ⚠️ `bridging-features.test.js` 測試套件失敗
- **問題**: 資料庫 schema 問題（`access_logs` 表缺少 `patient_id` 欄位）
- **影響**: 無法執行完整的橋接功能測試
- **解決方案**: 需要更新資料庫初始化腳本

**功能狀態**: ✅ 代碼實現完整（基於代碼審查）
- 自動轉錄觸發: ✅ 已實現
- 轉錄完成通知: ✅ 已實現
- 檔案解析邏輯: ✅ 已實現
- 加密儲存: ✅ 已實現
- 解密發送: ✅ 已實現
- 臨時檔案清理: ✅ 已實現並測試通過

