/**
 * Internationalization (i18n) Utility
 * Basic multi-language support for cultural consultation features
 * @module utils/i18n
 */

// Language resources (Traditional Chinese, Vietnamese, Indonesian)
const resources = {
  'zh-TW': {
    'cultural.background.select': '請選擇文化背景',
    'cultural.background.indigenous': '原住民',
    'cultural.background.newImmigrant': '新住民',
    'cultural.background.hanChinese': '漢人',
    'cultural.profile.saved': '文化檔案已儲存',
    'cultural.resources.title': '文化資源',
    'cultural.resources.notFound': '目前沒有相關的文化資源',
    'cultural.suggestions.title': '文化敏感的照護建議',
    'cultural.referral.created': '已為您建立轉介記錄',
    'cultural.referral.contact': '文化諮詢師將會主動與您聯繫',
  },
  'vi': {
    'cultural.background.select': 'Vui lòng chọn nền tảng văn hóa',
    'cultural.background.indigenous': 'Thổ dân',
    'cultural.background.newImmigrant': 'Người nhập cư mới',
    'cultural.background.hanChinese': 'Người Hán',
    'cultural.profile.saved': 'Hồ sơ văn hóa đã được lưu',
    'cultural.resources.title': 'Tài nguyên văn hóa',
    'cultural.resources.notFound': 'Hiện tại không có tài nguyên văn hóa liên quan',
    'cultural.suggestions.title': 'Đề xuất chăm sóc nhạy cảm về văn hóa',
    'cultural.referral.created': 'Đã tạo bản ghi giới thiệu cho bạn',
    'cultural.referral.contact': 'Nhà tư vấn văn hóa sẽ chủ động liên hệ với bạn',
  },
  'id': {
    'cultural.background.select': 'Silakan pilih latar belakang budaya',
    'cultural.background.indigenous': 'Pribumi',
    'cultural.background.newImmigrant': 'Imigran baru',
    'cultural.background.hanChinese': 'Orang Han',
    'cultural.profile.saved': 'Profil budaya telah disimpan',
    'cultural.resources.title': 'Sumber daya budaya',
    'cultural.resources.notFound': 'Saat ini tidak ada sumber daya budaya yang terkait',
    'cultural.suggestions.title': 'Saran perawatan yang sensitif secara budaya',
    'cultural.referral.created': 'Catatan rujukan telah dibuat untuk Anda',
    'cultural.referral.contact': 'Konsultan budaya akan secara proaktif menghubungi Anda',
  },
};

/**
 * Get translation for a key
 * @param {string} key - Translation key
 * @param {string} [lang='zh-TW'] - Language code
 * @param {Object} [params] - Parameters to replace in translation
 * @returns {string} Translated string
 */
export function t(key, lang = 'zh-TW', params = {}) {
  const langResources = resources[lang] || resources['zh-TW'];
  let translation = langResources[key] || key;
  
  // Replace parameters
  Object.keys(params).forEach(param => {
    translation = translation.replace(`{${param}}`, params[param]);
  });
  
  return translation;
}

/**
 * Get user's preferred language from profile
 * @param {Object} profile - Cultural profile
 * @returns {string} Language code
 */
export function getUserLanguage(profile) {
  if (!profile || !profile.languages || profile.languages.length === 0) {
    return 'zh-TW';
  }
  
  // Return first non-Chinese language if available, otherwise default to zh-TW
  const nonChineseLang = profile.languages.find(lang => lang !== 'zh-TW');
  return nonChineseLang || 'zh-TW';
}

/**
 * Check if language is supported
 * @param {string} lang - Language code
 * @returns {boolean} Whether language is supported
 */
export function isLanguageSupported(lang) {
  return Object.keys(resources).includes(lang);
}

/**
 * Get all supported languages
 * @returns {string[]} Array of supported language codes
 */
export function getSupportedLanguages() {
  return Object.keys(resources);
}

