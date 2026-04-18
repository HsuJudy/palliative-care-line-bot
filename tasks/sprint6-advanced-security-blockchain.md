# Sprint 6: 進階安全與存證

## 1. Task Overview

### Task Title

**Title:** 守門人認證流程與區塊鏈存證功能

### Goal Statement

**Goal:** 建立守門人（Gatekeeper）雙重驗證機制與區塊鏈存證系統，確保遺言資料的完整性與不可篡改性，並提供安全的解鎖流程，讓守門人能夠在病患過世後安全地解鎖並傳遞遺言給家屬。

---

## 2. Project Analysis & Current State

### Technology & Architecture

- **Frameworks & Versions:** Express.js 4.18.2, Node.js (ES Modules)
- **Language:** JavaScript (ES6+)
- **Database & ORM:** 需新增資料庫儲存守門人資訊與認證記錄（建議 SQLite/PostgreSQL），區塊鏈存證使用外部服務（如 Ethereum, Polygon, 或專用存證服務）
- **UI & Styling:** LINE Messaging API, Flex Messages, LIFF 介面
- **Authentication:** LINE OAuth, SMART on FHIR, 新增 TOTP (Time-based One-Time Password) 雙重驗證
- **Key Architectural Patterns:** RESTful API, Microservices-ready, Blockchain Integration, Two-Factor Authentication

### Current State

- 現有 Express.js 伺服器架構 (`server.js`)
- LINE Webhook 路由已建立 (`src/routes/webhook.js`)
- LINE 認證中介層存在 (`src/middleware/lineAuth.js`)
- Token 服務已實作 (`src/services/tokenService.js`)
- 遺言錄製功能已存在（Sprint 1-2）
- ✅ **守門人基礎功能已實作** (2025-01-24):
  - ✅ `legacy_triggers` 表已有 `gatekeeper_id` 欄位
  - ✅ `src/services/triggerService.js` 支援守門人指定與取消功能
  - ✅ `src/services/accessControlService.js` 已實作守門人權限檢查
  - ✅ `src/services/reminderService.js` 已支援發送提醒給守門人
  - ✅ 測試已建立 (`tests/services/triggerService.test.js`, `tests/services/accessControlService.test.js`)
- ⚠️ **待完成**: TOTP 雙重驗證系統（守門人註冊、TOTP 設定、驗證邏輯）
- ⚠️ **待完成**: 區塊鏈存證功能（Hash 計算、區塊鏈整合、驗證功能）

---

## 3. Context & Problem Definition

### Problem Statement

在安寧照護情境中，遺言是極其珍貴且不可替代的資料。目前系統缺乏：
1. **守門人認證機制**：需要確保只有被授權的守門人（通常是醫療社工或指定家屬）能夠解鎖遺言，防止未授權存取
2. **資料完整性驗證**：遺言資料需要確保未被篡改，提供法律層面的證明
3. **不可否認性**：需要證明遺言確實由病患本人錄製，且未被修改

建立守門人雙重驗證與區塊鏈存證系統，可確保遺言的安全傳遞與完整性，符合法律與倫理要求。

### Success Criteria

- [ ] 守門人可透過 LINE Bot 註冊並設定雙重驗證（TOTP）
- [ ] 守門人解鎖遺言時需通過雙重驗證（LINE 身份 + TOTP）
- [ ] 遺言上傳後自動計算 Hash 值（SHA-256）
- [ ] Hash 值成功存入區塊鏈（或區塊鏈存證服務）
- [ ] 系統可驗證遺言完整性（比較當前 Hash 與區塊鏈記錄）
- [ ] 解鎖記錄完整記錄（時間、守門人身份、驗證方式）
- [ ] 符合 PDPA 隱私規範，所有記錄去識別化
- [ ] 系統可用性 > 99.5%，認證流程 < 30 秒

---

## 4. Development Mode Context

