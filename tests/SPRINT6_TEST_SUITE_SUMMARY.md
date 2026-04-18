# Sprint 6 測試套件摘要

## 概述

本文件說明為 Sprint 6（進階安全與存證）建立的完整測試套件。測試涵蓋守門人認證流程與區塊鏈存證功能。

## 測試檔案結構

### 1. 區塊鏈服務測試
**檔案**: `tests/services/blockchainService.test.js`

**涵蓋功能**:
- ✅ SHA-256 Hash 計算（檔案與 Buffer）
- ✅ 區塊鏈存證建立（從檔案與 Buffer）
- ✅ 區塊鏈存證查詢
- ✅ 錄製完整性驗證
- ✅ 錯誤處理（檔案不存在、Hash 變更等）
- ✅ 整合流程測試

**測試數量**: 30+ 個測試案例

### 2. 區塊鏈路由測試
**檔案**: `tests/routes/blockchain.test.js`

**涵蓋 API 端點**:
- ✅ `POST /api/blockchain/proof/create` - 建立存證
- ✅ `POST /api/blockchain/proof/create-from-buffer` - 從 Buffer 建立存證
- ✅ `GET /api/blockchain/proof/:recordingId` - 查詢存證
- ✅ `POST /api/blockchain/proof/verify` - 驗證完整性
- ✅ `POST /api/blockchain/proof/verify-from-buffer` - 從 Buffer 驗證
- ✅ `POST /api/blockchain/hash/calculate` - 計算 Hash

**測試數量**: 25+ 個測試案例

### 3. 守門人服務測試
**檔案**: `tests/services/gatekeeperService.test.js`

**涵蓋功能**:
- ✅ 守門人註冊
- ✅ TOTP 密鑰生成與加密儲存
- ✅ TOTP 驗證（時間窗口 ±30 秒）
- ✅ 守門人認證流程
- ✅ 認證記錄（成功/失敗）
- ✅ 守門人查詢（依 LINE User ID、Patient ID）
- ✅ 整合流程測試

**測試數量**: 20+ 個測試案例

**注意**: 此測試檔案測試預期功能，`gatekeeperService.js` 可能需要建立以通過這些測試。

### 4. 守門人路由測試
**檔案**: `tests/routes/gatekeeper.test.js`

**涵蓋 API 端點**:
- ✅ `POST /api/gatekeeper/register` - 守門人註冊
- ✅ `GET /api/gatekeeper/totp/setup` - 取得 TOTP 設定資訊
- ✅ `POST /api/gatekeeper/totp/verify` - 驗證 TOTP 設定
- ✅ `POST /api/gatekeeper/authenticate` - 守門人認證（解鎖遺言）

**測試數量**: 20+ 個測試案例

**注意**: 此測試檔案包含模擬路由實作，實際的 `src/routes/gatekeeper.js` 需要建立以通過這些測試。

### 5. 整合測試
**檔案**: `tests/integration/sprint6-gatekeeper-blockchain.test.js`

**涵蓋完整流程**:
- ✅ 完整流程：註冊守門人 → 建立區塊鏈存證 → 認證 → 解鎖
- ✅ 偵測篡改錄製並阻止解鎖
- ✅ 無效 TOTP 時阻止解鎖（即使錄製有效）
- ✅ 多個守門人與多個錄製處理
- ✅ 安全性與合規性（加密、記錄）
- ✅ 錯誤處理與邊界情況

**測試數量**: 15+ 個測試案例

## 測試覆蓋範圍

### 功能覆蓋
- ✅ 守門人註冊與管理
- ✅ TOTP 雙重驗證（生成、加密、驗證）
- ✅ 守門人認證流程
- ✅ 認證記錄（成功/失敗）
- ✅ SHA-256 Hash 計算
- ✅ 區塊鏈存證建立與查詢
- ✅ 錄製完整性驗證
- ✅ 錯誤處理與邊界情況

### 安全性測試
- ✅ TOTP 密鑰加密儲存
- ✅ TOTP 時間窗口驗證
- ✅ 認證記錄完整性
- ✅ 區塊鏈存證不可篡改性
- ✅ 錄製完整性驗證

### API 測試
- ✅ 所有區塊鏈 API 端點
- ✅ 所有守門人 API 端點（預期）
- ✅ 錯誤處理（400, 404, 409, 500）
- ✅ 請求驗證
- ✅ 回應格式

