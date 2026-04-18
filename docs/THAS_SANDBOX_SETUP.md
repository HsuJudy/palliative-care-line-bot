# THAS FHIR 沙盒設定指南

## 📋 沙盒資訊

### Provider Standalone Launch 設定

- **ISS Server URL**: `https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir`
- **Patient Viewer**: `https://thas.mohw.gov.tw/patient-browser/`
- **Launch Type**: Provider Standalone Launch
- **標準**: FHIR R4 + TW Core IG

---

## 🔧 環境變數設定

### 1. 設定 FHIR 伺服器 URL

在 `.env` 檔案中設定：

```bash
FHIR_SERVER_URL=https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir
```

### 2. 註冊 FHIR Client ID

#### 步驟 1: 訪問 THAS 沙盒網站
1. 前往：https://thas.mohw.gov.tw/
2. 註冊或登入帳號

#### 步驟 2: 建立應用程式
1. 進入「應用程式管理」或「App Registration」
2. 選擇「Provider Standalone Launch」
3. 填寫應用程式資訊：
   - **應用程式名稱**: 安寧寶 LINE Bot
   - **Redirect URI**: `https://[your-domain]/liff/fhir-auth.html`
     - 範例：`https://taiwancares.com/liff/fhir-auth.html`
   - **Scope**: `openid profile patient/*.read user/*.read`
   - **Grant Type**: `authorization_code` (PKCE enabled)

#### 步驟 3: 取得 Client ID
- 複製系統產生的 `FHIR_CLIENT_ID`
- 在 `.env` 檔案中設定：

```bash
FHIR_CLIENT_ID=your_client_id_from_thas
```

### 3. 完整環境變數範例

```bash
# FHIR 沙盒設定
FHIR_SERVER_URL=https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir
FHIR_CLIENT_ID=your_client_id_from_thas
FHIR_REDIRECT_URI=https://taiwancares.com/liff/fhir-auth.html

# LINE Bot 設定（其他必要變數）
LINE_CHANNEL_ACCESS_TOKEN=your_channel_access_token
LINE_CHANNEL_SECRET=your_channel_secret
LIFF_ID=your_liff_id
APP_URL=https://taiwancares.com
```

---

## 🧪 測試沙盒連線

### 1. 檢查 FHIR 伺服器可用性

```bash
curl -I https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir/metadata
```

預期回應：`200 OK` 與 FHIR CapabilityStatement

### 2. 檢查 SMART Configuration

```bash
curl https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir/.well-known/smart-configuration
```

預期回應：JSON 格式的 SMART 設定，包含：
- `authorization_endpoint`
- `token_endpoint`
- `registration_endpoint` (如適用)

### 3. 使用測試腳本

```bash
node test-basic-fhir-operations.js
```

---

## 📱 影片示範準備

### 測試帳號準備

1. **在 THAS 沙盒中建立測試病患**
   - 使用 Patient Viewer: https://thas.mohw.gov.tw/patient-browser/
   - 建立或選擇測試病患
   - 記錄病患 ID 以便示範

2. **準備測試資料**
   - 確保測試病患有：
     - 基本資料（姓名、性別、生日）
     - 至少一筆檢驗報告（Observation）
     - 至少一筆用藥記錄（MedicationStatement）

### 示範流程檢查清單

- [ ] 環境變數已正確設定
- [ ] FHIR 伺服器連線測試通過
- [ ] LIFF 頁面可正常開啟
- [ ] SMART on FHIR 授權流程可正常運作
- [ ] 可成功查詢病患基本資料
- [ ] 可成功查詢檢驗報告
- [ ] 可成功查詢用藥資訊
- [ ] Flex Message 顯示正常

---

## 🔍 疑難排解

### 問題 1: 無法連線到 FHIR 伺服器

**症狀**: 出現網路錯誤或連線逾時

**解決方案**:
1. 檢查網路連線
2. 確認 FHIR_SERVER_URL 設定正確
3. 檢查防火牆設定
4. 嘗試使用 curl 測試連線

### 問題 2: OAuth 授權失敗

**症狀**: 授權頁面顯示錯誤或無法完成授權

**解決方案**:
1. 確認 `FHIR_CLIENT_ID` 設定正確
2. 確認 `FHIR_REDIRECT_URI` 與 THAS 註冊的 URI 完全一致（包含協議、域名、路徑）
3. 確認 Redirect URI 使用 HTTPS（生產環境）
4. 檢查 Scope 設定是否正確

### 問題 3: 無法讀取病患資料

**症狀**: 授權成功但無法查詢病患資料

**解決方案**:
1. 確認 Scope 包含 `patient/*.read`
2. 確認測試病患 ID 正確
3. 檢查 FHIR 伺服器是否有該病患資料
4. 查看瀏覽器 Console 錯誤訊息

### 問題 4: LIFF 頁面無法開啟

**症狀**: 點擊「醫療諮詢」後無法開啟 LIFF 頁面

**解決方案**:
1. 確認 `LIFF_ID` 設定正確
2. 確認 `APP_URL` 設定正確
3. 在 LINE Developers Console 檢查 LIFF App 設定
4. 確認 LIFF App 的 Endpoint URL 正確

---

## 📚 相關資源

- **THAS 官方網站**: https://thas.mohw.gov.tw/
- **THAS 活動頁面**: https://thas.mohw.gov.tw/events
- **FHIR R4 規範**: https://hl7.org/fhir/R4/
- **TW Core IG**: https://twcore.hl7.org.tw/ig/twcore/
- **SMART on FHIR 文件**: http://docs.smarthealthit.org/

---

## ✅ 驗證清單

在開始影片示範前，請確認：

- [ ] `.env` 檔案已設定所有必要環境變數
- [ ] FHIR 伺服器連線測試通過
- [ ] SMART Configuration 可正常取得
- [ ] OAuth 授權流程可正常運作
- [ ] 測試病患資料已準備
- [ ] LIFF 頁面可正常開啟
- [ ] 所有查詢功能可正常運作
- [ ] Flex Message 顯示正常

---

**文件版本**: 1.0  
**最後更新**: 2024年  
**適用於**: 安寧寶 LINE Bot 影片示範準備



