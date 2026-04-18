# Sprint 6 實作摘要

## 實作完成項目

### ✅ 1. 守門人服務 (`src/services/gatekeeperService.js`)

已實作以下功能：

- **`registerGatekeeper(patientId, lineUserId, phoneNumber?)`** - 註冊守門人
  - 生成 TOTP 密鑰並加密儲存
  - 可選的電話號碼加密儲存
  - 返回守門人 ID 和 TOTP 設定 URL

- **`getGatekeeperByLineUserId(lineUserId, activeOnly)`** - 依 LINE User ID 查詢守門人

- **`getGatekeeperById(gatekeeperId, activeOnly)`** - 依 ID 查詢守門人

- **`getGatekeepersByPatientId(patientId, activeOnly)`** - 依 Patient ID 查詢守門人列表

- **`setupTOTP(gatekeeperId)`** - 取得 TOTP 設定資訊（QR Code、密鑰）

- **`verifyTOTP(gatekeeperId, totpCode)`** - 驗證 TOTP 碼並記錄驗證嘗試

- **`authenticateGatekeeper(lineUserId, legacyId, totpCode, options)`** - 守門人認證（解鎖遺言）
  - 驗證 TOTP
  - 記錄認證嘗試（成功/失敗）
  - 返回認證結果和遺言 URL

- **`logAuthentication(...)`** - 記錄認證嘗試

- **`getAuthenticationLogs(gatekeeperId, options)`** - 取得守門人的認證記錄

- **`getAuthenticationLogsByRecording(recordingId, options)`** - 取得錄製的認證記錄

- **`deactivateGatekeeper(gatekeeperId)`** - 停用守門人

- **`activateGatekeeper(gatekeeperId)`** - 啟用守門人

### ✅ 2. 守門人路由 (`src/routes/gatekeeper.js`)

已實作以下 API 端點：

- **`POST /api/gatekeeper/register`** - 守門人註冊
  - 輸入：`{ patientId, lineUserId, phoneNumber? }`
  - 輸出：`{ gatekeeperId, lineUserId, totpSetupUrl }`

- **`GET /api/gatekeeper/totp/setup`** - 取得 TOTP 設定資訊
  - Query: `{ gatekeeperId }`
  - 輸出：`{ qrCodeUrl, secret, backupCodes }`

- **`POST /api/gatekeeper/totp/verify`** - 驗證 TOTP 設定
  - 輸入：`{ gatekeeperId, totpCode }`
  - 輸出：`{ verified }`

- **`POST /api/gatekeeper/authenticate`** - 守門人認證（解鎖遺言）
  - 輸入：`{ legacyId, totpCode, lineUserId }`
  - 輸出：`{ authenticated, gatekeeperId, legacyUrl }`

- **`GET /api/gatekeeper/:lineUserId`** - 查詢守門人資訊

- **`GET /api/gatekeeper/:gatekeeperId/logs`** - 查詢守門人認證記錄

- **`GET /api/gatekeeper/recording/:recordingId/logs`** - 查詢錄製認證記錄

### ✅ 3. 守門人認證中介層 (`src/middleware/gatekeeperAuth.js`)

已實作以下中介層：

- **`verifyGatekeeperTOTP`** - 驗證守門人 TOTP 認證
  - 從請求中取得 TOTP 碼和 LINE User ID
  - 驗證 TOTP 並將守門人資訊附加到 `req.gatekeeper`

- **`requireGatekeeper`** - 檢查使用者是否為守門人（不需要 TOTP）
  - 僅檢查守門人狀態，不驗證 TOTP
  - 適用於僅需確認守門人身分的端點

- **`verifyGatekeeperRecordingAccess`** - 驗證守門人對特定錄製的存取權限
  - 檢查守門人是否被指派到該錄製的病患
  - 檢查 `legacy_triggers` 表中的關聯

### ✅ 4. 伺服器整合 (`server.js`)

- 已將守門人路由註冊到 Express 應用程式
- 路由路徑：`/api/gatekeeper`

## 測試狀態

### 已建立的測試檔案

1. ✅ `tests/services/blockchainService.test.js` - 區塊鏈服務測試（30+ 測試案例）
2. ✅ `tests/routes/blockchain.test.js` - 區塊鏈路由測試（25+ 測試案例）
3. ✅ `tests/services/gatekeeperService.test.js` - 守門人服務測試（20+ 測試案例）
4. ✅ `tests/routes/gatekeeper.test.js` - 守門人路由測試（20+ 測試案例）
5. ✅ `tests/integration/sprint6-gatekeeper-blockchain.test.js` - 整合測試（15+ 測試案例）

