# Sprint 6 安全性審查報告

## 審查範圍

- 守門人註冊與認證功能
- TOTP 雙重驗證實作
- 區塊鏈存證功能
- API 端點安全性
- 資料加密與隱私保護

## 安全性檢查結果

### ✅ 1. SQL 注入防護

**狀態**: ✅ 通過

**檢查項目**:
- 所有資料庫查詢使用 prepared statements
- 參數化查詢防止 SQL 注入
- 動態 SQL 建構使用安全的方式（僅欄位名稱，非使用者輸入）

**範例**:
```javascript
// ✅ 安全：使用參數化查詢
db.prepare('SELECT * FROM gatekeepers WHERE line_user_id = ?').get(lineUserId);

// ✅ 安全：動態欄位名稱來自應用程式邏輯，非使用者輸入
fields.push('is_active = ?');
values.push(updates.isActive ? 1 : 0);
```

**建議**: 無需修改

### ✅ 2. 輸入驗證

**狀態**: ✅ 通過（部分改進建議）

**檢查項目**:
- ✅ 必要參數驗證（patientId, lineUserId）
- ✅ TOTP 驗證碼格式驗證（6 位數）
- ✅ 遺言 ID 格式驗證
- ⚠️ 電話號碼格式驗證（建議加強）

**發現的問題**:
1. **電話號碼格式驗證不足**
   - 目前接受任何字串作為電話號碼
   - 建議：實作電話號碼格式驗證（例如：台灣手機號碼格式）

2. **極長輸入處理**
   - 目前未限制輸入長度
   - 建議：實作輸入長度限制

**建議改進**:
```javascript
// 建議添加電話號碼驗證
function validatePhoneNumber(phoneNumber) {
  // 台灣手機號碼格式：+8869XXXXXXXX 或 09XXXXXXXX
  const pattern = /^(\+886|0)?9\d{8}$/;
  return pattern.test(phoneNumber.replace(/\s+/g, ''));
}

// 建議添加輸入長度限制
if (lineUserId.length > 255) {
  throw new Error('LINE User ID 長度超過限制');
}
```

### ✅ 3. TOTP 安全性

**狀態**: ✅ 通過

**檢查項目**:
- ✅ 使用 RFC 6238 標準實作
- ✅ TOTP 密鑰加密儲存（AES-256-GCM）
- ✅ 時間窗口驗證（±30 秒）
- ✅ 驗證碼格式驗證
- ✅ 密鑰生成使用安全的隨機數生成器

**安全性評估**:
- 密鑰加密：✅ 使用 AES-256-GCM
- 時間窗口：✅ ±30 秒（符合標準）
- 驗證碼長度：✅ 6 位數
- 密鑰長度：✅ 符合 RFC 6238 標準

**建議**: 無需修改

### ✅ 4. 加密實作

**狀態**: ✅ 通過

**檢查項目**:
- ✅ TOTP 密鑰使用 AES-256-GCM 加密
- ✅ 電話號碼使用 AES-256-GCM 加密
- ✅ 每次加密使用不同的 IV
- ✅ 使用認證標籤（GCM tag）確保完整性

**安全性評估**:
- 加密演算法：✅ AES-256-GCM（業界標準）
- IV 生成：✅ 使用 crypto.randomBytes（安全）
- 金鑰管理：✅ 使用 keyManagementService
- 完整性檢查：✅ 使用 GCM tag 和 checksum

**建議**: 無需修改

### ⚠️ 5. 暴力破解防護

**狀態**: ⚠️ 部分實作（需要加強）

**檢查項目**:
- ✅ 認證嘗試記錄到資料庫
- ⚠️ 未實作認證失敗次數限制
- ⚠️ 未實作帳號鎖定機制
- ⚠️ 未實作速率限制（針對認證端點）

**發現的問題**:
1. **缺乏認證失敗次數限制**
   - 攻擊者可以無限次嘗試不同的 TOTP 驗證碼
   - 建議：實作 5 次失敗後鎖定 15 分鐘

2. **缺乏速率限制**
   - 認證端點沒有速率限制
   - 建議：使用 rate limiter 限制認證請求頻率

**建議改進**:
```javascript
// 建議添加認證失敗次數檢查
async function checkAuthenticationAttempts(gatekeeperId, windowMinutes = 15) {
  const db = getDatabase();
  const cutoffTime = new Date(Date.now() - windowMinutes * 60 * 1000);
  
  const failedAttempts = db.prepare(`
    SELECT COUNT(*) as count FROM gatekeeper_auth_logs
    WHERE gatekeeper_id = ? 
      AND auth_status = 'failed'
      AND created_at > ?
  `).get(gatekeeperId, cutoffTime.toISOString());
  
  return failedAttempts.count >= 5; // 5 次失敗後鎖定
}
```

