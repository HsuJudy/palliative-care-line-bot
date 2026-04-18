# FHIR R4 Specification

本目錄包含 HL7 FHIR R4 完整規格文件。

## 來源

- **官方網站**: https://hl7.org/fhir/R4/
- **版本**: R4 (Release 4)
- **發布日期**: 2019年

## 目錄結構

```
fhir-r4/
├── README.md (本檔案)
├── index.html (FHIR R4 首頁)
├── overview.html (概覽)
├── datatypes.html (資料類型)
├── search.html (搜尋)
├── operations.html (操作)
├── patient.html (病人資源)
├── relatedperson.html (相關人員)
├── encounter.html (就醫記錄)
├── observation.html (觀察值)
├── condition.html (狀況/診斷)
└── ... (其他資源)
```

## 核心資源

### 本專案重點資源

1. **Patient** (`patient.html`)
   - 病人基本資訊
   - **重要欄位**: `deceasedDateTime` (死亡時間)
   - 姓名陣列: `name[0].text` 或 `name[0].family` + `name[0].given[0]`

2. **RelatedPerson** (`relatedperson.html`)
   - 相關人員（家屬）
   - 用於安寧照護中的家屬關係映射

3. **Encounter** (`encounter.html`)
   - 就醫記錄
   - **重要欄位**: `hospitalization.dischargeDisposition` (出院處置)
   - 可標記為 "Expired" 表示死亡

4. **Observation** (`observation.html`)
   - 觀察值（生命徵象、檢驗結果、情緒評估）
   - 使用 LOINC codes

5. **Condition** (`condition.html`)
   - 診斷/狀況
   - 使用 SNOMED CT 或 ICD-10-CM

### 其他重要資源

- **MedicationRequest**: 用藥請求
- **DiagnosticReport**: 診斷報告
- **AllergyIntolerance**: 過敏資訊
- **CarePlan**: 照護計畫
- **Communication**: 通訊記錄

## 資料類型

參考 `datatypes.html` 了解：
- HumanName (姓名)
- Address (地址)
- Identifier (識別碼)
- CodeableConcept (可編碼概念)
- Period (期間)
- 等等

## 搜尋與操作

- **Search** (`search.html`): FHIR 搜尋語法
- **Operations** (`operations.html`): FHIR 操作定義

## 編碼系統

- **LOINC**: 實驗室與臨床觀察值
- **SNOMED CT**: 臨床術語
- **ICD-10-CM**: 診斷編碼

## 使用方式

1. **開發參考**: 查看資源定義了解欄位結構
2. **驗證**: 確保資源符合 FHIR R4 規範
3. **搜尋**: 使用標準搜尋參數查詢資源

## 與 TW Core IG 的關係

- **FHIR R4**: 全球標準，定義基礎資源結構
- **TW Core IG**: 台灣特化版本，擴充台灣特定欄位（身份證、地址格式等）

使用時需同時遵循：
1. FHIR R4 基礎規範
2. TW Core IG 台灣特化擴充

## 重要提醒

- 所有資源均為陣列結構，需使用安全索引
- 死亡狀態可透過 `Patient.deceasedDateTime` 或 `Encounter.hospitalization.dischargeDisposition` 判斷
- 姓名欄位為陣列，需使用 `name[0]` 存取



