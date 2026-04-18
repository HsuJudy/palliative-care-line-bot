# THAS 申請表單自動填入指南

## 📋 已儲存的表單資料

所有表單資料已儲存至：
- **JSON 格式：** `/docs/thas_form_data.json`
- **JavaScript 腳本：** `/docs/refill_form.js`

## 🔄 如何重新填入表單

### 方法 1: 使用瀏覽器控制台（推薦）

1. **開啟表單頁面**
   - 前往：https://thas.mohw.gov.tw/events_form

2. **開啟瀏覽器開發者工具**
   - 按 `F12` 或 `Cmd+Option+I` (Mac) / `Ctrl+Shift+I` (Windows)
   - 切換到 "Console" (控制台) 標籤

3. **複製並執行腳本**
   - 開啟檔案：`/docs/refill_form.js`
   - 複製全部內容
   - 貼到瀏覽器控制台
   - 按 Enter 執行

4. **確認填入結果**
   - 檢查表單是否已正確填入
   - 如有遺漏，可手動補充

### 方法 2: 使用瀏覽器擴充功能（如 Tampermonkey）

1. **安裝 Tampermonkey**
   - Chrome: https://chrome.google.com/webstore/detail/tampermonkey
   - Firefox: https://addons.mozilla.org/firefox/addon/tampermonkey/

2. **建立使用者腳本**
   ```javascript
   // ==UserScript==
   // @name         THAS Form Auto-Fill
   // @namespace    http://tampermonkey.net/
   // @version      1.0
   // @match        https://thas.mohw.gov.tw/events_form
   // @grant        none
   // ==/UserScript==
   
   // 貼上 refill_form.js 的內容
   ```

3. **自動執行**
   - 當您訪問表單頁面時，腳本會自動執行

## 📝 已儲存的表單內容

### 01. 參賽單位基本資料

- **單位名稱（中文）：** 知心台灣
- **單位名稱（英文）：** Taiwan Cares
- **單位地址（中文）：** 台中市西屯區河南路3段157號2A1
- **單位地址（英文）：** No. 157, 3rd Section Henan Rd., Xitun Dist., Taichung, Taiwan
- **統一編號：** （空白）
- **單位網址：** （空白）

### 報名代表人

- **姓名：** 徐禾芸
- **職稱：** 秘書
- **單位名稱：** 知心台灣
- **聯絡電話：** 0963796000
- **聯絡信箱：** judy87122@gmail.com

### 聯絡人

- **姓名：** 徐禾芸
- **職稱：** 秘書
- **單位名稱：** 知心台灣
- **聯絡電話：** 0963796000
- **聯絡信箱：** judy98122@gmail.com

### 02. 電子病歷應用程式內容

- **應用程式名稱（中文）：** 安寧寶
- **應用程式名稱（英文）：** Palliative Care Companion Bot
- **摘要說明：** （已填入完整內容）
- **類別：** 醫學 AI 類
- **取證記錄：** 非屬醫療AI類，無須填寫
- **負責任 AI：** 非屬醫療AI類，無須填寫
- **免費試用：** 是，開放試用至少6個月免費試用
- **內容說明：** （已填入完整內容）
- **創新性說明：** （已填入完整內容）
- **成熟度說明：** （已填入完整內容）
- **TW Core 相容性：** （已填入完整內容）
- **備註（Demo URL）：** App Demo URL: (請填入實際的Demo URL...)

### 自我檢核表

- ✅ 完成SMART on FHIR標準格式打包
- ✅ 通過市集上架沙盒驗測流程
- ✅ 提供至少六個月之免費試用版本
- ✅ 負責任AI相關說明

## ⚠️ 注意事項

1. **檔案上傳欄位無法自動填入**
   - 完整應用說明文件（PDF）
   - 應用程式圖示（256x256 PNG）
   - 介紹影片連結
   - 這些需要手動上傳/填入

2. **統一編號與單位網址**
   - 目前為空白，如需填入請手動補充

3. **Demo URL**
   - 目前為預留文字，請填入實際的 Demo URL

4. **表單驗證**
   - 填入後請檢查所有必填欄位
   - 確認所有選項都已正確選擇
   - 檢查文字長度是否符合限制

## 🔧 疑難排解

### 問題：腳本執行後部分欄位未填入

**解決方法：**
1. 檢查瀏覽器控制台是否有錯誤訊息
2. 確認頁面已完全載入
3. 手動填入遺漏的欄位

### 問題：Radio button 未正確選擇

**解決方法：**
1. 手動點擊正確的選項
2. 或修改腳本中的 `selectRadioByLabel` 函數

### 問題：文字區域內容被截斷

**解決方法：**
1. 檢查文字長度是否符合限制
2. 從 JSON 檔案複製完整內容手動貼上

## 📞 需要協助？

如有任何問題，請參考：
- 表單資料檔案：`/docs/thas_form_data.json`
- 自動填入腳本：`/docs/refill_form.js`

---

**最後更新：** 2024-12-31



