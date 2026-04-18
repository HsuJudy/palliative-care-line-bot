/**
 * Quick Reply Utilities
 * Helper functions for creating Quick Reply items
 * @module utils/quickReplyUtils
 */

/**
 * Create Quick Reply items for common actions
 * @returns {Array<Object>} Quick Reply items
 */
export function createCommonQuickReply() {
  return [
    {
      type: 'action',
      action: {
        type: 'message',
        label: '📋 臨床條件',
        text: '查詢臨床條件',
      },
    },
    {
      type: 'action',
      action: {
        type: 'message',
        label: '⚖️ 法律查詢',
        text: '查詢法律',
      },
    },
    {
      type: 'action',
      action: {
        type: 'message',
        label: '🎙️ 遺言錄製',
        text: '遺言',
      },
    },
    {
      type: 'action',
      action: {
        type: 'message',
        label: '📊 週報',
        text: '週報',
      },
    },
  ];
}

/**
 * Create Quick Reply items for flow navigation
 * @param {Array<{label: string, text: string}>} items - Navigation items
 * @returns {Array<Object>} Quick Reply items
 */
export function createNavigationQuickReply(items) {
  return items.map(item => ({
    type: 'action',
    action: {
      type: 'message',
      label: item.label,
      text: item.text,
    },
  }));
}

/**
 * Create Quick Reply with skip and pause options
 * @returns {Array<Object>} Quick Reply items
 */
export function createSkipAndPauseQuickReply() {
  return [
    {
      type: 'action',
      action: {
        type: 'message',
        label: '⏭️ 跳過',
        text: '跳過',
      },
    },
    {
      type: 'action',
      action: {
        type: 'message',
        label: '⏸️ 稍後繼續',
        text: '稍後繼續',
      },
    },
  ];
}

/**
 * Create Quick Reply for yes/no questions
 * @returns {Array<Object>} Quick Reply items
 */
export function createYesNoQuickReply() {
  return [
    {
      type: 'action',
      action: {
        type: 'message',
        label: '✅ 是',
        text: '是',
      },
    },
    {
      type: 'action',
      action: {
        type: 'message',
        label: '❌ 否',
        text: '否',
      },
    },
    ...createSkipAndPauseQuickReply(),
  ];
}

/**
 * Create Quick Reply for trigger setup flow
 * @returns {Array<Object>} Quick Reply items
 */
export function createTriggerSetupQuickReply() {
  return [
    {
      type: 'action',
      action: {
        type: 'message',
        label: '📝 設定觸發',
        text: '設定觸發',
      },
    },
    {
      type: 'action',
      action: {
        type: 'message',
        label: '📋 查看觸發',
        text: '查看觸發',
      },
    },
    {
      type: 'action',
      action: {
        type: 'message',
        label: '❌ 取消',
        text: '取消',
      },
    },
  ];
}

/**
 * Create Quick Reply for after clinical condition query
 * @returns {Array<Object>} Quick Reply items
 */
export function createAfterConditionQueryQuickReply() {
  return [
    {
      type: 'action',
      action: {
        type: 'message',
        label: '⚖️ 查看法律條文',
        text: '查看法律條文',
      },
    },
    {
      type: 'action',
      action: {
        type: 'message',
        label: '📋 查看其他條件',
        text: '查詢臨床條件',
      },
    },
    {
      type: 'action',
      action: {
        type: 'message',
        label: '👤 聯絡社工',
        text: '聯絡社工',
      },
    },
  ];
}

/**
 * Wrap a message with Quick Reply
 * @param {Object} message - LINE message object
 * @param {Array<Object>} quickReplyItems - Quick Reply items
 * @returns {Object} Message with Quick Reply
 */
export function addQuickReply(message, quickReplyItems) {
  return {
    ...message,
    quickReply: {
      items: quickReplyItems,
    },
  };
}

