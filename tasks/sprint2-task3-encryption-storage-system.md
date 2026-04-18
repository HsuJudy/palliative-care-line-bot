# Task 2.3: 加密儲存系統建立

## 1. Task Overview

### Task Title

**Title:** 加密儲存系統建立

### Goal Statement

**Goal:** 建立符合台灣《個人資料保護法》（PDPA）的加密儲存系統，確保遺言錄製（音訊、轉錄文字、情緒分析）等敏感資料在傳輸與儲存過程中均受到加密保護，維護病患與家屬的隱私權。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 需建立加密儲存機制（檔案系統或雲端儲存）
- **UI & Styling:** LINE Messaging API, Flex Messages
- **Authentication:** LINE OAuth, SMART on FHIR
- **Key Architectural Patterns:** RESTful API, Encryption at Rest, Encryption in Transit

### Current State

- 現有 Express.js 伺服器架構 (`server.js`)
- 遺言上傳、音訊處理、轉錄與情緒分析功能已建立（Task 2.1, 2.2）
- 檔案儲存機制尚未實作加密
- 資料庫儲存尚未實作加密
- 尚未建立加密金鑰管理機制

---

## 3. Context & Problem Definition

### Problem Statement

遺言錄製包含病患的敏感個人資料（音訊、轉錄文字、情緒分析），必須符合台灣《個人資料保護法》（PDPA）的加密要求。目前系統尚未實作加密儲存，存在資料外洩風險。需要建立完整的加密儲存系統，確保：
1. 傳輸過程加密（HTTPS/TLS）
2. 儲存過程加密（AES-256-GCM）
3. 金鑰管理安全（不硬編碼，使用環境變數或金鑰管理服務）
4. 存取控制（僅授權用戶可存取）

### Success Criteria

- [ ] 所有遺言檔案（音訊、轉錄文字）均加密儲存
- [ ] 加密演算法使用 AES-256-GCM（符合 PDPA 要求）
- [ ] 金鑰管理安全（不硬編碼，使用環境變數或 KMS）
- [ ] 傳輸過程加密（HTTPS/TLS）
- [ ] 存取控制實作（僅授權用戶可存取）
- [ ] 加密/解密效能影響 < 10%（處理時間）
- [ ] 通過安全審計（無明顯漏洞）

---

## 4. Development Mode Context

- **🚨 Project Stage:** 安全強化（MVP 階段）
- **Breaking Changes:** 可接受（需重新加密現有資料）
- **Data Handling:** 現有遺言資料需重新加密（可選，批次處理）
- **User Base:** 病患（錄製者）、家屬（接收者）、系統管理員
- **Priority:** 安全性優先，需確保符合 PDPA 要求

---

## 5. Technical Requirements

### Functional Requirements

- 系統可加密儲存遺言檔案（音訊、轉錄文字）
- 系統可解密讀取遺言檔案（僅授權用戶）
- 系統可管理加密金鑰（生成、輪換、撤銷）
- 系統可記錄存取日誌（誰、何時、存取什麼）
- 系統可實作存取控制（僅授權用戶可存取）
- 系統可支援金鑰輪換（定期更換金鑰）
- 系統可支援資料刪除（符合「被遺忘權」）

### Non-Functional Requirements

- **Performance:** 加密/解密效能影響 < 10%，支援最大 100MB 檔案
- **Security:** 使用 AES-256-GCM 加密，金鑰長度 256 bits
- **Usability:** 加密/解密過程對用戶透明
- **Responsive Design:** 僅支援 LINE 平台（手機優先）
- **Reliability:** 加密/解密成功率 > 99.9%，錯誤處理完善

### Technical Constraints

- 必須使用現有的 Express.js 架構
- 必須符合台灣 PDPA 要求
- 必須使用標準加密演算法（AES-256-GCM）
- 金鑰不得硬編碼在程式碼中
- 必須實作完整的錯誤處理（加密失敗、解密失敗）

---

## 6. Data & Database Changes

### Database Schema Changes

**加密金鑰管理表:**
```sql
CREATE TABLE encryption_keys (
  id VARCHAR(255) PRIMARY KEY,
  key_name VARCHAR(100) NOT NULL UNIQUE,
  encrypted_key TEXT NOT NULL, -- 使用主金鑰加密的資料加密金鑰
  key_version INT NOT NULL,
  algorithm VARCHAR(50) DEFAULT 'AES-256-GCM',
  status ENUM('active', 'rotated', 'revoked') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  rotated_at TIMESTAMP NULL,
  revoked_at TIMESTAMP NULL,
  INDEX idx_status (status),
  INDEX idx_key_name (key_name)
);
```

