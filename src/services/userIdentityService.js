/**
 * User Identity Service
 * Maps LINE User ID to FHIR Patient ID and vice versa
 * 
 * This service provides unified identity mapping across all Sprints:
 * - Sprint 1: Legacy recording uploads use LINE User ID
 * - Sprint 2: Transcription/emotion analysis needs Patient ID for weekly reports
 * - Sprint 3: Weekly reports and mediation need Patient ID from LINE User ID
 * 
 * Integration Points:
 * - Used by legacyRecordingService.js to link recordings to patients
 * - Used by weeklyReportService.js to get Patient ID from LINE User ID
 * - Used by mediationService.js to get Patient ID for FHIR queries
 * 
 * Performance: Uses in-memory caching (5 minute TTL) to reduce database queries
 * 
 * @module services/userIdentityService
 */

import { getDatabase } from '../database/db.js';
import { getRelatedPersons } from './fhirService.js';
import { TW_CORE_EXTENSIONS } from '../utils/twCoreIgConstants.js';
import { getCache, setCache, deleteCache } from '../utils/cacheUtils.js';

/**
 * Get FHIR Patient ID from LINE User ID
 * First checks user_sessions table, then user_identity_mapping table,
 * then queries FHIR RelatedPerson resources
 * @param {string} lineUserId - LINE User ID
 * @param {Object} [fhirClient] - Optional FHIR client for RelatedPerson lookup
 * @returns {Promise<string|null>} FHIR Patient ID or null
 */
export async function getPatientIdFromLineUserId(lineUserId, fhirClient = null) {
  if (!lineUserId) {
    return null;
  }

  // Check cache first (5 minute TTL)
  const cacheKey = `patient_id:${lineUserId}`;
  const cached = getCache(cacheKey);
  if (cached !== null) {
    return cached;
  }

  const db = getDatabase();

    // 1. Check user_sessions table (existing table)
  try {
    const sessionStmt = db.prepare(`
      SELECT patient_id FROM user_sessions
      WHERE line_user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))
    `);
    const session = sessionStmt.get(lineUserId);
    if (session && session.patient_id) {
      // Cache the result
      setCache(cacheKey, session.patient_id, 300); // 5 minutes
      return session.patient_id;
    }
  } catch (error) {
    console.warn('Error querying user_sessions:', error);
  }

  // 2. Check user_identity_mapping table (new table)
  try {
    const mappingStmt = db.prepare(`
      SELECT fhir_patient_id FROM user_identity_mapping
      WHERE line_user_id = ?
    `);
    const mapping = mappingStmt.get(lineUserId);
    if (mapping && mapping.fhir_patient_id) {
      // Cache the result
      setCache(cacheKey, mapping.fhir_patient_id, 300); // 5 minutes
      return mapping.fhir_patient_id;
    }
  } catch (error) {
    // Table might not exist yet, that's okay
    console.warn('Error querying user_identity_mapping (table may not exist):', error);
  }

  // 3. If FHIR client provided, try to find via RelatedPerson
  if (fhirClient) {
    try {
      // Search RelatedPerson resources for LINE User ID extension
      const bundle = await fhirClient.request(
        `RelatedPerson?_has:Patient:relatedperson:identifier=${TW_CORE_EXTENSIONS.LINE_USER_ID}|${lineUserId}`
      );
      
      if (bundle.entry && bundle.entry.length > 0) {
        const relatedPerson = bundle.entry[0].resource;
        const patientRef = relatedPerson.patient?.reference;
        if (patientRef) {
          // Extract Patient ID from reference (format: "Patient/123" or just "123")
          const patientId = patientRef.replace('Patient/', '');
          
          // Cache this mapping
          await createOrUpdateIdentityMapping(lineUserId, patientId, relatedPerson.id, 'family_member');
          
          // Cache the result
          setCache(cacheKey, patientId, 300); // 5 minutes
          
          return patientId;
        }
      }
    } catch (error) {
      console.warn('Error querying FHIR RelatedPerson:', error);
    }
  }

  return null;
}

/**
 * Get LINE User IDs from FHIR Patient ID
 * Queries RelatedPerson resources to find all family members with LINE User IDs
 * @param {string} patientId - FHIR Patient ID
 * @param {Object} fhirClient - FHIR client
 * @returns {Promise<string[]>} Array of LINE User IDs (family members)
 */
