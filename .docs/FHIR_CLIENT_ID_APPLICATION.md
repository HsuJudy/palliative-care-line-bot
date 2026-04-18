# FHIR Client ID 申請文件

**申請日期**: 2025-01-24  
**申請狀態**: 📋 待提交  
**申請方式**: 透過「臺灣50」活動申請（推薦）

---

## 📋 申請資訊

### 基本資訊

- **應用程式名稱**: 安寧照護 LINE Bot（安寧病房陪伴機器人）
- **應用程式類型**: SMART on FHIR Standalone Launch
- **活動名稱**: 「臺灣50」優良SMART on FHIR應用程式徵案
- **開發單位**: [待填寫]

### 技術規格

- **FHIR 版本**: R4
- **Launch 類型**: Standalone Launch
- **OAuth 2.0**: 支援 PKCE
- **Redirect URI**:
  - **開發環境**: `http://localhost:3000/liff`（測試用）✅ 已確認
  - **生產環境**: `https://your-domain.com/liff`（待確認實際域名）
  - **LIFF ID**: `2008759653-S4nNh92r`（主要 LIFF App）
  - **LIFF ID (Legacy Recording)**: `2008759653-PrNcLbQG`（遺言錄製專用）
  - **LIFF URL**: `https://liff.line.me/2008759653-S4nNh92r`（如果使用 LINE LIFF）

### 重要說明 ⚠️

**關於 FHIR Client ID 申請**：
- 此申請是為了取得 **THAS 沙盒環境**的 FHIR Client ID
- 用於**開發測試**和「臺灣50」活動參賽
- **不需要**直接聯絡醫院
- 只有在需要存取**真實醫院病患資料**時，才需要與目標醫院直接聯繫

**關於實際病患資料**（未來需求）：
- 如需存取真實病患資料，需與個別醫院直接聯繫
- 這是生產環境的需求，與此申請不同

### 應用程式用途

**主要功能**:
1. **專業醫療與法律諮詢**: 提供《病人自主權利法》與《安寧緩和醫療條例》相關法律諮詢
2. **家庭共享與決策空間**: 中立第三方調解機制與病患身心狀態週報
3. **遺願清單助理**: 協助病患整理人生回憶錄、預約告別式風格
4. **數位遺言導引**: 錄製多模態數位遺言（錄音/錄影）
5. **時光膠囊後台系統**: 加密儲存與守門人認證機制

**目標用戶**:
- 病患本人（50-80 歲）
- 主要照顧者（30-60 歲）
- 醫療社工（25-45 歲）

**使用的 FHIR Resources**:
- `Patient`: 病患基本資料
- `Observation`: 病患身心狀態觀察（心情、疼痛指數等）
- `Condition`: 臨床條件判斷（末期、不可逆昏迷等）
- `Encounter`: 醫療接觸記錄（可選）

### 符合規範

- ✅ **TW Core IG**: 符合台灣核心實作指引
- ✅ **PDPA 規範**: 符合個人資料保護法
- ✅ **SMART on FHIR**: 符合 SMART on FHIR 標準
- ✅ **FHIR R4**: 使用 FHIR R4 版本

---

## 📧 申請聯絡資訊

### 方法 1: 透過「臺灣50」活動申請（推薦）

**聯絡人**: 陳小姐  
**電話**: 03-5919291  
**Email**: cyc180@itri.org.tw  
**活動網站**: https://thas.mohw.gov.tw/events

**申請步驟**:
1. 發送 Email 至 cyc180@itri.org.tw
2. 標題：`【臺灣50活動】FHIR Client ID 申請 - 安寧照護 LINE Bot`
3. 附上此申請文件
4. 說明參與「臺灣50」優良SMART on FHIR應用程式徵案活動

### 方法 2: 直接聯絡 THAS 管理單位

**聯絡信箱**: medstandard@itri.org.tw  
**總機電話**: (02) 8590-6666  
**地址**: 115204 台北市南港區忠孝東路6段488號

---

## 📝 Email 範本

### 範本 1: 透過「臺灣50」活動申請

