# 修正 Rich Menu 圖示大小指南

## 📐 Rich Menu 尺寸規格

根據 `src/services/richMenuService.js`：

- **總尺寸**: 2500 x 1686 px
- **按鈕區域尺寸**: 833 x 843 px（每個按鈕）
- **佈局**: 3x2（第一行 3 個，第二行 3 個）

### 按鈕區域座標

**第一行（y: 0-843）：**
- 按鈕 1（法律查詢）: x: 0-833, y: 0-843
- 按鈕 2（遺願清單）: x: 834-1667, y: 0-843
- 按鈕 3（數位遺言）: x: 1667-2500, y: 0-843

**第二行（y: 844-1686）：**
- 按鈕 4（週報功能）: x: 0-833, y: 844-1686
- 按鈕 5（設定/幫助）: x: 834-1667, y: 844-1686
- 按鈕 6（聯絡護理站）: x: 1667-2500, y: 844-1686

---

## 🎨 設計建議

### 圖示大小建議

每個按鈕區域（833x843px）內：
- **圖示尺寸**: 至少 **400x400px**（建議 500x500px）
- **圖示位置**: 置中，上方留白約 100px
- **文字標籤**: 
  - 字體大小：至少 **48pt**（建議 60pt）
  - 位置：圖示下方，置中
  - 顏色：深色（#000000 或 #333333）或白色（#FFFFFF），視背景而定

### 視覺設計要點

1. **高對比度**
   - 確保圖示和文字在 LINE 介面上清晰可見
   - 建議使用深色圖示配淺色背景，或淺色圖示配深色背景

2. **簡潔明瞭**
   - 使用簡單、易識別的圖示
   - 避免過於複雜的設計

3. **一致性**
   - 所有圖示使用相同的風格
   - 保持相同的尺寸和位置

---

## 🔧 修正步驟

### 方法 1: 使用設計工具重新設計

#### 使用 Figma（推薦）

1. **建立新檔案**
   - 畫布尺寸：2500 x 1686 px

2. **建立按鈕區域框架**
   - 建立 6 個框架，每個 833 x 843 px
   - 按照座標排列

3. **設計圖示和文字**
   - 在每個框架內放置圖示（400-500px）
   - 添加文字標籤（48-60pt）
   - 確保置中對齊

4. **匯出圖片**
   - 格式：PNG
   - 尺寸：2500 x 1686 px
   - 品質：高（至少 8-bit color）

#### 使用 Photoshop

1. **建立新檔案**
   - 寬度：2500 px
   - 高度：1686 px
   - 解析度：72 ppi（網頁用）
   - 色彩模式：RGB

2. **建立參考線**
   - 垂直：x = 0, 833, 1667, 2500
   - 水平：y = 0, 843, 1686

3. **設計每個按鈕**
   - 在每個區域內設計圖示和文字
   - 使用圖層組織

4. **匯出**
   - 檔案 → 匯出 → 匯出為 → PNG
   - 確保尺寸為 2500 x 1686 px

### 方法 2: 使用現有圖片放大圖示

如果現有圖片只是圖示太小，可以：

1. **開啟現有圖片**（`assets/images/rich-menu-default.png`）

2. **放大每個按鈕區域內的圖示**
   - 使用選取工具選取每個按鈕區域
   - 放大圖示（建議放大 1.5-2 倍）
   - 調整文字大小

3. **重新匯出**

---

## 📤 重新部署 Rich Menu

更新圖片後，需要重新部署 Rich Menu：

### 步驟 1: 刪除舊的 Rich Menu

```bash
# 使用 Node.js REPL 或建立臨時腳本
node -e "
import('./src/services/richMenuService.js').then(async (module) => {
  const { getDefaultRichMenuId, deleteRichMenu } = module;
  const oldId = await getDefaultRichMenuId();
  if (oldId) {
    await deleteRichMenu(oldId);
    console.log('已刪除舊的 Rich Menu:', oldId);
  }
});
"
```

### 步驟 2: 重新部署

```bash
# 使用 Node.js REPL 或建立臨時腳本
node -e "
import('./src/services/richMenuService.js').then(async (module) => {
  const { initializeDefaultRichMenu } = module;
  const { join } = await import('path');
  const imagePath = join(process.cwd(), 'assets', 'images', 'rich-menu-default.png');
  const newId = await initializeDefaultRichMenu(imagePath);
  console.log('新的 Rich Menu ID:', newId);
});
"
```

### 步驟 3: 驗證

1. 在 LINE 中檢查 Rich Menu 是否更新
2. 確認所有 6 個按鈕都清晰可見
3. 測試每個按鈕功能

---

## 🎯 快速檢查清單

- [ ] 圖片尺寸：2500 x 1686 px
- [ ] 每個圖示：至少 400x400px
- [ ] 文字標籤：至少 48pt
- [ ] 高對比度設計
- [ ] 所有 6 個按鈕都有圖示和文字
- [ ] 圖片檔案大小 < 1MB
- [ ] 格式：PNG（RGBA 或 RGB）
- [ ] 已重新部署 Rich Menu
- [ ] 在 LINE 中測試確認圖示清晰可見

---

## 📝 按鈕內容對照表

確保圖片中的按鈕內容與實際功能對應：

| 位置 | 按鈕文字 | 功能 | 圖示建議 |
|------|---------|------|---------|
| 第一行左 | 法律查詢 | `action=legal_query` | ⚖️ 天平或法律書 |
| 第一行中 | 遺願清單 | `action=wish_list` | 📋 清單或心願 |
| 第一行右 | 數位遺言 | URI to LIFF | 🎤 麥克風或錄音 |
| 第二行左 | 週報功能 | `action=weekly_report` | 📊 圖表或週報 |
| 第二行中 | 設定/幫助 | `action=settings_help` | ⚙️ 齒輪或問號 |
| 第二行右 | 聯絡護理站 | URI link | 🏥 醫院或電話 |

---

**最後更新**: 2024年  
**文件版本**: 1.0

