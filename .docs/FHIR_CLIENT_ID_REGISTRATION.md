# 如何取得 THAS FHIR Client ID

## 概述

您正在使用的 FHIR 伺服器是 **THAS (Taiwan Health Administration System)**：
```
https://thas.mohw.gov.tw/v/r4/sim/...
```

這是衛生福利部提供的台灣健康資訊交換平台 FHIR 伺服器。

## 取得 FHIR_CLIENT_ID 的方法

### ⭐ 方法 1: 透過 THAS 沙盒註冊（最快速，推薦用於開發測試）

根據 THAS 網站，**沙盒環境允許用戶上傳自己的測試資料**，這是最直接的開發測試方式：

**沙盒資訊：**
- **FHIR Server URL**: `https://thas.mohw.gov.tw/v/r4/fhir`
- **說明**: 請先使用 Postman 或其他工具，將測試資料匯入 FHIR Server URL，完成後再輸入 Launch URL 進行應用程式測試

**步驟：**
1. **註冊 THAS 會員**
   - 訪問：https://thas.mohw.gov.tw/
   - 點擊右上角「註冊」按鈕
   - 完成會員註冊

2. **登入並訪問沙盒**
   - 登入後，點擊導覽列中的「Sand box」按鈕
   - 或點擊首頁「SMART提案」區塊中的「前往Sand-box測試」連結
   - 會開啟一個「SAND-BOX」對話框

3. **沙盒對話框介面說明**
   根據實際瀏覽 THAS 網站，沙盒對話框包含以下元素：
   - **Launch 類型選擇**：下拉選單，預設為 "EHR Launch"
   - **使用說明**：明確指示「請先使用 Postman 或其他工具，將測試資料匯入下方 FHIR Server URL，完成後再輸入Launch URL進行應用程式測試」
   - **FHIR Server URL 顯示**：`https://thas.mohw.gov.tw/v/r4/fhir`（可點擊連結）
   - **Launch URL 輸入欄位**：用於輸入您的應用程式 Launch URL
   - **完成按鈕**：提交設定並開始測試

4. **上傳測試資料**
   - 使用 Postman 或其他工具（如 curl、FHIR Client）
   - 將測試資料 POST 到沙盒 FHIR Server URL
   - 例如：`POST https://thas.mohw.gov.tw/v/r4/fhir/Patient`
   - 上傳您需要的測試資源（Patient, Observation, Encounter 等）
   - **重要**：必須先完成資料上傳，才能進行 Launch URL 測試

5. **在沙盒中測試應用程式**
   - 在沙盒對話框中輸入您的 Launch URL
   - 選擇適當的 Launch 類型（EHR Launch 或 Standalone Launch）
   - 點擊「完成」按鈕開始測試
   - 系統會使用您上傳的測試資料進行 SMART on FHIR Launch

5. **查看教學影片**
   - 根據 FAQ，THAS 網站上有測試沙盒教學影片
   - 訪問：https://thas.mohw.gov.tw/ 查看相關教學內容

6. **下載操作手冊**
   - 網站上有「下載操作手冊」連結
   - 手冊應該包含詳細的 Client ID 註冊流程

**聯絡資訊（如有問題）：**
- 聯絡信箱：medstandard@itri.org.tw
- 總機電話：(02) 8590-6666

### 方法 2: 透過「臺灣50」活動申請（用於正式上架）

根據您的活動文件（`.docs/event-docs/`），您正在參與「臺灣50」優良SMART on FHIR應用程式徵案活動。

**聯絡資訊：**
- **聯絡人**: 陳小姐
- **電話**: 03-5919291
- **Email**: cyc180@itri.org.tw
- **活動網站**: https://thas.mohw.gov.tw/events

**申請步驟：**
1. 聯絡活動主辦單位（陳小姐）
2. 說明您需要註冊 FHIR Client ID 用於「臺灣50」活動
3. 提供以下資訊：
   - 應用程式名稱：安寧照護 LINE Bot
   - 應用程式用途：安寧病房陪伴機器人
   - Redirect URI：`https://your-domain.com/liff`（或您的 LIFF URL）
   - 應用程式類型：SMART on FHIR Standalone Launch

