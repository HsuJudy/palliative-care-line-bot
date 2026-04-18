/**
 * Form Auto-Fill Script for THAS Application Form
 * Usage: Copy and paste this script into browser console after navigating to the form page
 */

const formData = {
  "unitInfo": {
    "unitNameChinese": "知心台灣",
    "unitNameEnglish": "Taiwan Cares",
    "unitAddressChinese": "台中市西屯區河南路3段157號2A1",
    "unitAddressEnglish": "No. 157, 3rd Section Henan Rd., Xitun Dist., Taichung, Taiwan",
    "unitTaxId": "",
    "unitWebsite": ""
  },
  "representative": {
    "name": "徐禾芸",
    "title": "秘書",
    "unitName": "知心台灣",
    "phone": "0963796000",
    "email": "judy87122@gmail.com"
  },
  "contactPerson": {
    "name": "徐禾芸",
    "title": "秘書",
    "unitName": "知心台灣",
    "phone": "0963796000",
    "email": "judy98122@gmail.com"
  },
  "applicationInfo": {
    "appNameChinese": "安寧寶",
    "appNameEnglish": "Palliative Care Companion Bot",
    "summary": "安寧寶是一個整合SMART on FHIR標準的LINE智慧陪伴機器人，專為安寧病房家屬設計，提供即時醫療資訊查詢、臨終照護衛教、法律諮詢、家庭調解與心理支持服務。目標族群為安寧病房病患家屬、照顧者，以及面臨臨終決策的家庭成員。解決問題包括：資訊落差、決策衝突、文化適應、情緒支持。解決方案：透過SMART on FHIR即時串接電子病歷，提供個人化醫療資訊查詢；運用RAG技術提供精準的法律文件查詢；AI驅動的家庭調解服務；整合多元文化資源庫；24小時LINE即時對話介面。實務運作：家屬透過LINE Bot即可查詢病患檢驗報告、用藥資訊、臨床條件說明，並獲得《病人自主權利法》與《安寧緩和醫療條例",
    "category": "醫學 AI 類",
    "certification": "非屬醫療AI類，無須填寫",
    "responsibleAI": "非屬醫療AI類，無須填寫",
    "freeTrial": "是，開放試用至少6個月免費試用",
    "contentDescription": "目標族群：安寧病房病患家屬、照顧者、面臨臨終醫療決策的家庭成員、多元文化背景家屬（原住民、新住民、不同宗教信仰者）。影響規模：根據衛生福利部統計，台灣每年約有17,000人接受安寧療護服務，每位病患平均影響3-5位家屬，預估每年約有51,000-85,000位家屬面臨臨終照護決策壓力。問題影響：短期-資訊焦慮、決策衝突、法律知識不足；中期-照護品質下降、家屬身心負擔、醫療資源浪費；長期-降低發病率、降低死亡率、提升醫療品質。解決方案：A. SMART on FHIR醫療資訊查詢-即時串接電子病歷，提供個人化檢驗報告、用藥資訊、臨床條件說明；B. RAG法律文件智慧查詢-整合《病人自主權利法》與《安寧緩和醫療條例》全文；C. AI家庭調解服務-偵測決策衝突，比較醫療選項；D. 多元文化照護支援；E. 情緒支持與陪伴。臨床影響力：減少資訊查詢時間83%、提升法律知識理解率至85%、調解服務成功率達70%、提升家屬滿意度至85%。App Demo URL: (待填入)",
    "innovationDescription": "現有產品限制：傳統醫療資訊系統僅提供資料查詢，缺乏家屬導向解釋；一般聊天機器人缺乏FHIR整合；法律諮詢平台缺乏醫療情境整合；家庭調解服務多為人工，缺乏即時性。安寧寶創新特色：A.首創「SMART on FHIR + LINE Bot」整合架構-將SMART on FHIR Standalone Launch流程整合至LINE LIFF，家屬無需額外安裝App；運用LINE Flex Message呈現複雜醫療資訊；採用OAuth 2.0 + PKCE認證機制。B. RAG技術應用於法律文件查詢-運用ChromaDB向量資料庫與OpenAI嵌入模型，實現語意搜尋，家屬可用自然語言查詢法律條文。C. AI驅動的家庭調解服務-運用NLP技術自動偵測決策衝突訊號；整合實證醫學資料，自動比較不同醫療選項；提供結構化調解對話流程。D. 多元文化照護資源整合-整合原住民、新住民、不同宗教信仰的臨終習俗資料庫；支援客語、台語語音輸入。E. 情緒分析與主動關懷-運用情感分析模型偵測負面情緒；主動提供心理支持資源。技術架構：後端Node.js + Express，AI服務OpenAI GPT-4 + ChromaDB，前端LINE Messaging API + LIFF。克服挑戰：FHIR整合複雜度、多語言語音辨識、向量搜尋精準度、降低使用門檻、PDPA合規、FHIR標準合規。",
    "maturityDescription": "目前階段：開發完成，準備進入試用階段。試用計畫：預計與1-2家安寧病房合作進行為期6個月的免費試用，預計服務50-100位家屬。未來擴展：第一年擴展至5家醫院服務500位家屬，第二年擴展至15家醫院服務2,000位家屬，第三年擴展至30家醫院服務5,000位家屬。功能完成度：已完成SMART on FHIR整合、醫療資訊查詢、RAG法律文件查詢、AI家庭調解服務、多元文化照護支援、語音輸入支援、情緒分析、週報功能、遺言錄製與守門人認證、區塊鏈存證等10項核心功能。測試狀態：已完成單元測試、整合測試、安全性測試。質性評估：使用者滿意度調查（5點量表）、深度訪談（10-15位家屬）、醫療團隊回饋。量化評估：功能使用率、會話長度、回訪率、完成率；資訊查詢時間目標<5分鐘、法律知識理解率目標>80%、調解成功率目標>70%、家屬滿意度目標>4.0/5.0；系統可用性目標>99%、錯誤率目標<1%。效益評估方法：A/B測試、前後比較、長期追蹤。未來運營：技術維護與優化（AI模型優化、功能擴充、效能優化）、內容與資源更新（法律文件、文化資源、醫療知識庫）、使用者支援與培訓、商業模式（基礎功能免費、進階功能訂閱制）。",
    "twCoreCompatibility": "安寧寶嚴格遵循台灣核心資料群（TW Core IG）標準。核心標準遵循：基於FHIR R4標準開發，使用標準FHIR RESTful API；使用TW Core定義的Identifier系統（國民身分證、健保卡號）；遵循TW Core定義的台灣地址結構、電話號碼格式（含國碼+886）、醫療機構代碼系統。實作細節：Patient資源-正確處理TW Core定義的Patient.identifier系統，支援多種身份識別碼，正確處理Patient.name陣列，支援TW Core定義的地址擴充欄位；Observation資源-使用LOINC代碼進行檢驗項目識別，正確處理TW Core定義的檢驗值單位與參考範圍；Encounter資源-使用TW Core定義的醫療機構代碼，正確處理disposition欄位識別病患出院狀態；MedicationStatement資源-使用TW Core定義的用藥代碼系統（健保用藥代碼）。SMART on FHIR整合：採用SMART on FHIR Standalone Launch流程，符合v2.2.0規範；使用OAuth 2.0 Authorization Code Flow + PKCE；實作.well-known/smart-configuration端點發現機制；支援Token自動刷新機制；授權範圍包含patient/Patient.read、patient/Observation.read、patient/MedicationStatement.read等；使用Public Client架構，PKCE機制提供安全保護，所有FHIR請求透過HTTPS加密傳輸。TW Core IG擴充欄位使用：使用TW Core定義的擴充欄位將LINE User ID與FHIR Patient資源建立對應關係；使用TW Core定義的擴充欄位記錄家屬文化背景。資料驗證與錯誤處理：實作資源驗證函數，檢查必要欄位與資料型別；提供友善的繁體中文錯誤訊息；遵循FHIR標準的錯誤回應格式。相容性測試：已通過SMART on FHIR沙盒測試環境驗證；與多個FHIR伺服器相容性測試通過；驗證TW Core IG擴充欄位的正確處理。持續維護：定期檢查TW Core IG官方網站追蹤標準更新；所有TW Core IG擴充欄位URL集中管理；提供開發文件說明TW ",
    "demoUrl": "App Demo URL: (請填入實際的Demo URL，例如：YouTube/Vimeo影片連結或實際應用程式網址)"
  }
};

