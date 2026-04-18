# LINE_KEY_ID 說明

## 重要：您不一定需要 LINE_KEY_ID！

根據代碼檢查，`LINE_KEY_ID` 是**可選的**（optional）。系統已經有完善的 fallback 機制。

## 當前狀態

### ✅ 推薦方式（簡單）
**使用環境變數 Token（已設置）**
- ✅ `LINE_CHANNEL_ACCESS_TOKEN` 已設置
- ✅ 系統會自動 fallback 到這個 token
- ✅ **不需要 LINE_KEY_ID**

### ⚙️ JWT Assertion 方式（進階，可選）
只有在以下情況才需要設置 `LINE_KEY_ID`：
- 想使用 JWT assertion 方式獲取 token（v2.1 API）
- 這需要額外的設置步驟

## 如何獲取 LINE_KEY_ID（僅在需要 JWT 方式時）

如果您想使用 JWT assertion 方式：

1. **前往 LINE Developers Console**
   - 訪問：https://developers.line.biz/console/
   - 登入並選擇您的 Channel

2. **進入 Channel Settings**
   - 選擇 **Messaging API** 標籤
   - 找到 **"Channel access token"** 區塊

3. **使用 Channel Access Token v2.1（JWT）**
   - 點擊 **"Issue"** 或 **"Manage"**
   - 選擇使用 **JWT 方式**
   - 如果還沒有設置，需要：
     - 生成 RSA 密鑰對
     - 上傳公鑰到 LINE
     - LINE 會給您一個 **Key ID**

4. **Key ID 格式**
   - 通常是一個簡短的字符串（例如：`abc123def456`）
   - **不是**完整的 access token
   - 在 LINE Developers Console 的 "Channel access token" 頁面顯示

## 當前配置建議

### 選項 1：簡化配置（推薦）✅
**什麼都不需要做！**

系統已經配置為：
1. 首先嘗試 JWT assertion（會失敗，因為沒有正確的 KEY_ID）
2. 自動 fallback 到 `LINE_CHANNEL_ACCESS_TOKEN`（✅ 已設置）
3. 正常工作

只需：
- ✅ 確保 `LINE_CHANNEL_ACCESS_TOKEN` 已設置（已完成）
- ✅ 重啟伺服器

### 選項 2：清理錯誤的 LINE_KEY_ID（可選）

如果 `.env` 中的 `LINE_KEY_ID` 值不正確（目前看起來是 access token 的值），可以：

1. **註釋掉或刪除錯誤的值**：
   ```bash
   # LINE_KEY_ID="..."  # 註釋掉或刪除這行
   ```

2. **或者設置正確的 KEY_ID**（如果使用 JWT 方式）

## 結論

**您不需要 LINE_KEY_ID 來讓系統正常工作！**

- ✅ `LINE_CHANNEL_ACCESS_TOKEN` 已設置
- ✅ Fallback 機制已就緒
- ✅ 系統會自動使用環境變數 token

只需重啟伺服器即可！

