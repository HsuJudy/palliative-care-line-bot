# 跨族群喪葬習俗系統測試指南

## 快速測試

### 1. 執行單元測試

```bash
node test-ethnic-customs.js
```

這會測試所有核心功能，包括：
- 知識庫載入
- 族群查詢
- 用戶資料管理
- 主動提示邏輯

### 2. 測試 API 端點（需要伺服器運行）

#### 啟動伺服器
```bash
npm start
# 或
node server.js
```

#### 在另一個終端執行 API 測試
```bash
node test-api-endpoints.js
```

## LINE Bot 測試

### 測試流程

1. **首次關注測試**
   - 關注 LINE Bot
   - 應該收到歡迎訊息
   - 2 秒後應該收到族群背景選擇卡片

2. **族群背景設定**
   - 點擊「原住民」按鈕
   - 應該收到確認訊息
   - 1 秒後應該收到族群習俗提示

3. **查詢族群習俗**
   - 輸入「族群」或「喪葬習俗」
   - 應該收到詳細的習俗資訊輪播
   - 1 秒後應該收到主動提示

4. **關鍵字測試**
   測試以下關鍵字應觸發族群習俗查詢：
   - 「族群」
   - 「原住民」
   - 「新住民」
   - 「客家」
   - 「閩南」
   - 「喪葬」
   - 「習俗」
   - 「傳統」
   - 「文化」
   - 「身後事」
   - 「喪禮」
   - 「葬禮」

5. **提示關閉測試**
   - 收到提示後點擊「暫時跳過」
   - 應該收到確認訊息
   - 之後不應再收到相同提示

## API 端點測試範例

### 1. 設定用戶族群背景

```bash
curl -X POST http://localhost:3000/api/ethnic/profile \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "U1234567890",
    "ethnicGroup": "indigenous",
    "ethnicSubgroup": "ami",
    "religion": "christianity"
  }'
```

### 2. 取得用戶族群背景

```bash
curl http://localhost:3000/api/ethnic/profile/U1234567890
```

### 3. 查詢族群習俗

```bash
curl "http://localhost:3000/api/ethnic/customs?ethnicGroup=indigenous&ethnicSubgroup=ami&religion=christianity"
```

### 4. 取得用戶的習俗資料

```bash
curl http://localhost:3000/api/ethnic/customs/profile/U1234567890
```

### 5. 搜尋族群

```bash
curl "http://localhost:3000/api/ethnic/search?keyword=阿美"
```

### 6. 設定退出

```bash
curl -X POST http://localhost:3000/api/ethnic/profile/opt-out \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "U1234567890",
    "optedOut": true
  }'
```

## 預期行為

### 首次使用流程
1. 用戶關注 → 收到歡迎訊息
2. 2 秒後 → 收到族群背景選擇卡片
3. 用戶選擇族群 → 收到確認訊息
4. 1 秒後 → 收到族群習俗提示

### 查詢流程
1. 用戶輸入「族群」→ 收到詳細習俗資訊
2. 1 秒後 → 收到主動提示（如果符合條件）

### 提示邏輯
- 首次使用：顯示族群背景選擇
- 查詢喪葬相關：顯示習俗提示
- 已退出：不顯示提示
- 已關閉：不重複顯示相同提示

## 測試檢查清單

### 功能測試
- [ ] 知識庫正確載入
- [ ] 族群查詢功能正常
- [ ] 用戶資料建立/讀取正常
- [ ] 主動提示邏輯正確
- [ ] 提示關閉功能正常
- [ ] 退出功能正常

### LINE Bot 測試
- [ ] 歡迎訊息顯示正常
- [ ] 族群背景選擇卡片顯示正常
- [ ] 族群習俗提示卡片顯示正常
- [ ] 詳細習俗資訊輪播顯示正常
- [ ] 關鍵字識別正確
- [ ] Postback 事件處理正確

### API 測試
- [ ] POST /api/ethnic/profile 正常
- [ ] GET /api/ethnic/profile/:userId 正常
- [ ] GET /api/ethnic/customs 正常
- [ ] GET /api/ethnic/customs/profile/:userId 正常
- [ ] POST /api/ethnic/prompt/dismiss 正常
- [ ] POST /api/ethnic/profile/opt-out 正常
- [ ] GET /api/ethnic/search 正常

### 錯誤處理
- [ ] 無效參數返回適當錯誤
- [ ] 找不到資料返回 404
- [ ] 伺服器錯誤返回 500
- [ ] 錯誤訊息用戶友好

## 疑難排解

### 問題：測試失敗，找不到模組
**解決方案**：確保在專案根目錄執行測試

### 問題：API 測試連接失敗
**解決方案**：
1. 確認伺服器正在運行
2. 確認端口 3000 未被占用
3. 檢查環境變數設定

### 問題：LINE Bot 沒有回應
**解決方案**：
1. 檢查 LINE Webhook URL 設定
2. 確認 LINE Channel Access Token 有效
3. 檢查伺服器日誌

### 問題：提示沒有顯示
**解決方案**：
1. 檢查用戶是否已退出
2. 確認提示歷史記錄
3. 檢查觸發條件邏輯

## 效能測試

### 回應時間目標
- 知識庫查詢：< 100ms
- API 端點：< 500ms
- Flex Message 生成：< 200ms

### 並發測試
建議測試：
- 10 個並發用戶查詢
- 100 個並發 API 請求
- 1000 個用戶資料讀取

## 下一步

完成基本測試後，建議：
1. 與文化顧問驗證內容準確性
2. 與原住民/新住民用戶進行可用性測試
3. 收集回饋並優化
4. 進行壓力測試
5. 準備生產環境部署

