# FHIR Client ID 申請快速指南

**目標**: 立即開始 FHIR Client ID 申請流程  
**預估時間**: 5-10 分鐘準備，1-2 週審核

---

## ⚠️ 重要說明

**關於是否需要聯絡醫院**：
- ❌ **不需要**直接聯絡醫院來取得 THAS FHIR Client ID
- ✅ 此申請是為了取得 **THAS 沙盒環境**的 Client ID（用於測試和開發）
- ✅ 透過 THAS 平台或「臺灣50」活動申請即可
- ⚠️ 只有在未來需要存取**真實醫院病患資料**時，才需要與目標醫院直接聯繫

**FAQ 2.1 的說明**：
THAS 網站 FAQ 2.1 提到「請廠商直接與目標醫院聯繫」，這是針對**實際病患資料**的串接，與我們申請的**測試環境 Client ID** 不同。

---

## 🚀 立即行動（3 步驟）

### 步驟 1: 準備申請 Email（5 分鐘）

複製以下 Email 範本，填入您的資訊：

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
- LIFF ID：2008759653-S4nNh92r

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

詳細申請資訊請見附件（.docs/FHIR_CLIENT_ID_APPLICATION.md）。

如有任何問題，請隨時與我們聯繫。

謝謝！

[您的姓名]
[您的 Email]
[您的電話]
```

### 步驟 2: 發送申請 Email

**收件人**: cyc180@itri.org.tw  
**副本**: medstandard@itri.org.tw（備用）  
**附件**: `.docs/FHIR_CLIENT_ID_APPLICATION.md`

**發送前檢查**:
- [ ] 已填入您的姓名和聯絡方式
- [ ] 已確認應用程式資訊正確
- [ ] 已附上申請文件

### 步驟 3: 記錄申請狀態

在 `.cursor/product_backlog.md` 中更新 INFRA-1 狀態：
- 申請日期：2025-01-24
- 申請方式：「臺灣50」活動
- 聯絡人：陳小姐
- 狀態：已提交，等待審核

---

## 📋 申請後行動

### 立即（申請當天）

1. **確認收到回覆**
   - 檢查 Email 是否收到確認回覆
   - 記錄申請編號（如有）

2. **準備沙盒測試**（可選，不阻塞）
   - 註冊 THAS 會員：https://thas.mohw.gov.tw/
   - 登入並訪問 Sand box
   - 上傳測試資料（Patient, Observation 等）

### 第一週

1. **追蹤進度**
   - 發送跟進 Email（如未收到回覆）
   - 確認審核狀態

2. **準備技術文件**（如需要）
   - 應用程式架構圖
   - FHIR 資源使用說明
   - 安全性說明

### 取得 Client ID 後

1. **更新環境變數**
   ```bash
   # 編輯 .env 檔案
   FHIR_CLIENT_ID=實際取得的_client_id
   ```

2. **驗證設定**
   ```bash
   node check-health.js
   ```

3. **測試 FHIR 連線**
   ```bash
   # 測試沙盒環境
   curl https://thas.mohw.gov.tw/v/r4/fhir/metadata
   ```

4. **更新待辦清單**
   - 在 `.cursor/product_backlog.md` 中標記 INFRA-1 為已完成

---

## 🔄 備用方案

如果「臺灣50」活動申請流程較慢，可以同時：

1. **直接聯絡 THAS 管理單位**
   - Email: medstandard@itri.org.tw
   - 電話: (02) 8590-6666
   - 使用相同的申請文件

2. **使用沙盒環境開發**
   - 註冊 THAS 會員
   - 使用沙盒進行開發和測試
   - 待正式 Client ID 取得後再切換

---

## 📞 聯絡資訊

### 主要聯絡人（「臺灣50」活動）

- **姓名**: 陳小姐
- **Email**: cyc180@itri.org.tw
- **電話**: 03-5919291
- **活動網站**: https://thas.mohw.gov.tw/events

### 備用聯絡人（THAS 管理單位）

- **Email**: medstandard@itri.org.tw
- **電話**: (02) 8590-6666
- **地址**: 115204 台北市南港區忠孝東路6段488號

---

## ✅ 檢查清單

### 申請前
- [x] 確認應用程式資訊
- [x] 確認 Redirect URI
- [x] 準備申請文件
- [ ] 填入個人聯絡資訊
- [ ] 發送申請 Email

### 申請後
- [ ] 收到確認回覆
- [ ] 記錄申請日期和編號
- [ ] 設定提醒（1 週後跟進）
- [ ] 準備技術文件（如需要）

### 取得 Client ID 後
- [ ] 更新 `.env` 檔案
- [ ] 執行健康檢查
- [ ] 測試 FHIR 連線
- [ ] 在沙盒環境測試 Launch
- [ ] 更新待辦清單狀態

---

**最後更新**: 2025-01-24  
**下一步**: 發送申請 Email 至 cyc180@itri.org.tw