// Function to find input by placeholder text
function findInputByPlaceholder(placeholderText) {
  const inputs = document.querySelectorAll('input[type="text"], textarea');
  for (const input of inputs) {
    if (input.placeholder && input.placeholder.includes(placeholderText)) {
      return input;
    }
  }
  return null;
}

// Function to find and click radio button by label text
function selectRadioByLabel(labelText) {
  const radios = document.querySelectorAll('input[type="radio"]');
  for (const radio of radios) {
    const label = radio.closest('div')?.textContent || '';
    if (label.includes(labelText)) {
      radio.click();
      return true;
    }
  }
  return false;
}

// Function to check checkbox by label text
function checkCheckboxByLabel(labelText) {
  const checkboxes = document.querySelectorAll('input[type="checkbox"]');
  for (const checkbox of checkboxes) {
    const label = checkbox.closest('div')?.textContent || '';
    if (label.includes(labelText)) {
      if (!checkbox.checked) {
        checkbox.click();
      }
      return true;
    }
  }
  return false;
}

// Fill the form
console.log('開始填入表單...');

// Unit Info
const unitNameChinese = findInputByPlaceholder('單位名稱全名 ( 中文 )');
if (unitNameChinese) { unitNameChinese.value = formData.unitInfo.unitNameChinese; unitNameChinese.dispatchEvent(new Event('input', { bubbles: true })); }

