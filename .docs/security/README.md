# 安全性文件目錄

本目錄包含安寧照護 LINE Bot 專案的安全性相關文件與實作指南。

## 文件列表

### 1. 雙重驗證 (Two-Factor Authentication)

**[two-factor-authentication.md](two-factor-authentication.md)**
- TOTP (Time-based One-Time Password) 實作指南
- RFC 6238 標準說明
- 密鑰加密儲存
- QR Code 生成
- 整合到 LINE Bot

### 2. 區塊鏈存證 (Blockchain Proof of Existence)

**[blockchain-proof-of-existence.md](blockchain-proof-of-existence.md)**
- 區塊鏈存證概念與流程
- Ethereum/Polygon 實作
- 智能合約範例
- Hash 計算與驗證
- 完整性驗證流程

## 相關資源

### 外部標準與規範

- [RFC 6238 - TOTP](https://tools.ietf.org/html/rfc6238)
- [RFC 4226 - HOTP](https://tools.ietf.org/html/rfc4226)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)

### 專案相關文件

- [SMART on FHIR 安全規範](../smart-on-fhir/)
- [TW Core IG 安全規範](../tw-core-ig/security.html)
- [PDPA 隱私規範](../README.md#注意事項)

## 安全最佳實踐

### 1. 認證與授權

- ✅ 使用雙重驗證（2FA）保護敏感操作
- ✅ 實作適當的會話管理
- ✅ 使用安全的密碼儲存（bcrypt, Argon2）
- ✅ 實作速率限制（Rate Limiting）

### 2. 資料加密

- ✅ 敏感資料加密儲存（AES-256-GCM）
- ✅ 傳輸層加密（HTTPS/TLS）
- ✅ 密鑰管理（環境變數、密鑰管理服務）

### 3. 資料隱私

- ✅ 符合 PDPA 規範
- ✅ 資料去識別化
- ✅ 最小化資料收集
- ✅ 資料保留期限管理

### 4. 區塊鏈存證

- ✅ 使用標準 Hash 演算法（SHA-256）
- ✅ 保護私鑰安全
- ✅ 監控 Gas 費用
- ✅ 實作完整性驗證

## 實作檢查清單

### 守門人認證流程

- [ ] TOTP 密鑰加密儲存
- [ ] 時間窗口驗證（±30 秒）
- [ ] 驗證失敗次數限制
- [ ] 認證記錄完整記錄
- [ ] 備用碼機制

### 區塊鏈存證

- [ ] Hash 計算正確（SHA-256）
- [ ] 存證資料去識別化
- [ ] 交易確認等待機制
- [ ] 完整性驗證 API
- [ ] 錯誤處理與重試

## 安全性審計

建議定期進行以下安全性審計：

1. **程式碼審計**: 檢查安全漏洞與最佳實踐
2. **滲透測試**: 模擬攻擊測試系統安全性
3. **依賴掃描**: 檢查第三方套件的安全漏洞
4. **日誌審計**: 檢查異常活動與安全事件

## 聯絡資訊

如有安全性問題，請聯絡專案維護團隊。



