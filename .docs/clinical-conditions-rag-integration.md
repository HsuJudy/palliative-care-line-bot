# 臨床條件功能與 RAG 系統整合文檔

## 概述

已成功將臨床條件決策權力查詢功能與 Task 1.1 的 RAG 系統整合，讓用戶在查看臨床條件資訊時，可以直接查詢相關的法律條文。

## 整合功能

### 1. 服務層整合

**檔案：`src/services/clinicalConditionService.js`**

- ✅ 新增 `queryRelatedLegalDocuments()` 函數：查詢與臨床條件相關的法律條文
- ✅ 更新 `queryCondition()` 函數：支援可選的法律條文查詢參數
- ✅ 自動根據臨床條件資訊構建 RAG 查詢文字

```javascript
// 查詢相關法律條文
const legalResults = await queryRelatedLegalDocuments('terminal');

// 查詢條件時包含法律條文（可選）
const result = await queryCondition('terminal', null, true);
```

### 2. Flex Message 整合

**檔案：`src/utils/flexMessages.js`**

- ✅ 更新 `createClinicalConditionFlexMessage()` 函數
- ✅ 在案例說明泡泡的 footer 中添加「📜 查看相關法律條文」按鈕
- ✅ 當提供法律條文結果時，自動添加法律條文預覽泡泡
- ✅ 法律條文泡泡包含「查看完整法律條文」按鈕

**Flex Message 結構：**
1. 條件說明泡泡（條件描述、法律依據）
2. 決策權力矩陣泡泡（病患、家屬、醫療機構）
3. 案例說明泡泡（含「查看相關法律條文」按鈕）
4. 法律條文預覽泡泡（僅當有法律查詢結果時顯示）

### 3. LINE Bot 整合

**檔案：`src/services/lineService.js`**

- ✅ 處理 `action=view_legal` postback 事件
- ✅ 處理 `action=view_legal_full` postback 事件
- ✅ 自動查詢相關法律條文並生成 Flex Message
- ✅ 錯誤處理（當 RAG 系統不可用時提供友善訊息）

**Postback 數據格式：**
```
action=view_legal&conditionId=terminal
action=view_legal_full&conditionId=terminal
```

### 4. API 路由更新

**檔案：`src/routes/clinical.js`**

- ✅ 更新 `/api/clinical/query` 端點支援 `includeLegalQuery` 參數
- ✅ 所有查詢函數改為 async/await 模式

## 使用流程

### 用戶體驗流程

1. **用戶查詢臨床條件**
   - 輸入關鍵字（如「末期病人」）或選擇條件
   - 系統顯示臨床條件說明（3 個泡泡）

2. **查看相關法律條文**
   - 用戶點擊「📜 查看相關法律條文」按鈕
   - 系統查詢 RAG 向量資料庫
   - 顯示相關法律條文結果（使用 `createLegalQueryMessage`）

3. **查看完整法律條文**
   - 如果提供了法律條文預覽泡泡
   - 用戶可點擊「查看完整法律條文」按鈕
   - 顯示更多法律條文結果

## 技術細節

### RAG 查詢策略

當用戶點擊「查看相關法律條文」時，系統會：

1. 根據臨床條件資訊構建查詢文字
   ```javascript
   const queryText = `${condition.displayName} ${condition.legalBasis} 決策權力`;
   ```

2. 執行 RAG 查詢
   ```javascript
   const results = await queryVectorDB(queryText, {
     lawFilter: 'all',
     topK: 5,
     minSimilarity: 0.7,
   });
   ```

3. 格式化並顯示結果
   - 使用 `createLegalQueryMessage()` 生成 Flex Message
   - 顯示條文編號、內容、相關度

### 錯誤處理

- **RAG 系統不可用**：顯示友善錯誤訊息，建議聯繫社工師
- **無查詢結果**：告知用戶未找到相關條文
- **查詢錯誤**：記錄錯誤並提供替代方案

## 測試結果

### ✅ 通過的測試

1. **Flex Message 結構測試**
   - ✅ 所有 5 種條件都有「查看相關法律條文」按鈕
   - ✅ Postback 數據格式正確
   - ✅ 法律條文預覽泡泡結構正確

2. **整合測試**
   - ✅ 服務層函數正常運作
   - ✅ LINE Bot postback 處理正常
   - ✅ API 端點支援新參數

### ⚠️ 注意事項

要完整測試 RAG 查詢功能，需要：

1. **ChromaDB 運行中**
   ```bash
   # 啟動 ChromaDB（如果使用本地版本）
   chroma run --path ./chroma_db
   ```

2. **環境變數設定**
   ```env
   OPENAI_API_KEY=your_api_key
   CHROMA_URL=http://localhost:8000
   CHROMA_COLLECTION_NAME=legal_documents
   ```

3. **向量資料庫初始化**
   - 確保已執行法律文件向量化腳本
   - 向量資料庫包含《病人自主權利法》和《安寧緩和醫療條例》

## 檔案變更摘要

### 新增功能
- `src/services/clinicalConditionService.js`: 新增 `queryRelatedLegalDocuments()` 函數

### 更新功能
- `src/services/clinicalConditionService.js`: `queryCondition()` 改為 async，支援法律查詢
- `src/utils/flexMessages.js`: `createClinicalConditionFlexMessage()` 支援法律條文預覽
- `src/services/lineService.js`: 新增法律條文查詢 postback 處理
- `src/routes/clinical.js`: API 端點支援 `includeLegalQuery` 參數

## 未來改進建議

1. **快取機制**：快取常見條件的法律查詢結果，提升回應速度
2. **相關度排序**：根據臨床條件自動調整法律條文相關度閾值
3. **預先載入**：在顯示條件時可選地預先載入法律條文（減少點擊等待）
4. **個人化**：根據用戶查詢歷史推薦相關法律條文

## 相關文檔

- [Task 1.1: RAG 向量資料庫](../tasks/sprint1-task1-rag-vector-database.md)
- [Task 1.2: 臨床條件決策權力](../tasks/sprint1-task2-clinical-conditions.md)
- [RAG 服務文檔](../src/services/ragService.js)
- [法律查詢 API](../src/routes/legal.js)

