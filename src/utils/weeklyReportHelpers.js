/**
 * Weekly Report Helper Functions
 * @module utils/weeklyReportHelpers
 */

/**
 * Calculate pain trend from observations
 * @param {Array} painObservations - Array of pain observations with value property
 * @returns {'increasing'|'decreasing'|'stable'} Trend direction
 */
export function calculatePainTrend(painObservations) {
  if (!painObservations || painObservations.length < 2) {
    return 'stable';
  }
  
  // Sort by date
  const sorted = [...painObservations].sort((a, b) => {
    const dateA = new Date(a.effectiveDateTime || a.date);
    const dateB = new Date(b.effectiveDateTime || b.date);
    return dateA - dateB;
  });
  
  // Calculate trend using linear regression (simplified)
  const n = sorted.length;
  const firstHalf = sorted.slice(0, Math.floor(n / 2));
  const secondHalf = sorted.slice(Math.floor(n / 2));
  
  const firstHalfAvg = firstHalf.reduce((sum, obs) => sum + (obs.value || 0), 0) / firstHalf.length;
  const secondHalfAvg = secondHalf.reduce((sum, obs) => sum + (obs.value || 0), 0) / secondHalf.length;
  
  const diff = secondHalfAvg - firstHalfAvg;
  const threshold = 0.5; // Threshold for trend change
  
  if (diff > threshold) {
    return 'increasing';
  } else if (diff < -threshold) {
    return 'decreasing';
  } else {
    return 'stable';
  }
}

/**
 * Calculate pain statistics
 * @param {Array} painObservations - Array of pain observations
 * @returns {Object} Statistics object with avg, max, min, and trend
 */
export function calculatePainStatistics(painObservations) {
  if (!painObservations || painObservations.length === 0) {
    return {
      avg: 0,
      max: 0,
      min: 0,
      trend: 'stable',
    };
  }
  
  const values = painObservations
    .map(obs => obs.value)
    .filter(val => typeof val === 'number' && !isNaN(val));
  
  if (values.length === 0) {
    return {
      avg: 0,
      max: 0,
      min: 0,
      trend: 'stable',
    };
  }
  
  const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const trend = calculatePainTrend(painObservations);
  
  return {
    avg: Math.round(avg * 10) / 10, // Round to 1 decimal
    max,
    min,
    trend,
  };
}

/**
 * Generate mood summary text from mood observations
 * @param {Array} moodObservations - Array of mood observations
 * @returns {string} Mood summary text in Traditional Chinese
 */
export function generateMoodSummary(moodObservations) {
  if (!moodObservations || moodObservations.length === 0) {
    return '過去一週沒有心情評估資料。';
  }
  
  // Extract mood descriptions
  const moodTexts = moodObservations
    .map(obs => {
      if (obs.valueCodeableConcept?.display) {
        return obs.valueCodeableConcept.display;
      }
      if (obs.valueString) {
        return obs.valueString;
      }
      if (obs.note) {
        return obs.note;
      }
      return null;
    })
    .filter(text => text);
  
  if (moodTexts.length === 0) {
    return '過去一週有心情評估記錄，但沒有詳細描述。';
  }
  
  // Generate summary based on common patterns
  const positiveKeywords = ['好', '佳', '穩定', '平靜', '良好', '改善', '舒適'];
  const negativeKeywords = ['差', '不佳', '低落', '焦慮', '不安', '疼痛', '不適'];
  
  const positiveCount = moodTexts.filter(text => 
    positiveKeywords.some(keyword => text.includes(keyword))
  ).length;
  const negativeCount = moodTexts.filter(text => 
    negativeKeywords.some(keyword => text.includes(keyword))
  ).length;
  
  if (positiveCount > negativeCount) {
    return `過去一週的心情評估整體較為穩定，共有 ${moodTexts.length} 筆記錄。`;
  } else if (negativeCount > positiveCount) {
    return `過去一週的心情評估顯示部分時段需要關注，共有 ${moodTexts.length} 筆記錄。`;
  } else {
    return `過去一週共有 ${moodTexts.length} 筆心情評估記錄。`;
  }
}

/**
 * Generate recommendations based on pain and mood data
 * @param {Object} painStats - Pain statistics object
 * @param {Array} moodObservations - Mood observations
 * @param {Array<string>} [conditionTypes] - Optional array of clinical condition types
 * @returns {string[]} Array of recommendation strings
 */
