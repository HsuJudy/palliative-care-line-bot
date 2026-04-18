/**
 * Digital Legacy Account Data Models
 * @module models/digitalLegacyAccount
 */

/**
 * @typedef {Object} DigitalLegacyAccount
 * @property {string} id - Unique account identifier
 * @property {string} userId - LINE User ID
 * @property {'facebook'|'line'|'instagram'|'twitter'|'other'} platform - Social media platform
 * @property {string|null} accountIdentifier - Account identifier (username, email, etc.) - should be encrypted
 * @property {'memorialize'|'delete'|'transfer'} preferredAction - Preferred action after death
 * @property {string|null} delegateUserId - LINE User ID of the delegate
 * @property {string|null} delegateName - Name of the delegate
 * @property {string|null} delegateContact - Contact information of the delegate - should be encrypted
 * @property {string|null} notes - Additional notes
 * @property {'pending'|'completed'|'cancelled'} status - Account status
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 */

/**
 * Generate a unique digital legacy account ID
 * @param {string} userId - User ID
 * @param {string} platform - Platform name
 * @returns {string} Unique account ID
 */
export function createDigitalLegacyAccountId(userId, platform) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `digital_legacy_${userId}_${platform}_${timestamp}_${random}`;
}

/**
 * Validate digital legacy account data
 * @param {Partial<DigitalLegacyAccount>} account - Account data
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateDigitalLegacyAccount(account) {
  if (!account.userId || typeof account.userId !== 'string') {
    return { valid: false, error: 'Invalid userId' };
  }
  if (!account.platform || !['facebook', 'line', 'instagram', 'twitter', 'other'].includes(account.platform)) {
    return { valid: false, error: 'Invalid platform' };
  }
  if (account.preferredAction && !['memorialize', 'delete', 'transfer'].includes(account.preferredAction)) {
    return { valid: false, error: 'Invalid preferredAction' };
  }
  if (account.status && !['pending', 'completed', 'cancelled'].includes(account.status)) {
    return { valid: false, error: 'Invalid status' };
  }
  return { valid: true };
}

/**
 * Platform options in Traditional Chinese
 */
export const Platforms = {
  FACEBOOK: {
    value: 'facebook',
    label: 'Facebook',
    description: 'Facebook 社群帳號'
  },
  LINE: {
    value: 'line',
    label: 'LINE',
    description: 'LINE 帳號'
  },
  INSTAGRAM: {
    value: 'instagram',
    label: 'Instagram',
    description: 'Instagram 帳號'
  },
  TWITTER: {
    value: 'twitter',
    label: 'Twitter',
    description: 'Twitter 帳號'
  },
  OTHER: {
    value: 'other',
    label: '其他',
    description: '其他社群平台'
  }
};

/**
 * Action preferences in Traditional Chinese
 */
export const ActionPreferences = {
  MEMORIALIZE: {
    value: 'memorialize',
    label: '紀念帳號',
    description: '將帳號轉為紀念帳號，保留內容供親友追思'
  },
  DELETE: {
    value: 'delete',
    label: '刪除帳號',
    description: '永久刪除帳號與所有內容'
  },
  TRANSFER: {
    value: 'transfer',
    label: '轉移管理權',
    description: '將帳號管理權轉移給指定受託人'
  }
};

