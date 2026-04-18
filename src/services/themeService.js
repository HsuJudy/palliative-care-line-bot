/**
 * Theme Service
 * Manages legacy recording themes and guide questions
 */

/**
 * Get all available themes
 * @returns {Array} Array of theme objects
 */
export function getAllThemes() {
  return [
    {
      id: 'gratitude',
      name: '感念篇',
      description: '表達對家人的感謝與愛',
      guideQuestions: [
        '你最想感謝誰？為什麼？',
        '你想對家人說什麼話？',
        '有什麼話是你一直想說但還沒說的？',
        '你希望家人記住你的哪些特質？',
      ],
      color: '#F5F5DC',
      icon: '💝',
    },
    {
      id: 'reminder',
      name: '叮嚀篇',
      description: '給家人最後的叮嚀與祝福',
      guideQuestions: [
        '有什麼重要的事情想提醒家人？',
        '你想給家人什麼建議或祝福？',
        '有什麼話是你在乎的人一定要知道的？',
        '你希望家人如何面對未來的生活？',
      ],
      color: '#E6F3FF',
      icon: '🕊️',
    },
    {
      id: 'memory',
      name: '回憶篇',
      description: '分享美好的回憶與故事',
      guideQuestions: [
        '你最想分享的美好回憶是什麼？',
        '有什麼特別的故事想告訴家人？',
        '你最懷念的時光是什麼時候？',
        '有哪些珍貴的時刻你想讓家人記得？',
      ],
      color: '#F5F5DC',
      icon: '📸',
    },
  ];
}

/**
 * Get theme by ID
 * @param {string} themeId - Theme ID
 * @returns {Object|null} Theme object or null if not found
 */
export function getThemeById(themeId) {
  const themes = getAllThemes();
  return themes.find(theme => theme.id === themeId) || null;
}

/**
 * Validate theme ID
 * @param {string} themeId - Theme ID to validate
 * @returns {boolean} True if valid
 */
export function isValidThemeId(themeId) {
  const themes = getAllThemes();
  return themes.some(theme => theme.id === themeId);
}

