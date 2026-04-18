# THAS 沙盒快速參考

## 🚀 快速設定（3 步驟）

### 1. 執行設定腳本
```bash
node scripts/setup-thas-sandbox.js
```

### 2. 在 THAS 註冊應用程式
- 前往：https://thas.mohw.gov.tw/
- 選擇「Provider Standalone Launch」
- 設定 Redirect URI: `https://[your-domain]/liff/fhir-auth.html`
- 取得 Client ID

### 3. 更新 .env 檔案
```bash
FHIR_SERVER_URL=https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir
FHIR_CLIENT_ID=your_client_id_from_thas
FHIR_REDIRECT_URI=https://taiwancares.com/liff/fhir-auth.html
```

---

## 📋 沙盒資訊

| 項目 | 值 |
|------|-----|
| **Server URL** | `https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir` |
| **Patient Viewer** | `https://thas.mohw.gov.tw/patient-browser/` |
| **Launch Type** | Provider Standalone Launch |
| **標準** | FHIR R4 + TW Core IG |

---

## 🧪 快速測試

### 測試連線
```bash
curl -I https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir/metadata
```

### 測試 SMART Configuration
```bash
curl https://thas.mohw.gov.tw/v/r4/sim/WzIsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir/.well-known/smart-configuration
```

---

## ✅ 檢查清單

- [ ] `.env` 檔案已設定 `FHIR_SERVER_URL`
- [ ] `.env` 檔案已設定 `FHIR_CLIENT_ID`
- [ ] `.env` 檔案已設定 `FHIR_REDIRECT_URI`
- [ ] Redirect URI 與 THAS 註冊的 URI 完全一致
- [ ] FHIR 伺服器連線測試通過
- [ ] SMART Configuration 可正常取得
- [ ] 測試病患資料已準備（使用 Patient Viewer）

---

## 🔗 相關連結

- **THAS 官方網站**: https://thas.mohw.gov.tw/
- **Patient Viewer**: https://thas.mohw.gov.tw/patient-browser/
- **完整設定指南**: `docs/THAS_SANDBOX_SETUP.md`
- **影片示範腳本**: `docs/VIDEO_DEMO_SCRIPT.md`

---

**最後更新**: 2024年



