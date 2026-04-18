# 雙重驗證 (Two-Factor Authentication, 2FA) 實作指南

## 概述

本文件說明如何在安寧照護 LINE Bot 專案中實作基於時間的一次性密碼 (Time-based One-Time Password, TOTP) 雙重驗證系統，用於守門人認證流程。

## 技術標準

### RFC 6238 - TOTP

TOTP 是基於 HMAC 的一次性密碼演算法 (HOTP) 的擴展，使用時間作為動態因子。

**核心概念:**
- **共享密鑰 (Shared Secret)**: 伺服器與客戶端共同擁有的密鑰
- **時間窗口 (Time Step)**: 通常為 30 秒
- **計數器 (Counter)**: 基於當前時間計算的計數值
- **HMAC-SHA1**: 使用 HMAC-SHA1 演算法生成密碼

### 演算法流程

```
T = floor((Current Unix Time - T0) / X)
TOTP = HOTP(K, T)
```

其中：
- `T0`: 初始時間（Unix epoch，0）
- `X`: 時間窗口（通常為 30 秒）
- `K`: 共享密鑰
- `T`: 時間計數器

## 實作指南

### Node.js 套件選擇

**推薦套件:**
1. **`otplib`** (推薦)
   - 功能完整，支援 TOTP 與 HOTP
   - 提供 QR Code 生成
   - 活躍維護中
   - 安裝：`npm install otplib`

2. **`speakeasy`**
   - 功能完整
   - 較舊但穩定
   - 安裝：`npm install speakeasy`

### 基本實作範例

```javascript
import { authenticator } from 'otplib';
import crypto from 'crypto';

// 設定 TOTP 選項
authenticator.options = {
  step: 30, // 時間窗口 30 秒
  window: [1, 1], // 允許前後 1 個時間窗口的誤差
};

/**
 * 生成 TOTP 密鑰
 * @returns {string} Base32 編碼的密鑰
 */
export function generateTOTPSecret() {
  return authenticator.generateSecret();
}

/**
 * 生成 TOTP 設定 URI（用於 QR Code）
 * @param {string} secret - TOTP 密鑰
 * @param {string} accountName - 帳戶名稱（守門人 LINE User ID）
 * @param {string} issuer - 發行者名稱
 * @returns {string} otpauth:// URI
 */
export function generateTOTPURI(secret, accountName, issuer = '安寧照護 Bot') {
  return authenticator.keyuri(accountName, issuer, secret);
}

/**
 * 驗證 TOTP 密碼
 * @param {string} token - 用戶輸入的 TOTP 密碼
 * @param {string} secret - TOTP 密鑰
 * @returns {boolean} 驗證是否成功
 */
export function verifyTOTP(token, secret) {
  try {
    return authenticator.verify({ token, secret });
  } catch (error) {
    console.error('TOTP verification error:', error);
    return false;
  }
}

/**
 * 生成當前 TOTP 密碼（用於測試）
 * @param {string} secret - TOTP 密鑰
 * @returns {string} 6 位數 TOTP 密碼
 */
export function generateCurrentTOTP(secret) {
  return authenticator.generate(secret);
}
```

### 密鑰加密儲存

**重要**: TOTP 密鑰必須加密儲存，使用 AES-256-GCM 加密。

```javascript
import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const SALT_LENGTH = 64;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;

/**
 * 加密 TOTP 密鑰
 * @param {string} text - 要加密的密鑰
 * @param {string} masterKey - 主密鑰（從環境變數取得）
 * @returns {string} 加密後的密鑰（Base64 編碼）
 */
export function encryptTOTPSecret(text, masterKey) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const salt = crypto.randomBytes(SALT_LENGTH);
  
  // 從主密鑰衍生加密金鑰
  const key = crypto.pbkdf2Sync(masterKey, salt, 100000, KEY_LENGTH, 'sha256');
  
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  
  const tag = cipher.getAuthTag();
  
  // 組合：salt + iv + tag + encrypted
  return Buffer.concat([salt, iv, tag, Buffer.from(encrypted, 'base64')]).toString('base64');
}

/**
 * 解密 TOTP 密鑰
 * @param {string} encryptedText - 加密後的密鑰
 * @param {string} masterKey - 主密鑰
 * @returns {string} 解密後的密鑰
 */
export function decryptTOTPSecret(encryptedText, masterKey) {
  const buffer = Buffer.from(encryptedText, 'base64');
  
  const salt = buffer.slice(0, SALT_LENGTH);
  const iv = buffer.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
  const tag = buffer.slice(SALT_LENGTH + IV_LENGTH, SALT_LENGTH + IV_LENGTH + TAG_LENGTH);
  const encrypted = buffer.slice(SALT_LENGTH + IV_LENGTH + TAG_LENGTH);
  
  // 從主密鑰衍生解密金鑰
  const key = crypto.pbkdf2Sync(masterKey, salt, 100000, KEY_LENGTH, 'sha256');
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  
  let decrypted = decipher.update(encrypted, null, 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}
```

### QR Code 生成

使用 `qrcode` 套件生成 QR Code：

```javascript
import QRCode from 'qrcode';

/**
 * 生成 TOTP QR Code 圖片（Base64）
 * @param {string} otpauthURI - otpauth:// URI
 * @returns {Promise<string>} Base64 編碼的 QR Code 圖片
 */
export async function generateQRCode(otpauthURI) {
  try {
    const qrCodeDataURL = await QRCode.toDataURL(otpauthURI);
    return qrCodeDataURL;
  } catch (error) {
    console.error('QR Code generation error:', error);
    throw error;
  }
}
```

## 安全最佳實踐

### 1. 密鑰管理

