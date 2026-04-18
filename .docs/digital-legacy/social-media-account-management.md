# 社群帳號遺產處理指引

## 概述

本文檔提供社群帳號遺產（Digital Legacy）處理指引，協助用戶在生前規劃社群帳號的處理方式。本指引涵蓋主要社群平台的政策與處理流程。

## 重要聲明

⚠️ **本系統僅提供指引與範本，不直接操作第三方平台 API。**  
用戶需自行或委託他人處理社群帳號，本系統協助記錄意願與提供處理步驟。

## 主要平台處理方式

### 1. Facebook (Meta)

#### 紀念帳號 (Memorialized Account)

**適用情況：** 希望保留帳號作為紀念

**處理步驟：**
1. 用戶生前設定「紀念聯絡人」（Legacy Contact）
   - 路徑：設定 → 一般 → 管理帳號 → 紀念設定
   - 可指定一位 Facebook 好友作為紀念聯絡人
2. 紀念聯絡人權限：
   - 可撰寫置頂貼文（如告別式資訊）
   - 可回應新的好友邀請
   - 可更新大頭照與封面照片
   - **無法**登入帳號、刪除貼文、讀取私訊
3. 申請紀念帳號（需提供死亡證明）：
   - 網址：https://www.facebook.com/help/contact/228813257197480
   - 需提供：死亡證明、申請人與逝者關係證明

#### 刪除帳號

**適用情況：** 希望完全刪除帳號

**處理步驟：**
1. 用戶生前可自行刪除（設定 → 一般 → 管理帳號 → 刪除帳號）
2. 過世後由親屬申請刪除：
   - 網址：https://www.facebook.com/help/contact/228813257197480
   - 需提供：死亡證明、申請人與逝者關係證明、逝者出生證明