```
主旨：【臺灣50活動】FHIR Client ID 申請 - 安寧照護 LINE Bot

陳小姐您好，

我們正在參與「臺灣50」優良SMART on FHIR應用程式徵案活動，開發「安寧照護 LINE Bot」應用程式。

為了完成應用程式的開發與測試，需要申請 THAS FHIR 伺服器的 Client ID。

【應用程式資訊】
- 應用程式名稱：安寧照護 LINE Bot（安寧病房陪伴機器人）
- 應用程式類型：SMART on FHIR Standalone Launch
- FHIR 版本：R4
- 符合規範：TW Core IG、PDPA、SMART on FHIR

【技術規格】
- Launch 類型：Standalone Launch
- OAuth 2.0：支援 PKCE
- Redirect URI（開發環境）：http://localhost:3000/liff
- Redirect URI（生產環境）：待確認實際域名後提供

【主要功能】
1. 專業醫療與法律諮詢（《病人自主權利法》相關）
2. 家庭共享與決策空間（中立調解機制）
3. 遺願清單助理
4. 數位遺言導引
5. 時光膠囊後台系統

【使用的 FHIR Resources】
- Patient（病患基本資料）
- Observation（身心狀態觀察）
- Condition（臨床條件判斷）
- Encounter（醫療接觸記錄，可選）

詳細申請資訊請見附件。

如有任何問題，請隨時與我們聯繫。

謝謝！

[您的姓名]
[您的聯絡方式]
```

### 範本 2: 直接聯絡 THAS 管理單位

```
主旨：FHIR Client ID 申請 - 安寧照護 LINE Bot

THAS 管理單位您好，

我們正在開發「安寧照護 LINE Bot」應用程式，需要申請 THAS FHIR 伺服器的 Client ID。

【應用程式資訊】
- 應用程式名稱：安寧照護 LINE Bot（安寧病房陪伴機器人）
- 應用程式類型：SMART on FHIR Standalone Launch
- FHIR 版本：R4
- 符合規範：TW Core IG、PDPA、SMART on FHIR

【技術規格】
- Launch 類型：Standalone Launch
- OAuth 2.0：支援 PKCE
- Redirect URI（開發環境）：http://localhost:3000/liff
- Redirect URI（生產環境）：待確認實際域名後提供

【主要功能】
1. 專業醫療與法律諮詢
2. 家庭共享與決策空間
3. 遺願清單助理
4. 數位遺言導引
5. 時光膠囊後台系統

【使用的 FHIR Resources】
- Patient、Observation、Condition、Encounter

詳細申請資訊請見附件。

如有任何問題，請隨時與我們聯繫。

謝謝！

[您的姓名]
[您的聯絡方式]
```

---

## ✅ 申請檢查清單

### 申請前準備

- [ ] 確認應用程式名稱和用途描述
- [ ] 確認 Redirect URI（開發和生產環境）
- [ ] 準備應用程式說明文件
- [ ] 確認符合 TW Core IG 規範
- [ ] 確認符合 PDPA 規範

### 申請提交

- [ ] 選擇申請方式（「臺灣50」活動 或 直接申請）
- [ ] 撰寫並發送申請 Email
- [ ] 附上此申請文件
- [ ] 記錄申請日期和聯絡人

### 申請後追蹤

- [ ] 確認收到申請確認回覆
- [ ] 追蹤審核進度（建議每週跟進一次）
- [ ] 準備回答可能的技術問題
- [ ] 準備提供額外文件（如需要）

### 取得 Client ID 後

- [ ] 更新 `.env` 檔案
- [ ] 執行 `node check-health.js` 驗證設定
- [ ] 在沙盒環境測試 SMART on FHIR Launch
- [ ] 上傳測試資料到沙盒
- [ ] 驗證 FHIR 資源讀取/寫入功能
- [ ] 更新 `.cursor/product_backlog.md` 中的 INFRA-1 狀態

---

## 📅 時程預估

- **申請提交**: 2025-01-24（目標）
- **審核時間**: 1-2 週（預估）
- **取得 Client ID**: 2025-02-07（預估，取決於審核速度）
- **測試完成**: 取得後 1 週內

---

## 🔗 相關資源

- **申請指南**: `.docs/FHIR_CLIENT_ID_REGISTRATION.md`
- **活動文件**: `.docs/event-docs/`
- **產品待辦清單**: `.cursor/product_backlog.md` (INFRA-1)
- **THAS 官方網站**: https://thas.mohw.gov.tw/
- **活動網站**: https://thas.mohw.gov.tw/events
- **TW Core IG**: https://twcore.hl7.org.tw/ig/twcore/

---

## 📝 備註

- 此申請文件為模板，請根據實際情況調整
- 建議優先透過「臺灣50」活動申請，審核速度可能較快
- 開發期間可使用沙盒環境進行測試（需先註冊 THAS 會員）
- 生產環境的 Redirect URI 需在部署後確認實際域名

---

**最後更新**: 2025-01-24