- **🚨 Project Stage:** 新功能開發（生產環境準備階段）
- **Breaking Changes:** 可接受（新功能，不影響現有遺言錄製功能）
- **Data Handling:** 需建立守門人資料表與認證記錄表，現有遺言資料需補上 Hash 值
- **User Base:** 守門人（醫療社工、指定家屬），病患（間接受益者）
- **Priority:** 安全性與可靠性優先，速度其次

---

## 5. Technical Requirements

### Functional Requirements

**Task 6.1: 守門人認證流程**
- 病患可透過 LINE Bot 指定守門人（輸入守門人 LINE User ID 或手機號碼）
- 守門人可透過 LINE Bot 註冊並接收 TOTP 設定連結（LIFF）
- 守門人可在 LIFF 介面中設定 TOTP（使用 Google Authenticator 或類似 App）
- 守門人解鎖遺言時需提供 TOTP 驗證碼
- 系統驗證 TOTP 正確性（時間窗口 ±30 秒）
- 驗證成功後，系統記錄解鎖事件並發送遺言給指定收件人
- 系統支援守門人更換流程（需原守門人確認或病患重新指定）

**Task 6.2: 區塊鏈存證功能**
- 遺言上傳後，系統自動計算 SHA-256 Hash 值
- 系統將 Hash 值、時間戳記、病患 ID（去識別化）打包為存證資料
- 系統將存證資料提交至區塊鏈（或區塊鏈存證服務）
- 系統儲存交易 ID（Transaction ID）與區塊鏈位址
- 系統可查詢區塊鏈記錄驗證遺言完整性
- 系統提供驗證報告（Flex Message）顯示存證狀態

### Non-Functional Requirements

- **Performance:** 認證流程 < 30 秒，區塊鏈存證 < 60 秒（非同步處理）
- **Security:** 
  - TOTP 密鑰加密儲存（AES-256）
  - 所有認證記錄加密儲存
  - 符合 PDPA 隱私規範
  - 區塊鏈存證不可篡改
- **Usability:** 
  - 守門人設定流程簡單易懂（< 5 分鐘）
  - 解鎖流程清晰（< 3 步驟）
  - 所有介面使用繁體中文
  - 提供清楚的錯誤訊息與重試機制
- **Reliability:** 
  - 系統可用性 > 99.5%
  - 區塊鏈存證成功率 > 99%
  - 認證失敗時提供明確錯誤訊息
- **Responsive Design:** 僅支援 LINE 平台（手機優先）

### Technical Constraints

- 必須使用現有的 Express.js 架構
- 必須整合現有的 LINE Webhook 路由
- 必須符合 `.cursorrules` 中的 FHIR R4 與 TW Core IG 規範
- 必須符合 PDPA 隱私規範
- 區塊鏈存證需使用成本效益高的方案（開發階段可用測試網路）
- TOTP 實作需遵循 RFC 6238 標準

---

## 6. Data & Database Changes

### Database Schema Changes

**守門人資料表 (`gatekeepers`):**
```sql
CREATE TABLE gatekeepers (
  id VARCHAR(255) PRIMARY KEY,
  patient_id VARCHAR(255) NOT NULL, -- 去識別化 ID
  line_user_id VARCHAR(255) NOT NULL UNIQUE,
  phone_number VARCHAR(20), -- 加密儲存
  totp_secret_encrypted TEXT, -- AES-256 加密的 TOTP 密鑰
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id)
);

CREATE INDEX idx_gatekeepers_patient_id ON gatekeepers(patient_id);
CREATE INDEX idx_gatekeepers_line_user_id ON gatekeepers(line_user_id);
```

