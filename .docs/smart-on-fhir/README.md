# SMART on FHIR Documentation

本目錄包含 SMART App Launch Framework 的技術文件。

## 來源

- **官方網站**: https://hl7.org/fhir/smart-app-launch/
- **版本**: v2.2.0 (最新版本)
- **標準**: OAuth 2.0 + PKCE

## 目錄結構

```
smart-on-fhir/
├── README.md (本檔案)
├── index.html (SMART on FHIR 首頁)
├── app-launch.html (應用程式啟動指南)
├── scopes-and-launch-context.html (權限範圍與啟動上下文)
├── token-introspection.html (Token 內省)
├── history.html (版本歷史)
└── github/ (GitHub 原始文件)
    └── README.md
```

## 核心概念

### Launch Types

1. **Standalone Launch (獨立啟動)**
   - 應用程式獨立啟動，不依賴 EHR 系統
   - 適用於 LINE Bot 等外部應用
   - 使用 OAuth 2.0 Authorization Code Flow + PKCE

2. **EHR Launch (EHR 啟動)**
   - 從 EHR 系統內啟動應用程式
   - 包含啟動上下文資訊

### OAuth 2.0 + PKCE Flow

1. **Discovery**: 取得 `.well-known/smart-configuration`
2. **Authorization**: 請求授權碼 (使用 PKCE)
3. **Token Exchange**: 用授權碼換取 access token
4. **FHIR API Access**: 使用 access token 存取 FHIR 資源

## 重要文件

### app-launch.html

包含：
- 應用程式註冊流程
- Standalone Launch 實作
- EHR Launch 實作
- Discovery 端點
- 授權碼請求
- Access Token 請求
- FHIR API 存取

### scopes-and-launch-context.html

說明：
- 權限範圍 (scopes) 定義
- 啟動上下文 (launch context) 資訊
- 使用者與病患上下文

## 實作要點

### 對於 LINE Bot

1. **使用 Standalone Launch**: LINE Bot 是獨立應用
2. **實作 PKCE**: 確保安全性
3. **處理授權流程**: 透過 LIFF 在 LINE 內開啟授權頁面
4. **儲存 Token**: 安全儲存 refresh token

### 安全考量

- 使用 HTTPS
- 實作 PKCE (Proof Key for Code Exchange)
- 安全儲存 client_secret (使用環境變數)
- Token 過期處理與刷新

## 參考資源

- [SMART App Launch Specification](https://hl7.org/fhir/smart-app-launch/)
- [OAuth 2.0 RFC 6749](https://tools.ietf.org/html/rfc6749)
- [PKCE RFC 7636](https://tools.ietf.org/html/rfc7636)



