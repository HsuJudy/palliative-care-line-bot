/**
 * Ethnic Customs Service
 * Handles querying ethnic funeral customs from the knowledge base
 * @module services/ethnicCustomsService
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load knowledge base
let knowledgeBase = null;

/**
 * Load knowledge base from JSON file
 * @returns {Object} Knowledge base data
 */
function loadKnowledgeBase() {
  if (!knowledgeBase) {
    try {
      const dataPath = join(__dirname, '../data/ethnicFuneralCustoms.json');
      const data = readFileSync(dataPath, 'utf8');
      knowledgeBase = JSON.parse(data);
    } catch (error) {
      console.error('Error loading ethnic customs knowledge base:', error);
      throw new Error('無法載入族群習俗知識庫');
    }
  }
  return knowledgeBase;
}

/**
 * Get ethnic group by ID
 * @param {string} ethnicGroupId - Ethnic group ID (e.g., "indigenous_ami")
 * @returns {Object|null} Ethnic group data or null if not found
 */
export function getEthnicGroupById(ethnicGroupId) {
  const kb = loadKnowledgeBase();
  return kb.ethnicGroups.find(group => group.id === ethnicGroupId) || null;
}

/**
 * Get ethnic groups by category
 * @param {'indigenous'|'new_immigrant'|'hakka'|'minnan'} category - Category
 * @returns {Object[]} Array of ethnic groups
 */
export function getEthnicGroupsByCategory(category) {
  const kb = loadKnowledgeBase();
  return kb.ethnicGroups.filter(group => group.category === category);
}

/**
 * Get all ethnic groups
 * @returns {Object[]} Array of all ethnic groups
 */
export function getAllEthnicGroups() {
  const kb = loadKnowledgeBase();
  return kb.ethnicGroups;
}

/**
 * Get customs for a specific ethnic group and religion
 * @param {string} ethnicGroupId - Ethnic group ID
 * @param {string} [religion] - Optional religion filter
 * @returns {Object|null} Customs data or null if not found
 */
export function getCustomsForEthnicGroup(ethnicGroupId, religion = null) {
  const group = getEthnicGroupById(ethnicGroupId);
  if (!group) {
    return null;
  }

  const customs = {
    ...group,
    customs: [...group.funeralCustoms],
  };

  // Filter by religion if specified
  if (religion && group.funeralCustoms) {
    customs.customs = group.funeralCustoms.map(custom => {
      const customCopy = { ...custom };
      
      // Include religious variations if they exist
      if (custom.religiousVariations && custom.religiousVariations[religion]) {
        customCopy.religiousGuidance = custom.religiousVariations[religion];
      }
      
      return customCopy;
    });
  }

  return customs;
}

/**
 * Get religious guidelines
 * @param {string} [religion] - Optional religion filter
 * @returns {Object[]} Array of religious guidelines
 */
export function getReligiousGuidelines(religion = null) {
  const kb = loadKnowledgeBase();
  
  if (religion) {
    return kb.religiousGuidelines.filter(guideline => guideline.religion === religion);
  }
  
  return kb.religiousGuidelines;
}

/**
 * Get religious guideline by religion
 * @param {string} religion - Religion identifier
 * @returns {Object|null} Religious guideline or null if not found
 */
export function getReligiousGuidelineByReligion(religion) {
  const kb = loadKnowledgeBase();
  return kb.religiousGuidelines.find(guideline => guideline.religion === religion) || null;
}

/**
 * Get comprehensive customs information for a user profile
 * @param {Object} profile - User ethnic profile
 * @returns {Object} Comprehensive customs information
 */
export function getCustomsForProfile(profile) {
  const { ethnicGroup, ethnicSubgroup, religion } = profile;
  
  let ethnicGroupId = null;
  
  // Construct ethnic group ID
  if (ethnicSubgroup) {
    ethnicGroupId = `${ethnicGroup}_${ethnicSubgroup}`;
  } else {
    // Find first matching group in category
    const groups = getEthnicGroupsByCategory(ethnicGroup);
    if (groups.length > 0) {
      ethnicGroupId = groups[0].id;
    }
  }
  
  const customs = ethnicGroupId 
    ? getCustomsForEthnicGroup(ethnicGroupId, religion)
    : null;
  
  const religiousGuideline = religion 
    ? getReligiousGuidelineByReligion(religion)
    : null;
  
  return {
    ethnicGroup: customs,
    religiousGuideline,
    hasData: !!(customs || religiousGuideline),
  };
}

/**
 * Search ethnic groups by keyword
 * @param {string} keyword - Search keyword
 * @returns {Object[]} Array of matching ethnic groups
 */
export function searchEthnicGroups(keyword) {
  const kb = loadKnowledgeBase();
  const lowerKeyword = keyword.toLowerCase();
  
  return kb.ethnicGroups.filter(group => 
    group.name.toLowerCase().includes(lowerKeyword) ||
    group.id.toLowerCase().includes(lowerKeyword)
  );
}