**認證記錄表 (`gatekeeper_auth_logs`):**
```sql
CREATE TABLE gatekeeper_auth_logs (
  id VARCHAR(255) PRIMARY KEY,
  gatekeeper_id VARCHAR(255) NOT NULL,
  legacy_id VARCHAR(255) NOT NULL,
  auth_method VARCHAR(50) NOT NULL, -- 'totp', 'line_oauth'
  auth_status VARCHAR(20) NOT NULL, -- 'success', 'failed', 'expired'
  ip_address VARCHAR(45), -- IPv6 支援
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (gatekeeper_id) REFERENCES gatekeepers(id),
  FOREIGN KEY (legacy_id) REFERENCES legacies(id)
);

CREATE INDEX idx_auth_logs_gatekeeper_id ON gatekeeper_auth_logs(gatekeeper_id);
CREATE INDEX idx_auth_logs_legacy_id ON gatekeeper_auth_logs(legacy_id);
CREATE INDEX idx_auth_logs_created_at ON gatekeeper_auth_logs(created_at);
```

**區塊鏈存證記錄表 (`blockchain_proofs`):**
```sql
CREATE TABLE blockchain_proofs (
  id VARCHAR(255) PRIMARY KEY,
  legacy_id VARCHAR(255) NOT NULL UNIQUE,
  hash_value VARCHAR(64) NOT NULL, -- SHA-256 hex string
  blockchain_network VARCHAR(50) NOT NULL, -- 'ethereum', 'polygon', 'custom'
  transaction_id VARCHAR(255) NOT NULL,
  block_number BIGINT,
  block_hash VARCHAR(66),
  timestamp TIMESTAMP NOT NULL,
  verification_status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'confirmed', 'failed'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (legacy_id) REFERENCES legacies(id)
);

CREATE INDEX idx_blockchain_proofs_legacy_id ON blockchain_proofs(legacy_id);
CREATE INDEX idx_blockchain_proofs_hash_value ON blockchain_proofs(hash_value);
CREATE INDEX idx_blockchain_proofs_tx_id ON blockchain_proofs(transaction_id);
```

**遺言資料表更新 (`legacies` - 需新增欄位):**
```sql
ALTER TABLE legacies ADD COLUMN hash_value VARCHAR(64); -- SHA-256
ALTER TABLE legacies ADD COLUMN gatekeeper_id VARCHAR(255);
ALTER TABLE legacies ADD COLUMN unlock_trigger_date DATE;
ALTER TABLE legacies ADD COLUMN is_unlocked BOOLEAN DEFAULT false;
ALTER TABLE legacies ADD COLUMN unlocked_at TIMESTAMP;

CREATE INDEX idx_legacies_hash_value ON legacies(hash_value);
CREATE INDEX idx_legacies_gatekeeper_id ON legacies(gatekeeper_id);
```

### Data Model Updates

```javascript
// src/models/gatekeeper.js
export interface Gatekeeper {
  id: string;
  patientId: string; // 去識別化 ID
  lineUserId: string;
  phoneNumber?: string; // 加密
  totpSecretEncrypted?: string; // AES-256 加密
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface GatekeeperAuthLog {
  id: string;
  gatekeeperId: string;
  legacyId: string;
  authMethod: 'totp' | 'line_oauth';
  authStatus: 'success' | 'failed' | 'expired';
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

// src/models/blockchainProof.js
export interface BlockchainProof {
  id: string;
  legacyId: string;
  hashValue: string; // SHA-256 hex
  blockchainNetwork: 'ethereum' | 'polygon' | 'custom';
  transactionId: string;
  blockNumber?: number;
  blockHash?: string;
  timestamp: Date;
  verificationStatus: 'pending' | 'confirmed' | 'failed';
  createdAt: Date;
}

export interface LegacyWithProof {
  id: string;
  hashValue: string;
  gatekeeperId?: string;
  blockchainProof?: BlockchainProof;
  isUnlocked: boolean;
  unlockedAt?: Date;
}
```

### Data Migration Plan

1. **備份現有資料**
   - 備份 `legacies` 表（如果存在）
   - 備份相關檔案系統中的遺言錄製檔案

