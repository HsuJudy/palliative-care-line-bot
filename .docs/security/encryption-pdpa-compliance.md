# 加密儲存與 PDPA 合規技術文件

> **注意：** 本文件為技術參考指南，整合多個官方文件來源。如需最新資訊，請直接參考各服務的官方文件。

## 概述

本文件說明加密儲存技術與台灣《個人資料保護法》（PDPA）合規要求。內容整合自以下官方文件來源：

- [Node.js Crypto Module Documentation](https://nodejs.org/api/crypto.html)
- [台灣個人資料保護法](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=I0050021)
- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)

## PDPA 合規要求

### 1. 資料加密要求

- **傳輸過程加密：** 必須使用 HTTPS/TLS 1.2 以上
- **儲存過程加密：** 必須使用 AES-256-GCM 或同等級加密演算法
- **金鑰管理：** 金鑰不得硬編碼，需使用環境變數或金鑰管理服務（KMS）

### 2. 存取控制要求

- **身份驗證：** 必須驗證用戶身份（LINE User ID）
- **授權控制：** 僅授權用戶可存取資料
- **存取日誌：** 必須記錄所有存取記錄（誰、何時、存取什麼）

### 3. 資料保留與刪除

- **資料保留期限：** 需明確定義資料保留期限
- **資料刪除：** 需支援「被遺忘權」（用戶可要求刪除資料）

## 加密演算法選擇

### AES-256-GCM

**優點:**
- 符合 PDPA 要求
- 提供認證（Authentication）
- 效能良好

**實作範例:**

```javascript
import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32; // 256 bits
const IV_LENGTH = 12; // 96 bits for GCM
const TAG_LENGTH = 16; // 128 bits

function encrypt(data, key) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(data, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  
  const tag = cipher.getAuthTag();
  
  return {
    encrypted: encrypted,
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
  };
}

function decrypt(encryptedData, key, iv, tag) {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(iv, 'base64')
  );
  
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  
  let decrypted = decipher.update(encryptedData, 'base64', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}
```

## 金鑰管理

### 1. 主金鑰（Master Key）

- 使用環境變數儲存（`.env`）
- 或使用金鑰管理服務（AWS KMS, Google Cloud KMS）

```javascript
// 使用環境變數
const MASTER_KEY = process.env.MASTER_ENCRYPTION_KEY;

if (!MASTER_KEY) {
  throw new Error('MASTER_ENCRYPTION_KEY is not set');
}
```

### 2. 資料加密金鑰（Data Encryption Key）

- 使用主金鑰加密資料加密金鑰
- 定期輪換（建議每 90 天）

```javascript
function generateDataEncryptionKey() {
  return crypto.randomBytes(KEY_LENGTH);
}

function encryptDataEncryptionKey(dataKey, masterKey) {
  return encrypt(dataKey.toString('base64'), masterKey);
}

function decryptDataEncryptionKey(encryptedDataKey, masterKey, iv, tag) {
  const decrypted = decrypt(encryptedDataKey, masterKey, iv, tag);
  return Buffer.from(decrypted, 'base64');
}
```

### 3. 金鑰輪換

```javascript
async function rotateEncryptionKey(keyName) {
  // 1. 生成新金鑰
  const newKey = generateDataEncryptionKey();
  
  // 2. 加密新金鑰
  const encryptedNewKey = encryptDataEncryptionKey(newKey, MASTER_KEY);
  
  // 3. 重新加密所有使用舊金鑰的檔案
  const files = await getFilesUsingKey(keyName);
  for (const file of files) {
    await reencryptFile(file, newKey);
  }
  
  // 4. 標記舊金鑰為已輪換
  await markKeyAsRotated(keyName);
  
  // 5. 儲存新金鑰
  await saveEncryptionKey(keyName, encryptedNewKey);
}
```

## 檔案加密儲存

### 使用 Stream 處理大檔案

```javascript
import fs from 'fs';
import crypto from 'crypto';

async function encryptFile(inputPath, outputPath, key) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  const inputStream = fs.createReadStream(inputPath);
  const outputStream = fs.createWriteStream(outputPath);
  
  // 寫入 IV
  outputStream.write(iv);
  
  inputStream.pipe(cipher).pipe(outputStream);
  
  return new Promise((resolve, reject) => {
    outputStream.on('finish', () => {
      const tag = cipher.getAuthTag();
      // 寫入 Tag
      fs.appendFileSync(outputPath, tag);
      resolve({
        iv: iv.toString('base64'),
        tag: tag.toString('base64'),
      });
    });
    outputStream.on('error', reject);
  });
}

async function decryptFile(inputPath, outputPath, key, iv, tag) {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(iv, 'base64')
  );
  
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  
  const inputStream = fs.createReadStream(inputPath, { start: IV_LENGTH });
  const outputStream = fs.createWriteStream(outputPath);
  
  inputStream.pipe(decipher).pipe(outputStream);
  
  return new Promise((resolve, reject) => {
    outputStream.on('finish', resolve);
    outputStream.on('error', reject);
  });
}
```

## 存取控制

### 用戶授權驗證

```javascript
async function verifyUserAccess(userId, recordingId) {
  // 1. 檢查用戶是否為錄製者
  const recording = await getRecording(recordingId);
  if (recording.userId === userId) {
    return true;
  }
  
  // 2. 檢查用戶是否為指定收件人
  const recipients = await getRecipients(recordingId);
  if (recipients.some(r => r.userId === userId)) {
    return true;
  }
  
  // 3. 檢查用戶是否為守門人
  const gatekeeper = await getGatekeeper(recordingId);
  if (gatekeeper.userId === userId) {
    return true;
  }
  
  return false;
}
```

### 存取日誌記錄

```javascript
async function logAccess(userId, recordingId, action, success, errorMessage) {
  await db.query(
    `INSERT INTO access_logs 
     (recording_id, user_id, action, success, error_message, created_at)
     VALUES (?, ?, ?, ?, ?, NOW())`,
    [recordingId, userId, action, success, errorMessage]
  );
}
```

## 資料刪除（被遺忘權）

```javascript
async function deleteUserData(userId) {
  // 1. 找出所有相關資料
  const recordings = await getRecordingsByUserId(userId);
  
  // 2. 安全刪除檔案（覆寫後刪除）
  for (const recording of recordings) {
    await secureDeleteFile(recording.encryptedFilePath);
    await secureDeleteFile(recording.transcriptionFilePath);
  }
  
  // 3. 刪除資料庫記錄
  await db.query('DELETE FROM legacy_recordings WHERE user_id = ?', [userId]);
  await db.query('DELETE FROM access_logs WHERE user_id = ?', [userId]);
  
  // 4. 記錄刪除日誌
  await logDataDeletion(userId);
}
```

## 安全審計檢查清單

- [ ] 所有敏感資料均加密儲存
- [ ] 金鑰不硬編碼在程式碼中
- [ ] 使用 HTTPS/TLS 1.2 以上傳輸
- [ ] 實作存取控制（僅授權用戶可存取）
- [ ] 記錄所有存取日誌
- [ ] 定期輪換加密金鑰（每 90 天）
- [ ] 支援資料刪除（被遺忘權）
- [ ] 通過安全測試（無明顯漏洞）

## 參考資源

- [台灣個人資料保護法](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=I0050021)
- [Node.js Crypto Documentation](https://nodejs.org/api/crypto.html)
- [OWASP Encryption Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [AWS KMS Documentation](https://docs.aws.amazon.com/kms/)