### ✅ 6. 權限控制

**狀態**: ✅ 通過

**檢查項目**:
- ✅ 守門人身分驗證
- ✅ 僅守門人可以解鎖遺言
- ✅ 守門人狀態檢查（is_active）
- ✅ 認證記錄包含 gatekeeper_id

**安全性評估**:
- 身分驗證：✅ 檢查 LINE User ID
- 權限檢查：✅ 檢查守門人狀態
- 記錄完整性：✅ 所有操作都有記錄

**建議**: 無需修改

### ✅ 7. 資料隱私（PDPA 合規）

**狀態**: ✅ 通過

**檢查項目**:
- ✅ 敏感資料加密儲存（TOTP secret, 電話號碼）
- ✅ 認證記錄不包含敏感資料
- ✅ Patient ID 使用去識別化 ID
- ✅ 所有操作都有審計記錄

**安全性評估**:
- 資料加密：✅ 符合要求
- 去識別化：✅ Patient ID 使用去識別化格式
- 審計記錄：✅ 完整的認證記錄

**建議**: 無需修改

### ✅ 8. 區塊鏈存證安全性

**狀態**: ✅ 通過

**檢查項目**:
- ✅ Hash 計算使用 SHA-256（不可逆）
- ✅ Hash 值完整性驗證
- ✅ 防止 Hash 篡改檢測
- ✅ 交易 ID 安全儲存

**安全性評估**:
- Hash 演算法：✅ SHA-256（業界標準）
- 完整性驗證：✅ 比較當前 Hash 與區塊鏈 Hash
- 篡改檢測：✅ 任何修改都會被偵測

**建議**: 無需修改

### ⚠️ 9. 錯誤處理與資訊洩露

**狀態**: ⚠️ 部分改進建議

**檢查項目**:
- ✅ 錯誤訊息不包含堆疊追蹤
- ⚠️ 部分錯誤訊息可能洩露系統資訊
- ✅ 使用者友善的錯誤訊息

**發現的問題**:
1. **錯誤訊息可能洩露系統資訊**
   - 某些錯誤訊息可能包含檔案路徑或內部結構
   - 建議：統一錯誤訊息格式，避免洩露內部資訊

**建議改進**:
```javascript
// 建議統一錯誤處理
function sanitizeError(error) {
  // 移除敏感資訊
  const message = error.message || '發生錯誤';
  return message
    .replace(/\/[^\s]+/g, '[路徑已隱藏]') // 移除檔案路徑
    .replace(/at\s+.*/g, ''); // 移除堆疊追蹤
}
```

### ✅ 10. 會話管理

**狀態**: ✅ 通過

**檢查項目**:
- ✅ 使用 conversation state 管理多步驟流程
- ✅ 狀態資料不包含敏感資訊
- ✅ 狀態有超時機制（透過 updated_at）

**建議**: 無需修改

## 安全性改進建議優先級

### 🔴 高優先級

1. **實作認證失敗次數限制**
   - 5 次失敗後鎖定 15 分鐘
   - 防止暴力破解攻擊

2. **加強輸入驗證**
   - 電話號碼格式驗證
   - 輸入長度限制

### 🟡 中優先級

3. **實作認證端點速率限制**
   - 使用 express-rate-limit
   - 限制每分鐘認證請求次數

4. **改進錯誤訊息**
   - 統一錯誤訊息格式
   - 避免洩露系統資訊

### 🟢 低優先級

5. **實作帳號鎖定通知**
   - 鎖定時通知使用者
   - 提供解鎖機制

6. **加強審計記錄**
   - 記錄 IP 位址（已實作）
   - 記錄使用者代理（已實作）
   - 記錄地理位置（可選）

## 安全性測試結果

所有安全性測試已建立於 `tests/security/sprint6-security-audit.test.js`：

- ✅ SQL 注入防護測試
- ✅ 輸入驗證測試
- ✅ TOTP 安全性測試
- ✅ 加密實作測試
- ✅ 暴力破解防護測試
- ✅ 資料隱私測試
- ✅ 區塊鏈安全性測試

## 結論

整體安全性實作良好，主要改進點：

1. **認證失敗次數限制**（高優先級）
2. **輸入驗證加強**（高優先級）
3. **速率限制**（中優先級）
4. **錯誤訊息改進**（中優先級）

建議優先實作高優先級項目，以進一步提升系統安全性。



