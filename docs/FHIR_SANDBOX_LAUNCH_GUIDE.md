# FHIR 沙盒啟動指南 - Provider Standalone Launch

## 📋 沙盒資訊

根據您提供的資訊：

- **Launch Type**: `PROVIDER_STANDALONE_LAUNCH`
- **ISS Server URL**: `https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir`
- **Patient Viewer**: `https://thas.mohw.gov.tw/patient-browser/`

---

## 🔍 步驟 1: 驗證 FHIR 伺服器連線

### 1.1 檢查 FHIR 伺服器可用性

在瀏覽器中訪問：
```
https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir
```

**預期結果**: 會看到一個 OperationOutcome 錯誤訊息，這是正常的，因為這是基礎 URL。這表示伺服器正在運行。

### 1.2 檢查 SMART Configuration

在瀏覽器中訪問：
```
https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir/.well-known/smart-configuration
```

**預期結果**: 會看到 JSON 格式的 SMART 設定，包含：
- `authorization_endpoint`: `https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/auth/authorize`
- `token_endpoint`: `https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/auth/token`
- `code_challenge_methods_supported`: `["S256"]` (支援 PKCE)

---

## 👥 步驟 2: 查看測試病患資料

### 2.1 訪問 Patient Viewer

在瀏覽器中訪問：
```
https://thas.mohw.gov.tw/patient-browser/
```

**功能說明**:
- 可以瀏覽沙盒中的所有測試病患
- 可以搜尋病患（依姓名、性別、年齡）
- 可以查看病患的詳細資料（Demographics、Conditions、Tags）
- 可以選擇病患進行測試

**測試病患範例**:
- Mr. Adalberto Hartmann (76 歲男性)
- Mrs. Addie Tremblay (34 歲女性)
- Mr. Adolph Smith (81 歲男性)
- 等等...

---

## 🔐 步驟 3: 註冊應用程式（取得 Client ID）

### 3.1 訪問 THAS 主網站

在瀏覽器中訪問：
```
https://thas.mohw.gov.tw/
```

### 3.2 登入或註冊帳號

1. 點擊「登入」或「註冊」按鈕
2. 完成帳號註冊或登入流程

### 3.3 建立應用程式

1. 進入「應用程式管理」或「App Registration」頁面
2. 選擇「Provider Standalone Launch」
3. 填寫應用程式資訊：
   - **應用程式名稱**: 安寧寶 LINE Bot（或您的應用名稱）
   - **Redirect URI**: `https://[your-domain]/liff/fhir-auth.html`
     - 範例：`https://taiwancares.com/liff/fhir-auth.html`
   - **Scope**: `openid profile patient/*.read user/*.read launch`
   - **Grant Type**: `authorization_code` (PKCE enabled)

### 3.4 取得 Client ID

- 複製系統產生的 `FHIR_CLIENT_ID`
- 記錄下來，稍後需要在 `.env` 檔案中設定

---

## 🚀 步驟 4: 建構 Provider Standalone Launch URL

### 4.1 基本參數

根據 SMART Configuration，您需要以下資訊：

- **Authorization Endpoint**: 
  ```
  https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/auth/authorize
  ```

- **ISS (Issuer)**: 
  ```
  https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir
  ```

### 4.2 建構授權 URL（使用 PKCE）

Provider Standalone Launch 的授權 URL 格式：

```
{authorization_endpoint}?response_type=code
  &client_id={your_client_id}
  &redirect_uri={your_redirect_uri}
  &scope=openid profile patient/*.read user/*.read launch
  &aud={iss}
  &code_challenge={code_challenge}
  &code_challenge_method=S256
  &state={random_state}
```

**參數說明**:

| 參數 | 說明 | 範例 |
|------|------|------|
| `response_type` | OAuth 2.0 回應類型 | `code` |
| `client_id` | 從 THAS 取得的 Client ID | `your_client_id_from_thas` |
| `redirect_uri` | 授權後重定向的 URI | `https://taiwancares.com/liff/fhir-auth.html` |
| `scope` | 請求的權限範圍 | `openid profile patient/*.read user/*.read launch` |
| `aud` | Audience（必須與 ISS 相同） | `https://thas.mohw.gov.tw/v/r4/sim/.../fhir` |
| `code_challenge` | PKCE code challenge（SHA256 雜湊） | 由應用程式產生 |
| `code_challenge_method` | PKCE 方法 | `S256` |
| `state` | 防止 CSRF 攻擊的隨機字串 | 由應用程式產生 |

### 4.3 PKCE 流程

