# Rich Menu: Web Interface vs Messaging API

## 兩種設定 Rich Menu 的方式

根據 LINE API 文件，有兩種方式可以設定 Rich Menu：

### 1. 透過 Messaging API（程式碼方式）

使用 API 端點：
- `POST /v2/bot/richmenu` - 建立 Rich Menu
- `POST /v2/bot/richmenu/{richMenuId}/content` - 上傳圖片
- `POST /v2/bot/user/all/richmenu/{richMenuId}` - 設定為預設

### 2. 透過 LINE Official Account Manager（網頁介面）

在 LINE Official Account Manager 的網頁介面中手動建立和設定 Rich Menu。

---

## 顯示優先順序

根據 [LINE API 文件](.docs/line-api/messaging-api/messaging_api_reference.md)：

> The rich menu is displayed in the following order of priority (highest to lowest):
> 
> 1. [The per-user rich menu set with the Messaging API](https://developers.line.biz/en/reference/messaging-api/#link-rich-menu-to-user)
> 2. **The default rich menu set with the Messaging API** ← 您的部署腳本使用的方式
> 3. The [default rich menu set with LINE Official Account Manager](https://developers.line.biz/en/docs/messaging-api/rich-menus-overview/#creating-a-rich-menu-with-the-line-manager)

**重點**: Messaging API 設定的預設 Rich Menu 優先順序**高於** LINE Official Account Manager 設定的。

---

## 關於 "Predefined Rich Menu"

如果您在文件中看到 "predefined rich menu" 的提及，這可能是指：

### 在 LINE Official Account Manager 中

在 LINE Official Account Manager 的網頁介面中，您可能需要：
1. 前往 "Chat screen" → "Rich menus"
2. 查看已建立的 Rich Menu 列表
3. 將某個 Rich Menu 設為 "Default" 或 "Predefined"

### 重要說明

**使用 Messaging API 設定預設 Rich Menu 時**：
- ✅ 不需要在 LINE Official Account Manager 中額外設定
- ✅ Messaging API 的設定會**覆蓋** Manager 中的設定
- ✅ 設定完成後，Rich Menu 會立即在 LINE App 中顯示

---

## 驗證 Rich Menu 是否生效

### 方法 1: 在 LINE App 中查看

1. 開啟 LINE App
2. 進入您的 Official Account 聊天畫面
3. 查看底部是否顯示 Rich Menu

### 方法 2: 透過 API 查詢

使用 `GET /v2/bot/user/all/richmenu` 端點查詢目前設定的預設 Rich Menu ID：

```javascript
// 在您的專案中
import { getDefaultRichMenuId } from './src/services/richMenuService.js';

const defaultId = await getDefaultRichMenuId();
console.log('Current default rich menu ID:', defaultId);
```

### 方法 3: 在 LINE Official Account Manager 中查看

1. 登入 [LINE Official Account Manager](https://manager.line.biz/)
2. 選擇您的 Official Account
3. 前往 "Chat screen" → "Rich menus"
4. 查看 "Default" 或 "Active" 的 Rich Menu

**注意**: 如果在 Manager 中看到不同的 Rich Menu，這是正常的，因為 Messaging API 的設定會覆蓋它。

---

## 總結

**問題**: 需要在 LINE Official Account Manager 網頁介面中設定 "predefined rich menu" 才能看到變更嗎？

**答案**: 
- ❌ **不需要** - 如果您使用 Messaging API 設定預設 Rich Menu（步驟 3），它會自動生效
- ✅ Messaging API 的設定優先順序**高於** Manager 網頁介面的設定
- ✅ 設定完成後，Rich Menu 會立即在 LINE App 中顯示給所有使用者

**但是**，如果您想要：
- 在網頁介面中**查看**已建立的 Rich Menu 列表
- 確認 Rich Menu 是否已建立
- 或在 Manager 中手動管理 Rich Menu

那麼可以登入 LINE Official Account Manager 查看，但**不是必要的步驟**來讓 Rich Menu 顯示。

---

## 參考資料

- [LINE Messaging API - Set default rich menu](https://developers.line.biz/en/reference/messaging-api/#set-default-rich-menu)
- [LINE Messaging API - Using rich menus](https://developers.line.biz/en/docs/messaging-api/using-rich-menus/)



