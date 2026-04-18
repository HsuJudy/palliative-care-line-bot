/**
 * Weekly Report Data Models
 * @module models/weeklyReport
 */

/**
 * @typedef {Object} PainObservation
 * @property {string} id - Observation ID
 * @property {string} effectiveDateTime - ISO 8601 date string
 * @property {number} value - Pain score (0-10 scale)
 * @property {string} [note] - Optional note
 */

/**
 * @typedef {Object} MoodObservation
 * @property {string} id - Observation ID
 * @property {string} effectiveDateTime - ISO 8601 date string
 * @property {Object} valueCodeableConcept - Mood value
 * @property {string} valueCodeableConcept.code - Mood code
 * @property {string} valueCodeableConcept.display - Mood display text
 * @property {string} [note] - Optional note
 */

/**
 * @typedef {Object} WeeklyReportSummary
 * @property {number} avgPain - Average pain score
 * @property {number} maxPain - Maximum pain score
 * @property {number} minPain - Minimum pain score
 * @property {'increasing'|'decreasing'|'stable'} painTrend - Pain trend
 * @property {string} moodSummary - Mood summary text
 * @property {string[]} recommendations - Array of recommendation strings
 */

/**
 * @typedef {Object} WeeklyReport
 * @property {string} patientId - Patient ID
 * @property {string} patientName - Patient name
 * @property {string} weekStartDate - ISO 8601 format week start date
 * @property {string} weekEndDate - ISO 8601 format week end date
 * @property {PainObservation[]} painObservations - Pain observations
 * @property {MoodObservation[]} moodObservations - Mood observations
 * @property {WeeklyReportSummary} summary - Summary statistics
 * @property {Date} generatedAt - Generation timestamp
 */

/**
 * @typedef {Object} FamilyMember
 * @property {string} relatedPersonId - RelatedPerson resource ID
 * @property {string} lineUserId - LINE User ID
 * @property {string} relationship - Relationship code (e.g., 'spouse', 'child', 'parent')
 * @property {string} name - Family member name
 */

export {};

