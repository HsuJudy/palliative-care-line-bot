# Sprint 6 守門人功能 LINE Bot Webhook 整合摘要

## 整合完成項目

### ✅ 1. Flex Messages 建立

已在 `src/utils/flexMessages.js` 中新增以下守門人相關的 Flex Messages：

- **`createGatekeeperRegistrationMessage(liffUrl)`** - 守門人註冊說明訊息
  - 說明守門人職責
  - 說明安全機制
  - 提供註冊按鈕

- **`createGatekeeperTOTPSetupMessage(qrCodeUrl, secret)`** - TOTP 設定訊息
  - 顯示 QR Code
  - 顯示手動輸入密鑰
  - 提供完成設定按鈕

- **`createGatekeeperAuthenticationMessage(legacyId)`** - 守門人認證提示訊息
  - 說明需要提供 TOTP 驗證碼
  - 提供輸入驗證碼按鈕

- **`createGatekeeperAuthenticationSuccessMessage(legacyUrl)`** - 認證成功訊息
  - 顯示認證成功
  - 提供查看遺言連結

- **`createGatekeeperAuthenticationFailureMessage(errorMessage)`** - 認證失敗訊息
  - 顯示錯誤訊息
  - 提供重試按鈕
  - 列出常見問題檢查清單

### ✅ 2. FlowTypes 擴充

已在 `src/models/conversationState.js` 中新增：

- `GATEKEEPER_REGISTRATION: 'gatekeeper_registration'` - 守門人註冊流程
- `GATEKEEPER_AUTHENTICATION: 'gatekeeper_authentication'` - 守門人認證流程

### ✅ 3. LINE Bot Webhook 整合

已在 `src/services/lineService.js` 中整合以下功能：

#### 文字訊息處理 (`handleMessage`)

**守門人註冊關鍵字**：
- `守門人`, `gatekeeper`, `註冊守門人`, `守門人註冊`
- 功能：
  - 檢查是否已註冊
  - 自動註冊守門人
  - 發送註冊成功訊息與 TOTP 設定連結

**守門人認證關鍵字**：
- `守門人認證`, `解鎖遺言`, `守門人認證`
- 功能：
  - 檢查守門人身分
  - 啟動認證流程（詢問遺言 ID）
  - 處理 TOTP 驗證碼輸入

**TOTP 設定關鍵字**：
- `設定 TOTP`, `TOTP 設定`, `雙重驗證`, `2FA`
- 功能：
  - 檢查守門人身分
  - 提供 TOTP 設定 LIFF 連結

**守門人說明關鍵字**：
- `守門人說明`
- 功能：
  - 顯示守門人資訊與註冊連結

#### 認證流程處理

**步驟 1：輸入遺言 ID**
- 使用者輸入遺言 ID（格式：`rec_xxxxxxxx`）
- 系統驗證格式並儲存到 conversation state
- 發送認證提示訊息

**步驟 2：輸入 TOTP 驗證碼**
- 使用者輸入 6 位數驗證碼
- 系統驗證 TOTP：
  - 解密 TOTP secret
  - 驗證驗證碼
  - 記錄認證嘗試（成功/失敗）
- 發送認證結果訊息

#### TOTP 設定驗證流程

**步驟 1：完成 TOTP 設定**
- 使用者點擊「已完成設定」按鈕
- 系統提示輸入驗證碼

**步驟 2：驗證 TOTP**
- 使用者輸入 6 位數驗證碼
- 系統驗證並記錄結果

#### Postback 事件處理 (`handlePostback`)

- **`action=gatekeeper_totp_verify`** - TOTP 設定驗證
- **`action=gatekeeper_authenticate`** - 開始守門人認證流程

### ✅ 4. 服務整合

- 導入 `registerGatekeeper` 和 `getGatekeeperByLineUserId` 服務
- 導入 TOTP 相關服務（`verifyToken`, `decryptSecret`, `parseEncryptedSecretFromStorage`）
- 使用 conversation state 管理多步驟流程
- 記錄所有認證嘗試到 `gatekeeper_auth_logs` 表

## 使用流程

### 守門人註冊流程