**檔案加密記錄表:**
```sql
CREATE TABLE encrypted_files (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL,
  file_type ENUM('audio', 'transcription', 'emotion_analysis') NOT NULL,
  original_file_path VARCHAR(500),
  encrypted_file_path VARCHAR(500) NOT NULL,
  encryption_key_id VARCHAR(255) NOT NULL,
  iv VARCHAR(64) NOT NULL, -- Initialization Vector (Base64)
  tag VARCHAR(64) NOT NULL, -- Authentication Tag (Base64)
  file_size_bytes BIGINT,
  checksum VARCHAR(64), -- SHA-256 hash
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_recording_id (recording_id),
  INDEX idx_encryption_key_id (encryption_key_id),
  FOREIGN KEY (encryption_key_id) REFERENCES encryption_keys(id),
  FOREIGN KEY (recording_id) REFERENCES legacy_recordings(id) ON DELETE CASCADE
);
```

**存取日誌表:**
```sql
CREATE TABLE access_logs (
  id VARCHAR(255) PRIMARY KEY,
  recording_id VARCHAR(255) NOT NULL,
  user_id VARCHAR(255) NOT NULL,
  action ENUM('encrypt', 'decrypt', 'view', 'delete') NOT NULL,
  file_type ENUM('audio', 'transcription', 'emotion_analysis') NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  success BOOLEAN DEFAULT TRUE,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_recording_id (recording_id),
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at)
);
```

### Data Model Updates

```javascript
// src/models/encryption.js
export interface EncryptionKey {
  id: string;
  keyName: string;
  encryptedKey: string; // Base64 encoded, encrypted with master key
  keyVersion: number;
  algorithm: 'AES-256-GCM';
  status: 'active' | 'rotated' | 'revoked';
  createdAt: Date;
  rotatedAt?: Date;
  revokedAt?: Date;
}

export interface EncryptedFile {
  id: string;
  recordingId: string;
  fileType: 'audio' | 'transcription' | 'emotion_analysis';
  originalFilePath?: string;
  encryptedFilePath: string;
  encryptionKeyId: string;
  iv: string; // Base64 encoded
  tag: string; // Base64 encoded
  fileSizeBytes: number;
  checksum: string; // SHA-256 hash
  createdAt: Date;
}

export interface EncryptionResult {
  encryptedFilePath: string;
  encryptionKeyId: string;
  iv: string;
  tag: string;
  checksum: string;
}

export interface DecryptionResult {
  decryptedData: Buffer;
  checksum: string;
}
```

### Data Migration Plan

1. **建立加密金鑰管理機制**
   - 生成主金鑰（Master Key）
   - 生成資料加密金鑰（Data Encryption Key）
   - 儲存加密金鑰（使用主金鑰加密）

2. **加密現有檔案（可選）**
   - 掃描現有遺言檔案
   - 批次加密（使用佇列系統）
   - 驗證加密成功
   - 刪除原始未加密檔案（確認加密成功後）

3. **更新資料庫記錄**
   - 更新 `encrypted_files` 表
   - 記錄加密金鑰 ID、IV、Tag

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- **加密服務**: `src/services/encryptionService.js` - 處理加密/解密邏輯
- **金鑰管理服務**: `src/services/keyManagementService.js` - 處理金鑰管理
- **檔案儲存服務**: `src/services/fileStorageService.js` - 處理檔案儲存（整合加密）
- **存取控制服務**: `src/services/accessControlService.js` - 處理存取控制
- **遺言路由更新**: `src/routes/legacy.js` - 整合加密儲存流程

### Server Actions

**POST /api/encryption/encrypt** (新增，內部使用)
- **描述**: 加密檔案
- **輸入**: 
  ```json
  {
    "filePath": "/path/to/file",
    "recordingId": "rec_123456",
    "fileType": "audio"
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success",
    "encryptedFilePath": "/path/to/encrypted/file",
    "encryptionKeyId": "key_123456",
    "iv": "base64_encoded_iv",
    "tag": "base64_encoded_tag",
    "checksum": "sha256_hash"
  }
  ```

**POST /api/encryption/decrypt** (新增，需授權)
- **描述**: 解密檔案（僅授權用戶）
- **輸入**: 
  ```json
  {
    "recordingId": "rec_123456",
    "fileType": "audio",
    "userId": "U1234567890abcdef"
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success",
    "decryptedFileUrl": "https://...",
    "expiresAt": "2024-12-20T10:00:00Z"
  }
  ```