2. **建立新資料表**
   - 建立 `gatekeepers` 表
   - 建立 `gatekeeper_auth_logs` 表
   - 建立 `blockchain_proofs` 表
   - 更新 `legacies` 表（新增欄位）

3. **補齊現有遺言 Hash 值**
   - 讀取現有遺言檔案
   - 計算 SHA-256 Hash 值
   - 更新 `legacies.hash_value` 欄位

4. **驗證資料完整性**
   - 驗證所有遺言都有 Hash 值
   - 驗證資料表關聯正確
   - 驗證索引建立成功

---

## 7. API & Backend Changes

### Data Access Pattern Rules

- 守門人服務：`src/services/gatekeeperService.js` - 處理守門人註冊、TOTP 設定、認證
- 區塊鏈服務：`src/services/blockchainService.js` - 處理 Hash 計算、區塊鏈存證、驗證
- 認證中介層：`src/middleware/gatekeeperAuth.js` - 守門人認證中介層
- 守門人路由：`src/routes/gatekeeper.js` - 守門人相關 API
- 區塊鏈路由：`src/routes/blockchain.js` - 區塊鏈存證與驗證 API

### Server Actions

**守門人相關 API:**
- `POST /api/gatekeeper/register` - 守門人註冊
  - 輸入：`{ patientId: string, lineUserId: string, phoneNumber?: string }`
  - 輸出：`{ gatekeeperId: string, totpSetupUrl: string }`
- `GET /api/gatekeeper/totp/setup` - 取得 TOTP 設定資訊（LIFF）
  - 輸入：`{ gatekeeperId: string }`
  - 輸出：`{ qrCodeUrl: string, secret: string, backupCodes: string[] }`
- `POST /api/gatekeeper/totp/verify` - 驗證 TOTP 設定
  - 輸入：`{ gatekeeperId: string, totpCode: string }`
  - 輸出：`{ verified: boolean }`
- `POST /api/gatekeeper/authenticate` - 守門人認證（解鎖遺言）
  - 輸入：`{ legacyId: string, totpCode: string }`
  - 輸出：`{ authenticated: boolean, legacyUrl?: string }`

**區塊鏈存證 API:**
- `POST /api/blockchain/proof/create` - 建立區塊鏈存證
  - 輸入：`{ legacyId: string }`
  - 輸出：`{ proofId: string, transactionId: string, status: 'pending' }`
- `GET /api/blockchain/proof/:legacyId` - 查詢存證記錄
  - 輸出：`{ proof: BlockchainProof, verificationStatus: string }`
- `POST /api/blockchain/proof/verify` - 驗證遺言完整性
  - 輸入：`{ legacyId: string }`
  - 輸出：`{ isValid: boolean, currentHash: string, blockchainHash: string, match: boolean }`

### Database Queries

- 使用 ORM 或直接 SQL 查詢（視專案選擇）
- 查詢模式：`SELECT * FROM gatekeepers WHERE line_user_id = ? AND is_active = true`
- 查詢模式：`SELECT * FROM blockchain_proofs WHERE legacy_id = ? ORDER BY created_at DESC LIMIT 1`
- 查詢模式：`INSERT INTO gatekeeper_auth_logs (...) VALUES (...)`

---

## 8. Frontend Changes

### New Components

**LIFF 介面:**
- `liff/gatekeeper-totp-setup.html` - TOTP 設定頁面
- `liff/js/totp-setup.js` - TOTP 設定邏輯（QR Code 顯示、驗證）
- `liff/css/gatekeeper.css` - 守門人相關樣式

**LINE Bot Flex Messages:**
- 守門人註冊確認訊息
- TOTP 設定引導訊息
- 解鎖成功/失敗訊息
- 區塊鏈存證狀態訊息

### Page Updates

- 無（新功能，不影響現有頁面）

### State Management

- LIFF 使用 LocalStorage 暫存 TOTP 設定狀態
- LINE Bot 使用會話狀態管理（Redis 或記憶體）
- 認證狀態使用 JWT Token（短期有效，5 分鐘）

