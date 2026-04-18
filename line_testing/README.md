# LINE Testing Documentation

這個文件夾包含所有 LINE LIFF 測試相關的文件和腳本。

## 📁 文件結構

```
line_testing/
├── README.md (本文件)
├── LINE_TEST_SUMMARY.md - 完整測試環境設置總結
├── LINE_TEST_READY.md - 快速開始指南
├── LINE_TEST_STEPS.md - 詳細測試步驟
├── LINE_TEST_AUTOMATION.md - 自動化測試指南
├── QUICK_START_LINE_TEST.md - 快速開始（3 步指南）
├── totp-liff-testing-guide.md - 完整的 TOTP LIFF 測試指南
└── scripts/
    ├── ensure-line-test-ready.sh - 確保測試環境準備就緒（主要腳本）
    ├── monitor-ngrok-url.js - 監控 ngrok URL 變化
    ├── start-line-test.sh - 啟動 LINE 測試環境
    ├── start-ngrok-auto-update.js - ngrok 自動更新腳本
    └── check-liff-config.js - 檢查 LIFF 配置
```

## 🚀 快速開始

### 每次測試前運行

```bash
./line_testing/scripts/ensure-line-test-ready.sh
```

這個腳本會自動：
- ✅ 檢查並啟動伺服器（如果未運行）
- ✅ 檢查並啟動 ngrok（如果未運行）
- ✅ 自動更新 `.env` 中的 `APP_URL`
- ✅ 啟動 URL 監控腳本
- ✅ 顯示所有配置資訊

### 查看配置

```bash
cat /tmp/line_test_config.txt
```

或

```bash
node line_testing/scripts/check-liff-config.js
```

## 📚 文檔指南

### 一般測試文檔
1. **LINE_TEST_SUMMARY.md** - 完整總結，包含當前狀態和配置
2. **LINE_TEST_READY.md** - 快速開始指南，立即開始測試
3. **LINE_TEST_STEPS.md** - 詳細的測試步驟和檢查清單
4. **LINE_TEST_AUTOMATION.md** - 自動化設置和腳本使用指南
5. **QUICK_START_LINE_TEST.md** - 3 步快速開始指南

### 功能特定測試
6. **totp-liff-testing-guide.md** - 完整的 TOTP LIFF 測試指南（包含疑難排解）
7. **ROLE_SELECTION_TEST_GUIDE.md** - 角色選擇流程測試指南（Phase 1.2）
8. **USER_FLOW_MAPPING.md** - 完整用戶流程映射和測試場景

### 快速開發工作流程 ⚡ **新增**
9. **[RAPID_DEVELOPMENT_WORKFLOW.md](./RAPID_DEVELOPMENT_WORKFLOW.md)** - 快速迭代開發指南（無需切換 App）

### UI/UX 改進測試 ⭐ **新增**
10. **[UI/UX 端到端測試指南](../.cursor/ui/ux/E2E_TESTING_GUIDE.md)** - Phase 1-4 完整測試指南
11. **[UI/UX 測試檢查清單](../.cursor/ui/ux/E2E_TESTING_CHECKLIST.md)** - 快速測試檢查清單
12. **[UI/UX 實作狀態報告](../.cursor/ui/ux/IMPLEMENTATION_STATUS_REPORT.md)** - 查看完成狀態

## 🔧 腳本說明

### ensure-line-test-ready.sh

**主要腳本**，每次測試前運行。自動設置所有必要的環境。

```bash
./line_testing/scripts/ensure-line-test-ready.sh
```

### monitor-ngrok-url.js

監控 ngrok URL 變化，自動更新 `.env` 文件。

```bash
node line_testing/scripts/monitor-ngrok-url.js
```

### check-liff-config.js

檢查 LIFF 配置是否正確設置。

```bash
node line_testing/scripts/check-liff-config.js
```

### 快速開發測試腳本 ⚡ **新增**

這些腳本允許你快速測試 Bot 功能，**無需在實際 LINE App 中輸入訊息**：

#### test-webhook.js
測試單一 Webhook 事件（文字訊息、Follow、Postback）

```bash
# 測試文字訊息
node line_testing/scripts/test-webhook.js "你好"

# 測試 Postback 事件
node line_testing/scripts/test-webhook.js "action=view_legacy" test_user_123 postback

# 或使用 Makefile
make test-webhook MSG="你好"
```

#### rapid-test.js
執行完整的測試套件，模擬常見的用戶互動場景

```bash
node line_testing/scripts/rapid-test.js

# 或使用 Makefile
make test-rapid
```

#### send-test-message.js
直接使用 LINE API 發送測試訊息到你的 Bot（觸發真實 Webhook）

```bash
node line_testing/scripts/send-test-message.js "測試訊息"

# 或使用 Makefile
make test-send MSG="測試訊息"
```

**詳細說明**: 請參考 [RAPID_DEVELOPMENT_WORKFLOW.md](./RAPID_DEVELOPMENT_WORKFLOW.md)

## 📝 測試流程

1. **準備環境**
   ```bash
   ./line_testing/scripts/ensure-line-test-ready.sh
   ```

2. **更新 LINE Developers Console**
   - 訪問：https://developers.line.biz/console/
   - 更新 LIFF Endpoint URL（腳本會顯示需要設置的 URL）

3. **在 LINE 中測試**
   - 使用腳本顯示的 LIFF URL
   - 在 LINE 應用程式中打開

## 🔗 相關資源

### 外部資源
- LINE Developers Console: https://developers.line.biz/console/
- LIFF 官方文檔: https://developers.line.biz/en/docs/liff/
- Ngrok 文檔: https://ngrok.com/docs

### 專案內部文檔
- **UI/UX 設計文檔**: [`../.cursor/ui/ux/README.md`](../.cursor/ui/ux/README.md) - UI/UX 設計文檔總覽
- **產品待辦清單**: [`../.cursor/product_backlog.md`](../.cursor/product_backlog.md) - Epic 和 User Stories

## 📅 最後更新

2025-01-XX - 添加快速開發工作流程和測試腳本
2025-01-24 - 添加 UI/UX 測試指南連結