- **認證**: 需要用戶授權（LINE User ID 驗證）

**POST /api/encryption/rotate-key** (新增，管理員功能)
- **描述**: 輪換加密金鑰
- **輸入**: 
  ```json
  {
    "keyName": "legacy_recording_key",
    "force": false
  }
  ```
- **輸出**: 
  ```json
  {
    "status": "success",
    "oldKeyId": "key_123456",
    "newKeyId": "key_789012",
    "filesReencrypted": 150
  }
  ```
- **認證**: 需要管理員權限

**GET /api/encryption/access-logs** (新增，管理員功能)
- **描述**: 查詢存取日誌
- **輸出**: 
  ```json
  {
    "logs": [
      {
        "id": "log_123456",
        "recordingId": "rec_123456",
        "userId": "U1234567890abcdef",
        "action": "decrypt",
        "fileType": "audio",
        "success": true,
        "createdAt": "2024-12-19T10:00:00Z"
      }
    ],
    "total": 100
  }
  ```

### Database Queries

- 查詢加密檔案：`SELECT * FROM encrypted_files WHERE recording_id = ? AND file_type = ?`
- 查詢加密金鑰：`SELECT * FROM encryption_keys WHERE key_name = ? AND status = 'active'`
- 記錄存取日誌：`INSERT INTO access_logs (...) VALUES (...)`
- 查詢存取日誌：`SELECT * FROM access_logs WHERE recording_id = ? ORDER BY created_at DESC`

---

## 8. Frontend Changes

### New Components

- **無**（加密/解密過程對用戶透明）

### Page Updates

- **無**（加密/解密在後端執行）

### State Management

- 使用 LINE Bot 推送存取通知（可選，管理員功能）

---

## 9. Implementation Plan

### Phase 1: 加密服務基礎架構 (Day 1-2)

- [ ] 建立 `src/services/encryptionService.js`
- [ ] 實作 AES-256-GCM 加密/解密邏輯
  - 使用 Node.js `crypto` 模組
  - 實作 IV (Initialization Vector) 生成
  - 實作 Authentication Tag 驗證
- [ ] 實作檔案加密/解密（支援大檔案，使用 Stream）
- [ ] 實作資料加密/解密（支援文字、JSON）
- [ ] 實作 Checksum 驗證（SHA-256）
- [ ] 測試加密/解密功能

### Phase 2: 金鑰管理服務 (Day 3)

- [ ] 建立 `src/services/keyManagementService.js`
- [ ] 實作主金鑰管理（使用環境變數或 KMS）
- [ ] 實作資料加密金鑰生成
- [ ] 實作金鑰加密/解密（使用主金鑰）
- [ ] 實作金鑰輪換邏輯
- [ ] 實作金鑰撤銷邏輯
- [ ] 建立資料庫表結構
- [ ] 測試金鑰管理功能

### Phase 3: 檔案儲存服務整合 (Day 4-5)

- [ ] 建立 `src/services/fileStorageService.js`
- [ ] 實作檔案上傳（整合加密）
- [ ] 實作檔案下載（整合解密）
- [ ] 實作檔案刪除（安全刪除）
- [ ] 整合雲端儲存（如 AWS S3，可選）
- [ ] 實作檔案路徑管理
- [ ] 測試檔案儲存功能

### Phase 4: 存取控制服務 (Day 6)

- [ ] 建立 `src/services/accessControlService.js`
- [ ] 實作用戶授權驗證（LINE User ID）
- [ ] 實作錄製者與家屬權限管理
- [ ] 實作存取日誌記錄
- [ ] 實作存取速率限制
- [ ] 建立資料庫表結構
- [ ] 測試存取控制功能

### Phase 5: API 整合 (Day 7)

- [ ] 更新 `src/routes/legacy.js`
- [ ] 整合加密儲存到上傳流程
- [ ] 整合解密讀取到查詢流程
- [ ] 實作加密 API 端點（內部使用）
- [ ] 實作解密 API 端點（需授權）
- [ ] 實作金鑰輪換 API（管理員功能）
- [ ] 實作存取日誌查詢 API（管理員功能）
- [ ] 測試 API 端點

### Phase 6: 資料遷移與測試 (Day 8-10)

- [ ] **資料遷移**
  - 建立遷移腳本
  - 批次加密現有檔案（可選）
  - 驗證加密成功
- [ ] **單元測試**
  - `src/services/encryptionService.test.js`
  - `src/services/keyManagementService.test.js`
  - `src/services/fileStorageService.test.js`
  - `src/services/accessControlService.test.js`
