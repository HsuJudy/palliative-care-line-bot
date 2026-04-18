# Rich Menu 部署方法對照文件

## 官方 LINE API 文件規定的部署步驟

根據 [LINE Messaging API Reference](.docs/line-api/messaging-api/messaging_api_reference.md)，部署 Rich Menu 的正確步驟為：

### 步驟 1: 建立 Rich Menu 物件

**Endpoint**: `POST https://api.line.me/v2/bot/richmenu`

**Request Body**: Rich menu object (包含 size, selected, name, chatBarText, areas)

**Response**: 返回 `richMenuId`

```json
{
  "richMenuId": "{richMenuId}"
}
```

### 步驟 2: 上傳 Rich Menu 圖片

**Endpoint**: `POST https://api-data.line.me/v2/bot/richmenu/{richMenuId}/content`

**Request Headers**:
- `Authorization: Bearer {channel access token}`
- `Content-Type: image/jpeg` 或 `image/png`

**Request Body**: 圖片二進位資料

**Response**: 空 JSON 物件 `{}`

⚠️ **重要**: 此端點使用 `api-data.line.me` 而非 `api.line.me`

### 步驟 3: 設定為預設 Rich Menu

**Endpoint**: `POST https://api.line.me/v2/bot/user/all/richmenu/{richMenuId}`

**Request Headers**:
- `Authorization: Bearer {channel access token}`

**Response**: 空 JSON 物件 `{}`

---

## 目前實作方式

### 使用的函數

```javascript
initializeDefaultRichMenu(imagePath)
```

### 內部執行流程

1. **檢查現有預設 Rich Menu**
   ```javascript
   const existingRichMenuId = await getDefaultRichMenuId();
   if (existingRichMenuId) {
     // ⚠️ 如果已存在，直接返回，不會更新！
     return existingRichMenuId;
   }
   ```

2. **建立 Rich Menu** (如果不存在)
   ```javascript
   const config = createDefaultRichMenuConfig();
   const richMenuId = await createRichMenu(config);
   // 內部使用: client.createRichMenu(config)
   // 對應 API: POST https://api.line.me/v2/bot/richmenu
   ```

3. **上傳圖片**
   ```javascript
   await uploadRichMenuImage(richMenuId, imagePath);
   // 內部使用: client.setRichMenuImage(richMenuId, imageBuffer)
   // 對應 API: POST https://api-data.line.me/v2/bot/richmenu/{richMenuId}/content
   ```

4. **設定為預設**
   ```javascript
   await setDefaultRichMenu(richMenuId);
   // 內部使用: client.setDefaultRichMenu(richMenuId)
   // 對應 API: POST https://api.line.me/v2/bot/user/all/richmenu/{richMenuId}
   ```

---

## ✅ 對照結果

| 步驟 | LINE API 文件 | 目前實作 | 狀態 |
|------|--------------|---------|------|
| 1. 建立 Rich Menu | `POST /v2/bot/richmenu` | `client.createRichMenu(config)` | ✅ 正確 |
| 2. 上傳圖片 | `POST /v2/bot/richmenu/{id}/content` | `client.setRichMenuImage(richMenuId, imageBuffer)` | ✅ 正確 |
| 3. 設定預設 | `POST /v2/bot/user/all/richmenu/{id}` | `client.setDefaultRichMenu(richMenuId)` | ✅ 正確 |
| 執行順序 | 1 → 2 → 3 | 1 → 2 → 3 | ✅ 正確 |

---

## ⚠️ 發現的問題

### 問題 1: 不會更新現有的 Rich Menu

`initializeDefaultRichMenu()` 函數在發現已有預設 Rich Menu 時會**直接返回**，不會建立新的或更新現有的。

這導致：
- 如果之前部署過 Rich Menu，修改配置後重新執行不會生效
- 需要手動刪除舊的 Rich Menu 或修改函數邏輯

### 問題 2: 無法更新圖片

根據 LINE API 文件：
> "You can't replace an image set to a rich menu. To update your rich menu image, create a new rich menu object and upload another image."

如果要更新圖片，必須：
1. 建立新的 Rich Menu
2. 上傳新圖片
3. 設定為預設
4. （可選）刪除舊的 Rich Menu

---

## 🔧 建議的改進方案

### 方案 A: 強制重新部署

修改 `initializeDefaultRichMenu()` 以支援強制重新部署：

```javascript
export async function initializeDefaultRichMenu(imagePath, force = false) {
  try {
    if (!force) {
      // 檢查是否已有預設 Rich Menu
      const existingRichMenuId = await getDefaultRichMenuId();
      if (existingRichMenuId) {
        console.log(`ℹ️  預設 Rich Menu 已存在: ${existingRichMenuId}`);
        return existingRichMenuId;
      }
    } else {
      // 強制重新部署：刪除舊的
      const existingRichMenuId = await getDefaultRichMenuId();
      if (existingRichMenuId) {
        try {
          await deleteRichMenu(existingRichMenuId);
          console.log(`🗑️  已刪除舊的 Rich Menu: ${existingRichMenuId}`);
        } catch (error) {
          console.warn(`⚠️  刪除舊 Rich Menu 失敗: ${error.message}`);
        }
      }
    }
    
    // 建立新的 Rich Menu...
    // (其餘程式碼保持不變)
  }
}
```

### 方案 B: 使用獨立的部署函數

建立一個專門用於部署（而非檢查）的函數：

```javascript
export async function deployRichMenu(imagePath) {
  // 1. 建立新的 Rich Menu
  const config = createDefaultRichMenuConfig();
  const richMenuId = await createRichMenu(config);
  
  // 2. 上傳圖片
  await uploadRichMenuImage(richMenuId, imagePath);
  
  // 3. 設定為預設（這會自動取代舊的）
  await setDefaultRichMenu(richMenuId);
  
  return richMenuId;
}
```

---

## 📝 總結

**目前的實作方式符合 LINE API 文件的規格**，但有以下限制：

1. ✅ **API 端點正確**: 使用的 LINE SDK 方法正確對應到官方 API 端點
2. ✅ **執行順序正確**: 按照文件規定的順序執行（建立 → 上傳 → 設定預設）
3. ⚠️ **不支援更新**: 如果 Rich Menu 已存在，不會建立新的版本
4. ⚠️ **無法替換圖片**: 需要建立新的 Rich Menu 才能更新圖片

**建議**: 如果要更新 Rich Menu（例如修改配置或圖片），應該：
- 先刪除舊的 Rich Menu（可選，避免累積太多）
- 使用 `deployRichMenu()` 函數重新部署
- 或修改 `initializeDefaultRichMenu()` 支援 `force` 參數



