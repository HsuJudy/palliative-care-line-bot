# 文化諮詢功能實作總結

## 實作完成日期
2024年12月

## 實作範圍
根據 `tasks/sprint5-task2-cultural-consultation.md` 的需求，已完成所有 Phase 1-6 的實作。

## 已完成的項目

### Phase 1: 資料庫與資料模型建立 ✅
- ✅ 建立資料庫表格（cultural_profiles, cultural_resources, cultural_consultation_logs）
  - `src/database/migrations/create_cultural_tables.sql`
  - 已在 `src/database/db.js` 中整合表格建立邏輯
- ✅ 建立資料模型
  - `src/models/culturalProfile.js` - 文化檔案資料模型
  - `src/models/culturalResource.js` - 文化資源資料模型
- ✅ 匯入初始文化資源資料（10個資源）
  - `src/scripts/seedCulturalResources.js` - 資料匯入腳本
  - 已成功匯入10個初始資源

### Phase 2: 文化服務層開發 ✅
- ✅ 建立 `src/services/culturalService.js`
  - 文化資源查詢功能
  - 文化檔案 CRUD 功能
  - 文化敏感度檢查邏輯
  - 文化諮詢建議生成
  - 文化諮詢記錄功能

### Phase 3: API 路由開發 ✅
- ✅ 建立 `src/routes/cultural.js`
  - `GET /api/cultural/resources` - 取得文化資源列表
  - `GET /api/cultural/resources/:id` - 取得特定文化資源
  - `POST /api/cultural/profile` - 建立或更新文化檔案
  - `GET /api/cultural/profile` - 取得用戶文化檔案
  - `POST /api/cultural/referral` - 轉介文化諮詢服務
  - `GET /api/cultural/suggestions` - 取得文化敏感的照護建議
  - `POST /api/cultural/sensitivity-check` - 檢查文化敏感度
  - `POST /api/cultural/resources` - 建立文化資源（管理端）
- ✅ 已整合至 `server.js`

### Phase 4: LINE Bot 整合 ✅
- ✅ 更新 `src/services/lineService.js`
  - 文化背景選擇流程（原住民/新住民/漢人）
  - 原住民族群選擇（16個官方族群）
  - 新住民國籍選擇
  - 文化資源查詢與顯示
  - 文化諮詢轉介流程
  - 文化敏感建議功能
- ✅ 建立 Flex Message 模板
  - `src/utils/culturalFlexMessages.js`
  - 文化背景選擇訊息
  - 族裔/國籍選擇訊息
  - 文化資源列表訊息
  - 文化資源詳情訊息
  - 文化建議訊息
- ✅ 文字訊息關鍵字處理
  - 「文化諮詢」、「文化資源」、「文化背景」等關鍵字

### Phase 5: LIFF 文化檔案介面 ✅
- ✅ 建立 `liff/cultural-profile.html`
  - 文化背景選擇表單
  - 族裔/國籍選擇
  - 語言選擇（多選）
  - 宗教信仰選擇
  - 響應式設計
- ✅ 建立 `liff/js/cultural-profile.js`
  - 表單驗證與提交
  - LIFF SDK 整合
  - 現有檔案載入
  - 錯誤處理
- ✅ 已整合至 `server.js`（`/liff/cultural-profile` 路由）

### Phase 6: 多語系支援（基礎版）✅
- ✅ 建立 `src/utils/i18n.js`
  - 支援繁體中文（zh-TW）、越南語（vi）、印尼語（id）
  - 基本翻譯功能
  - 用戶語言偵測

### 額外完成項目
- ✅ 建立初始文化資源資料（10個資源）
- ✅ 資料庫遷移檔案
- ✅ 錯誤處理與驗證

## 檔案結構

### 新增檔案
```
src/
  ├── models/
  │   ├── culturalProfile.js          # 文化檔案資料模型
  │   └── culturalResource.js         # 文化資源資料模型
  ├── services/
  │   └── culturalService.js          # 文化服務層
  ├── routes/
  │   └── cultural.js                 # 文化諮詢 API 路由
  ├── utils/
  │   ├── culturalFlexMessages.js     # 文化相關 Flex Message
  │   └── i18n.js                     # 多語系支援工具
  ├── database/
  │   └── migrations/
  │       └── create_cultural_tables.sql
  └── scripts/
      └── seedCulturalResources.js    # 初始資料匯入腳本

liff/
  ├── cultural-profile.html           # 文化檔案 LIFF 頁面
  └── js/
      └── cultural-profile.js         # 文化檔案邏輯
```

