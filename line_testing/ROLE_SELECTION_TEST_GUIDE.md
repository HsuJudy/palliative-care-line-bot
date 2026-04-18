# 角色選擇流程測試指南

## 📋 測試目標

測試 Phase 1.2 實作的角色選擇流程，驗證：
1. ✅ 4 種角色選擇的 Postback 事件處理
2. ✅ 每種角色的後續訊息內容正確性
3. ✅ Quick Reply 選項功能正常
4. ✅ 用戶狀態更新（臨時記憶體）

---

## 🧪 測試方法

### 方法 1: 自動化測試腳本（推薦）

使用提供的測試腳本快速驗證所有角色：

```bash
# 測試所有角色
node line_testing/test-role-selection.js

# 測試特定角色
node line_testing/test-role-selection.js --role=patient
node line_testing/test-role-selection.js --role=caregiver
node line_testing/test-role-selection.js --role=social_worker
node line_testing/test-role-selection.js --role=just_browsing
```

**測試腳本會驗證：**
- ✅ 訊息生成函數正常運作
- ✅ 訊息結構完整性（body, footer, quickReply）
- ✅ 角色特定內容（如醫療社工的登入按鈕）
- ✅ 錯誤處理邏輯

---

### 方法 2: LINE 實際環境測試（完整測試）

在 LINE 應用程式中進行實際測試：

#### 步驟 1: 準備測試環境

```bash
# 確保伺服器運行
npm start

# 檢查 webhook 端點
curl http://localhost:3000/webhook -X POST -H "Content-Type: application/json" -d '{"events":[]}'
```

#### 步驟 2: 在 LINE 中測試

1. **打開 LINE 應用程式**
2. **找到您的 Bot 並加好友**（如果尚未加好友）
3. **點擊歡迎訊息中的角色選擇 Quick Reply**

#### 步驟 3: 測試每種角色

**測試 1: 病患本人**
- [ ] 點擊「1️⃣ 病患本人」
- [ ] 確認收到後續訊息
- [ ] 驗證訊息內容：
  - [ ] 標題：「🤍 我了解，這一定很不容易。」
  - [ ] 包含 4 個功能選項
  - [ ] Quick Reply 包含「1️⃣ 醫療權利」等選項
  - [ ] Footer 包含「📞 聯繫社工師」按鈕

**測試 2: 家屬/照顧者**
- [ ] 重新加好友或使用測試帳號
- [ ] 點擊「2️⃣ 家屬/照顧者」
- [ ] 確認收到後續訊息
- [ ] 驗證訊息內容：
  - [ ] 標題：「🤍 辛苦了，照顧家人一定很不容易。」
  - [ ] 包含 4 個功能選項（醫療資訊、週報、決策協助、文件處理）
  - [ ] 包含提示：「💡 小提示：某些功能需要連接醫療系統...」
  - [ ] Quick Reply 包含「1️⃣ 醫療資訊」等選項

**測試 3: 醫療社工**
- [ ] 重新加好友或使用測試帳號
- [ ] 點擊「3️⃣ 醫療社工」
- [ ] 確認收到後續訊息
- [ ] 驗證訊息內容：
  - [ ] 標題：「👋 您好，醫療社工夥伴！」
  - [ ] 包含 4 個功能選項
  - [ ] **Footer 包含「🔐 開始安全授權」按鈕**（重要！）
  - [ ] 包含提示：「🔐 專業功能需要登入醫療系統...」
  - [ ] Quick Reply 包含「1️⃣ 法律查詢」等選項

**測試 4: 只是想了解**
- [ ] 重新加好友或使用測試帳號
- [ ] 點擊「4️⃣ 只是想了解」
- [ ] 確認收到後續訊息
- [ ] 驗證訊息內容：
  - [ ] 標題：「🤍 沒問題，隨時歡迎您了解。」
  - [ ] 包含 4 個功能簡介（醫療資訊、法律權利、文件處理、情感陪伴）
  - [ ] 包含提示：「💡 當您需要時，隨時輸入「幫助」...」
  - [ ] Quick Reply 包含「📋 功能總覽」等選項

---

## ✅ 驗證檢查清單

### 訊息結構驗證

- [ ] **所有角色**的訊息都包含：
  - [ ] `type: 'flex'`
  - [ ] `contents.type: 'bubble'`
  - [ ] `body.contents` 包含標題、描述、功能列表
  - [ ] `footer` 包含「📞 聯繫社工師」按鈕
  - [ ] `quickReply.items` 包含至少 2 個選項

- [ ] **醫療社工角色**額外包含：
  - [ ] Footer 包含「🔐 開始安全授權」按鈕
  - [ ] 按鈕的 `data` 為 `'action=login'`

### Quick Reply 驗證

- [ ] **所有 Quick Reply 選項**：
  - [ ] 標籤清晰易懂
  - [ ] 使用適當的 emoji
  - [ ] `action.type` 為 `'message'`
  - [ ] `action.text` 對應到實際功能關鍵字