- [ ] **整合測試**
  - 端到端測試（上傳 → 加密 → 解密 → 下載）
  - 存取控制測試
  - 金鑰輪換測試
- [ ] **安全測試**
  - 加密強度測試
  - 金鑰管理測試
  - 存取控制測試
  - 滲透測試（可選）
- [ ] **效能測試**
  - 加密/解密效能測試
  - 大檔案處理測試
- [ ] **文件更新**
  - API 文件
  - 安全文件
  - README 更新

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能
- 記錄完成時間與 Story Points

### Progress Indicators

- Phase 完成率：6/6 = 100%
- 測試覆蓋率：> 70%
- 加密/解密成功率：> 99.9%
- 安全審計通過率：100%

---

## 11. File Structure & Organization

### 新檔案

```
src/
  services/
    encryptionService.js          # 加密/解密服務
    keyManagementService.js       # 金鑰管理服務
    fileStorageService.js          # 檔案儲存服務（整合加密）
    accessControlService.js        # 存取控制服務
  routes/
    encryption.js                  # 加密 API 路由（可選）
  utils/
    cryptoUtils.js                 # 加密工具函數
  models/
    encryption.js                  # 資料模型定義
  scripts/
    migrateEncryption.js           # 資料遷移腳本（可選）
tests/
  services/
    encryptionService.test.js
    keyManagementService.test.js
    fileStorageService.test.js
    accessControlService.test.js
  integration/
    encryption.e2e.test.js
  security/
    encryptionSecurity.test.js
```

### 修改檔案

- `src/routes/legacy.js` - 整合加密儲存功能
- `package.json` - 新增依賴套件（如需要）
- `.env.example` - 新增加密金鑰環境變數

### 依賴套件

```json
{
  "dependencies": {
    "crypto": "^1.0.1"
  }
}
```

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**

1. **先實作加密服務基礎架構**
   - 使用 Node.js `crypto` 模組
   - 實作 AES-256-GCM 加密/解密
   - 測試加密/解密功能

2. **實作金鑰管理服務**
   - 實作主金鑰管理（使用環境變數）
   - 實作資料加密金鑰生成與管理
   - 測試金鑰管理功能

3. **整合檔案儲存服務**
   - 整合加密到檔案上傳流程
   - 整合解密到檔案下載流程
   - 測試檔案儲存功能

4. **實作存取控制服務**
   - 實作用戶授權驗證
   - 實作存取日誌記錄
   - 測試存取控制功能

5. **整合到 API 與測試**
   - 整合加密儲存到上傳流程
   - 整合解密讀取到查詢流程
   - 測試完整流程

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到阻塞問題立即提出（安全問題、效能問題）
- 技術決策需說明理由（為什麼選擇這個加密演算法）
- 重要變更需先確認（加密流程變更、金鑰管理變更）

### Code Quality Standards

- 遵循現有程式碼風格（ES6+，async/await，ES Modules）
- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的 HTTP 狀態碼）
- 符合 `.cursorrules` 中的規範（PDPA 合規）
- 程式碼需通過 ESLint 檢查
- 單元測試覆蓋率 > 70%
- **安全相關程式碼需經過安全審計**

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**效能影響:**
- 加密/解密可能影響處理時間，需優化（使用 Stream 處理大檔案）
- 加密/解密效能影響 < 10%（目標）
- 大量並發處理時需考慮伺服器資源

**成本影響:**
- 加密/解密為本地處理，無額外成本
- 如使用雲端 KMS（如 AWS KMS），可能有成本
- 檔案儲存成本（加密後檔案大小可能略增）

**維護影響:**
- 需定期輪換加密金鑰（建議每 90 天）
- 需監控存取日誌（異常存取）
- 需定期安全審計（確保無漏洞）

**用戶體驗影響:**
- 加密/解密過程對用戶透明，不影響用戶體驗
- 存取控制可能影響用戶體驗（需授權），但為必要安全措施

**安全性影響:**
- 加密儲存大幅提升資料安全性，符合 PDPA 要求
- 金鑰管理需嚴格控制（不硬編碼，使用環境變數或 KMS）
- 存取控制需嚴格實作（僅授權用戶可存取）

**整合影響:**
- 需與現有遺言上傳、音訊處理、轉錄流程整合（Task 2.1, 2.2）
- 需與後續任務整合（Task 2.4: 觸發提醒）
- 需考慮與其他 Epic 的整合

---

**任務負責人**: [待指派]  
**預計完成時間**: Sprint 2 (Week 3-4)  
**Story Points**: 8  
**優先級**: P0 (Must Have)

