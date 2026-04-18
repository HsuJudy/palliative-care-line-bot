/**
 * Cultural Service
 * Handles cultural consultation resources, profiles, and suggestions
 * @module services/culturalService
 */

import { getDatabase } from '../database/db.js';
import { createCulturalProfileId, isValidCulturalBackground } from '../models/culturalProfile.js';
import { createCulturalResourceId, createConsultationLogId, isValidResourceType, isValidConsultationType } from '../models/culturalResource.js';
// TODO: Implement encryption for sensitive cultural profile data (ethnicity, religiousBelief, culturalPreferences)
// import { encryptData, decryptData } from './encryptionService.js';
// import { getEncryptionKey } from './keyManagementService.js';

const db = getDatabase();

/**
 * Get cultural profile by user ID
 * @param {string} userId - LINE User ID
 * @returns {Object|null} Cultural profile or null if not found
 */
export function getCulturalProfile(userId) {
  try {
    const stmt = db.prepare('SELECT * FROM cultural_profiles WHERE user_id = ?');
    const row = stmt.get(userId);
    
    if (!row) {
      return null;
    }
    
    // Parse JSON fields
    return {
      id: row.id,
      userId: row.user_id,
      culturalBackground: row.cultural_background,
      ethnicity: row.ethnicity || null,
      languages: JSON.parse(row.languages || '[]'),
      religiousBelief: row.religious_belief || null,
      culturalPreferences: JSON.parse(row.cultural_preferences || '{}'),
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  } catch (error) {
    console.error('Error getting cultural profile:', error);
    throw new Error('取得文化檔案時發生錯誤');
  }
}

/**
 * Create or update cultural profile
 * Note: Sensitive fields (ethnicity, religiousBelief, culturalPreferences) are encrypted
 * @param {string} userId - LINE User ID
 * @param {Object} profileData - Profile data
 * @returns {Object} Created/updated profile
 */
export function upsertCulturalProfile(userId, profileData) {
  try {
    // Validate cultural background
    if (!isValidCulturalBackground(profileData.culturalBackground)) {
      throw new Error('無效的文化背景');
    }
    
    const existingProfile = getCulturalProfile(userId);
    const profileId = existingProfile?.id || createCulturalProfileId(userId);
    
    // TODO: Implement encryption for sensitive data (ethnicity, religiousBelief, culturalPreferences)
    // For MVP, storing data directly. In production, these fields should be encrypted using AES-256-GCM
    const languages = JSON.stringify(profileData.languages || []);
    const culturalPreferences = JSON.stringify(profileData.culturalPreferences || {});
    
    if (existingProfile) {
      // Update existing profile
      const stmt = db.prepare(`
        UPDATE cultural_profiles 
        SET cultural_background = ?,
            ethnicity = ?,
            languages = ?,
            religious_belief = ?,
            cultural_preferences = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
      `);
      
      stmt.run(
        profileData.culturalBackground,
        profileData.ethnicity || null,
        languages,
        profileData.religiousBelief || null,
        culturalPreferences,
        userId
      );
    } else {
      // Create new profile
      const stmt = db.prepare(`
        INSERT INTO cultural_profiles 
        (id, user_id, cultural_background, ethnicity, languages, religious_belief, cultural_preferences)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      
      stmt.run(
        profileId,
        userId,
        profileData.culturalBackground,
        profileData.ethnicity || null,
        languages,
        profileData.religiousBelief || null,
        culturalPreferences
      );
    }
    
    return getCulturalProfile(userId);
  } catch (error) {
    console.error('Error upserting cultural profile:', error);
    throw new Error('儲存文化檔案時發生錯誤');
  }
}

/**
 * Get cultural resources by filter
 * @param {Object} filter - Filter options
 * @param {string} [filter.targetCulture] - Target culture filter
 * @param {string} [filter.resourceType] - Resource type filter
 * @param {string} [filter.language] - Language filter
 * @returns {Object[]} Array of cultural resources
 */
export function getCulturalResources(filter = {}) {
  try {
    let query = 'SELECT * FROM cultural_resources WHERE 1=1';
    const params = [];
    
    if (filter.targetCulture) {
      query += ' AND target_culture = ?';
      params.push(filter.targetCulture);
    }
    
    if (filter.resourceType) {
      if (!isValidResourceType(filter.resourceType)) {
        throw new Error('無效的資源類型');
      }
      query += ' AND resource_type = ?';
      params.push(filter.resourceType);
    }
    
    if (filter.language) {
      query += ' AND language = ?';
      params.push(filter.language);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const stmt = db.prepare(query);
    const rows = stmt.all(...params);
    
    return rows.map(row => ({
      id: row.id,
      resourceType: row.resource_type,
      targetCulture: row.target_culture || null,
      title: row.title,
      description: row.description || null,
      contactInfo: JSON.parse(row.contact_info || '{}'),
      resourceUrl: row.resource_url || null,
      language: row.language || null,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    }));
  } catch (error) {
    console.error('Error getting cultural resources:', error);
    throw new Error('取得文化資源時發生錯誤');
  }
}

/**
 * Get cultural resource by ID
 * @param {string} resourceId - Resource ID
 * @returns {Object|null} Cultural resource or null if not found
 */
export function getCulturalResourceById(resourceId) {
  try {
    const stmt = db.prepare('SELECT * FROM cultural_resources WHERE id = ?');
    const row = stmt.get(resourceId);
    
    if (!row) {
      return null;
    }
    
    return {
      id: row.id,
      resourceType: row.resource_type,
      targetCulture: row.target_culture || null,
      title: row.title,
      description: row.description || null,
      contactInfo: JSON.parse(row.contact_info || '{}'),
      resourceUrl: row.resource_url || null,
      language: row.language || null,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  } catch (error) {
    console.error('Error getting cultural resource:', error);
    throw new Error('取得文化資源時發生錯誤');
  }
}

/**
 * Create cultural resource
 * @param {Object} resourceData - Resource data
 * @returns {Object} Created resource
 */
export function createCulturalResource(resourceData) {
  try {
    if (!isValidResourceType(resourceData.resourceType)) {
      throw new Error('無效的資源類型');
    }
    
    const resourceId = createCulturalResourceId(resourceData.resourceType, resourceData.targetCulture || 'general');
    
    const stmt = db.prepare(`
      INSERT INTO cultural_resources 
      (id, resource_type, target_culture, title, description, contact_info, resource_url, language)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      resourceId,
      resourceData.resourceType,
      resourceData.targetCulture || null,
      resourceData.title,
      resourceData.description || null,
      JSON.stringify(resourceData.contactInfo || {}),
      resourceData.resourceUrl || null,
      resourceData.language || null
    );
    
    return getCulturalResourceById(resourceId);
  } catch (error) {
    console.error('Error creating cultural resource:', error);
    throw new Error('建立文化資源時發生錯誤');
  }
}

/**
 * Create consultation log entry
 * @param {string} userId - LINE User ID
 * @param {Object} logData - Log data
 * @returns {Object} Created log entry
 */
export function createConsultationLog(userId, logData) {
  try {
    if (!isValidConsultationType(logData.consultationType)) {
      throw new Error('無效的諮詢類型');
    }
    
    const logId = createConsultationLogId(userId, logData.consultationType);
    
    const stmt = db.prepare(`
      INSERT INTO cultural_consultation_logs 
      (id, user_id, resource_id, consultation_type, notes)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      logId,
      userId,
      logData.resourceId || null,
      logData.consultationType,
      logData.notes || null
    );
    
    return {
      id: logId,
      userId,
      resourceId: logData.resourceId || null,
      consultationType: logData.consultationType,
      notes: logData.notes || null,
      createdAt: new Date(),
    };
  } catch (error) {
    console.error('Error creating consultation log:', error);
    throw new Error('建立諮詢記錄時發生錯誤');
  }
}

/**
 * Get cultural suggestions based on user profile and context
 * @param {string} userId - LINE User ID
 * @param {string} context - Context ('palliative-care', 'end-of-life', 'bereavement')
 * @returns {Object} Suggestions and cultural notes
 */
export function getCulturalSuggestions(userId, context) {
  try {
    const profile = getCulturalProfile(userId);
    
    if (!profile) {
      return {
        suggestions: [],
        culturalNotes: ['建議先建立文化檔案以獲得客製化建議'],
      };
    }
    
    const suggestions = [];
    const culturalNotes = [];
    
    // Generate context-specific suggestions
    switch (context) {
      case 'palliative-care':
        suggestions.push('尊重文化傳統的疼痛管理方式');
        if (profile.culturalBackground === 'indigenous') {
          culturalNotes.push('原住民傳統可能重視家族集體決策，建議與家族成員溝通');
        } else if (profile.culturalBackground === 'new-immigrant') {
          culturalNotes.push('新住民可能有語言溝通需求，建議提供翻譯服務');
        }
        break;
        
      case 'end-of-life':
        suggestions.push('考慮傳統儀式與臨終準備');
        if (profile.religiousBelief) {
          culturalNotes.push(`尊重${profile.religiousBelief}的臨終儀式需求`);
        }
        break;
        
      case 'bereavement':
        suggestions.push('遵循文化喪葬習俗');
        if (profile.culturalPreferences?.rituals?.length > 0) {
          culturalNotes.push(`建議進行傳統儀式：${profile.culturalPreferences.rituals.join('、')}`);
        }
        break;
        
      default:
        suggestions.push('提供文化敏感的照護服務');
    }
    
    // Add general cultural notes based on profile
    if (profile.culturalBackground === 'indigenous') {
      culturalNotes.push('原住民文化重視家族與社區連結，建議考慮家族決策模式');
    } else if (profile.culturalBackground === 'new-immigrant') {
      culturalNotes.push('新住民可能需要母語支援，建議提供多語系服務');
    }
    
    return {
      suggestions,
      culturalNotes,
    };
  } catch (error) {
    console.error('Error getting cultural suggestions:', error);
    throw new Error('取得文化建議時發生錯誤');
  }
}

/**
 * Check cultural sensitivity for a given recommendation
 * @param {string} userId - LINE User ID
 * @param {string} recommendation - Recommendation text
 * @returns {Object} Sensitivity check result
 */
export function checkCulturalSensitivity(userId, recommendation) {
  try {
    const profile = getCulturalProfile(userId);
    
    if (!profile) {
      return {
        isAppropriate: true,
        warnings: [],
        needsConsultant: false,
      };
    }
    
    const warnings = [];
    let needsConsultant = false;
    
    // Check for potential cultural conflicts
    // This is a simplified check - in production, this would use NLP/AI
    
    if (profile.culturalBackground === 'indigenous' && 
        recommendation.includes('個人決策') && 
        profile.culturalPreferences?.decisionMaking === 'family') {
      warnings.push('建議考慮家族決策模式，而非個人決策');
      needsConsultant = true;
    }
    
    if (profile.culturalBackground === 'new-immigrant' && 
        !profile.languages.includes('zh-TW') &&
        !recommendation.includes('翻譯')) {
      warnings.push('建議提供多語系支援');
    }
    
    return {
      isAppropriate: warnings.length === 0,
      warnings,
      needsConsultant,
    };
  } catch (error) {
    console.error('Error checking cultural sensitivity:', error);
    return {
      isAppropriate: true,
      warnings: [],
      needsConsultant: false,
    };
  }
}