- [ ] **病患本人**的 Quick Reply：
  - [ ] 「1️⃣ 醫療權利」→ `text: '查詢臨床條件'`
  - [ ] 「2️⃣ 數位遺言」→ `text: '遺言錄製'`
  - [ ] 「3️⃣ 遺願清單」→ `text: '告別式'`
  - [ ] 「4️⃣ 功能總覽」→ `text: '幫助'`

- [ ] **家屬/照顧者**的 Quick Reply：
  - [ ] 「1️⃣ 醫療資訊」→ `text: '查詢法律'`
  - [ ] 「2️⃣ 狀態週報」→ `text: '週報'`
  - [ ] 「3️⃣ 決策協助」→ `text: '需要調解'`
  - [ ] 「4️⃣ 文件處理」→ `text: '告別式'`

- [ ] **醫療社工**的 Quick Reply：
  - [ ] 「1️⃣ 法律查詢」→ `text: '查詢法律'`
  - [ ] 「2️⃣ 決策權查詢」→ `text: '查詢臨床條件'`
  - [ ] 「3️⃣ 狀態報告」→ `text: '週報'`
  - [ ] 「4️⃣ 文化資源」→ `text: '文化諮詢'`

- [ ] **只是想了解**的 Quick Reply：
  - [ ] 「📋 功能總覽」→ `text: '幫助'`
  - [ ] 「📞 聯繫社工」→ `text: '聯絡社工'`

### 錯誤處理驗證

- [ ] **無效角色參數**：
  - [ ] 發送無效的 postback data（如 `action=select_role&role=invalid`）
  - [ ] 確認收到錯誤訊息
  - [ ] 確認重新發送歡迎訊息

- [ ] **缺少角色參數**：
  - [ ] 發送 `action=select_role`（無 role 參數）
  - [ ] 確認收到錯誤訊息
  - [ ] 確認重新發送歡迎訊息

---

## 🔍 除錯與驗證

### 檢查伺服器日誌

```bash
# 查看即時日誌
tail -f /tmp/server.log

# 或查看應用程式日誌
# 根據您的日誌配置調整
```

### 檢查用戶狀態（臨時記憶體）

由於目前使用記憶體儲存，可以透過以下方式驗證：

1. **查看程式碼中的 `userStates` Map**
2. **在測試後檢查伺服器記憶體**（需要添加日誌）

### 測試 Postback 事件格式

正確的 Postback data 格式：
```
action=select_role&role=patient
action=select_role&role=caregiver
action=select_role&role=social_worker
action=select_role&role=just_browsing
```

### 使用 curl 模擬 Postback（進階）

```bash
# 注意：這需要有效的 LINE Channel Access Token 和簽名驗證
# 僅供參考，實際測試建議使用 LINE 應用程式

curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -H "X-Line-Signature: YOUR_SIGNATURE" \
  -d '{
    "events": [{
      "type": "postback",
      "replyToken": "test_token",
      "source": {
        "type": "user",
        "userId": "test_user_id"
      },
      "postback": {
        "data": "action=select_role&role=patient"
      },
      "timestamp": 1234567890
    }]
  }'
```

---

## 📊 測試結果記錄

### 測試結果表格

| 角色 | 訊息生成 | 結構驗證 | Quick Reply | Footer 按鈕 | 錯誤處理 | 狀態 |
|------|---------|---------|-------------|------------|---------|------|
| 病患本人 | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| 家屬/照顧者 | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| 醫療社工 | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |
| 只是想了解 | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ | ⬜ |

### 問題記錄

如果發現問題，請記錄：

1. **問題描述**：
2. **發生角色**：
3. **錯誤訊息**：
4. **重現步驟**：
5. **預期行為**：
6. **實際行為**：

---

## 🎯 成功標準

所有測試通過的標準：

- ✅ 4 種角色都能正確生成後續訊息
- ✅ 每種角色的訊息內容符合設計文檔
- ✅ Quick Reply 選項都能正常點擊
- ✅ 錯誤處理完善（無效角色、缺少參數）
- ✅ 用戶狀態正確更新（臨時記憶體）

---

## 📝 注意事項

1. **臨時狀態管理**：
   - 目前使用記憶體儲存，服務重啟後會丟失
   - Phase 1.3 會改為資料庫持久化

2. **LINE Channel Access Token**：
   - 測試腳本可能無法實際發送訊息（需要有效的 Token）
   - 實際測試建議在 LINE 應用程式中進行

3. **測試帳號**：
   - 建議使用多個測試帳號，避免狀態衝突
   - 或每次測試前重新加好友

---

## 🚀 下一步

測試完成後：

1. **記錄測試結果**
2. **修復發現的問題**
3. **準備 Phase 1.3**：將臨時狀態管理改為資料庫持久化

---

**最後更新**: 2025-01-24  
**對應 Phase**: Phase 1.2  
**測試腳本**: `line_testing/test-role-selection.js`