---

## 9. Implementation Plan

### Phase 1: 資料庫與資料模型建立 (Day 1-2)

- [x] 選擇資料庫（SQLite 開發，PostgreSQL 生產）✅ **已完成**
- [x] 守門人基礎功能資料庫結構 ✅ **已完成** (`gatekeeper_id` 欄位已存在)
- [ ] 建立 `gatekeepers` 表（儲存 TOTP secret）⏳ **待完成**
- [ ] 建立 `gatekeeper_auth_logs` 表（認證記錄）⏳ **待完成**
- [ ] 建立 `blockchain_proofs` 表 ⏳ **待完成**
- [ ] 更新 `legacies` 表（新增 Hash 值欄位）⏳ **待完成**
- [ ] 建立資料模型定義 (`src/models/gatekeeper.js`, `src/models/blockchainProof.js`) ⏳ **待完成**
- [ ] 實作資料遷移腳本（補齊現有遺言 Hash 值）⏳ **待完成**

### Phase 2: TOTP 雙重驗證實作 (Day 3-5)

- [ ] 安裝 TOTP 套件（`otplib` 或 `speakeasy`）
- [ ] 建立 `src/services/gatekeeperService.js`
- [ ] 實作 TOTP 密鑰生成（RFC 6238）
- [ ] 實作 TOTP 密鑰加密儲存（AES-256）
- [ ] 實作 TOTP 驗證邏輯（時間窗口 ±30 秒）
- [ ] 建立 `src/routes/gatekeeper.js`
- [ ] 實作守門人註冊 API
- [ ] 實作 TOTP 設定 API
- [ ] 建立 LIFF TOTP 設定頁面 (`liff/gatekeeper-totp-setup.html`)
- [ ] 實作 QR Code 生成與顯示
- [ ] 整合到 LINE Bot（註冊流程、設定引導）

### Phase 3: 守門人認證流程 (Day 6-7)

- [ ] 建立 `src/middleware/gatekeeperAuth.js`
- [ ] 實作守門人認證中介層
- [ ] 實作解鎖遺言 API (`POST /api/gatekeeper/authenticate`)
- [ ] 實作認證記錄功能
- [ ] 建立解鎖流程 Flex Message
- [ ] 整合到 LINE Bot（解鎖流程）
- [ ] 實作錯誤處理與重試機制

### Phase 4: Hash 計算與區塊鏈存證 (Day 8-10)

- [ ] 安裝加密套件（`crypto` Node.js 內建）
- [ ] 建立 `src/services/blockchainService.js`
- [ ] 實作 SHA-256 Hash 計算
- [ ] 選擇區塊鏈存證服務（Ethereum Testnet / Polygon / 專用服務）
- [ ] 實作區塊鏈存證邏輯（智能合約或 API 呼叫）
- [ ] 實作交易狀態查詢
- [ ] 建立 `src/routes/blockchain.js`
- [ ] 實作存證建立 API
- [ ] 實作存證查詢 API
- [ ] 實作完整性驗證 API
- [ ] 整合到遺言上傳流程（自動計算 Hash 與存證）

### Phase 5: 驗證與測試 (Day 11-12)

- [ ] 單元測試（TOTP 驗證、Hash 計算、區塊鏈存證）
- [ ] 整合測試（完整認證流程、解鎖流程）
- [ ] 安全性測試（TOTP 時間窗口、加密強度、認證記錄）
- [ ] 效能測試（認證回應時間、區塊鏈存證時間）
- [ ] 用戶測試（守門人設定流程、解鎖流程）
- [ ] 文件更新（API 文件、使用手冊）

---

## 10. Task Completion Tracking

### Real-Time Progress Tracking

- 使用 GitHub Issues 或專案管理工具追蹤
- 每日更新任務狀態（進行中、完成、阻塞）
- Sprint Review 時展示完成功能
- 每個 Phase 完成時進行 Code Review