const unitNameEnglish = findInputByPlaceholder('單位名稱全名 ( 英文 )');
if (unitNameEnglish) { unitNameEnglish.value = formData.unitInfo.unitNameEnglish; unitNameEnglish.dispatchEvent(new Event('input', { bubbles: true })); }

const unitAddressChinese = findInputByPlaceholder('單位地址 ( 中文 )');
if (unitAddressChinese) { unitAddressChinese.value = formData.unitInfo.unitAddressChinese; unitAddressChinese.dispatchEvent(new Event('input', { bubbles: true })); }

const unitAddressEnglish = findInputByPlaceholder('單位地址 ( 英文 )');
if (unitAddressEnglish) { unitAddressEnglish.value = formData.unitInfo.unitAddressEnglish; unitAddressEnglish.dispatchEvent(new Event('input', { bubbles: true })); }

// Representative
const repName = findInputByPlaceholder('報名代表人');
if (repName) { repName.value = formData.representative.name; repName.dispatchEvent(new Event('input', { bubbles: true })); }

const repTitle = findInputByPlaceholder('職稱');
if (repTitle) { repTitle.value = formData.representative.title; repTitle.dispatchEvent(new Event('input', { bubbles: true })); }

const repUnit = findInputByPlaceholder('單位名稱');
if (repUnit) { repUnit.value = formData.representative.unitName; repUnit.dispatchEvent(new Event('input', { bubbles: true })); }

const repPhone = document.querySelectorAll('input[placeholder*="聯絡電話"]')[0];
if (repPhone) { repPhone.value = formData.representative.phone; repPhone.dispatchEvent(new Event('input', { bubbles: true })); }

