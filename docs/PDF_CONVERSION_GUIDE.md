# PDF 轉換指南

## 完整應用說明文件轉換為 PDF

已準備完整的應用說明文件：`docs/COMPLETE_APPLICATION_DOCUMENTATION.md`

## 轉換方法

### 方法 1: 使用 Pandoc（推薦）

#### 安裝 Pandoc
```bash
# macOS
brew install pandoc

# Ubuntu/Debian
sudo apt-get install pandoc

# Windows
# 下載安裝程式：https://pandoc.org/installing.html
```

#### 轉換為 PDF
```bash
cd /Users/creator/安寧/docs
pandoc COMPLETE_APPLICATION_DOCUMENTATION.md -o COMPLETE_APPLICATION_DOCUMENTATION.pdf \
  --pdf-engine=xelatex \
  -V geometry:margin=1in \
  -V fontsize=11pt \
  -V documentclass=article \
  --toc \
  --toc-depth=3
```

#### 使用中文字體（macOS）
```bash
pandoc COMPLETE_APPLICATION_DOCUMENTATION.md -o COMPLETE_APPLICATION_DOCUMENTATION.pdf \
  --pdf-engine=xelatex \
  -V geometry:margin=1in \
  -V fontsize=11pt \
  -V mainfont="PingFang TC" \
  -V documentclass=article \
  --toc \
  --toc-depth=3
```

### 方法 2: 使用 VS Code 擴充功能

#### 安裝擴充功能
1. 安裝 "Markdown PDF" 擴充功能
2. 開啟 `COMPLETE_APPLICATION_DOCUMENTATION.md`
3. 按 `Cmd+Shift+P` (macOS) 或 `Ctrl+Shift+P` (Windows/Linux)
4. 選擇 "Markdown PDF: Export (pdf)"

### 方法 3: 使用線上工具

#### Markdown to PDF
1. 前往 https://www.markdowntopdf.com/
2. 上傳或貼上 Markdown 內容
3. 下載 PDF

#### Dillinger
1. 前往 https://dillinger.io/
2. 貼上 Markdown 內容
3. 匯出為 PDF

### 方法 4: 使用 Chrome/Edge 瀏覽器

#### 步驟
1. 使用 Markdown 預覽工具（如 VS Code）開啟檔案
2. 列印（Cmd+P 或 Ctrl+P）
3. 選擇「另存為 PDF」
4. 調整設定：
   - 邊距：最小
   - 背景圖形：啟用
   - 頁首/頁尾：可選

## 檔案大小優化

### 檢查檔案大小
```bash
ls -lh COMPLETE_APPLICATION_DOCUMENTATION.pdf
```

### 如果檔案超過 10MB

#### 方法 1: 壓縮 PDF
```bash
# 使用 Ghostscript（需安裝）
gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 \
  -dPDFSETTINGS=/screen -dNOPAUSE -dQUIET -dBATCH \
  -sOutputFile=COMPLETE_APPLICATION_DOCUMENTATION_compressed.pdf \
  COMPLETE_APPLICATION_DOCUMENTATION.pdf
```

#### 方法 2: 移除圖片
如果文件中有圖片，可以：
- 降低圖片解析度
- 移除不必要的圖片
- 使用線上圖片連結（如適用）

#### 方法 3: 分割文件
將文件分割為多個部分：
- 功能說明部分
- 技術文件部分
- API 文件部分

## 品質檢查

### 轉換後檢查項目
- [ ] 目錄是否正確生成
- [ ] 所有章節標題是否正確顯示
- [ ] 程式碼區塊是否正確格式化
- [ ] 表格是否正確顯示
- [ ] 中文字體是否正確顯示
- [ ] 頁碼是否正確
- [ ] 檔案大小是否 < 10MB

## 建議設定

### Pandoc 設定檔（.pandoc-config.yaml）
```yaml
pdf-engine: xelatex
geometry:
  - margin=1in
fontsize: 11pt
mainfont: "PingFang TC"  # macOS
# mainfont: "Microsoft YaHei"  # Windows
# mainfont: "Noto Sans CJK TC"  # Linux
documentclass: article
toc: true
toc-depth: 3
```

使用設定檔：
```bash
pandoc COMPLETE_APPLICATION_DOCUMENTATION.md -o COMPLETE_APPLICATION_DOCUMENTATION.pdf \
  --defaults=.pandoc-config.yaml
```

## 故障排除

### 問題：中文字體無法顯示
**解決方法：**
- 確保已安裝中文字體
- 使用 XeLaTeX 引擎（`--pdf-engine=xelatex`）
- 指定中文字體（`-V mainfont="字體名稱"`）

### 問題：程式碼區塊格式錯誤
**解決方法：**
- 確保 Markdown 程式碼區塊使用正確語法
- 檢查是否有特殊字元需要轉義

### 問題：表格顯示不正確
**解決方法：**
- 檢查表格語法是否正確
- 考慮使用 HTML 表格（Pandoc 支援）

---

**建議：** 使用 Pandoc + XeLaTeX 可獲得最佳效果，特別是對於包含中文的文件。