1. **產生 Code Verifier** (43-128 字元的隨機字串)
2. **產生 Code Challenge** (Code Verifier 的 SHA256 雜湊，Base64 URL 編碼)
3. **在授權請求中使用 Code Challenge**
4. **在 Token 交換時使用 Code Verifier**

---

## 📝 步驟 5: 設定環境變數

在您的 `.env` 檔案中設定：

```bash
# FHIR 沙盒設定
FHIR_SERVER_URL=https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir
FHIR_CLIENT_ID=your_client_id_from_thas
FHIR_REDIRECT_URI=https://taiwancares.com/liff/fhir-auth.html

# 其他必要設定
APP_URL=https://taiwancares.com
```

---

## 🧪 步驟 6: 測試授權流程

### 6.1 使用測試腳本

執行設定腳本：
```bash
node scripts/setup-thas-sandbox.js
```

### 6.2 測試基本 FHIR 操作

```bash
node test-basic-fhir-operations.js
```

### 6.3 測試完整授權流程

1. 在 LINE Bot 中輸入「登入」或「login」
2. 點擊「🔐 開始登入」按鈕
3. 應該會開啟 LIFF 頁面並導向授權頁面
4. 完成授權後，應該會重定向回您的應用程式
5. 測試查詢病患資料、檢驗報告、用藥資訊等功能

---

## 📱 步驟 7: 在 LINE Bot 中使用

### 7.1 觸發登入

使用者可以透過以下方式觸發登入：
- 輸入文字「登入」或「login」
- 點擊 Rich Menu「週報功能」按鈕（會提示先登入）

### 7.2 授權流程

1. Bot 回應登入按鈕（Flex Message）
2. 使用者點擊「🔐 開始登入」
3. 開啟 LIFF 頁面 (`/liff/fhir-auth.html`)
4. LIFF 頁面建構授權 URL 並導向 THAS 授權頁面
5. 使用者在 THAS 授權頁面完成授權
6. THAS 重定向回 LIFF 頁面（帶有 `code` 參數）
7. LIFF 頁面使用 `code` 交換 Access Token
8. 儲存 Token 並通知使用者授權成功

### 7.3 查詢醫療資訊

授權成功後，使用者可以：
- 輸入「查詢病患資料」→ 顯示基本資料
- 輸入「查詢檢驗報告」→ 顯示檢驗結果
- 輸入「查詢用藥」→ 顯示用藥資訊
- 點擊「週報功能」→ 顯示週報

---

## ✅ 驗證清單

在開始使用前，請確認：

- [ ] FHIR 伺服器連線測試通過
- [ ] SMART Configuration 可正常取得
- [ ] 已在 THAS 註冊應用程式
- [ ] 已取得 Client ID
- [ ] `.env` 檔案已設定所有必要環境變數
- [ ] Redirect URI 與 THAS 註冊的 URI 完全一致
- [ ] LIFF 頁面可正常開啟
- [ ] 授權流程可正常運作
- [ ] 可成功查詢病患資料

---

## 🔗 相關資源

- **THAS 官方網站**: https://thas.mohw.gov.tw/
- **THAS 活動頁面**: https://thas.mohw.gov.tw/events
- **Patient Viewer**: https://thas.mohw.gov.tw/patient-browser/
- **FHIR R4 規範**: https://hl7.org/fhir/R4/
- **TW Core IG**: https://twcore.hl7.org.tw/ig/twcore/
- **SMART on FHIR 文件**: http://docs.smarthealthit.org/
- **完整設定指南**: `docs/THAS_SANDBOX_SETUP.md`
- **快速參考**: `docs/THAS_SANDBOX_QUICK_REFERENCE.md`

---

## 🎬 影片示範準備

根據 `docs/VIDEO_DEMO_SCRIPT.md`，在拍攝前請確認：

1. **測試帳號準備**
   - 使用 Patient Viewer 選擇測試病患
   - 確保測試病患有完整的資料（基本資料、檢驗報告、用藥記錄）

2. **功能測試**
   - [ ] 登入流程可正常運作
   - [ ] 可成功查詢病患基本資料
   - [ ] 可成功查詢檢驗報告
   - [ ] 可成功查詢用藥資訊
   - [ ] Flex Message 顯示正常

3. **環境準備**
   - [ ] 所有環境變數已正確設定
   - [ ] FHIR 伺服器連線測試通過
   - [ ] LIFF 頁面可正常開啟
   - [ ] 授權流程可正常運作

---

**文件版本**: 1.0  
**最後更新**: 2024年  
**適用於**: 安寧寶 LINE Bot - FHIR 沙盒啟動示範