1. 使用者輸入：`守門人註冊`
2. 系統檢查是否已註冊
3. 如果未註冊：
   - 自動註冊守門人
   - 發送註冊成功訊息
   - 提供 TOTP 設定連結
4. 使用者點擊連結設定 TOTP
5. 使用者輸入驗證碼驗證設定

### 守門人認證流程（解鎖遺言）

1. 使用者輸入：`守門人認證` 或 `解鎖遺言`
2. 系統檢查守門人身分
3. 系統詢問遺言 ID
4. 使用者輸入遺言 ID（例如：`rec_123456`）
5. 系統發送認證提示訊息
6. 使用者輸入 TOTP 驗證碼（6 位數）
7. 系統驗證並：
   - 成功：發送認證成功訊息與遺言連結
   - 失敗：發送認證失敗訊息與重試選項

## 支援的指令

### 文字指令

- `守門人註冊` / `註冊守門人` - 註冊為守門人
- `守門人認證` / `解鎖遺言` - 開始認證流程
- `設定 TOTP` / `TOTP 設定` - 設定雙重驗證
- `守門人說明` - 查看守門人說明

### Postback 動作

- `action=gatekeeper_totp_verify` - 驗證 TOTP 設定
- `action=gatekeeper_authenticate` - 開始認證流程

## 安全性實作

- ✅ TOTP 密鑰加密儲存
- ✅ 所有認證嘗試都記錄（成功/失敗）
- ✅ 驗證碼格式驗證（6 位數）
- ✅ 時間窗口驗證（±30 秒）
- ✅ 守門人身分檢查
- ✅ 認證流程狀態管理

## 錯誤處理

- ✅ 未註冊使用者提示
- ✅ 格式錯誤提示
- ✅ 驗證失敗提示與重試選項
- ✅ 系統錯誤處理與使用者友善訊息

## 測試建議

### 手動測試流程

1. **註冊測試**：
   ```
   輸入：守門人註冊
   預期：收到註冊成功訊息與 TOTP 設定連結
   ```

2. **TOTP 設定測試**：
   ```
   點擊 TOTP 設定連結
   掃描 QR Code 或手動輸入密鑰
   輸入驗證碼驗證
   預期：收到驗證成功訊息
   ```

3. **認證測試**：
   ```
   輸入：守門人認證
   輸入遺言 ID：rec_test123
   輸入 TOTP 驗證碼：123456
   預期：收到認證結果訊息
   ```

## 後續改進建議

1. **LIFF 介面**：
   - 建立 `liff/gatekeeper-totp-setup.html` 頁面
   - 實作 QR Code 顯示與驗證功能

2. **自動化測試**：
   - 建立 webhook 整合測試
   - 測試完整註冊與認證流程

3. **使用者體驗**：
   - 添加更多引導訊息
   - 提供快速回覆選項
   - 優化錯誤訊息

4. **安全性增強**：
   - 實作認證嘗試次數限制
   - 添加 IP 位址記錄
   - 實作認證超時機制

## 相關檔案

- `src/services/lineService.js` - LINE Bot webhook 處理（已整合）
- `src/utils/flexMessages.js` - Flex Messages（已新增守門人相關）
- `src/models/conversationState.js` - FlowTypes（已擴充）
- `src/services/gatekeeperService.js` - 守門人服務（已實作）
- `src/routes/gatekeeper.js` - 守門人 API 路由（已實作）
- `src/routes/security.js` - TOTP 安全路由（已存在）

## 注意事項

1. **環境變數**：確保 `.env` 檔案包含：
   - `APP_URL` - 應用程式 URL（用於生成 LIFF 連結）
   - `LIFF_ID` - LIFF 應用程式 ID（用於 TOTP 設定）
   - `ENCRYPTION_MASTER_KEY` - 加密主金鑰

2. **資料庫**：確保以下資料表已建立：
   - `gatekeepers`
   - `gatekeeper_auth_logs`
   - `conversation_states`

3. **LIFF 設定**：需要在 LINE Developers Console 中設定 LIFF 應用程式，並將 URL 指向 TOTP 設定頁面。

