# 修復 LIFF 登入卡在初始化問題

## ❌ 問題描述

用戶在 LIFF 登入頁面看到「正在初始化登入流程...」訊息，但一直卡住不動，無法繼續。

## 🔍 問題原因

根據 `liff/js/smart-launch.js` 的代碼，初始化流程會：

1. **初始化 LIFF SDK**
   - 需要 `LIFF_ID`（已配置 ✅）
   - 需要 LINE SDK 成功載入

2. **初始化 SMART on FHIR**
   - 需要 `FHIR_SERVER_URL`（可能未配置 ⚠️）
   - 需要 `FHIR_CLIENT_ID`（可能未配置 ⚠️）
   - 需要正確的 FHIR 服務器連接

3. **錯誤處理問題**
   - 如果初始化失敗，錯誤可能沒有正確顯示給用戶
   - 按鈕可能一直保持禁用狀態

## ✅ 解決方案

### 方案 1: 檢查並配置 FHIR 環境變數（如果使用 SMART on FHIR）

如果您的應用需要連接 FHIR 服務器，請確保 `.env` 文件中包含：

```bash
FHIR_SERVER_URL=https://your-fhir-server.com/fhir
FHIR_CLIENT_ID=your_fhir_client_id
```

### 方案 2: 修改初始化邏輯以處理缺少 FHIR 配置的情況（推薦）

如果暫時不使用 FHIR，應該修改 `liff/js/smart-launch.js` 使其在缺少 FHIR 配置時能夠優雅地處理，而不是卡住。

### 方案 3: 添加超時和錯誤顯示

添加超時機制和更明確的錯誤訊息，讓用戶知道發生了什麼問題。

## 🔧 快速修復步驟

### 1. 檢查瀏覽器控制台

在 LINE 應用中打開 LIFF 頁面時，查看是否有 JavaScript 錯誤：
- 打開開發者工具（如果可能）
- 檢查是否有錯誤訊息

### 2. 檢查環境變數

確認 `.env` 文件中是否有 FHIR 配置：

```bash
cat .env | grep FHIR
```

### 3. 暫時跳過 FHIR 初始化（如果不需要）

如果您的應用目前不需要 FHIR 功能，可以修改初始化邏輯，跳過 FHIR 初始化步驟。

## 📝 詳細診斷

### 檢查項目

1. **LIFF SDK 是否載入成功？**
   - 檢查 `window.liff` 是否存在
   - 檢查是否有 SDK 載入錯誤

2. **LIFF_ID 是否正確注入？**
   - 確認 `window.LIFF_ID` 有值
   - 當前值應該是：`2008759653-S4nNh92r`

3. **FHIR 配置是否完整？**
   - `FHIR_SERVER_URL` 是否有值
   - `FHIR_CLIENT_ID` 是否有值
   - FHIR 服務器是否可以訪問

4. **網路連接是否正常？**
   - 檢查是否可以連接到 FHIR 服務器
   - 檢查是否有 CORS 問題

## 🚀 建議的修改

修改 `liff/js/smart-launch.js` 中的初始化邏輯，添加更好的錯誤處理：

```javascript
async function initialize() {
  try {
    // Initialize LIFF
    await initializeLIFF();
    
    // Check if FHIR configuration exists
    if (!CONFIG.fhirServerUrl || CONFIG.fhirServerUrl.includes('your-fhir-server')) {
      // FHIR not configured, skip SMART initialization
      updateStatus('info', 'FHIR 服務未配置，使用基本功能模式');
      document.getElementById('loginBtn').disabled = false;
      document.getElementById('loginBtn').textContent = '繼續使用基本功能';
      return;
    }
    
    // Initialize SMART on FHIR client
    await initializeSMART();
    
    // ... rest of the code
  } catch (error) {
    console.error('Initialization error:', error);
    updateStatus('error', `初始化失敗：${error.message || '未知錯誤'}`);
    document.getElementById('loginBtn').disabled = false;
    document.getElementById('loginBtn').textContent = '重試';
  }
}
```

---

**相關文件**:
- `liff/index.html` - LIFF 登入頁面
- `liff/js/smart-launch.js` - SMART on FHIR 初始化邏輯
- `server.js` - 服務器配置和環境變數注入