### 方法 3: 直接聯絡 THAS 管理單位

如果活動申請流程較慢，可以直接聯絡 THAS 平台管理單位：

1. **訪問 THAS 官方網站**
   - 網站：https://thas.mohw.gov.tw
   - 尋找「開發者」或「API 註冊」相關頁面

2. **填寫應用程式註冊表單**
   - 提供應用程式基本資訊
   - 設定 OAuth Redirect URI
   - 說明應用程式用途

3. **等待審核**
   - THAS 會審核您的申請
   - 審核通過後會提供 `FHIR_CLIENT_ID` 和 `FHIR_CLIENT_SECRET`（如需要）


## 沙盒測試流程

### 使用沙盒進行開發測試

THAS 沙盒允許您上傳自己的測試資料，這是開發和測試應用程式的最佳方式：

**1. 準備測試資料**
- 準備符合 FHIR R4 格式的測試資源（JSON）
- 例如：Patient、Observation、Encounter 等
- 確保資料符合 TW Core IG 規範（如使用台灣身份證字號格式）

**2. 上傳測試資料到沙盒**
```bash
# 使用 curl 上傳 Patient 資源範例
curl -X POST https://thas.mohw.gov.tw/v/r4/fhir/Patient \
  -H "Content-Type: application/fhir+json" \
  -d '{
    "resourceType": "Patient",
    "identifier": [{
      "system": "http://www.mohw.gov.tw/twcore/StructureDefinition/tw-core-patient-tw-national-id",
      "value": "A123456789"
    }],
    "name": [{
      "family": "測試",
      "given": ["病患"]
    }]
  }'
```

**3. 驗證資料已上傳**
```bash
# 查詢上傳的 Patient
curl https://thas.mohw.gov.tw/v/r4/fhir/Patient?identifier=A123456789
```

**4. 在沙盒中測試 SMART on FHIR Launch**
- 登入 THAS 網站
- 點擊導覽列的「Sand box」按鈕，開啟「SAND-BOX」對話框
- 在對話框中：
  - **選擇 Launch 類型**：從下拉選單選擇（預設為 "EHR Launch"）
  - **確認 FHIR Server URL**：應顯示 `https://thas.mohw.gov.tw/v/r4/fhir`
  - **輸入 Launch URL**：在「請輸入網址」欄位中輸入您的應用程式 Launch URL
    - 例如：`https://your-domain.com/liff` 或 `http://localhost:3000/liff`（開發環境）
  - **點擊「完成」按鈕**：提交並開始測試
- 系統會使用您上傳的測試資料進行 SMART on FHIR Launch
- 測試完成後，可以查看應用程式是否正常運作

**關於 Client ID 的說明：**
- 沙盒對話框中**沒有直接顯示 Client ID 註冊欄位**
- 但根據 SMART on FHIR 標準，Launch 流程通常需要 Client ID
- 可能的取得方式：
  1. Client ID 可能在登入會員後自動分配
  2. 可能需要在下載的操作手冊中查看註冊流程
  3. 可能需要透過「SMART 提案」流程申請
  4. 建議查看 THAS 網站上的教學影片了解詳細流程

**注意事項：**
- 沙盒環境的資料是獨立的，不會影響實際病患資料
- 可以隨時清除或重新上傳測試資料
- 建議使用符合 TW Core IG 的測試資料，以確保與實際環境一致
- **必須先上傳測試資料**，才能進行 Launch URL 測試
- Launch URL 必須是可公開訪問的 HTTPS 網址（或開發環境的 localhost）

## 設定步驟

### 1. 取得 Client ID 後，更新 `.env` 檔案

```bash
# FHIR 伺服器設定
FHIR_SERVER_URL=https://thas.mohw.gov.tw/v/r4/sim/.../fhir
FHIR_CLIENT_ID=your_actual_client_id_here  # 替換成實際的 Client ID
FHIR_CLIENT_SECRET=your_client_secret_if_needed  # 如果需要
FHIR_REDIRECT_URI=https://your-domain.com/liff  # 或 http://localhost:3000/liff (開發環境)
```

### 2. 驗證設定