- ✅ **加密儲存**: 所有 TOTP 密鑰必須使用 AES-256-GCM 加密
- ✅ **主密鑰保護**: 主密鑰必須儲存在環境變數中，絕不寫入程式碼
- ✅ **備份機制**: 建立安全的備份機制（加密備份）
- ❌ **禁止明文儲存**: 絕不將 TOTP 密鑰以明文形式儲存

### 2. 驗證流程

- ✅ **時間窗口**: 使用 30 秒時間窗口
- ✅ **容錯範圍**: 允許前後 1 個時間窗口的誤差（±30 秒）
- ✅ **重試限制**: 限制驗證失敗次數（例如：5 次失敗後鎖定 15 分鐘）
- ✅ **記錄驗證**: 記錄所有驗證嘗試（成功與失敗）

### 3. 用戶體驗

- ✅ **清楚說明**: 提供清楚的 TOTP 設定說明
- ✅ **備用碼**: 提供備用碼（Backup Codes）以防 TOTP 裝置遺失
- ✅ **錯誤訊息**: 提供清楚的錯誤訊息（例如：「密碼已過期，請重新輸入」）

### 4. 備用碼 (Backup Codes)

```javascript
/**
 * 生成備用碼
 * @param {number} count - 備用碼數量（預設 10）
 * @returns {string[]} 備用碼陣列
 */
export function generateBackupCodes(count = 10) {
  const codes = [];
  for (let i = 0; i < count; i++) {
    // 生成 8 位數備用碼
    const code = crypto.randomBytes(4).toString('hex').toUpperCase();
    codes.push(code);
  }
  return codes;
}

/**
 * 驗證備用碼
 * @param {string} code - 用戶輸入的備用碼
 * @param {string[]} usedCodes - 已使用的備用碼列表
 * @param {string[]} validCodes - 有效的備用碼列表
 * @returns {boolean} 驗證是否成功
 */
export function verifyBackupCode(code, usedCodes, validCodes) {
  const normalizedCode = code.toUpperCase().replace(/\s/g, '');
  
  // 檢查是否已使用
  if (usedCodes.includes(normalizedCode)) {
    return false;
  }
  
  // 檢查是否有效
  return validCodes.includes(normalizedCode);
}
```

## 整合到 LINE Bot

### 設定流程

1. **守門人註冊**
   - 病患透過 LINE Bot 指定守門人
   - 系統生成 TOTP 密鑰
   - 系統發送 LIFF 連結給守門人

2. **TOTP 設定（LIFF）**
   - 守門人開啟 LIFF 頁面
   - 顯示 QR Code 與備用碼
   - 守門人使用 Authenticator App 掃描 QR Code
   - 守門人輸入 TOTP 密碼驗證設定

3. **解鎖遺言**
   - 守門人透過 LINE Bot 請求解鎖遺言
   - 系統要求輸入 TOTP 密碼
   - 守門人輸入 TOTP 密碼
   - 系統驗證並解鎖遺言

### Flex Message 範例

```javascript
// TOTP 設定引導訊息
const totpSetupMessage = {
  type: 'flex',
  altText: '請設定雙重驗證',
  contents: {
    type: 'bubble',
    header: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'text',
          text: '🔐 雙重驗證設定',
          weight: 'bold',
          size: 'xl',
          color: '#FFFFFF'
        }
      ],
      backgroundColor: '#1DB446'
    },
    body: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'text',
          text: '請點擊下方按鈕開啟設定頁面',
          wrap: true,
          size: 'md',
          margin: 'md'
        },
        {
          type: 'button',
          action: {
            type: 'uri',
            label: '開啟設定頁面',
            uri: `${LIFF_URL}/gatekeeper-totp-setup?gatekeeperId=${gatekeeperId}`
          },
          style: 'primary',
          color: '#1DB446',
          margin: 'md'
        }
      ]
    }
  }
};
```

## 測試

### 單元測試範例

```javascript
import { describe, it, expect } from 'vitest';
import { generateTOTPSecret, verifyTOTP, generateCurrentTOTP } from './totpService';

describe('TOTP Service', () => {
  it('should generate a valid TOTP secret', () => {
    const secret = generateTOTPSecret();
    expect(secret).toBeDefined();
    expect(secret.length).toBeGreaterThan(0);
  });

  it('should verify a valid TOTP token', () => {
    const secret = generateTOTPSecret();
    const token = generateCurrentTOTP(secret);
    const isValid = verifyTOTP(token, secret);
    expect(isValid).toBe(true);
  });

  it('should reject an invalid TOTP token', () => {
    const secret = generateTOTPSecret();
    const isValid = verifyTOTP('000000', secret);
    expect(isValid).toBe(false);
  });

  it('should reject an expired TOTP token', async () => {
    const secret = generateTOTPSecret();
    const token = generateCurrentTOTP(secret);
    
    // 等待 35 秒（超過時間窗口）
    await new Promise(resolve => setTimeout(resolve, 35000));
    
    const isValid = verifyTOTP(token, secret);
    expect(isValid).toBe(false);
  });
});
```

## 參考資源

- [RFC 6238 - TOTP: Time-Based One-Time Password Algorithm](https://tools.ietf.org/html/rfc6238)
- [RFC 4226 - HOTP: An HMAC-Based One-Time Password Algorithm](https://tools.ietf.org/html/rfc4226)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [otplib Documentation](https://github.com/yeojz/otplib)
- [Google Authenticator](https://support.google.com/accounts/answer/1066447)

## 注意事項

1. **時間同步**: 確保伺服器時間準確（使用 NTP）
2. **密鑰備份**: 建立安全的密鑰備份機制
3. **用戶教育**: 提供清楚的用戶說明文件
4. **錯誤處理**: 實作完善的錯誤處理與重試機制
5. **安全性審計**: 定期進行安全性審計



