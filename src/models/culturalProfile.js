/**
 * Cultural Profile Data Models
 * @module models/culturalProfile
 */

/**
 * @typedef {Object} CulturalPreferences
 * @property {string[]} [rituals] - Traditional ritual preferences
 * @property {string} [decisionMaking] - Decision-making style (e.g., 'individual', 'family', 'community')
 * @property {string} [familyStructure] - Family structure (e.g., 'nuclear', 'extended', 'clan')
 */

/**
 * @typedef {Object} CulturalProfile
 * @property {string} id - Profile ID
 * @property {string} userId - LINE User ID
 * @property {'indigenous'|'new-immigrant'|'han-chinese'} culturalBackground - Cultural background
 * @property {string} [ethnicity] - Ethnicity (e.g., "ami", "paiwan", "vietnam", "indonesia")
 * @property {string[]} languages - Languages used by the user
 * @property {string} [religiousBelief] - Religious belief
 * @property {CulturalPreferences} culturalPreferences - Cultural preferences
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 */

/**
 * Create a unique cultural profile ID
 * @param {string} userId - LINE User ID
 * @returns {string} Unique profile ID
 */
export function createCulturalProfileId(userId) {
  const timestamp = Date.now();
  return `cultural_profile_${userId}_${timestamp}`;
}

/**
 * Validate cultural background
 * @param {string} background - Background to validate
 * @returns {boolean} Whether background is valid
 */
export function isValidCulturalBackground(background) {
  return ['indigenous', 'new-immigrant', 'han-chinese'].includes(background);
}

/**
 * Format cultural background display name
 * @param {string} background - Cultural background
 * @returns {string} Display name
 */
export function formatCulturalBackgroundName(background) {
  const backgroundNames = {
    'indigenous': '原住民',
    'new-immigrant': '新住民',
    'han-chinese': '漢人',
  };
  
  return backgroundNames[background] || background;
}

/**
 * Get list of indigenous ethnicities (16 official groups in Taiwan)
 * @returns {Array<{id: string, name: string}>} List of indigenous ethnicities
 */
export function getIndigenousEthnicities() {
  return [
    { id: 'ami', name: '阿美族' },
    { id: 'paiwan', name: '排灣族' },
    { id: 'bunun', name: '布農族' },
    { id: 'tayal', name: '泰雅族' },
    { id: 'rukai', name: '魯凱族' },
    { id: 'saisiyat', name: '賽夏族' },
    { id: 'tsou', name: '鄒族' },
    { id: 'yami', name: '雅美族（達悟族）' },
    { id: 'thao', name: '邵族' },
    { id: 'kavalan', name: '噶瑪蘭族' },
    { id: 'taroko', name: '太魯閣族' },
    { id: 'sakizaya', name: '撒奇萊雅族' },
    { id: 'seediq', name: '賽德克族' },
    { id: 'hla_alua', name: '拉阿魯哇族' },
    { id: 'kanakanavu', name: '卡那卡那富族' },
    { id: 'puyuma', name: '卑南族' },
  ];
}

/**
 * Get list of new immigrant nationalities
 * @returns {Array<{id: string, name: string}>} List of new immigrant nationalities
 */
export function getNewImmigrantNationalities() {
  return [
    { id: 'vietnam', name: '越南' },
    { id: 'indonesia', name: '印尼' },
    { id: 'thailand', name: '泰國' },
    { id: 'philippines', name: '菲律賓' },
    { id: 'myanmar', name: '緬甸' },
    { id: 'cambodia', name: '柬埔寨' },
    { id: 'malaysia', name: '馬來西亞' },
    { id: 'other', name: '其他' },
  ];
}

