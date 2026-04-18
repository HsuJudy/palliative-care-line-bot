# Documentation Suite

本目錄包含台灣安寧照護 LINE Bot 專案所需的所有文件與規範。

## 目錄導覽

### 1. 官方活動文件
**[event-docs/](event-docs/)** - MOHW 活動文件
- 「臺灣50」優良SMART on FHIR應用程式徵案活動簡章
- THAS 官方 FAQ
- TW App Gallery 提交表格

### 2. 台灣技術標準
**[twcore/](twcore/)** - TW Core IG JSON Profiles
- 427 個 JSON 結構定義檔案
- 包含 Patient, Encounter, Observation 等資源的台灣特化版本

**[tw-core-ig/](tw-core-ig/)** - TW Core IG HTML 文件
- 完整的 Implementation Guide HTML 文件
- 資源結構說明與使用指南

### 3. SMART on FHIR 技術規範
**[smart-on-fhir/](smart-on-fhir/)** - SMART App Launch Framework
- Standalone Launch 與 EHR Launch 文件
- OAuth 2.0 + PKCE 流程說明
- Token 管理與授權指南

### 4. FHIR R4 規格
**[fhir-r4/](fhir-r4/)** - FHIR R4 完整規格
- 所有 FHIR 資源定義
- 重點資源：Patient, RelatedPerson, Encounter, Observation, Condition
- 資料類型、搜尋、操作說明

### 5. LINE API 文件
**[line-api/](line-api/)** - LINE Messaging API & LIFF
- Messaging API 文件（Webhook, Flex Messages, 訊息類型）
- **Push Messages**: `line-api/messaging-api/push-messages.md` - 主動推送訊息給用戶（週報功能）
- LIFF (LINE Front-end Framework) 文件
- 用於在 LINE 內實作 SMART on FHIR 授權流程
- **對話式介面設計模式** (`line-api/conversational-patterns.md`) - 狀態機模式、會話狀態管理、多步驟引導流程

### 6. NHI SDK 文件
**[nhi-sdk/](nhi-sdk/)** - 健保署健康存摺 SDK
- Mobile Identity Verification (手機認證) 文件
- 健保資料取得 API 說明

### 7. RAG 與向量資料庫
**[rag-vector-database/](rag-vector-database/)** - RAG 系統文件
- RAG 最佳實踐指南
- 向量資料庫選擇與使用
- Embeddings 生成與優化

### 8. 語音辨識 API
**[speech-recognition/](speech-recognition/)** - 語音辨識服務文件
- Google Cloud Speech-to-Text API 文件
- Azure Speech Services API 文件
- 台語、客語語言代碼參考
- 整合指南與最佳實踐

### 9. 文化諮詢資源
**[cultural-consultation/](cultural-consultation/)** - 文化諮詢資源文件
- 原住民文化諮詢資源
- 新住民文化諮詢資源
- 文化敏感度指南
- 整合指南

### 10. Web APIs
**[web-apis/](web-apis/)** - 瀏覽器 API 文件
- MediaRecorder API（音訊/視訊錄製）
- IndexedDB（離線儲存）

### 11. 音訊處理技術
**[audio-processing/](audio-processing/)** - 音訊處理技術文件
- AI 音訊降噪與音質增強 (`ai-audio-denoising-enhancement.md`)
- 語音轉文字（Speech-to-Text）(`speech-to-text-transcription.md`)
- 情緒分析 (`emotion-analysis.md`)

### 12. Backend 技術
**[backend/](backend/)** - 後端技術文件
- Cron Jobs 與 Queue 系統 (`cron-jobs-queue-systems.md`)

### 13. 安全性文件
**[security/](security/)** - 安全性實作指南
- 加密儲存與 PDPA 合規 (`encryption-pdpa-compliance.md`)
- 雙重驗證 (Two-Factor Authentication, 2FA) - TOTP 實作指南
- 區塊鏈存證 (Blockchain Proof of Existence) - 完整性驗證與存證流程
- 安全最佳實踐與檢查清單

### 11. 臨床評估量表
**[clinical-assessment-scales.md](clinical-assessment-scales.md)** - 臨床評估量表參考文件
- 疼痛評估量表（NRS, VAS, Faces Pain Scale）
- 心情/情緒評估（Mood Assessment, PHQ-9, GAD-7）
- LOINC 與 SNOMED CT 編碼對照
- FHIR Observation 查詢範例

### 12. FHIR 資源範例
本目錄根目錄包含 FHIR R4 資源範例，適用於台灣安寧照護 LINE Bot 專案。

## 檔案說明

### Patient Resources

- **`patient-example.json`** - 一般病患資源範例
  - 包含台灣身份證字號擴充（TW Core IG）
  - 繁體中文姓名與英文姓名
  - 台灣地址格式
  - 緊急聯絡人資訊

- **`patient-example-deceased.json`** - 已故病患資源範例
  - 包含 `deceasedDateTime` 欄位
  - 示範如何標記死亡狀態
  - 適用於喪親關懷流程

### Encounter Resources

- **`encounter-example.json`** - 一般就醫紀錄範例
  - 安寧照護服務類型
  - 住院期間資訊
  - 症狀管理與疼痛控制
  - 包含參與者（醫師、社工師）

- **`encounter-example-expired.json`** - 已結束就醫紀錄範例（死亡）
  - 包含 `hospitalization.dischargeDisposition` 標記為 "Expired"
  - 臨終照護服務類型
  - 示範如何判斷病患死亡狀態

### Observation Resources

- **`fhir-r4/observation-example-pain.json`** - 疼痛評估 Observation 範例
  - 使用 LOINC 編碼 `72514-3` (Pain severity - 0-10 verbal numeric rating)
  - 示範 0-10 疼痛評分
  - 包含評估時間、評估者、備註

