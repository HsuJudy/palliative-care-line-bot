# 臨床評估量表參考文件

本文件提供台灣安寧照護 LINE Bot 專案中使用的臨床評估量表與 FHIR Observation 編碼對照。

## 疼痛評估量表

### 1. 數字評分法 (Numeric Rating Scale, NRS)

- **LOINC 編碼**: `72514-3` - Pain severity - 0-10 verbal numeric rating [Score] - Reported
- **SNOMED CT 編碼**: `364840001` - Pain assessment
- **評分範圍**: 0-10
  - 0: 無疼痛
  - 1-3: 輕度疼痛
  - 4-6: 中度疼痛
  - 7-10: 重度疼痛
- **FHIR Observation 範例**: 參考 `.docs/fhir-r4/observation-example-pain.json`

### 2. 視覺類比量表 (Visual Analog Scale, VAS)

- **LOINC 編碼**: `38208-5` - Pain severity - 0-100 visual analog [Score] - Reported
- **評分範圍**: 0-100 mm
- **轉換**: VAS 分數可除以 10 轉換為 0-10 分數

### 3. 臉譜疼痛量表 (Faces Pain Scale)

- **LOINC 編碼**: `38214-3` - Pain severity - Wong-Baker FACES [Score] - Reported
- **評分範圍**: 0-10 (對應 6 個臉譜)

## 心情/情緒評估

### 1. 心情評估 (Mood Assessment)

- **LOINC 編碼**: `76513-1` - Mood
- **SNOMED CT 編碼**: `422969007` - Mood assessment
- **常用值**:
  - `225746001` - Calm (平靜)
  - `225747005` - Anxious (焦慮)
  - `225748000` - Depressed (憂鬱)
  - `225749008` - Happy (快樂)
  - `225750008` - Sad (悲傷)
  - `225751007` - Angry (憤怒)
- **FHIR Observation 範例**: 參考 `.docs/fhir-r4/observation-example-mood.json`

### 2. 憂鬱評估量表 (PHQ-9)

- **LOINC 編碼**: `44249-1` - PHQ-9 quick depression assessment panel
- **評分範圍**: 0-27
- **分級**:
  - 0-4: 無憂鬱
  - 5-9: 輕度憂鬱
  - 10-14: 中度憂鬱
  - 15-19: 中重度憂鬱
  - 20-27: 重度憂鬱

### 3. 焦慮評估量表 (GAD-7)

- **LOINC 編碼**: `69737-5` - GAD-7 anxiety assessment panel
- **評分範圍**: 0-21
- **分級**:
  - 0-4: 無焦慮
  - 5-9: 輕度焦慮
  - 10-14: 中度焦慮
  - 15-21: 重度焦慮

## 其他常用評估量表

### 1. 疲勞評估 (Fatigue)

- **LOINC 編碼**: `76516-4` - Fatigue severity [Score] - Reported
- **SNOMED CT 編碼**: `84229001` - Fatigue

### 2. 睡眠品質 (Sleep Quality)

- **LOINC 編碼**: `93832-4` - Sleep quality [Score] - Reported
- **SNOMED CT 編碼**: `248262002` - Sleep quality

### 3. 生活品質 (Quality of Life)

- **LOINC 編碼**: `76513-1` - Quality of life [Score] - Reported
- **常用量表**: EORTC QLQ-C30, FACT-G

## FHIR Observation 查詢範例

### 查詢過去 7 天的疼痛評估

```
GET /Observation?subject=Patient/{patientId}&code=72514-3&date=ge{weekStartDate}&date=le{weekEndDate}
```

### 查詢過去 7 天的心情評估

```
GET /Observation?subject=Patient/{patientId}&code=76513-1&date=ge{weekStartDate}&date=le{weekEndDate}
```

### 查詢所有生命徵象類別的 Observation

```
GET /Observation?subject=Patient/{patientId}&category=vital-signs&date=ge{weekStartDate}&date=le{weekEndDate}
```

## 參考資源

- [LOINC Official Website](https://loinc.org/)
- [SNOMED CT Browser](https://browser.ihtsdotools.org/)
- [FHIR R4 Observation Resource](https://hl7.org/fhir/R4/observation.html)
- [TW Core IG Observation Profile](https://twcore.mohw.gov.tw/ig/twcore/StructureDefinition-tw-core-observation.html)

## 注意事項

1. 所有評估量表需使用標準編碼（LOINC 或 SNOMED CT）
2. 評分值需符合量表定義的範圍
3. 評估時間 (`effectiveDateTime`) 需準確記錄
4. 評估者 (`performer`) 需記錄在 Observation 中
5. 評估方法 (`method`) 需明確標示使用的量表類型