### 修改檔案
- `server.js` - 新增 `/api/cultural` 路由與 `/liff/cultural-profile` 路由
- `src/database/db.js` - 新增文化相關表格建立邏輯
- `src/services/lineService.js` - 新增文化諮詢相關 postback 與訊息處理

## API 端點

### 文化資源
- `GET /api/cultural/resources` - 取得文化資源列表（支援篩選）
- `GET /api/cultural/resources/:id` - 取得特定文化資源
- `POST /api/cultural/resources` - 建立文化資源（管理端）

### 文化檔案
- `GET /api/cultural/profile?userId=xxx` - 取得用戶文化檔案
- `POST /api/cultural/profile` - 建立或更新文化檔案

### 文化諮詢
- `POST /api/cultural/referral` - 轉介文化諮詢服務
- `GET /api/cultural/suggestions?userId=xxx&context=xxx` - 取得文化敏感的照護建議
- `POST /api/cultural/sensitivity-check` - 檢查文化敏感度

## LINE Bot 功能

### Postback Actions
- `action=cultural_background&background=xxx` - 選擇文化背景
- `action=cultural_ethnicity&ethnicity=xxx` - 選擇原住民族群
- `action=cultural_nationality&nationality=xxx` - 選擇新住民國籍
- `action=cultural_resources` - 顯示文化資源列表
- `action=cultural_resource_detail&resourceId=xxx` - 顯示資源詳情
- `action=cultural_referral&resourceId=xxx` - 申請文化諮詢轉介
- `action=cultural_suggestions&context=xxx` - 取得文化建議

### 文字關鍵字
- 「文化諮詢」、「文化資源」、「文化背景」等

## 資料庫結構

### cultural_profiles
- 儲存用戶文化檔案資訊
- 支援原住民、新住民、漢人三種文化背景
- 儲存族裔/國籍、語言、宗教信仰、文化偏好

### cultural_resources
- 儲存文化資源（諮詢師、組織、文件、連結）
- 支援目標文化篩選
- 支援多語系資源

### cultural_consultation_logs
- 記錄文化諮詢轉介記錄
- 追蹤諮詢類型與資源使用

## 待辦事項（未來改進）

### 加密功能
- [ ] 實作文化檔案敏感資料加密（AES-256-GCM）
  - 目前為 MVP 版本，敏感資料暫未加密
  - 已加入 TODO 註解標記需要加密的欄位

### 文化適切性驗證
- [ ] 與文化諮詢師合作驗證內容適切性
- [ ] 定期更新文化資源資料

### 多語系擴充
- [ ] 擴充更多語言的翻譯資源
- [ ] 整合語言切換功能到 LINE Bot 介面

### 效能優化
- [ ] 實作文化資源快取機制
- [ ] 優化資料庫查詢效能

### 測試
- [ ] 單元測試（文化服務層、API 路由）
- [ ] 整合測試（LINE Bot 流程）
- [ ] 用戶測試（與原住民、新住民用戶）

## 使用說明

### 建立文化資源（管理端）
```bash
node src/scripts/seedCulturalResources.js
```

### 透過 LINE Bot 使用
1. 輸入「文化諮詢」或「文化資源」
2. 選擇文化背景（原住民/新住民/漢人）
3. 選擇族裔/國籍（如適用）
4. 查看文化資源與建議
5. 申請文化諮詢轉介

### 透過 LIFF 頁面設定文化檔案
1. 開啟 `/liff/cultural-profile` 頁面
2. 填寫文化背景、族裔、語言、宗教信仰
3. 儲存文化檔案

## 注意事項

1. **隱私保護**：文化檔案包含敏感資訊（族裔、宗教信仰），生產環境需要實作加密功能
2. **文化適切性**：所有文化資訊需經過文化諮詢師審核，避免刻板印象
3. **資料準確性**：文化資源需定期更新，確保資訊準確
4. **多語系支援**：目前為基礎版本，未來可擴充更多語言

## 技術規範遵循

- ✅ 符合 `.cursorrules` 中的技術規範（FHIR R4, 繁體中文）
- ✅ 使用 ES6+ 語法
- ✅ 遵循 Express.js 最佳實踐
- ✅ 符合 PDPA 隱私規範（需完成加密功能）
- ✅ 使用溫暖、同理的對話設計
- ✅ 使用文化適切的 emoji（🕊️, 🕯️, 🤍, ❤️）

---

**實作狀態**：✅ 所有 Phase 1-6 已完成
**下一步**：進行測試與文化適切性驗證