### Definition of Done

- [ ] 所有程式碼通過 Code Review
- [ ] 單元測試覆蓋率 > 70%
- [ ] 通過所有自動化測試
- [ ] 通過安全性測試（TOTP、加密、認證記錄）
- [ ] 符合 PDPA 隱私規範
- [ ] 文件已更新（API 文件、使用手冊）
- [ ] 部署到 Staging 環境並通過驗證
- [ ] Product Owner 驗收通過

### Implementation Status (實作狀態)

**最後更新**: 2025-01-24

**已完成** (Task 6.1 基礎功能):
- ✅ 守門人指定功能（`gatekeeper_id` 欄位已存在於 `legacy_triggers` 表）
- ✅ 守門人權限檢查 (`src/services/accessControlService.js`)
- ✅ 守門人可取消觸發設定 (`src/services/triggerService.js`)
- ✅ 守門人提醒功能 (`src/services/reminderService.js`)
- ✅ 測試已建立（triggerService, accessControlService, reminderService）

**待完成** (Task 6.1 進階功能):
- ⏳ TOTP 雙重驗證設定（LIFF 介面）
- ⏳ TOTP 驗證邏輯（解鎖遺言時）
- ⏳ 守門人註冊流程（`gatekeepers` 表）
- ⏳ 認證記錄表 (`gatekeeper_auth_logs`)

**待完成** (Task 6.2 區塊鏈存證):
- ⏳ 計算遺言 SHA-256 Hash 值
- ⏳ 建立 `blockchain_proofs` 表
- ⏳ 整合區塊鏈存證服務（Ethereum/Polygon/專用服務）
- ⏳ 實作 Hash 驗證功能
- ⏳ 建立存證查詢 API

---

## 11. File Structure & Organization

### 新檔案

**後端服務:**
- `src/services/gatekeeperService.js` - 守門人服務核心邏輯
- `src/services/blockchainService.js` - 區塊鏈存證服務
- `src/middleware/gatekeeperAuth.js` - 守門人認證中介層
- `src/models/gatekeeper.js` - 守門人資料模型
- `src/models/blockchainProof.js` - 區塊鏈存證資料模型

**API 路由:**
- `src/routes/gatekeeper.js` - 守門人相關 API
- `src/routes/blockchain.js` - 區塊鏈存證 API

**LIFF 介面:**
- `liff/gatekeeper-totp-setup.html` - TOTP 設定頁面
- `liff/js/totp-setup.js` - TOTP 設定邏輯
- `liff/css/gatekeeper.css` - 守門人相關樣式

**測試檔案:**
- `tests/services/gatekeeperService.test.js` - 守門人服務測試
- `tests/services/blockchainService.test.js` - 區塊鏈服務測試
- `tests/routes/gatekeeper.test.js` - 守門人 API 測試
- `tests/routes/blockchain.test.js` - 區塊鏈 API 測試

**資料庫遷移:**
- `migrations/001_create_gatekeeper_tables.sql` - 建立守門人相關表
- `migrations/002_create_blockchain_proofs_table.sql` - 建立區塊鏈存證表
- `migrations/003_update_legacies_table.sql` - 更新遺言表
- `migrations/004_backfill_legacy_hashes.js` - 補齊現有遺言 Hash 值

### 修改檔案

- `src/routes/webhook.js` - 整合守門人註冊與解鎖流程
- `src/utils/flexMessages.js` - 新增守門人相關 Flex Message 模板
- `server.js` - 新增守門人與區塊鏈路由
- `package.json` - 新增依賴套件（TOTP、區塊鏈 SDK）
- `.env.example` - 新增環境變數（TOTP、區塊鏈配置）

---

## 12. AI Agent Instructions

### Implementation Workflow

🎯 **MANDATORY PROCESS:**
1. **先建立資料庫結構與資料模型**
   - 確保資料表設計符合需求
   - 建立索引以優化查詢效能
   - 驗證資料關聯正確性