### 測試執行

執行以下命令來測試實作：

```bash
# 測試守門人服務
npm test -- tests/services/gatekeeperService.test.js

# 測試守門人路由
npm test -- tests/routes/gatekeeper.test.js

# 測試區塊鏈服務
npm test -- tests/services/blockchainService.test.js

# 測試區塊鏈路由
npm test -- tests/routes/blockchain.test.js

# 測試整合流程
npm test -- tests/integration/sprint6-gatekeeper-blockchain.test.js
```

## 資料庫結構

### 已存在的資料表

- ✅ `gatekeepers` - 守門人資料表
  - `id`, `user_id`, `line_user_id`, `patient_id`, `phone_number_encrypted`, `totp_secret`, `is_active`, `created_at`, `updated_at`

- ✅ `gatekeeper_auth_logs` - 認證記錄表
  - `id`, `gatekeeper_id`, `recording_id`, `action`, `auth_method`, `auth_status`, `ip_address`, `user_agent`, `success`, `error_message`, `created_at`

- ✅ `blockchain_proofs` - 區塊鏈存證表
  - `id`, `recording_id`, `hash_value`, `blockchain_network`, `transaction_id`, `block_number`, `block_hash`, `timestamp`, `verification_status`, `created_at`

## 安全性實作

### TOTP 安全措施

- ✅ TOTP 密鑰使用 AES-256-GCM 加密儲存
- ✅ 使用 RFC 6238 標準的 TOTP 實作
- ✅ 時間窗口驗證（±30 秒）
- ✅ 所有認證嘗試都記錄在資料庫中

### 資料保護

- ✅ 電話號碼加密儲存（可選）
- ✅ TOTP 密鑰加密儲存
- ✅ 認證記錄包含 IP 位址和使用者代理（用於審計）

## 待完成項目

### 4. 整合守門人功能到 LINE Bot webhook

需要整合到 `src/routes/webhook.js`：

- [ ] 處理守門人註冊指令（例如：`/register-gatekeeper`）
- [ ] 處理守門人 TOTP 設定流程
- [ ] 處理守門人解鎖遺言流程
- [ ] 發送 Flex Messages 引導守門人完成設定

### 5. LIFF 介面

需要建立以下 LIFF 頁面：

- [ ] `liff/gatekeeper-totp-setup.html` - TOTP 設定頁面
- [ ] `liff/js/totp-setup.js` - TOTP 設定邏輯
- [ ] `liff/css/gatekeeper.css` - 守門人相關樣式

### 6. 其他改進

- [ ] 實作備份碼生成（backup codes）
- [ ] 實作守門人更換流程
- [ ] 實作守門人通知功能（提醒設定 TOTP）
- [ ] 整合到遺言上傳流程（自動建立區塊鏈存證）

## API 使用範例

### 註冊守門人

```bash
curl -X POST http://localhost:3000/api/gatekeeper/register \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "patient_123",
    "lineUserId": "line_user_456",
    "phoneNumber": "+886912345678"
  }'
```

### 取得 TOTP 設定資訊

```bash
curl http://localhost:3000/api/gatekeeper/totp/setup?gatekeeperId=1
```

### 驗證 TOTP

```bash
curl -X POST http://localhost:3000/api/gatekeeper/totp/verify \
  -H "Content-Type: application/json" \
  -d '{
    "gatekeeperId": 1,
    "totpCode": "123456"
  }'
```

### 認證解鎖遺言

```bash
curl -X POST http://localhost:3000/api/gatekeeper/authenticate \
  -H "Content-Type: application/json" \
  -d '{
    "legacyId": "legacy_123",
    "totpCode": "123456",
    "lineUserId": "line_user_456"
  }'
```

## 注意事項

1. **環境變數**: 確保 `.env` 檔案包含 `ENCRYPTION_MASTER_KEY`（Base64 編碼的 32 字節金鑰）

2. **資料庫**: 所有必要的資料表應該已經存在（由 `src/database/db.js` 自動建立）

3. **區塊鏈**: 目前使用 `testnet` 模式，生產環境需要設定實際的區塊鏈服務

4. **安全性**: 
   - TOTP 密鑰已加密儲存
   - 所有認證嘗試都記錄
   - 建議定期審查認證記錄

## 下一步

1. 執行測試套件確保所有功能正常
2. 整合到 LINE Bot webhook
3. 建立 LIFF 介面
4. 進行安全性審查
5. 進行效能測試
6. 部署到測試環境