執行健康檢查：
```bash
node check-health.js
```

應該看到：
```
FHIR_CLIENT_ID: ✅ SET (實際值)
```

### 3. 測試 FHIR 連線

啟動伺服器後，可以測試 FHIR 連線：
```bash
# 檢查 FHIR Server Metadata
curl https://thas.mohw.gov.tw/v/r4/sim/.../fhir/metadata
```

## 重要注意事項

### 1. Redirect URI 必須匹配

- 在 THAS 註冊時提供的 Redirect URI 必須與 `.env` 中的 `FHIR_REDIRECT_URI` 完全一致
- 包括協議（http/https）、域名、端口和路徑

### 2. 開發環境 vs 生產環境

- **開發環境**: 可以使用 `http://localhost:3000/liff`
- **生產環境**: 必須使用 HTTPS，例如 `https://your-domain.com/liff`

### 3. Client Secret

- 如果 THAS 提供 `FHIR_CLIENT_SECRET`，這是機密資訊，必須妥善保管
- 不要將 Client Secret 提交到版本控制系統
- 確保 `.env` 檔案在 `.gitignore` 中

### 4. 活動要求

根據「臺灣50」活動文件：
- 應用程式需已在臨床使用或通過 TFDA 認證
- 試用版本要求至少 6 個月
- 確保應用程式符合 TW Core IG 規範

## THAS 官方 FAQ 重要資訊

根據 THAS 網站常見問題（FAQ）頁面（https://thas.mohw.gov.tw/faq），以下是與 FHIR API 串接相關的重要問答：

### FAQ 2.1: 如何申請 FHIR API 的串接？

**問題**：如何申請 FHIR API 的串接？若醫院內有 FHIR 格式的病歷資料庫，是否可直接申請串接？

**官方回答**：
> 醫院病歷資料（含 FHIR 格式）受法規規範，對外公開與應用皆有規範。若有串接需求，請廠商直接與目標醫院聯繫洽談。

**重要區分** ⚠️：
這個 FAQ 回答是關於**實際病患資料的 FHIR API 串接**，與**取得 THAS FHIR Client ID** 是兩件不同的事：

1. **取得 THAS FHIR Client ID**（我們正在申請的）：
   - ✅ 用於 THAS 沙盒環境測試
   - ✅ 用於「臺灣50」活動參賽
   - ✅ 透過 THAS 平台或活動主辦單位申請
   - ❌ **不需要**直接聯絡醫院

2. **取得實際醫院病患資料的 FHIR API 串接**（FAQ 2.1 提到的）：
   - ⚠️ 用於存取**真實病患資料**
   - ⚠️ 需要與**個別醫院直接聯繫**
   - ⚠️ 需要經過醫院審核
   - ⚠️ 這是**生產環境**的資料串接，不是測試環境

**解讀**：
- FAQ 2.1 的回答是針對**實際病患資料**的串接需求
- 對於**測試和開發**，我們申請的是 THAS 沙盒的 Client ID，**不需要**聯絡醫院
- 只有在需要存取**真實醫院病患資料**時，才需要與目標醫院直接聯繫

### FAQ 2.2: 沙盒測試是否有更詳盡的手冊？

**問題**：在醫療資訊大平台網頁上，沙盒測試僅提供 FHIR Server URL 和簡短說明，是否有更詳盡的手冊或其他說明？

**官方回答**：
> 目前已在以下網站放置測試沙盒教學影片，請參考連結：https://thas.mohw.gov.tw/

**解讀**：
- THAS 主網站上有測試沙盒教學影片
- 建議訪問 https://thas.mohw.gov.tw/ 查看相關教學內容
- 這些影片應該包含詳細的沙盒使用說明

### FAQ 2.5: 是否支援 Standalone Launch？

**問題**：本次 SMART App 上架是否支援 Standalone Launch 方式啟動？

**說明**：此問題在 FAQ 中列出，但需要點擊查看完整答案。根據您的應用程式需求（安寧照護 LINE Bot），應該支援 Standalone Launch。

## 常見問題

### Q: 如果還沒有 Client ID，應用程式可以運行嗎？