## 執行測試

### 執行所有 Sprint 6 測試
```bash
npm test -- tests/services/blockchainService.test.js
npm test -- tests/routes/blockchain.test.js
npm test -- tests/services/gatekeeperService.test.js
npm test -- tests/routes/gatekeeper.test.js
npm test -- tests/integration/sprint6-gatekeeper-blockchain.test.js
```

### 執行特定測試套件
```bash
# 區塊鏈服務測試
npm test -- tests/services/blockchainService.test.js

# 區塊鏈路由測試
npm test -- tests/routes/blockchain.test.js

# 守門人服務測試
npm test -- tests/services/gatekeeperService.test.js

# 守門人路由測試
npm test -- tests/routes/gatekeeper.test.js

# 整合測試
npm test -- tests/integration/sprint6-gatekeeper-blockchain.test.js
```

## 測試資料清理

所有測試都包含 `beforeEach` 和 `afterEach` hooks 來清理測試資料：
- 測試檔案（臨時檔案）
- 資料庫記錄（gatekeepers, gatekeeper_auth_logs, blockchain_proofs）
- 環境變數恢復

## 待實作項目

以下項目需要實作以通過所有測試：

### 守門人服務 (`src/services/gatekeeperService.js`)
- [ ] `registerGatekeeper(patientId, lineUserId, phoneNumber?)` - 註冊守門人
- [ ] `getGatekeeperByLineUserId(lineUserId)` - 依 LINE User ID 查詢
- [ ] `getGatekeeperById(gatekeeperId)` - 依 ID 查詢
- [ ] `setupTOTP(gatekeeperId)` - 設定 TOTP（生成 QR Code）
- [ ] `verifyTOTP(gatekeeperId, totpCode)` - 驗證 TOTP
- [ ] `authenticateGatekeeper(lineUserId, legacyId, totpCode)` - 認證守門人
- [ ] `logAuthentication(gatekeeperId, legacyId, action, authMethod, authStatus, success, errorMessage?)` - 記錄認證

### 守門人路由 (`src/routes/gatekeeper.js`)
- [ ] `POST /api/gatekeeper/register` - 守門人註冊
- [ ] `GET /api/gatekeeper/totp/setup` - 取得 TOTP 設定資訊
- [ ] `POST /api/gatekeeper/totp/verify` - 驗證 TOTP 設定
- [ ] `POST /api/gatekeeper/authenticate` - 守門人認證

### 守門人認證中介層 (`src/middleware/gatekeeperAuth.js`)
- [ ] 守門人認證中介層（驗證 TOTP、檢查權限）

## 測試統計

- **總測試檔案數**: 5
- **總測試案例數**: 110+
- **測試覆蓋範圍**: 
  - 區塊鏈服務: ✅ 完整
  - 區塊鏈路由: ✅ 完整
  - 守門人服務: ✅ 預期功能完整
  - 守門人路由: ✅ 預期 API 完整
  - 整合流程: ✅ 完整

## 注意事項

1. **守門人服務與路由**: 測試檔案包含預期功能的測試。實際的 `gatekeeperService.js` 和 `gatekeeper.js` 路由需要建立以通過這些測試。

2. **區塊鏈測試網路**: 測試使用 `testnet` 模式，會產生模擬的交易 ID。生產環境需要設定實際的區塊鏈服務。

3. **加密金鑰**: 測試會自動生成測試用的加密金鑰。確保 `.env.test` 檔案包含 `ENCRYPTION_MASTER_KEY`。

4. **資料庫**: 測試使用專案的主要資料庫，但會清理測試資料。建議在測試環境中使用獨立的測試資料庫。

## 後續步驟

1. 實作 `gatekeeperService.js` 以通過守門人服務測試
2. 實作 `src/routes/gatekeeper.js` 以通過守門人路由測試
3. 實作 `src/middleware/gatekeeperAuth.js` 認證中介層
4. 整合守門人功能到 LINE Bot webhook
5. 執行完整測試套件並確保所有測試通過
6. 進行安全性審查與效能測試

## 參考文件

- [Sprint 6 任務文件](../tasks/sprint6-advanced-security-blockchain.md)
- [TOTP Service 測試](../tests/services/totpService.test.js)
- [區塊鏈服務實作](../../src/services/blockchainService.js)
- [區塊鏈路由實作](../../src/routes/blockchain.js)