export async function getLineUserIdsFromPatientId(patientId, fhirClient) {
  if (!patientId || !fhirClient) {
    return [];
  }

  try {
    const relatedPersons = await getRelatedPersons(fhirClient, patientId);
    const lineUserIds = [];

    for (const relatedPerson of relatedPersons) {
      // Check for LINE User ID extension
      const lineUserIdExt = relatedPerson.extension?.find(
        ext => ext.url === TW_CORE_EXTENSIONS.LINE_USER_ID
      );
      
      if (lineUserIdExt && lineUserIdExt.valueString) {
        lineUserIds.push(lineUserIdExt.valueString);
        
        // Cache this mapping
        await createOrUpdateIdentityMapping(
          lineUserIdExt.valueString,
          patientId,
          relatedPerson.id,
          relatedPerson.relationship?.[0]?.coding?.[0]?.code || 'family_member'
        );
      }
    }

    return lineUserIds;
  } catch (error) {
    console.error('Error getting LINE User IDs from Patient ID:', error);
    return [];
  }
}

/**
 * Create or update identity mapping
 * @param {string} lineUserId - LINE User ID
 * @param {string} patientId - FHIR Patient ID
 * @param {string} [relatedPersonId] - Optional RelatedPerson ID
 * @param {string} [relationshipType] - Relationship type ('self', 'family_member', 'caregiver')
 * @returns {Promise<void>}
 */
export async function createOrUpdateIdentityMapping(
  lineUserId,
  patientId,
  relatedPersonId = null,
  relationshipType = 'family_member'
) {
  if (!lineUserId || !patientId) {
    return;
  }

  const db = getDatabase();
  const id = `mapping_${lineUserId}_${Date.now()}`;

  try {
    // Check if user_identity_mapping table exists
    const tableCheck = db.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name='user_identity_mapping'
    `);
    const tableExists = tableCheck.get();

    if (!tableExists) {
      // Table doesn't exist yet, skip (will be created by migration)
      console.warn('user_identity_mapping table does not exist yet');
      return;
    }

    // Insert or replace mapping
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO user_identity_mapping (
        id, line_user_id, fhir_patient_id, fhir_related_person_id, 
        relationship_type, updated_at
      ) VALUES (?, ?, ?, ?, ?, datetime('now'))
    `);

    stmt.run(id, lineUserId, patientId, relatedPersonId, relationshipType);
    
    // Update cache
    const cacheKey = `patient_id:${lineUserId}`;
    setCache(cacheKey, patientId, 300); // 5 minutes
  } catch (error) {
    // Table might not exist, that's okay
    console.warn('Error creating identity mapping (table may not exist):', error);
  }
}

/**
 * Link recording ID to patient ID
 * Used when a legacy recording is uploaded
 * @param {string} recordingId - Recording ID
 * @param {string} lineUserId - LINE User ID
 * @param {string} [patientId] - Optional Patient ID (will be looked up if not provided)
 * @param {Object} [fhirClient] - Optional FHIR client
 * @returns {Promise<void>}
 */
export async function linkRecordingToPatient(recordingId, lineUserId, patientId = null, fhirClient = null) {
  if (!recordingId || !lineUserId) {
    return;
  }

  // Get patient ID if not provided
  if (!patientId) {
    patientId = await getPatientIdFromLineUserId(lineUserId, fhirClient);
  }

  if (!patientId) {
    console.warn(`Cannot link recording ${recordingId}: no patient ID found for LINE User ID ${lineUserId}`);
    return;
  }

  const db = getDatabase();

  // Update transcription_analysis table if patient_id column exists
  try {
    const updateStmt = db.prepare(`
      UPDATE transcription_analysis
      SET patient_id = ?
      WHERE recording_id = ?
    `);
    updateStmt.run(patientId, recordingId);
  } catch (error) {
    // Column might not exist yet, that's okay
    if (!error.message.includes('no such column')) {
      console.warn('Error updating transcription_analysis patient_id:', error);
    }
  }

  // Update user_identity_mapping table if it exists
  try {
    const mappingStmt = db.prepare(`
      UPDATE user_identity_mapping
      SET recording_id = ?, updated_at = datetime('now')
      WHERE line_user_id = ? AND fhir_patient_id = ?
    `);
    mappingStmt.run(recordingId, lineUserId, patientId);
  } catch (error) {
    // Table might not exist, that's okay
    if (!error.message.includes('no such table')) {
      console.warn('Error updating user_identity_mapping recording_id:', error);
    }
  }
  
  // Invalidate cache for this user (mapping might have changed)
  const cacheKey = `patient_id:${lineUserId}`;
  deleteCache(cacheKey);
}

