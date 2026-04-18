# Rich Menu 設定步驟指南

根據 [LINE Messaging API 文件](.docs/line-api/messaging-api/messaging_api_reference.md)，建立 Rich Menu 並使其顯示的完整步驟如下：

## 📋 必要步驟（依順序執行）

### 步驟 1: 建立 Rich Menu 物件

**API Endpoint**: `POST https://api.line.me/v2/bot/richmenu`

**說明**: 建立 Rich Menu 配置（包含大小、名稱、區域、動作等）

**回應**: 返回 `richMenuId`（例如：`richmenu-137b8ae53293238c4dfb7e0b7212862a`）

---

### 步驟 2: 上傳 Rich Menu 圖片 ⚠️ **必須在步驟 3 之前完成**

**API Endpoint**: `POST https://api-data.line.me/v2/bot/richmenu/{richMenuId}/content`

**說明**: 
- 上傳並設定 Rich Menu 的圖片
- ⚠️ **重要**: 如果沒有上傳圖片就嘗試設定為預設，會收到 `400 Bad Request` 錯誤

**圖片規格**:
- 格式: JPEG 或 PNG
- 寬度: 800 到 2500 像素
- 高度: 250 像素或更多
- 寬高比: 1.45 或更多
- 檔案大小上限: 1 MB

---

### 步驟 3: 設定為預設 Rich Menu ✅ **這是最後一步，完成後即可看到**

**API Endpoint**: `POST https://api.line.me/v2/bot/user/all/richmenu/{richMenuId}`

**說明**: 
- 設定為預設 Rich Menu
- **預設 Rich Menu 會顯示給所有開啟聊天畫面的使用者**
- 如果已經有預設 Rich Menu，此操作會**取代**現有的

**回應**: 返回狀態碼 `200` 和空 JSON 物件 `{}`

---

## 🎯 顯示優先順序

根據 LINE API 文件，Rich Menu 的顯示優先順序為（由高到低）：

1. **使用者專屬 Rich Menu** (透過 `link-rich-menu-to-user` API 設定)
2. **預設 Rich Menu** (透過 `set-default-rich-menu` API 設定) ← 步驟 3 的結果
3. **LINE Official Account Manager 設定的預設 Rich Menu**

---

## ✅ 完成後如何查看

一旦完成步驟 3（設定為預設），Rich Menu 會：

1. **立即生效** - 所有使用者開啟聊天畫面時會看到新的 Rich Menu
2. **自動取代舊的** - 如果之前有設定預設 Rich Menu，會自動被取代
3. **不需要重新加好友** - 現有使用者會自動看到新的 Rich Menu

### 如何驗證

1. **開啟 LINE App**，進入您的 Official Account 聊天畫面
2. **查看底部** - Rich Menu 應該會顯示在聊天輸入框上方
3. **測試按鈕** - 點擊 Rich Menu 的按鈕確認功能正常

---

## 🔧 目前的實作

您的專案已經有完整的部署腳本 `deploy-rich-menu-updated.js`，它會自動執行所有三個步驟：

```javascript
// Step 1: 建立 Rich Menu
const richMenuId = await createRichMenu(config);

// Step 2: 上傳圖片（必須在設定預設之前）
await uploadRichMenuImage(richMenuId, imagePath);

// Step 3: 設定為預設（完成後即可看到）
await setDefaultRichMenu(richMenuId);
```

執行部署腳本：
```bash
node deploy-rich-menu-updated.js
```

---

## ⚠️ 常見錯誤

### 錯誤 1: `400 Bad Request` - "must upload richmenu image before applying it to user"

**原因**: 在步驟 3 之前沒有完成步驟 2（上傳圖片）

**解決方法**: 確保先上傳圖片，再設定為預設

### 錯誤 2: `404 Not Found`

**原因**: 指定的 `richMenuId` 不存在

**解決方法**: 確認 `richMenuId` 正確，或者先執行步驟 1 建立新的 Rich Menu

---

## 📝 總結

**問題**: 建立新的 Rich Menu 後，下一步要做什麼才能看到變更？

**答案**: 
1. ✅ **上傳圖片**（如果還沒上傳）
2. ✅ **設定為預設 Rich Menu** ← 這是關鍵步驟
3. ✅ **完成！** - 開啟 LINE App 即可看到新的 Rich Menu

根據 LINE API 文件：
> "Sets the default rich menu. **The default rich menu is displayed to all users who open the chat screen of the LINE Official Account.**"

所以**步驟 3（設定為預設）是最後一步**，完成後即可在 LINE App 中看到變更。



