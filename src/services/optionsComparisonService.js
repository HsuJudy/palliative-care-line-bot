/**
 * Options Comparison Service
 * Generates comparison of palliative care options
 * @module services/optionsComparisonService
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load medical options
let medicalOptions = null;

/**
 * Load medical options from JSON file
 * @returns {Object} Medical options configuration
 */
function loadMedicalOptions() {
  if (!medicalOptions) {
    try {
      const optionsPath = join(__dirname, '..', 'data', 'medicalOptions.json');
      const optionsData = readFileSync(optionsPath, 'utf-8');
      medicalOptions = JSON.parse(optionsData);
    } catch (error) {
      console.error('Error loading medical options:', error);
      throw new Error('無法載入醫療選項資料');
    }
  }
  return medicalOptions;
}

/**
 * Get all medical options
 * @returns {Array} Array of medical options
 */
export function getAllMedicalOptions() {
  const options = loadMedicalOptions();
  return options.options;
}

/**
 * Get medical option by ID
 * @param {string} optionId - Option ID
 * @returns {Object|null} Medical option or null if not found
 */
export function getMedicalOption(optionId) {
  const options = loadMedicalOptions();
  return options.options.find(opt => opt.id === optionId) || null;
}

/**
 * Generate comparison matrix for medical options
 * @param {string[]} [optionIds] - Option IDs to compare (default: all options)
 * @returns {Object} Comparison matrix
 */
export function generateComparisonMatrix(optionIds = null) {
  const options = loadMedicalOptions();
  const selectedOptions = optionIds 
    ? options.options.filter(opt => optionIds.includes(opt.id))
    : options.options;

  const dimensions = options.dimensions.map(dim => dim.id);
  const comparison = {
    dimensions: dimensions.map(dim => {
      const dimensionInfo = options.dimensions.find(d => d.id === dim);
      return dimensionInfo ? dimensionInfo.name : dim;
    }),
    options: {},
  };

  selectedOptions.forEach(option => {
    comparison.options[option.id] = {};
    dimensions.forEach(dimension => {
      if (dimension === 'expectedDuration') {
        comparison.options[option.id][dimension] = option.expectedDuration || '視病情而定';
      } else {
        comparison.options[option.id][dimension] = option[dimension] || 'medium';
      }
    });
  });

  return comparison;
}

/**
 * Get comparison data for specific options
 * @param {string[]} optionIds - Option IDs to compare
 * @returns {Object} Comparison data with options and matrix
 */
export function compareOptions(optionIds) {
  const options = loadMedicalOptions();
  const selectedOptions = optionIds
    .map(id => getMedicalOption(id))
    .filter(opt => opt !== null);

  if (selectedOptions.length === 0) {
    throw new Error('未找到指定的醫療選項');
  }

  const comparison = generateComparisonMatrix(optionIds);

  return {
    options: selectedOptions,
    comparison,
  };
}

/**
 * Get default comparison (all three main options)
 * @returns {Object} Default comparison data
 */
export function getDefaultComparison() {
  const defaultOptionIds = ['life_sustaining', 'palliative_care', 'hospice'];
  return compareOptions(defaultOptionIds);
}

/**
 * Format level description
 * @param {'high'|'medium'|'low'} level - Level value
 * @returns {string} Formatted level description
 */
export function formatLevel(level) {
  const options = loadMedicalOptions();
  return options.levelDescriptions[level] || level;
}

