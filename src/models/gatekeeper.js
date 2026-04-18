/**
 * Gatekeeper Model
 * Defines the data structure for gatekeepers (守門人) who can unlock legacy recordings
 * @module models/gatekeeper
 */

/**
 * @typedef {Object} Gatekeeper
 * @property {number} id - Gatekeeper database ID (auto-increment)
 * @property {string} userId - LINE User ID (deprecated, use lineUserId)
 * @property {string} lineUserId - LINE User ID (unique identifier)
 * @property {string} [patientId] - Patient ID (de-identified)
 * @property {string} [phoneNumberEncrypted] - Encrypted phone number (AES-256)
 * @property {string} totpSecret - Encrypted TOTP secret (AES-256)
 * @property {boolean} isActive - Whether gatekeeper is active
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 */

/**
 * @typedef {Object} GatekeeperAuthLog
 * @property {number} id - Log entry ID (auto-increment)
 * @property {number} gatekeeperId - Gatekeeper database ID
 * @property {string} recordingId - Recording ID (legacy recording)
 * @property {string} action - Action type ('unlock', 'setup', 'verify', 'disable')
 * @property {string} authMethod - Authentication method ('totp', 'line_oauth')
 * @property {string} authStatus - Authentication status ('success', 'failed', 'expired')
 * @property {string} [ipAddress] - Client IP address
 * @property {string} [userAgent] - Client user agent
 * @property {boolean} success - Whether action was successful
 * @property {string} [errorMessage] - Error message if failed
 * @property {Date} createdAt - Creation timestamp
 */

/**
 * Create gatekeeper object from database row
 * @param {Object} row - Database row
 * @returns {Gatekeeper} Gatekeeper object
 */
export function createGatekeeperFromRow(row) {
  return {
    id: row.id,
    userId: row.user_id || row.userId,
    lineUserId: row.line_user_id || row.lineUserId || row.user_id,
    patientId: row.patient_id || row.patientId || null,
    phoneNumberEncrypted: row.phone_number_encrypted || row.phoneNumberEncrypted || null,
    totpSecret: row.totp_secret || row.totpSecret,
    isActive: row.is_active === 1 || row.isActive === true,
    createdAt: new Date(row.created_at || row.createdAt),
    updatedAt: new Date(row.updated_at || row.updatedAt)
  };
}

/**
 * Create gatekeeper auth log object from database row
 * @param {Object} row - Database row
 * @returns {GatekeeperAuthLog} Gatekeeper auth log object
 */
export function createGatekeeperAuthLogFromRow(row) {
  return {
    id: row.id,
    gatekeeperId: row.gatekeeper_id || row.gatekeeperId,
    recordingId: row.recording_id || row.recordingId,
    action: row.action,
    authMethod: row.auth_method || row.authMethod || 'totp',
    authStatus: row.auth_status || row.authStatus || 'success',
    ipAddress: row.ip_address || row.ipAddress || null,
    userAgent: row.user_agent || row.userAgent || null,
    success: row.success === 1 || row.success === true,
    errorMessage: row.error_message || row.errorMessage || null,
    createdAt: new Date(row.created_at || row.createdAt)
  };
}

/**
 * Convert gatekeeper object to database insert format
 * @param {Partial<Gatekeeper>} gatekeeper - Gatekeeper object
 * @returns {Object} Database insert object
 */
export function gatekeeperToInsert(gatekeeper) {
  return {
    user_id: gatekeeper.userId || gatekeeper.lineUserId,
    line_user_id: gatekeeper.lineUserId || gatekeeper.userId,
    patient_id: gatekeeper.patientId || null,
    phone_number_encrypted: gatekeeper.phoneNumberEncrypted || null,
    totp_secret: gatekeeper.totpSecret,
    is_active: gatekeeper.isActive !== undefined ? (gatekeeper.isActive ? 1 : 0) : 1
  };
}