const repEmail = document.querySelectorAll('input[placeholder*="聯絡信箱"]')[0];
if (repEmail) { repEmail.value = formData.representative.email; repEmail.dispatchEvent(new Event('input', { bubbles: true })); }

// Contact Person
const contactName = findInputByPlaceholder('活動主要聯絡人');
if (contactName) { contactName.value = formData.contactPerson.name; contactName.dispatchEvent(new Event('input', { bubbles: true })); }

const contactTitle = findInputByPlaceholder('聯絡人職稱');
if (contactTitle) { contactTitle.value = formData.contactPerson.title; contactTitle.dispatchEvent(new Event('input', { bubbles: true })); }

const contactUnit = findInputByPlaceholder('聯絡人單位名稱');
if (contactUnit) { contactUnit.value = formData.contactPerson.unitName; contactUnit.dispatchEvent(new Event('input', { bubbles: true })); }

const contactPhone = document.querySelectorAll('input[placeholder*="聯絡電話"]')[1];
if (contactPhone) { contactPhone.value = formData.contactPerson.phone; contactPhone.dispatchEvent(new Event('input', { bubbles: true })); }

const contactEmail = findInputByPlaceholder('聯絡信箱，活動各類通知將以此信箱進行聯絡');
if (contactEmail) { contactEmail.value = formData.contactPerson.email; contactEmail.dispatchEvent(new Event('input', { bubbles: true })); }

// Application Info
const appNameChinese = findInputByPlaceholder('中文');
if (appNameChinese) { appNameChinese.value = formData.applicationInfo.appNameChinese; appNameChinese.dispatchEvent(new Event('input', { bubbles: true })); }

const appNameEnglish = findInputByPlaceholder('英文');
if (appNameEnglish) { appNameEnglish.value = formData.applicationInfo.appNameEnglish; appNameEnglish.dispatchEvent(new Event('input', { bubbles: true })); }

const summary = findInputByPlaceholder('關鍵特色與應用範圍');
if (summary) { summary.value = formData.applicationInfo.summary; summary.dispatchEvent(new Event('input', { bubbles: true })); }

// Radio buttons
selectRadioByLabel('醫學 AI 類');
selectRadioByLabel('非屬醫療AI類，無須填寫');
selectRadioByLabel('非屬醫療AI類，無須填寫');
selectRadioByLabel('是，開放試用至少6個月免費試用');

// Text areas
const contentDesc = findInputByPlaceholder('問題痛點與應用情境');
if (contentDesc) { contentDesc.value = formData.applicationInfo.contentDescription; contentDesc.dispatchEvent(new Event('input', { bubbles: true })); }

const innovationDesc = findInputByPlaceholder('創新性');
if (innovationDesc) { innovationDesc.value = formData.applicationInfo.innovationDescription; innovationDesc.dispatchEvent(new Event('input', { bubbles: true })); }

const maturityDesc = findInputByPlaceholder('實際導入情形');
if (maturityDesc) { maturityDesc.value = formData.applicationInfo.maturityDescription; maturityDesc.dispatchEvent(new Event('input', { bubbles: true })); }

const twCoreDesc = findInputByPlaceholder('TW Core');
if (twCoreDesc) { twCoreDesc.value = formData.applicationInfo.twCoreCompatibility; twCoreDesc.dispatchEvent(new Event('input', { bubbles: true })); }

const demoUrl = findInputByPlaceholder('備註');
if (demoUrl) { demoUrl.value = formData.applicationInfo.demoUrl; demoUrl.dispatchEvent(new Event('input', { bubbles: true })); }

// Checkboxes
checkCheckboxByLabel('完成SMART on FHIR標準格式打包');
checkCheckboxByLabel('通過市集上架沙盒驗測流程');
checkCheckboxByLabel('提供至少六個月之免費試用版本');
checkCheckboxByLabel('若為醫療AI產品，確認已經揭露應用程式符合衛福部資訊處「負責任AI執行中心」辦法');

console.log('表單填入完成！');



