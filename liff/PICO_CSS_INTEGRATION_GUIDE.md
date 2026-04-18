# Pico CSS Framework Integration Guide

## 概述

Pico CSS 是一個輕量級、語義化的 CSS 框架，只會美化基本的 HTML 元素（如 `h1`, `p`, `button`, `form`, `input` 等），**不會與您現有的自訂類別（如 `.btn-primary`, `.container` 等）產生衝突**。

## 為什麼選擇 Pico CSS？

✅ **零衝突**：只樣式化語義 HTML 元素，不影響您的自訂類別  
✅ **輕量級**：僅 ~10KB，載入快速  
✅ **美觀預設**：提供現代化的預設樣式  
✅ **易於整合**：只需一行程式碼即可加入  
✅ **響應式**：自動支援行動裝置  

## 如何加入 Pico CSS

### 方法 1：CDN（推薦）

在您的 HTML 檔案的 `<head>` 區塊中，在現有 `<style>` 標籤**之前**加入：

```html
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>您的頁面標題</title>
  
  <!-- 加入這一行 -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.min.css">
  
  <!-- 您現有的自訂樣式 -->
  <style>
    /* 您的自訂 CSS 不會受到影響 */
  </style>
</head>
```

### 方法 2：本地檔案（如果需要離線使用）

1. 下載 Pico CSS：
```bash
curl -o liff/css/pico.min.css https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.min.css
```

2. 在 HTML 中引用：
```html
<link rel="stylesheet" href="css/pico.min.css">
```

## 已更新的檔案

- ✅ `liff/index.html` - 已加入 Pico CSS 作為範例

## 需要更新的檔案

您可以將 Pico CSS 加入以下檔案以提升樣式：

- `liff/cultural-profile.html`
- `liff/totp-setup.html`
- `liff/voice-input.html`
- `liff/speech-recording.html`
- `liff/legacy-recording.html`

## 自訂樣式

Pico CSS 使用 CSS 變數，您可以覆蓋預設值以符合您的品牌色彩：

```css
:root {
  --pico-primary: #8B7D6B; /* 您的品牌主色 */
  --pico-primary-background: #8B7D6B;
  --pico-primary-underline: rgba(139, 125, 107, 0.5);
  --pico-font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft JhengHei', sans-serif;
}
```

## 注意事項

1. **不會影響現有功能**：Pico CSS 只會美化基本的 HTML 元素，您的自訂類別（如 `.btn-primary`, `.container`, `.status` 等）完全不受影響。

2. **樣式優先順序**：您的自訂 CSS 會覆蓋 Pico CSS 的預設樣式，因為自訂樣式在 `<style>` 標籤中定義在 Pico CSS 之後。

3. **語義化 HTML**：Pico CSS 會自動美化以下元素：
   - 標題（`h1`, `h2`, `h3` 等）
   - 段落（`p`）
   - 按鈕（`button`）
   - 表單元素（`input`, `select`, `textarea`）
   - 連結（`a`）
   - 列表（`ul`, `ol`, `li`）

4. **自訂類別保持不變**：您的 `.btn-primary`, `.container`, `.status` 等類別會繼續使用您定義的樣式。

## 測試建議

加入 Pico CSS 後，建議測試：
- ✅ 所有按鈕和表單元素是否正常顯示
- ✅ 自訂類別的樣式是否保持不變
- ✅ 響應式設計是否正常運作
- ✅ 在 LINE 內建瀏覽器中的顯示效果

## 範例

查看 `liff/index.html` 可以看到 Pico CSS 的整合範例。該頁面的所有功能保持不變，但基本 HTML 元素（如標題、段落）會自動獲得更好的樣式。

## 更多資訊

- [Pico CSS 官方文件](https://picocss.com/)
- [Pico CSS GitHub](https://github.com/picocss/pico)