**A:** 可以，但 FHIR 相關功能會失敗：
- ✅ LINE Bot 基本功能可以運行
- ✅ 非 FHIR 功能可以正常使用
- ❌ FHIR 資料查詢會失敗
- ❌ SMART on FHIR 登入會失敗

### Q: 測試環境需要註冊嗎？

**A:** 視 THAS 政策而定：
- 某些測試環境允許使用公開 Client ID
- 某些測試環境仍需要註冊
- 建議聯絡 THAS 確認測試環境政策

### Q: Client ID 審核需要多久？

**A:** 通常需要：
- 活動申請：可能需要配合活動時程
- 直接申請：通常 1-2 週
- 建議提前申請，避免影響開發進度

### Q: 可以同時使用多個 Client ID 嗎？

**A:** 可以，但需要：
- 在程式碼中動態選擇 Client ID
- 或使用不同的環境變數（如 `FHIR_CLIENT_ID_DEV`、`FHIR_CLIENT_ID_PROD`）

## 下一步

1. **立即行動**：
   - 聯絡陳小姐（cyc180@itri.org.tw）申請 Client ID
   - 或訪問 THAS 網站查看註冊流程

2. **準備資訊**：
   - 應用程式名稱和描述
   - Redirect URI（開發和生產環境）
   - 應用程式用途說明

3. **暫時設定**：
   - 如果只是測試非 FHIR 功能，可以暫時使用 `your_fhir_client_id` 作為佔位符
   - 但記得在取得實際 Client ID 後立即更新

## THAS 網站結構導覽

根據實際瀏覽 THAS 網站（https://thas.mohw.gov.tw/），以下是網站的主要結構：

### 主要導覽選單
- **首頁** (`/`)：主頁面，包含最新消息、SMART 說明、新上架 SMART、SMART 提案流程
- **處長的話** (`/smart/message-from-director`)：平台介紹
- **SMART Marketplace** (`/smart/marketplace`)：應用程式市集
- **Sand box**：按鈕，點擊後開啟沙盒對話框
- **SMART 提案** (`/smart/proposal`)：提案相關頁面
- **常見問題(FAQ)** (`/faq`)：FAQ 頁面，包含「臺灣50」活動相關問答

### 重要頁面功能

**首頁「SMART提案」區塊**：
- 顯示 4 步驟提案流程：
  1. **Sand box軟體測試**：確認規則能正常運行並取得測試結果
  2. **測試成功 填寫「提案表」**：輸入規則名稱、應用說明、使用的FHIR resources / 術語值集等
  3. **審查確認**：資訊處將根據應用程式資訊、聯絡人資訊、系統展示等項目進行審查
  4. **上架至 MARKETPLACE**：審核通過過後，上架供他人使用
- 包含「前往提案」按鈕（需先登入會員）
- 包含「下載操作手冊」連結

**首頁「Sandbox 說明」區塊**：
- 說明：Sandbox 是專為提案者打造之符合 SMART on FHIR 標準的獨立測試環境
- 在這裡，您可自由測試或執行任何程式碼，為您的提案提供安全、零風險的驗證空間
- 包含「軟體檢核驗證」按鈕

**活動橫幅**：
- 首頁頂部有「臺灣50」優良SMART on FHIR應用程式徵案活動的橫幅
- 點擊可前往活動頁面：https://thas.mohw.gov.tw/events

### 聯絡資訊（網站頁尾）
- **地址**：115204 台北市南港區忠孝東路6段488號
- **總機電話**：(02) 8590-6666
- **傳真號碼**：(02) 8590-6000
- **聯絡信箱**：medstandard@itri.org.tw

## 參考資源

- **THAS 官方網站**: https://thas.mohw.gov.tw
- **THAS FAQ 頁面**: https://thas.mohw.gov.tw/faq
- **活動網站**: https://thas.mohw.gov.tw/events
- **TW Core IG**: https://twcore.hl7.org.tw/ig/twcore/
- **SMART on FHIR 文件**: http://docs.smarthealthit.org/

---

**最後更新**: 2025-01-24（已根據實際瀏覽 THAS 網站更新沙盒介面說明和 FAQ 資訊）

