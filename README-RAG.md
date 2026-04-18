# RAG 向量資料庫快速開始指南

## 前置需求

1. ✅ Node.js 已安裝
2. ✅ OpenAI API Key 已設定在 `.env` 檔案中
3. ⚠️ ChromaDB 伺服器需要運行

## 快速開始

### 步驟 1: 啟動 ChromaDB 伺服器

**選項 A: 使用 Docker（推薦）**

```bash
# 1. 確保 Docker Desktop 正在運行
# 2. 執行啟動腳本
./start-chromadb.sh

# 或手動啟動
docker run -d \
  --name chromadb \
  -p 8000:8000 \
  -v "$(pwd)/chroma_db:/chroma/chroma" \
  chromadb/chroma:latest
```

**選項 B: 使用 Python**

```bash
pip install chromadb
chroma run --path ./chroma_db --port 8000
```

### 步驟 2: 驗證環境設定

```bash
node test-env.js
```

應該看到：
```
✅ OPENAI_API_KEY 已正確載入
```

### 步驟 3: 匯入法律文件

```bash
node src/scripts/ingestLegalDocuments.js --force
```

預期輸出：
```
🚀 開始匯入法律文件到向量資料庫...
📂 讀取法律文件目錄：...
處理檔案：patient-autonomy-act.md
處理檔案：hospice-palliative-care-act.md
✅ 成功處理 X 個文件塊
🔄 生成文字嵌入向量...
✅ 成功生成 X 個嵌入向量
💾 寫入向量資料庫...
✅ 成功新增 X 個文件塊到向量資料庫
🎉 法律文件匯入完成！
```

### 步驟 4: 測試查詢

**透過 API:**
```bash
curl -X POST http://localhost:3000/api/legal/query \
  -H "Content-Type: application/json" \
  -d '{
    "query": "末期病患的決策權力",
    "topK": 5
  }'
```

**透過 LINE Bot:**
1. 啟動伺服器：`npm start`
2. 在 LINE Bot 中輸入：「查詢法律」或「末期病患的決策權力」

## 常見問題

### Q: ChromaDB 連線失敗
**A:** 確保 ChromaDB 伺服器正在運行：
```bash
docker ps | grep chromadb
curl http://localhost:8000/api/v1/heartbeat
```

### Q: OpenAI API Key 未載入
**A:** 檢查 `.env` 檔案：
```bash
node test-env.js
```

### Q: 匯入時出現錯誤
**A:** 檢查：
1. ChromaDB 伺服器是否運行
2. OpenAI API Key 是否正確
3. 法律文件是否存在於 `rag/laws/` 目錄

## 檔案結構

```
rag/laws/
  ├── patient-autonomy-act.md      # 病人自主權利法
  └── hospice-palliative-care-act.md  # 安寧緩和醫療條例
```

## 下一步

- 查看詳細文件：`.docs/rag-vector-database/README.md`
- 測試指南：`.cursor/test-rag-system.md`
- 驗證報告：`.cursor/verification-sprint1-task1.md`

