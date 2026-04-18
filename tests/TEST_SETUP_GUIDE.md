# 測試設定指南

本指南說明如何設定和執行測試環境。

## 前置需求

1. **Node.js**: v18 或更高版本（支援 ES Modules）
2. **npm**: v9 或更高版本

## 安裝步驟

### 1. 安裝測試依賴

```bash
npm install
```

這會安裝以下測試相關套件：
- `jest`: 測試框架
- `@jest/globals`: Jest 全域函數
- `supertest`: HTTP API 測試

### 2. 設定環境變數（可選）

建立 `.env.test` 檔案用於測試環境：

```bash
# .env.test
NODE_ENV=test
ENCRYPTION_MASTER_KEY=your_test_master_key_base64
OPENAI_API_KEY=test_key  # 用於 Mock，實際不會呼叫
```

生成測試主金鑰：

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

將輸出複製到 `.env.test` 的 `ENCRYPTION_MASTER_KEY`。

### 3. 執行測試

```bash
# 執行所有測試
npm test

# 監看模式
npm run test:watch

# 生成覆蓋率報告
npm run test:coverage
```

## 測試結構說明

### 單元測試

單元測試位於 `tests/services/` 目錄，測試各個服務的核心功能：

- **encryptionService.test.js**: 加密/解密功能
- **keyManagementService.test.js**: 金鑰管理
- **fileStorageService.test.js**: 檔案儲存
- **accessControlService.test.js**: 存取控制
- **transcriptionService.test.js**: 語音轉文字（Mock OpenAI）
- **emotionAnalysisService.test.js**: 情緒分析（Mock OpenAI）

### 整合測試

整合測試位於 `tests/routes/` 目錄，測試 API 端點：

- **encryption.test.js**: 加密相關 API

## 測試資料隔離

測試使用獨立的資料庫和檔案系統：

- **測試資料庫**: `database/test/` 目錄（已加入 `.gitignore`）
- **測試儲存**: `storage/test/` 目錄（已加入 `.gitignore`）

每次測試執行前會清理這些目錄，確保測試獨立性。

## Mock 說明

### OpenAI API Mock

轉錄和情緒分析服務的測試使用 Mock，不會實際呼叫 OpenAI API：

```javascript
jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    audio: { transcriptions: { create: jest.fn() } },
    chat: { completions: { create: jest.fn() } },
  }));
});
```

### 資料庫 Mock

某些測試使用測試專用的 SQLite 資料庫：

```javascript
const testDb = new Database(TEST_DB_PATH);
jest.mock('../../src/database/db.js', () => ({
  getDatabase: () => testDb,
}));
```

## 疑難排解

### 問題：測試失敗，找不到模組

**解決方案**：確保在專案根目錄執行測試，且已執行 `npm install`。

### 問題：資料庫鎖定錯誤

**解決方案**：確保測試後正確關閉資料庫連線。檢查 `afterEach` 是否正確執行。

### 問題：檔案系統權限錯誤

**解決方案**：確保 `storage/test/` 和 `database/test/` 目錄有寫入權限。

### 問題：ENCRYPTION_MASTER_KEY 未設定

**解決方案**：建立 `.env.test` 檔案並設定測試主金鑰，或確保環境變數已正確載入。

### 問題：Jest 不支援 ES Modules

**解決方案**：確保使用 Node.js v18+，並在 `package.json` 中正確設定 Jest 配置。

## 下一步

1. 執行測試確保所有測試通過
2. 檢查測試覆蓋率是否達到 70% 目標
3. 根據需要新增更多測試案例
4. 整合到 CI/CD 流程

## 相關文件

- [測試文件](./README.md)
- [Sprint 規劃](../.cursor/sprints.md)
- [Jest 文件](https://jestjs.io/docs/getting-started)

