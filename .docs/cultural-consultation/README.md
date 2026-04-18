# 文化諮詢資源文件

本目錄包含台灣安寧照護 LINE Bot 專案所需的原住民與新住民文化諮詢資源文件。

## 目錄

- [原住民文化諮詢](#原住民文化諮詢)
- [新住民文化諮詢](#新住民文化諮詢)
- [文化敏感度指南](#文化敏感度指南)
- [整合指南](#整合指南)

---

## 原住民文化諮詢

### 概述

台灣原住民在安寧照護過程中，可能有獨特的文化需求與儀式需求。本專案需整合原住民文化諮詢資源，提供文化敏感的照護建議。

### 原住民族群

台灣共有 16 個官方認定的原住民族：
- 阿美族 (Amis)
- 泰雅族 (Atayal)
- 排灣族 (Paiwan)
- 布農族 (Bunun)
- 卑南族 (Puyuma)
- 魯凱族 (Rukai)
- 鄒族 (Tsou)
- 賽夏族 (Saisiyat)
- 雅美族 (Yami/Dao)
- 邵族 (Thao)
- 噶瑪蘭族 (Kavalan)
- 太魯閣族 (Taroko)
- 撒奇萊雅族 (Sakizaya)
- 賽德克族 (Seediq)
- 拉阿魯哇族 (Hla'alua)
- 卡那卡那富族 (Kanakanavu)

### 文化考量重點

1. **傳統儀式**: 各原住民族可能有不同的臨終儀式與喪葬習俗
2. **語言**: 各原住民族有自己的語言，可能需要多語系支援
3. **家族結構**: 原住民社會可能有不同的家族決策模式
4. **信仰**: 傳統信仰與現代宗教的融合

### 資源連結

- [原住民族委員會](https://www.cip.gov.tw/)
- [原住民族文化事業基金會](https://www.titv.org.tw/)
- [原住民健康照護資源](https://www.mohw.gov.tw/cp-16-48027-1.html)

---

## 新住民文化諮詢

### 概述

台灣新住民（主要來自東南亞國家）在安寧照護過程中，可能有語言、文化、信仰等特殊需求。本專案需整合新住民文化諮詢資源，提供文化敏感的照護建議。

### 主要新住民族群

- **越南**: 約 10 萬人
- **印尼**: 約 7 萬人
- **泰國**: 約 2 萬人
- **菲律賓**: 約 1.5 萬人
- **其他**: 柬埔寨、緬甸等

### 文化考量重點

1. **語言**: 新住民可能不熟悉繁體中文，需要多語系支援
2. **信仰**: 伊斯蘭教、佛教、天主教等不同信仰的臨終儀式
3. **家族決策**: 不同文化背景下的家族決策模式
4. **法律權益**: 新住民在台灣的法律權益與醫療決策權

### 資源連結

- [內政部移民署](https://www.immigration.gov.tw/)
- [新住民發展基金](https://www.immigration.gov.tw/5385/7445/7450/7463/)
- [新住民健康照護資源](https://www.mohw.gov.tw/cp-16-48027-1.html)

---

## 文化敏感度指南

### 基本原則

1. **尊重文化差異**: 不強加單一文化價值觀
2. **提供選擇**: 讓用戶選擇符合其文化背景的服務
3. **語言支援**: 提供多語系介面與諮詢服務
4. **文化諮詢**: 整合專業文化諮詢師資源

### 實作建議

1. **多語系介面**: 支援原住民語言與新住民母語
2. **文化選單**: 提供文化背景選擇功能
3. **文化諮詢轉介**: 提供專業文化諮詢師轉介服務
4. **文化資源庫**: 建立文化相關資源資料庫

---

## 整合指南

### 資料庫設計（未來擴充）

```javascript
// src/models/culturalProfile.js
export interface CulturalProfile {
  userId: string; // LINE User ID
  culturalBackground: 'indigenous' | 'new-immigrant' | 'han-chinese';
  ethnicity?: string; // 原住民族群或新住民國籍
  language: string[]; // 使用的語言列表
  religiousBelief?: string; // 宗教信仰
  culturalPreferences: {
    rituals?: string[]; // 傳統儀式偏好
    decisionMaking?: string; // 決策模式
    familyStructure?: string; // 家族結構
  };
  createdAt: Date;
  updatedAt: Date;
}
```

### API 設計（未來擴充）

- `GET /api/cultural/resources` - 取得文化資源列表
- `POST /api/cultural/profile` - 建立或更新文化檔案
- `GET /api/cultural/consultants` - 取得文化諮詢師列表
- `POST /api/cultural/referral` - 轉介文化諮詢服務

### 整合流程

1. **用戶註冊時**: 收集文化背景資訊（可選）
2. **服務使用時**: 根據文化背景提供客製化建議
3. **需要時**: 轉介專業文化諮詢師

---

## 相關文件

- [專案 README](../README.md)
- [FHIR R4 文件](../fhir-r4/README.md)
- [LINE API 文件](../line-api/README.md)

---

## 注意事項

1. **隱私保護**: 文化背景資訊屬於敏感資訊，需符合 PDPA 規範
2. **文化尊重**: 所有文化相關功能需經過文化諮詢師審核
3. **持續更新**: 文化資源需定期更新，確保準確性

---

**最後更新**: 2024-12-19  
**維護者**: 安寧照護 LINE Bot 開發團隊

