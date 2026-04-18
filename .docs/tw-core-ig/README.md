# TW Core IG (Taiwan Core Implementation Guide) Documentation

本目錄包含臺灣核心實作指引 (TW Core IG) 的 HTML 文件。

## 來源

- **官方網站**: https://twcore.mohw.gov.tw/ig/twcore/
- **版本**: 1.0.0 (STU 1.0.0)
- **FHIR 版本**: R4.0.1

## 目錄結構

```
tw-core-ig/
├── README.md (本檔案)
├── index.html (應用說明)
├── downloads.html (下載頁面)
├── StructureDefinition-*.html (資源結構定義)
└── ...
```

## 重要資源 Profiles

### 核心資源

- **Patient (TW Core)**: 病人資源，包含台灣身份證字號格式與中文姓名
- **Encounter (TW Core)**: 就醫記錄，包含安寧病房住院資訊
- **Observation (TW Core)**: 觀察值，用於生命徵象與情緒評估
- **Condition (TW Core)**: 診斷/狀況
- **MedicationRequest (TW Core)**: 用藥請求

### 台灣特定擴充

- **Address (TW)**: 台灣地址格式（巷、弄、號等）
- **National ID**: 台灣身份證字號格式
- **Postal Code**: 郵遞區號

## 與 JSON Profiles 的關係

本目錄包含 HTML 文件，而 JSON profiles 位於 `.docs/twcore/` 目錄中。

- **HTML 文件** (本目錄): 人類可讀的文件與說明
- **JSON Profiles** (`.docs/twcore/`): 機器可讀的結構定義，用於驗證與開發

## 使用方式

1. **開發參考**: 查看 HTML 文件了解資源結構與使用方式
2. **驗證**: 使用 JSON profiles 驗證資源是否符合規範
3. **範例**: 參考 `.docs/twcore/` 中的範例檔案

## 重要提醒

- 所有資源均基於 FHIR R4.0.1
- 必須遵循 TW Core IG 規範以符合台灣醫療資訊交換標準
- 使用時請參考官方文件：https://twcore.mohw.gov.tw/ig/twcore/



