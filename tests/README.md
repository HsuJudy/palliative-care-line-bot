# 測試文件

本目錄包含安寧照護 LINE Bot 的單元測試與整合測試。

## 測試結構

```
tests/
├── setup.js                          # Jest 測試設定檔
├── services/                          # 服務層單元測試
│   ├── encryptionService.test.js     # 加密服務測試 (Task 2.3)
│   ├── keyManagementService.test.js  # 金鑰管理服務測試 (Task 2.3)
│   ├── fileStorageService.test.js    # 檔案儲存服務測試 (Task 2.3)
│   ├── accessControlService.test.js  # 存取控制服務測試 (Task 2.3)
│   ├── transcriptionService.test.js  # 轉錄服務測試 (Task 2.2)
│   └── emotionAnalysisService.test.js # 情緒分析服務測試 (Task 2.2)
└── routes/                            # API 路由整合測試
    └── encryption.test.js             # 加密 API 路由測試 (Task 2.3)
```

## 執行測試

### 執行所有測試

```bash
npm test
```

### 監看模式（開發時使用）

```bash
npm run test:watch
```

### 執行並生成覆蓋率報告

```bash
npm run test:coverage
```

覆蓋率報告會生成在 `coverage/` 目錄中。

## 測試覆蓋率目標

根據 `.cursor/sprints.md` 的 Definition of Done，測試覆蓋率目標為：

- **分支覆蓋率**: > 70%
- **函數覆蓋率**: > 70%
- **行覆蓋率**: > 70%
- **語句覆蓋率**: > 70%

## 測試環境

測試使用獨立的測試資料庫和檔案系統：

- **測試資料庫**: `database/test/` 目錄
- **測試儲存**: `storage/test/` 目錄
- **環境變數**: 使用 `.env.test` 檔案（可選）

## 測試分類

### 單元測試 (Unit Tests)

單元測試針對個別服務和函數進行測試，使用 Mock 隔離依賴：

- **encryptionService.test.js**: 測試 AES-256-GCM 加密/解密功能
- **keyManagementService.test.js**: 測試金鑰生命週期管理
- **fileStorageService.test.js**: 測試加密檔案儲存與讀取
- **accessControlService.test.js**: 測試存取控制與日誌記錄
- **transcriptionService.test.js**: 測試語音轉文字功能（Mock OpenAI）
- **emotionAnalysisService.test.js**: 測試情緒分析功能（Mock OpenAI）

### 整合測試 (Integration Tests)

整合測試測試 API 端點與服務之間的整合：

- **encryption.test.js**: 測試加密相關 API 端點

## Mock 策略

### 外部服務 Mock

- **OpenAI API**: 在轉錄和情緒分析測試中使用 Mock
- **資料庫**: 使用測試專用的 SQLite 資料庫
- **檔案系統**: 使用測試專用的目錄

### 服務 Mock

- 使用 Jest 的 `jest.mock()` 來 Mock 服務依賴
- 確保測試隔離，不受外部服務狀態影響

## 測試最佳實踐

1. **獨立性**: 每個測試應該獨立運行，不依賴其他測試
2. **清理**: 使用 `beforeEach` 和 `afterEach` 清理測試資料
3. **命名**: 使用描述性的測試名稱
4. **斷言**: 使用明確的斷言，測試預期行為和錯誤處理
5. **覆蓋率**: 確保涵蓋正常流程、錯誤情況和邊界條件

## 已知限制

1. **OpenAI API**: 轉錄和情緒分析服務使用 Mock，實際 API 呼叫需要手動測試
2. **資料庫**: 某些測試可能需要真實的資料庫連線
3. **檔案系統**: 某些測試可能需要在真實的檔案系統上執行

## 持續改進

- [ ] 增加更多整合測試
- [ ] 增加端到端測試
- [ ] 增加效能測試
- [ ] 增加負載測試
- [ ] 整合到 CI/CD 流程

## 相關文件

- [測試指南](../TESTING_GUIDE.md)
- [Sprint 規劃](../.cursor/sprints.md)
- [驗證報告](../VERIFICATION_REPORT_TASK_2.2_2.3.md)

