/**
 * Cultural Resource Data Models
 * @module models/culturalResource
 */

/**
 * @typedef {Object} ContactInfo
 * @property {string} [name] - Contact name (optional, requires user consent)
 * @property {string} [phone] - Contact phone
 * @property {string} [email] - Contact email
 * @property {string} [address] - Contact address
 */

/**
 * @typedef {Object} CulturalResource
 * @property {string} id - Resource ID
 * @property {'consultant'|'organization'|'document'|'link'} resourceType - Resource type
 * @property {string} [targetCulture] - Target culture (ethnicity or nationality)
 * @property {string} title - Resource title
 * @property {string} description - Resource description
 * @property {ContactInfo} [contactInfo] - Contact information (de-identified unless user consents)
 * @property {string} [resourceUrl] - Resource URL
 * @property {string} [language] - Supported language
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 */

/**
 * Create a unique cultural resource ID
 * @param {string} resourceType - Resource type
 * @param {string} [targetCulture] - Target culture
 * @returns {string} Unique resource ID
 */
export function createCulturalResourceId(resourceType, targetCulture = 'general') {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 9);
  return `cultural_resource_${resourceType}_${targetCulture}_${timestamp}_${random}`;
}

/**
 * Create a unique consultation log ID
 * @param {string} userId - LINE User ID
 * @param {string} consultationType - Consultation type
 * @returns {string} Unique log ID
 */
export function createConsultationLogId(userId, consultationType) {
  const timestamp = Date.now();
  return `consultation_log_${userId}_${consultationType}_${timestamp}`;
}

/**
 * Validate resource type
 * @param {string} resourceType - Resource type to validate
 * @returns {boolean} Whether resource type is valid
 */
export function isValidResourceType(resourceType) {
  return ['consultant', 'organization', 'document', 'link'].includes(resourceType);
}

/**
 * Validate consultation type
 * @param {string} consultationType - Consultation type to validate
 * @returns {boolean} Whether consultation type is valid
 */
export function isValidConsultationType(consultationType) {
  return ['info', 'referral', 'custom'].includes(consultationType);
}

/**
 * Format resource type display name
 * @param {string} resourceType - Resource type
 * @returns {string} Display name
 */
export function formatResourceTypeName(resourceType) {
  const typeNames = {
    'consultant': '文化諮詢師',
    'organization': '組織機構',
    'document': '文件資源',
    'link': '相關連結',
  };
  
  return typeNames[resourceType] || resourceType;
}