2. **實作 TOTP 雙重驗證**
   - 遵循 RFC 6238 標準
   - 確保密鑰加密儲存
   - 測試時間窗口驗證

3. **實作守門人認證流程**
   - 確保認證記錄完整
   - 實作錯誤處理與重試機制
   - 測試完整解鎖流程

4. **實作區塊鏈存證**
   - 先使用測試網路驗證
   - 確保 Hash 計算正確
   - 實作非同步存證處理

5. **整合測試與優化**
   - 測試完整流程（註冊 → 設定 TOTP → 解鎖 → 驗證）
   - 優化回應時間
   - 確保安全性

### Communication Preferences

- 每個 Phase 完成時報告進度
- 遇到阻塞問題立即提出（特別是區塊鏈整合）
- 技術決策需說明理由（TOTP 套件選擇、區塊鏈服務選擇）
- 安全性相關決策需特別說明

### Code Quality Standards

- 遵循現有程式碼風格（ES6+，async/await）
- 所有函數需有 JSDoc 註解
- 錯誤處理需完整（try-catch，適當的 HTTP 狀態碼）
- 符合 `.cursorrules` 中的規範（FHIR R4，PDPA 合規）
- **安全性相關程式碼需特別註解說明**
- 所有敏感資料（TOTP 密鑰、認證記錄）需加密儲存

---

## 13. Second-Order Impact Analysis

### Impact Assessment

**安全性影響:**
- **TOTP 密鑰管理**: 密鑰遺失或洩露會導致認證失敗或安全漏洞，需建立備份與恢復機制
- **認證記錄隱私**: 認證記錄包含敏感資訊，需嚴格加密與去識別化
- **區塊鏈交易成本**: 區塊鏈存證可能產生 Gas 費用，需評估成本與選擇合適的網路

**效能影響:**
- **TOTP 驗證**: 驗證時間 < 100ms，影響可忽略
- **區塊鏈存證**: 可能需要數秒到數分鐘，需實作非同步處理與狀態查詢
- **資料庫查詢**: 新增索引後查詢效能應可接受

**維護影響:**
- **區塊鏈服務依賴**: 外部區塊鏈服務可能故障，需實作重試機制與備援方案
- **TOTP 套件更新**: 需定期更新 TOTP 套件以修補安全漏洞
- **資料庫遷移**: 未來如需更換資料庫，需確保遷移腳本完整

**用戶體驗影響:**
- **守門人設定流程**: 需確保流程簡單易懂，避免技術門檻過高
- **解鎖流程**: 需確保流程順暢，避免過多步驟造成困擾
- **錯誤處理**: 需提供清楚的錯誤訊息與解決方案

**法律與合規影響:**
- **PDPA 合規**: 所有認證記錄需去識別化，符合個人資料保護法
- **區塊鏈存證法律效力**: 需確認區塊鏈存證在台灣的法律效力
- **資料保留期限**: 需定義認證記錄與區塊鏈存證的保留期限

---

## 參考文件

### 技術文件（需確認是否存在於 `.docs`）

- [ ] TOTP/RFC 6238 標準文件
- [ ] 區塊鏈存證最佳實踐文件
- [ ] 加密與雜湊函數文件（SHA-256）
- [ ] 雙重驗證實作指南
- [ ] 區塊鏈智能合約範例（如使用）

### 外部資源

- [RFC 6238 - TOTP: Time-Based One-Time Password Algorithm](https://tools.ietf.org/html/rfc6238)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [Blockchain Proof of Existence Patterns](https://ethereum.org/en/developers/docs/)
- [台灣個人資料保護法 (PDPA)](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=I0050021)

---

**備註**: 此任務文件涵蓋 Sprint 6 的兩個主要任務（Task 6.1 與 Task 6.2），可視需要拆分為兩個獨立的任務文件。

