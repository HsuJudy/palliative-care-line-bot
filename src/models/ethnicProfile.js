/**
 * Ethnic Profile Data Models
 * @module models/ethnicProfile
 */

/**
 * @typedef {Object} FuneralCustom
 * @property {string} custom - Custom name (e.g., "報信傳統")
 * @property {string} description - Detailed description
 * @property {'high'|'medium'|'low'} importance - Importance level
 * @property {string[]} examples - Example practices
 * @property {string} [timing] - Timing requirement (e.g., "24小時內")
 * @property {Record<string, any>} [religiousVariations] - Religious variations
 */

/**
 * @typedef {Object} EthnicGroup
 * @property {string} id - Unique identifier (e.g., "indigenous_ami")
 * @property {string} name - Display name (e.g., "阿美族")
 * @property {'indigenous'|'new_immigrant'|'hakka'|'minnan'} category - Category
 * @property {FuneralCustom[]} funeralCustoms - Funeral customs for this group
 * @property {Record<string, any>} [religiousVariations] - Religious variations
 */

/**
 * @typedef {Object} ReligiousGuideline
 * @property {string} religion - Religion identifier (e.g., "buddhism")
 * @property {string} name - Display name (e.g., "佛教")
 * @property {string} bodyStorageTime - Body storage time recommendation
 * @property {string[]} customs - List of customs
 * @property {string[]} specificRequirements - Specific requirements
 * @property {string} timing - Timing requirement
 */

/**
 * @typedef {Object} EthnicProfile
 * @property {string} id - Profile ID
 * @property {string} userId - LINE User ID
 * @property {'indigenous'|'new_immigrant'|'hakka'|'minnan'} ethnicGroup - Ethnic group
 * @property {string} [ethnicSubgroup] - Subgroup (e.g., "ami", "paiwan", "vietnam")
 * @property {'buddhism'|'christianity'|'islam'|'none'} [religion] - Religion
 * @property {Record<string, any>} [preferences] - User preferences
 * @property {boolean} optedOut - Whether user opted out of prompts
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 */

/**
 * @typedef {Object} ProactivePrompt
 * @property {string} userId - LINE User ID
 * @property {'ethnic_custom'|'religious_guideline'} promptType - Prompt type
 * @property {string} content - Prompt content
 * @property {string} [actionUrl] - Optional action URL
 * @property {boolean} dismissed - Whether prompt was dismissed
 * @property {Date} createdAt - Creation timestamp
 */

/**
 * Create a unique profile ID
 * @param {string} userId - LINE User ID
 * @returns {string} Unique profile ID
 */
export function createProfileId(userId) {
  const timestamp = Date.now();
  return `profile_${userId}_${timestamp}`;
}

/**
 * Create a unique prompt ID
 * @param {string} userId - LINE User ID
 * @param {string} promptType - Prompt type
 * @returns {string} Unique prompt ID
 */
export function createPromptId(userId, promptType) {
  const timestamp = Date.now();
  return `prompt_${userId}_${promptType}_${timestamp}`;
}

/**
 * Validate ethnic group category
 * @param {string} category - Category to validate
 * @returns {boolean} Whether category is valid
 */
export function isValidEthnicCategory(category) {
  return ['indigenous', 'new_immigrant', 'hakka', 'minnan'].includes(category);
}

/**
 * Validate religion
 * @param {string} religion - Religion to validate
 * @returns {boolean} Whether religion is valid
 */
export function isValidReligion(religion) {
  return ['buddhism', 'christianity', 'islam', 'none'].includes(religion);
}

/**
 * Format ethnic group display name
 * @param {string} category - Category
 * @param {string} [subgroup] - Subgroup
 * @returns {string} Display name
 */
export function formatEthnicGroupName(category, subgroup) {
  const categoryNames = {
    indigenous: '原住民',
    new_immigrant: '新住民',
    hakka: '客家',
    minnan: '閩南',
  };
  
  if (subgroup) {
    // Subgroup names would come from the knowledge base
    return `${categoryNames[category]} - ${subgroup}`;
  }
  
  return categoryNames[category] || category;
}

/**
 * Format religion display name
 * @param {string} religion - Religion identifier
 * @returns {string} Display name
 */
export function formatReligionName(religion) {
  const religionNames = {
    buddhism: '佛教',
    christianity: '基督教',
    islam: '伊斯蘭教',
    none: '無特定宗教信仰',
  };
  
  return religionNames[religion] || religion;
}

