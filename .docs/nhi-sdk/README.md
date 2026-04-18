# NHI My Health Bank SDK Documentation

本目錄包含健保署 (NHI) 健康存摺 SDK 的文件。

## 來源

- **健保署官網**: https://www.nhi.gov.tw/
- **健康存摺**: https://myhealthbank.nhi.gov.tw/
- **關鍵字**: 健康存摺 SDK, My Health Bank SDK, 手機認證

## 目錄結構

```
nhi-sdk/
├── README.md (本檔案)
└── (文件將下載至此)
```

## 功能說明

### Mobile Identity Verification (手機認證)

健康存摺 SDK 提供手機認證功能，用於：
- 驗證使用者身份
- 從健保資料庫取得醫療資料
- 整合到 LINE Bot 中

### 資料取得

透過 SDK 可以取得：
- 就醫記錄
- 用藥資訊
- 檢驗結果
- 其他健保資料

## 下載狀態

⚠️ **注意**: NHI SDK 文件可能因網站存取限制無法自動下載。

### 手動下載步驟

1. 訪問健保署官網：https://www.nhi.gov.tw/
2. 搜尋「健康存摺 SDK」或「My Health Bank SDK」
3. 下載相關文件與 SDK
4. 將文件放置於本目錄

### 可能的文件位置

- 健保署開發者文件區
- 健康存摺開發者專區
- GitHub 或其他程式碼倉庫

## 整合方式

### 與 LINE Bot 整合

1. **身份驗證**: 使用手機認證驗證使用者
2. **資料取得**: 透過 SDK 取得健保資料
3. **資料轉換**: 將健保資料轉換為 FHIR 格式
4. **顯示**: 在 LINE Bot 中以 Flex Message 顯示

### 與 FHIR 整合

- 將健保資料對應到 FHIR 資源
- 遵循 TW Core IG 規範
- 確保資料格式符合標準

## 安全考量

- 遵循台灣個人資料保護法 (PDPA)
- 醫療資料不得永久儲存在 Bot 伺服器
- 使用 FHIR 伺服器作為單一資料來源
- 確保傳輸加密 (HTTPS)

## 聯絡資訊

如有 SDK 相關問題，請聯絡：
- **健保署**: https://www.nhi.gov.tw/
- **健康存摺**: https://myhealthbank.nhi.gov.tw/

## 更新

當找到正確的 SDK 文件 URL 後，請更新本 README 並重新下載文件。



