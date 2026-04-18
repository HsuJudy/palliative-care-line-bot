/**
 * Mediation data models
 * @module models/mediation
 */

/**
 * @typedef {Object} MediationRequest
 * @property {string} userId - User ID (de-identified)
 * @property {string} [patientId] - FHIR Patient ID (de-identified)
 * @property {Object} triggerContext - Trigger context information
 * @property {string[]} triggerContext.keywords - Detected keywords
 * @property {number} [triggerContext.emotionScore] - Emotion analysis score (0-1)
 * @property {string} triggerContext.userMessage - Original user message
 */

/**
 * @typedef {Object} MediationResult
 * @property {string} mediationId - Unique mediation ID
 * @property {Object} prognosisData - Medical prognosis data
 * @property {Array} prognosisData.observations - FHIR Observation resources
 * @property {Array} prognosisData.conditions - FHIR Condition resources
 * @property {string} prognosisData.summary - Summary of prognosis data
 * @property {Object} optionsComparison - Medical options comparison
 * @property {Array} optionsComparison.options - Medical options array
 * @property {Object} optionsComparison.comparison - Comparison matrix
 * @property {string} disclaimer - Disclaimer text
 * @property {Object} socialWorkerContact - Social worker contact information
 * @property {boolean} socialWorkerContact.available - Whether social worker is available
 * @property {string} [socialWorkerContact.contactUrl] - Contact URL (LIFF or phone)
 */

/**
 * @typedef {Object} MedicalOption
 * @property {string} id - Option ID
 * @property {string} name - Option name
 * @property {string} description - Option description
 * @property {'high'|'medium'|'low'} painControl - Pain control level
 * @property {'high'|'medium'|'low'} qualityOfLife - Quality of life level
 * @property {string} [expectedDuration] - Expected duration
 * @property {'high'|'medium'|'low'} familyBurden - Family burden level
 */

/**
 * @typedef {Object} ComparisonMatrix
 * @property {string[]} dimensions - Comparison dimensions
 * @property {Object} options - Options comparison data
 * @property {Object.<string, Object.<string, string|'high'|'medium'|'low'>>} options - Option comparisons by dimension
 */

/**
 * @typedef {Object} MediationLog
 * @property {string} id - Log ID
 * @property {string} userId - User ID (de-identified)
 * @property {string} [patientId] - Patient ID (de-identified)
 * @property {string} triggerContext - Trigger context (JSON string)
 * @property {any} fhirObservations - FHIR Observation data (de-identified)
 * @property {any} optionsPresented - Options presented to user
 * @property {string} [userSelection] - User selection (optional)
 * @property {boolean} contactedSocialWorker - Whether user contacted social worker
 * @property {Date} createdAt - Creation timestamp
 */

export {};