**參考資源：**
- [Facebook 紀念帳號說明](https://www.facebook.com/help/150486848354038)

---

### 2. LINE

#### 帳號刪除

**處理方式：**
1. 用戶生前可自行刪除（設定 → 帳號 → 刪除帳號）
2. 過世後由親屬申請刪除：
   - 需提供：死亡證明、申請人身份證明、與逝者關係證明
   - 聯絡方式：透過 LINE 客服中心申請

**注意事項：**
- LINE 目前不提供「紀念帳號」功能
- 刪除後無法恢復，所有聊天記錄、貼圖、好友關係將永久刪除

**參考資源：**
- [LINE 隱私權政策](https://terms.line.me/line_rules/)

---

### 3. Instagram

#### 紀念帳號

**處理步驟：**
1. 申請紀念帳號（需提供死亡證明）：
   - 網址：https://help.instagram.com/264154560391256
   - 需提供：死亡證明、申請人與逝者關係證明
2. 紀念帳號特徵：
   - 帳號不會出現在「建議」或「探索」中
   - 不會有人可以登入
   - 現有貼文與故事會保留

#### 刪除帳號

**處理步驟：**
1. 用戶生前可自行刪除（設定 → 帳號 → 暫時停用或刪除帳號）
2. 過世後由親屬申請刪除：
   - 需提供：死亡證明、申請人身份證明、與逝者關係證明
   - 聯絡方式：透過 Instagram 客服中心申請

**參考資源：**
- [Instagram 紀念帳號說明](https://help.instagram.com/264154560391256)

---

### 4. Twitter (X)

#### 帳號停用

**處理方式：**
1. 用戶生前可自行停用（設定 → 帳號 → 停用帳號）
2. 過世後由親屬申請停用：
   - 需提供：死亡證明、申請人身份證明、與逝者關係證明、逝者 Twitter 帳號資訊
   - 聯絡方式：透過 Twitter 支援中心申請

**注意事項：**
- Twitter 目前不提供「紀念帳號」功能
- 停用後帳號將永久刪除

**參考資源：**
- [Twitter 帳號停用說明](https://help.twitter.com/en/managing-your-account/how-to-deactivate-twitter-account)

---

### 5. Google 帳號

#### 閒置帳號管理員 (Inactive Account Manager)

**處理步驟：**
1. 用戶生前設定「閒置帳號管理員」：
   - 網址：https://myaccount.google.com/inactive
   - 可設定：帳號閒置 3-18 個月後自動執行指定動作
2. 可選擇動作：
   - 分享資料給指定聯絡人（最多 10 人）
   - 刪除帳號
3. 指定聯絡人可存取：
   - Gmail、Google 相簿、Google Drive 等資料

#### 過世後申請

**處理方式：**
1. 親屬可申請存取或刪除帳號：
   - 需提供：死亡證明、申請人身份證明、與逝者關係證明
   - 聯絡方式：透過 Google 帳號支援中心申請

**參考資源：**
- [Google 閒置帳號管理員](https://support.google.com/accounts/answer/3036546)

---

## 數位遺產委託書範本

本系統提供「數位遺產委託書」範本，用戶可下載並填寫，委託他人處理社群帳號。

**範本內容應包含：**
1. 委託人資訊（姓名、身份證字號、聯絡方式）
2. 受託人資訊（姓名、身份證字號、聯絡方式、與委託人關係）
3. 委託事項（各平台帳號處理方式）
4. 委託期限
5. 簽名與見證人

**法律注意事項：**
- 委託書需符合台灣民法相關規定
- 建議諮詢法律專業人士
- 部分平台可能不承認委託書，需依平台政策處理

---

## 系統實作指引

### 1. 帳號資訊記錄

**資料結構：**
```javascript
{
  platform: 'facebook' | 'line' | 'instagram' | 'twitter' | 'google' | 'other',
  accountIdentifier: string, // 加密儲存
  actionPreference: 'memorialize' | 'delete' | 'transfer',
  delegateName: string,
  delegateContact: string, // 加密儲存
  notes: string
}
```

### 2. 處理指引顯示

系統應根據用戶選擇的平台與處理方式，顯示對應的處理步驟。

```javascript
function getPlatformGuidance(platform, action) {
  const guidance = {
    facebook: {
      memorialize: [
        '1. 在 Facebook 設定中指定「紀念聯絡人」',
        '2. 過世後，紀念聯絡人可申請將帳號設為紀念帳號',
        '3. 需提供死亡證明與關係證明'
      ],
      delete: [
        '1. 用戶生前可自行刪除帳號',
        '2. 過世後由親屬申請刪除，需提供死亡證明'
      ]
    },
    // ... 其他平台
  };
  
  return guidance[platform]?.[action] || [];
}
```

### 3. 委託書範本下載

提供 Markdown 或 PDF 格式的委託書範本。

```javascript
async function generateDelegationTemplate(userData, legacyAccounts) {
  const template = `
# 數位遺產委託書

委託人：${userData.name}
身份證字號：${userData.idNumber}
...

受託人：${legacyAccounts[0].delegateName}
...

委託事項：
${legacyAccounts.map(account => `
- ${account.platform}: ${account.actionPreference}
`).join('\n')}

...
  `;
  
  return template;
}
```

---

## 最佳實踐

### 1. 生前規劃

- 鼓勵用戶在生前完成規劃
- 提供清楚的平台政策說明
- 提醒用戶定期更新委託資訊

### 2. 隱私保護

- 帳號資訊需加密儲存
- 僅授權用戶可查看自己的記錄
- 符合 PDPA 規範

### 3. 定期提醒

- 提醒用戶檢視與更新數位遺產規劃
- 提醒用戶確認委託人資訊

---

## 參考資源

- [Facebook 紀念帳號](https://www.facebook.com/help/150486848354038)
- [Instagram 紀念帳號](https://help.instagram.com/264154560391256)
- [Google 閒置帳號管理員](https://support.google.com/accounts/answer/3036546)
- [台灣個人資料保護法 (PDPA)](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=I0050021)

---

**最後更新：** 2024-12-19  
**維護者：** 安寧照護 LINE Bot 開發團隊

