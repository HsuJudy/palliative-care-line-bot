# Rich Menu 設定指南

## 概述

Rich Menu 已實作完成，提供 3x2 佈局（6 個功能區域）的主要導航選單。

## 功能區域

Rich Menu 包含以下 6 個功能區域：

1. **醫療諮詢** - 顯示臨床條件選擇選單
2. **法律查詢** - 顯示法律查詢提示
3. **遺願清單** - 顯示遺願相關功能選單
4. **數位遺言** - 開啟 LIFF 頁面進行遺言錄製
5. **週報功能** - 查詢週報（需要先登入）
6. **設定/幫助** - 顯示設定和幫助選項

## 圖片需求

### 規格要求

- **尺寸**: 2500 x 1686 像素（3:2 比例）
- **格式**: JPEG 或 PNG
- **檔案大小**: 最大 1MB
- **佈局**: 3x2 網格（3 列 x 2 行）

### 區域劃分

每個區域的座標和尺寸：

```
第一行（y: 0-843）:
- 區域 1: x: 0-833, y: 0-843 (醫療諮詢)
- 區域 2: x: 834-1666, y: 0-843 (法律查詢)
- 區域 3: x: 1667-2499, y: 0-843 (遺願清單)

第二行（y: 844-1686）:
- 區域 4: x: 0-833, y: 844-1686 (數位遺言)
- 區域 5: x: 834-1666, y: 844-1686 (週報功能)
- 區域 6: x: 1667-2499, y: 844-1686 (設定/幫助)
```

### 設計風格

Rich Menu 圖片已自動生成，使用項目的設計風格：

- **背景**: 漸層（Beige #F5F5DC → Light Blue #E6F3FF）
- **卡片**: 白色背景，圓角設計，帶陰影效果
- **主色調**: #8B7D6B（符合安寧照護情境的柔和色調）
- **圖示**: Emoji 圖示，清晰易識別
- **文字**: 繁體中文，使用系統字體

### 重新生成圖片

如果需要重新生成圖片，可以執行：

```bash
npm run generate-rich-menu
```

圖片將生成在 `assets/images/rich-menu-default.png`

## 設定步驟

### 1. 準備圖片

Rich Menu 圖片已自動生成，位於：

```
assets/images/rich-menu-default.png
```

如果需要重新生成，執行：

```bash
npm run generate-rich-menu
```

### 2. 初始化 Rich Menu

有兩種方式可以初始化 Rich Menu：

#### 方式 A: 自動初始化（推薦）

Rich Menu 會在用戶加好友時自動初始化（如果尚未設定）。無需手動操作。

#### 方式 B: 手動初始化

如果需要手動初始化或更新 Rich Menu，可以使用以下程式碼：

```javascript
import { initializeDefaultRichMenu } from './src/services/richMenuService.js';

// 初始化 Rich Menu（包含圖片上傳）
const imagePath = './assets/images/rich-menu-default.png';
const richMenuId = await initializeDefaultRichMenu(imagePath);

if (richMenuId) {
  console.log('Rich Menu 初始化成功:', richMenuId);
} else {
  console.error('Rich Menu 初始化失敗');
}
```

### 3. 驗證設定

在 LINE Developers Console 中檢查 Rich Menu 是否已設定為預設選單。

## API 函數說明

### `initializeDefaultRichMenu(imagePath)`

初始化預設 Rich Menu。如果已有預設 Rich Menu，則不會重複建立。

- **參數**: `imagePath` (可選) - 圖片檔案路徑
- **返回**: `Promise<string|null>` - Rich Menu ID，失敗時返回 null

### `ensureDefaultRichMenu()`

輕量級檢查函數，確保預設 Rich Menu 已設置。用於在 `handleFollow` 中快速檢查。

- **返回**: `Promise<boolean>` - 如果 Rich Menu 已設置則返回 true

### `createDefaultRichMenuConfig()`

建立 Rich Menu 配置物件（3x2 佈局）。

- **返回**: `Object` - Rich Menu 配置物件

### `uploadRichMenuImage(richMenuId, imagePath)`

上傳 Rich Menu 圖片。

- **參數**: 
  - `richMenuId` (string) - Rich Menu ID
  - `imagePath` (string) - 圖片檔案路徑
- **返回**: `Promise<void>`

### `setDefaultRichMenu(richMenuId)`

設定為預設 Rich Menu。

- **參數**: `richMenuId` (string) - Rich Menu ID
- **返回**: `Promise<void>`

## 測試

### 測試步驟

1. 確保 Rich Menu 圖片已準備好
2. 啟動應用程式
3. 加好友測試 Bot
4. 檢查是否顯示 Rich Menu
5. 測試每個區域的點擊功能

### 測試檢查清單

- [ ] Rich Menu 在 LINE 中顯示正常
- [ ] 所有 6 個點擊區域功能正常
- [ ] 圖片上傳和顯示正常
- [ ] 不同手機型號的顯示效果正常
- [ ] Postback 事件處理正確

## 故障排除

### Rich Menu 未顯示

1. 檢查是否已設定為預設 Rich Menu
2. 檢查圖片是否已上傳
3. 檢查圖片尺寸和格式是否符合要求
4. 檢查 LINE Developers Console 中的設定

### 圖片上傳失敗

1. 檢查圖片檔案是否存在
2. 檢查圖片大小是否超過 1MB
3. 檢查圖片尺寸是否為 2500x1686px
4. 檢查檔案權限

### Postback 事件未觸發

1. 檢查 `handlePostback` 中的處理邏輯
2. 檢查 Postback data 格式是否正確
3. 查看伺服器日誌中的錯誤訊息

## 相關文件

- [LINE Rich Menu 官方文檔](https://developers.line.biz/en/docs/messaging-api/using-rich-menus/)
- [LINE API 最佳實踐 - Rich Menu](../.cursor/ui/ux/LINE_API_BEST_PRACTICES.md#2-使用-rich-menu選單提供主要導航)
- [實作檢查清單 - Phase 1.5.1](../.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md#151-rich-menu-實作)

## 注意事項

1. **圖片設計**: Rich Menu 圖片已自動生成，使用項目的設計風格。如需自訂設計，可以修改 `src/scripts/generateRichMenuImage.js` 後重新生成
2. **向後兼容**: Rich Menu 的實作不影響現有功能，僅新增導航方式
3. **錯誤處理**: Rich Menu 初始化失敗不會影響其他功能，僅記錄錯誤日誌
4. **圖片優化**: 目前生成的圖片大小約 91KB，遠低於 LINE 的 1MB 限制，可以進一步優化

---

**最後更新**: 2025-01-24  
**維護者**: 開發團隊

