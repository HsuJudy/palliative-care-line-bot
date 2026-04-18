# Phase 2, 3, 4 測試文件說明

**建立日期**: 2025-01-24  
**對應任務**: Phase 2 (FHIR 優化), Phase 3 (族群詢問優化), Phase 4 (監控與優化)

---

## 📋 測試文件結構

### 單元測試 (Unit Tests)

1. **`tests/services/fhirOptimization.test.js`**
   - Phase 2: SMART on FHIR 流程優化單元測試
   - 測試授權引導訊息、降級方案、錯誤處理

2. **`tests/services/ethnicPromptOptimization.test.js`**
   - Phase 3: 族群背景詢問優化單元測試
   - 測試詢問時機邏輯、詢問方式、稍後再說功能

3. **`tests/services/monitoringOptimization.test.js`**
   - Phase 4: 監控與優化單元測試
   - 測試事件追蹤、指標計算、A/B 測試框架

### 整合測試 (Integration Tests)

4. **`tests/integration/phase2-fhir-optimization.integration.test.js`**
   - Phase 2 完整流程整合測試

5. **`tests/integration/phase3-ethnic-prompt.integration.test.js`**
   - Phase 3 完整流程整合測試

6. **`tests/integration/phase4-monitoring.integration.test.js`**
   - Phase 4 完整流程整合測試

---

## ⚠️ 重要注意事項

### 待實作的功能

這些測試文件是**預先建立的測試框架**，對應的功能尚未完全實作。在實作功能時，需要：

1. **實作對應的服務函數**:
   - Phase 2: `createFhirAuthorizationPrompt()`, `isFhirServerAvailable()`, `handleFhirRequiredFeature()`
   - Phase 3: `checkConversationKeywords()`, `checkFeatureUsage()`, `getConversationTurnCount()`, `handleEthnicPromptSkipped()`, `handleEthnicPromptDismissed()`
   - Phase 4: `analyticsService.js`, `metricsService.js`, `abTestService.js` 的所有函數

2. **更新測試中的 Mock**:
   - 根據實際實作調整 Mock 設定
   - 確保 Mock 符合實際的函數簽名和行為

3. **完成 Placeholder 測試**:
   - 許多測試目前使用 `expect(true).toBe(true)` 作為 placeholder
   - 實作功能後，需要替換為實際的測試邏輯

---

## 🧪 測試執行

### 執行所有 Phase 2, 3, 4 測試

```bash
# 執行所有相關測試
npm test -- fhirOptimization
npm test -- ethnicPromptOptimization
npm test -- monitoringOptimization

# 執行整合測試
npm test -- phase2-fhir-optimization.integration
npm test -- phase3-ethnic-prompt.integration
npm test -- phase4-monitoring.integration
```

### 執行特定 Phase 的測試

```bash
# Phase 2
npm test -- fhirOptimization

# Phase 3
npm test -- ethnicPromptOptimization

# Phase 4
npm test -- monitoringOptimization
```

---

## 📝 測試覆蓋範圍

### Phase 2: FHIR 優化

- ✅ Phase 2.1: 授權引導訊息（7 個測試）
- ✅ Phase 2.3: 降級方案（6 個測試）
- ⚠️ Phase 2.2: LIFF 授權頁面（需要整合測試）
- ⚠️ Phase 2.4: 錯誤處理（5 個 placeholder 測試）

### Phase 3: 族群詢問優化

- ✅ Phase 3.1: 詢問時機邏輯（8 個測試）
- ✅ Phase 3.2: 詢問方式優化（6 個測試）
- ✅ Phase 3.3: 稍後再說功能（7 個測試）
- ✅ 整合測試（2 個測試）

### Phase 4: 監控與優化

- ✅ Phase 4.1: 事件追蹤（9 個測試）
- ✅ Phase 4.2: 指標計算（8 個測試）
- ✅ Phase 4.3: A/B 測試框架（8 個測試）
- ✅ 整合測試（1 個測試）

---

## 🔧 測試維護

### 當實作新功能時

1. **更新對應的測試**:
   - 移除 placeholder 測試
   - 實作實際的測試邏輯
   - 確保測試覆蓋所有邊界情況

2. **更新 Mock**:
   - 根據實際實作更新 Mock 設定
   - 確保 Mock 行為符合實際服務

3. **執行測試**:
   - 確保所有測試通過
   - 檢查測試覆蓋率（目標 > 70%）

### 測試最佳實踐

- ✅ 每個功能都應該有對應的測試
- ✅ 測試應該包含正常情況和邊界情況
- ✅ 測試應該獨立（不依賴其他測試的狀態）
- ✅ 使用 `beforeEach` 和 `afterEach` 清理測試數據
- ✅ Mock 外部依賴（資料庫、API 等）

---

## 📊 測試狀態

| Phase | 單元測試 | 整合測試 | 狀態 |
|-------|---------|---------|------|
| Phase 2 | ✅ 已建立 | ✅ 已建立 | ⚠️ 待實作功能 |
| Phase 3 | ✅ 已建立 | ✅ 已建立 | ⚠️ 待實作功能 |
| Phase 4 | ✅ 已建立 | ✅ 已建立 | ⚠️ 待實作功能 |

**說明**: 
- ✅ 測試框架已建立
- ⚠️ 需要實作對應的功能後才能執行完整測試
- 📝 部分測試使用 placeholder，需要實作後替換

---

## 🔗 相關文件

- [Phase 2 任務文件](../tasks/ux-phase2-fhir-optimization.md)
- [Phase 3 任務文件](../tasks/ux-phase3-ethnic-prompt-optimization.md)
- [Phase 4 任務文件](../tasks/ux-phase4-monitoring-optimization.md)
- [實作檢查清單](../.cursor/ui/ux/USER_FLOW_IMPLEMENTATION_CHECKLIST.md)

---

**最後更新**: 2025-01-24  
**維護者**: 開發團隊

