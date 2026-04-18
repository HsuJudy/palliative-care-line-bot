# Stage 2 EHR Launch Readiness Checklist

此清單用於回覆主辦方第二階段測試前置資料（EHR Launch）。

## A. 憑證與安全

- [ ] 已收到測試用 `client_id`
- [ ] 已收到測試用 `client_secret`
- [x] `client_secret` 僅存於環境變數（例如 `.env`），未寫入前端程式碼
- [ ] `.env` 已加入 `.gitignore`，避免推送到版本庫
- [ ] 確認此組憑證僅用於內部測試，不用於正式產品

## B. EHR Launch 必填資訊

請準備以下三項並回覆主辦方：

- [ ] `Launch URL`: `由主辦方私有 Launcher 指定`
- [x] `Redirect URI`: `http://localhost:3000/liff`（與 `.env` 的 `FHIR_REDIRECT_URI` 及程式注入的 `window.FHIR_REDIRECT_URI` 一致）
- [x] `Scopes`: `launch openid fhirUser patient/*.read`（與 `.env` 的 `FHIR_SCOPE` 一致；若有變更請同步更新）

**本專案環境變數（摘要）**

- `FHIR_SERVER_URL` — FHIR base（競賽時依主辦方 ISS 更新）
- `FHIR_CLIENT_ID` — 測試用 client id
- `FHIR_CLIENT_SECRET` — 僅後端／環境用，**不**注入 LIFF 頁面
- `FHIR_REDIRECT_URI` — 與 OAuth 註冊完全一致
- `FHIR_SCOPE` — 注入為 `window.FHIR_SCOPE`，供 `liff/js/smart-launch.js` 與 `fhir-auth.js` 使用

建議 Scope 先採最小可用集合（依實際功能調整）：

- `openid`
- `fhirUser`（若流程有用到）
- `launch`
- `patient/*.read`（或更小權限）

## C. 相容性與流程驗證

- [ ] 可由主辦方私有 Launcher 成功帶入 `iss` 與 `launch`
- [ ] App 能正確導向 `Redirect URI`
- [ ] Token 交換成功（授權碼流程）
- [ ] 失敗時有友善錯誤訊息（不曝光敏感細節）

## D. 測試資料（如需）

- [ ] 測試資料使用 FHIR Bundle JSON
- [ ] 測試資料不含真實病患個資
- [ ] 已壓縮為 `ZIP` 或 `7Z`

## E. 排程準備

- [x] 已備妥至少 3 個可測試時段
- [x] 時段已標示 Toronto 與 Taiwan（Asia/Taipei）雙時區
- [x] 每時段以 30 分鐘區間表示

## F. 寄出前最後檢查

- [ ] Email 已附上 EHR Launch 三項資訊
- [ ] Email 已附上 3 個可測試時段
- [ ] 若有測試資料，已附上壓縮檔與簡短資料說明
