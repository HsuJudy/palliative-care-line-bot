# LINE LIFF (LINE Front-end Framework) Documentation

本目錄包含 LINE LIFF 的完整文件，已提取為純文字內容（不含樣式），方便離線參考。

## 來源

- **官方網站**: https://developers.line.biz/en/docs/liff/
- **LIFF Playground**: https://liff-playground.netlify.app/
- **GitHub**: https://github.com/line/liff-playground

## 文件說明

### 核心文件

- **overview.md** - LIFF 概述與介紹
- **getting-started.md** - 快速開始指南
- **developing-liff-apps.md** - 開發 LIFF 應用程式指南

### API 參考

- **api-reference.md** - LIFF v2 API 完整參考
- **server-api.md** - 伺服器端 API 文件

### 應用指南

- **liff-app-guide.md** - LIFF 應用程式開發指南

## LIFF 核心功能

### 初始化與視窗管理

- `liff.init()` - 初始化 LIFF 應用
- `liff.openWindow()` - 開啟外部視窗
- `liff.closeWindow()` - 關閉視窗

### 使用者資訊

- `liff.getProfile()` - 取得使用者個人資料
- `liff.getIDToken()` - 取得 ID Token
- `liff.getDecodedIDToken()` - 取得解碼後的 ID Token

### 狀態檢查

- `liff.isInClient()` - 檢查是否在 LINE 客戶端內
- `liff.isApiAvailable()` - 檢查 API 是否可用
- `liff.isLoggedIn()` - 檢查是否已登入

### 環境資訊

- `liff.getOS()` - 取得作業系統資訊
- `liff.getLanguage()` - 取得語言設定
- `liff.getVersion()` - 取得 LIFF 版本

### 登入/登出

- `liff.login()` - 登入
- `liff.logout()` - 登出

### 其他功能

- `liff.sendMessages()` - 發送訊息
- `liff.scanCode()` - 掃描 QR Code
- `liff.sharingTargetPicker()` - 分享目標選擇器
- `liff.permanentLink()` - 永久連結

## 本專案應用

### SMART on FHIR 授權流程

LIFF 在本專案中主要用於實作 SMART on FHIR Standalone Launch：

```javascript
// 初始化 LIFF
liff.init({ liffId: 'YOUR_LIFF_ID' })
  .then(() => {
    // 檢查是否在 LINE 內
    if (liff.isInClient()) {
      // 啟動 SMART on FHIR 授權
      const authUrl = buildSMARTLaunchUrl();
      liff.openWindow({ url: authUrl });
    }
  });
```

### 取得使用者資訊

```javascript
// 取得使用者個人資料
liff.getProfile()
  .then(profile => {
    console.log(profile.displayName);
    console.log(profile.userId);
  });

// 取得 ID Token (用於後端驗證)
liff.getIDToken()
  .then(idToken => {
    // 傳送到後端進行驗證
    sendToBackend(idToken);
  });
```

## 重要注意事項

1. **環境要求**
   - iOS: 最新版本，使用 WKWebView
   - Android: 最新版本，使用 Android WebView
   - LINE: 最新版本

2. **LIFF Browser vs External Browser**
   - 某些功能（如 `scanCode()`）只能在 LIFF Browser 中使用
   - 在 External Browser 中功能可能受限

3. **OpenChat 不支援**
   - LIFF 應用程式目前不正式支援 OpenChat
   - 在 OpenChat 中某些功能無法使用

4. **安全性**
   - ID Token 應在後端驗證
   - 不要在前端直接使用 ID Token 存取敏感資料

## 參考資源

- [LINE Developers LIFF Documentation](https://developers.line.biz/en/docs/liff/)
- [LIFF v2 API Reference](https://developers.line.biz/en/reference/liff/)
- [LIFF Playground](https://liff-playground.netlify.app/)
- [LINE API Use Cases](https://lineapiusecase.com/en/top.html)

## 文件狀態

⚠️ **注意**: 部分 API 參考頁面因網站存取限制無法自動下載。

已下載的文件：
- ✅ Overview
- ✅ Getting Started
- ✅ Developing LIFF Apps
- ✅ API Reference (部分)
- ✅ Server API

如需完整文件，請訪問官方網站：https://developers.line.biz/en/docs/liff/



