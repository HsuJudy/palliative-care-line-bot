# 快速開發工作流程與官方文檔對應

本文檔說明快速開發工作流程（`RAPID_DEVELOPMENT_WORKFLOW.md`）與 `.docs/line-api/` 官方文檔的對應關係。

## ✅ 完全適用

快速開發工作流程**完全適用**於 `.docs/line-api/` 中的官方文檔，並且：

1. **遵循官方規範**: 所有測試腳本都按照官方文檔的規範實作
2. **參考官方文檔**: 工作流程中引用了 `.docs/line-api/` 中的相關文檔
3. **擴展測試場景**: 可以根據官方文檔擴展更多測試場景

---

## 📋 對應關係

### 1. Webhook 簽名驗證

| 官方文檔 | 測試腳本 | 狀態 |
|---------|---------|------|
| [verify_webhook_signature.md](../.docs/line-api/messaging-api/webhooks/verify_webhook_signature.md) | `test-webhook.js` | ✅ 完全符合 |
| | `rapid-test.js` | ✅ 完全符合 |

**實作細節**:
- 使用 HMAC-SHA256 演算法
- 使用 Channel Secret 作為 hash key
- Base64 編碼簽名
- 完全符合官方規範

### 2. Webhook 事件類型

| 事件類型 | 官方文檔 | 測試腳本支援 | 狀態 |
|---------|---------|------------|------|
| Message | [recieve_messages.md](../.docs/line-api/messaging-api/webhooks/recieve_messages.md) | ✅ `test-webhook.js` | ✅ 已實作 |
| Follow | 同上 | ✅ `rapid-test.js` | ✅ 已實作 |
| Postback | 同上 | ✅ `test-webhook.js`, `rapid-test.js` | ✅ 已實作 |
| Unfollow | 同上 | ⚠️ 可擴展 | 📝 可加入 |
| Join | 同上 | ⚠️ 可擴展 | 📝 可加入 |
| Leave | 同上 | ⚠️ 可擴展 | 📝 可加入 |
| Unsend | 同上 | ⚠️ 可擴展 | 📝 可加入 |

### 3. 訊息類型

| 訊息類型 | 官方文檔 | 測試腳本支援 | 狀態 |
|---------|---------|------------|------|
| Text | [message_type.md](../.docs/line-api/messaging-api/message_type.md) | ✅ | ✅ 已實作 |
| Image | 同上 | ⚠️ 可擴展 | 📝 可加入 |
| Video | 同上 | ⚠️ 可擴展 | 📝 可加入 |
| Audio | 同上 | ⚠️ 可擴展 | 📝 可加入 |
| Location | 同上 | ⚠️ 可擴展 | 📝 可加入 |
| Sticker | 同上 | ⚠️ 可擴展 | 📝 可加入 |

---

## 🔄 如何使用兩者結合

### 場景 1: 開發新功能時參考官方文檔

1. **查看官方文檔**: 在 `.docs/line-api/` 中找到相關的 API 說明
2. **實作功能**: 根據文檔實作功能
3. **使用測試腳本**: 使用 `test-webhook.js` 或 `rapid-test.js` 快速測試
4. **驗證符合規範**: 確認實作符合官方文檔的規範

### 場景 2: 擴展測試場景

根據官方文檔中的事件類型，擴展 `rapid-test.js`:

```javascript
// 參考 .docs/line-api/messaging-api/webhooks/recieve_messages.md
// 加入 Unfollow 事件測試
{
  name: 'Unfollow 事件 - 用戶封鎖 Bot',
  event: {
    type: 'unfollow',
    source: { type: 'user', userId: TEST_USER_ID },
    timestamp: Date.now()
  }
}
```

### 場景 3: 驗證簽名實作

參考 [verify_webhook_signature.md](../.docs/line-api/messaging-api/webhooks/verify_webhook_signature.md) 驗證測試腳本的簽名實作是否正確：

```bash
# 使用官方文檔中的範例驗證
# 測試腳本已正確實作，可直接使用
node line_testing/scripts/test-webhook.js "測試訊息"
```

---

## 📚 推薦閱讀順序

### 初學者
1. 先閱讀 [RAPID_DEVELOPMENT_WORKFLOW.md](./RAPID_DEVELOPMENT_WORKFLOW.md) 了解工作流程
2. 參考 [LINE API 總覽](../.docs/line-api/README.md) 了解整體架構
3. 使用測試腳本開始開發

### 進階開發者
1. 深入閱讀 [Webhook 接收訊息](../.docs/line-api/messaging-api/webhooks/recieve_messages.md)
2. 了解 [簽名驗證機制](../.docs/line-api/messaging-api/webhooks/verify_webhook_signature.md)
3. 參考 [對話式介面設計模式](../.docs/line-api/conversational-patterns.md) 設計複雜流程
4. 擴展測試腳本以涵蓋更多場景

---

## 🎯 最佳實踐

1. **開發前**: 先查看 `.docs/line-api/` 中的相關文檔
2. **開發中**: 使用快速測試腳本驗證功能
3. **開發後**: 在實際 LINE App 中進行最終測試
4. **維護時**: 定期更新 `.docs/line-api/` 文檔以保持同步

---

## ✅ 總結

- ✅ 快速開發工作流程**完全適用**於 `.docs/line-api/` 官方文檔
- ✅ 測試腳本遵循官方規範
- ✅ 可以根據官方文檔擴展更多測試場景
- ✅ 兩者結合使用可以大幅提升開發效率

**建議**: 將 `.docs/line-api/` 作為參考文檔，將快速開發工作流程作為實際開發工具，兩者結合使用。

---

**最後更新**: 2025-01-XX