export function generateRecommendations(painStats, moodObservations, conditionTypes = []) {
  const recommendations = [];
  
  // Clinical condition-based recommendations
  if (conditionTypes && conditionTypes.length > 0) {
    const terminalConditions = ['terminal', 'irreversible-coma', 'persistent-vegetative-state'];
    const hasTerminalCondition = conditionTypes.some(type => terminalConditions.includes(type));
    
    if (hasTerminalCondition) {
      recommendations.push('根據臨床條件，建議家屬與醫療團隊討論預立醫療決定與照護目標。');
    }
    
    if (conditionTypes.includes('severe-dementia')) {
      recommendations.push('極重度失智情況下，建議家屬了解相關決策權力與照護選項。');
    }
  }
  
  // Pain-based recommendations
  if (painStats.avg >= 7) {
    recommendations.push('疼痛指數偏高，建議聯繫醫療團隊討論疼痛管理方案。');
  } else if (painStats.avg >= 4) {
    recommendations.push('疼痛指數中等，建議持續觀察並與醫療團隊保持溝通。');
  }
  
  if (painStats.trend === 'increasing') {
    recommendations.push('疼痛趨勢呈現上升，建議儘早與醫療團隊聯繫。');
  }
  
  // Mood-based recommendations
  if (moodObservations && moodObservations.length > 0) {
    const negativeMoodCount = moodObservations.filter(obs => {
      const text = obs.valueCodeableConcept?.display || obs.valueString || obs.note || '';
      return ['差', '不佳', '低落', '焦慮', '不安'].some(keyword => text.includes(keyword));
    }).length;
    
    if (negativeMoodCount > moodObservations.length / 2) {
      recommendations.push('心情評估顯示需要關注，建議與醫療團隊或心理師討論。');
    }
  }
  
  // General recommendation if no specific issues
  if (recommendations.length === 0) {
    recommendations.push('整體狀況穩定，持續觀察即可。如有任何變化，請隨時與醫療團隊聯繫。');
  }
  
  return recommendations;
}

/**
 * Extract pain value from FHIR Observation
 * @param {Object} observation - FHIR Observation resource
 * @returns {number|null} Pain value (0-10) or null if not found
 */
export function extractPainValue(observation) {
  if (!observation.valueQuantity) {
    return null;
  }
  
  const value = observation.valueQuantity.value;
  if (typeof value === 'number' && value >= 0 && value <= 10) {
    return value;
  }
  
  return null;
}

/**
 * Extract mood value from FHIR Observation
 * @param {Object} observation - FHIR Observation resource
 * @returns {Object|null} Mood value object with code and display, or null
 */
export function extractMoodValue(observation) {
  if (observation.valueCodeableConcept) {
    return {
      code: observation.valueCodeableConcept.coding?.[0]?.code || '',
      display: observation.valueCodeableConcept.coding?.[0]?.display || 
               observation.valueCodeableConcept.text || 
               observation.valueCodeableConcept.coding?.[0]?.display || '',
    };
  }
  
  if (observation.valueString) {
    return {
      code: '',
      display: observation.valueString,
    };
  }
  
  return null;
}

/**
 * Get week start and end dates
 * @param {Date|string} [date] - Reference date (defaults to today)
 * @returns {Object} Object with weekStartDate and weekEndDate (ISO 8601 strings)
 */
export function getWeekRange(date = new Date()) {
  const refDate = date instanceof Date ? date : new Date(date);
  const dayOfWeek = refDate.getDay(); // 0 = Sunday, 6 = Saturday
  
  // Calculate days to subtract to get to Sunday (start of week)
  // If it's Sunday (0), we're already at the start, so subtract 0
  // Otherwise, subtract the day of week to go back to Sunday
  const diffToSunday = dayOfWeek === 0 ? 0 : -dayOfWeek;
  
  const weekStart = new Date(refDate);
  weekStart.setDate(refDate.getDate() + diffToSunday);
  weekStart.setHours(0, 0, 0, 0);
  
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);
  
  return {
    weekStartDate: weekStart.toISOString().split('T')[0],
    weekEndDate: weekEnd.toISOString().split('T')[0],
  };
}