- **`fhir-r4/observation-example-mood.json`** - 心情評估 Observation 範例
  - 使用 LOINC 編碼 `76513-1` (Mood)
  - 示範心情評估（平靜、焦慮、憂鬱等）
  - 包含評估時間、評估者、備註

### CareTeam & RelatedPerson Resources

- **`fhir-r4/careteam-example-family.json`** - 家屬照護團隊範例
  - 示範如何建立家屬照護團隊
  - 包含家屬成員與 LINE User ID 映射
  - 適用於週報推送功能

- **`fhir-r4/relatedperson-example-family.json`** - 家屬關係範例
  - 示範如何建立家屬關係
  - 包含 LINE User ID 擴充欄位
  - 適用於週報推送功能

## 重要欄位說明

### Patient 資源

- **`name[0]`** - 姓名為陣列，使用 `name[0].text` 或 `name[0].family` + `name[0].given[0]`
- **`deceasedDateTime`** - 死亡時間，用於判斷是否已故
- **`identifier`** - 包含醫療記錄號碼與台灣身份證字號（TW Core IG 擴充）

### Encounter 資源

- **`hospitalization.dischargeDisposition`** - 出院處置，可標記為 "Expired" 表示死亡
- **`status`** - 就醫狀態：planned, arrived, in-progress, finished, cancelled
- **`class`** - 就醫類別：AMB (門診), IMP (住院), EMER (急診) 等
- **`type`** - 使用 SNOMED CT 或 ICD-10-CM 編碼的就醫類型
- **`serviceType`** - 服務類型，例如：306098009 (Palliative care service)

## 快速參考

### 線上資源

- [HL7 FHIR R4 Specification](https://hl7.org/fhir/R4/)
- [TW Core Implementation Guide](https://twcore.mohw.gov.tw/ig/twcore/)
- [SMART App Launch Framework](https://hl7.org/fhir/smart-app-launch/)
- [LINE Developers Documentation](https://developers.line.biz/)
- [MOHW THAS Events](https://thas.mohw.gov.tw/events)

### 本地文件

所有文件已下載至本目錄，可在離線狀態下參考。詳細說明請參閱各子目錄的 README.md。

## 注意事項

1. 所有範例均遵循 FHIR R4 標準
2. 台灣特定欄位使用 TW Core IG 擴充
3. 所有使用者可見文字使用繁體中文
4. 死亡狀態可透過 `Patient.deceasedDateTime` 或 `Encounter.hospitalization.dischargeDisposition` 判斷
5. 姓名欄位為陣列，需使用安全索引存取

## Sprint 1 相關文件

### 法律諮詢功能
- **RAG 系統**: `rag-vector-database/rag-best-practices.md`
- **法律文件**: `../rag/laws`

### 遺言錄製功能
- **LIFF 介面**: `line-api/liff/`
- **MediaRecorder**: `web-apis/mediarecorder-api.md`
- **離線儲存**: `web-apis/indexeddb.md`

### 定時觸發功能
- **觸發機制文件**: `digital-legacy/trigger-mechanism.md` - 完整的 API 文件、使用方式、測試指南
- **Cron/Queue**: `backend/cron-jobs-queue-systems.md`

## Sprint 2 相關文件

### AI 降噪與音質增強
- **AI 降噪**: `audio-processing/ai-audio-denoising-enhancement.md`
- **音訊格式處理**: 使用 fluent-ffmpeg 進行格式轉換

### 智慧轉錄與情緒分析
- **語音轉文字**: `audio-processing/speech-to-text-transcription.md`
- **情緒分析**: `audio-processing/emotion-analysis.md`
- **多語言支援**: 繁體中文、台語、客語（Sprint 5 擴展）

### 加密儲存系統
- **加密技術**: `security/encryption-pdpa-compliance.md`
- **PDPA 合規**: AES-256-GCM 加密、金鑰管理、存取控制

### 觸發提醒機制
- **Cron Jobs**: `backend/cron-jobs-queue-systems.md`
- **Queue 系統**: Bull/BullMQ 實作

## Sprint 4 相關文件

### 遺願清單助理功能
- **對話式介面**: `line-api/conversational-patterns.md` - 狀態機模式、會話狀態管理
- **數位遺產處理**: `digital-legacy/social-media-account-management.md` - 社群帳號遺產處理指引
- **遺言觸發機制**: `digital-legacy/trigger-mechanism.md` - 定時發送遺言功能
- **數位遺產目錄**: `digital-legacy/README.md`

## Sprint 5 相關文件

### 多語系支援
- **語音辨識 API**: `speech-recognition/README.md`
  - Google Cloud Speech-to-Text: `speech-recognition/google-cloud-speech-api.md`
  - Azure Speech Services: `speech-recognition/azure-speech-api.md`
- **文化諮詢資源**: `cultural-consultation/README.md`

## Sprint 3 相關文件

### 家庭決策支援功能
- **週報功能**: `tasks/sprint3-task2-mood-pain-weekly-reports.md` - 詳細任務文件
- **疼痛評估範例**: `fhir-r4/observation-example-pain.json`
- **心情評估範例**: `fhir-r4/observation-example-mood.json`
- **家屬照護團隊範例**: `fhir-r4/careteam-example-family.json`
- **家屬關係範例**: `fhir-r4/relatedperson-example-family.json`
- **臨床評估量表**: `clinical-assessment-scales.md`
- **LINE Push Messages**: `line-api/messaging-api/push-messages.md`

## Sprint 6 相關文件

### 守門人認證與區塊鏈存證
- **雙重驗證**: `security/two-factor-authentication.md`
- **區塊鏈存證**: `security/blockchain-proof-of-existence.md`
- **安全指南**: `security/README.md`
