import { formatTriggerDate, getStatusDisplayText } from '../models/legacyTrigger.js';
import { getTopEmotions, getEmotionEmoji, formatEmotionScore } from './emotionUtils.js';
import { truncateText, splitTextIntoChunks } from './textFormatter.js';

/**
 * Create a welcome message for new followers
 * @returns {Object} LINE Flex Message
 */
export function createWelcomeMessage() {
  return {
    type: 'flex',
    altText: '歡迎使用安寧照護陪伴機器人',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕊️ 歡迎',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '您好，我是安寧照護陪伴機器人。',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'text',
            text: '我可以在這個困難的時刻陪伴您，提供：',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: '• 醫療資訊查詢',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 臨終照護衛教',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 行政事項協助',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 心理支持陪伴',
                size: 'sm',
                color: '#666666',
              },
            ],
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '🔐 開始登入',
              data: 'action=login',
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create a simplified welcome message with role selection Quick Reply
 * 簡化版歡迎訊息，包含角色選擇 Quick Reply
 * 
 * 設計原則：
 * - 降低認知負擔：只列出 3 個核心功能
 * - 角色識別：立即詢問角色，後續可個人化
 * - 使用 Quick Reply：符合 LINE 用戶習慣
 * 
 * @returns {Object} LINE Flex Message with Quick Reply
 */
export function createSimplifiedWelcomeMessage() {
  return {
    type: 'flex',
    altText: '歡迎使用安寧照護陪伴機器人',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕊️ 您好',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '我是安寧照護陪伴機器人',
            wrap: true,
            size: 'md',
            margin: 'md',
            weight: 'bold',
          },
          {
            type: 'text',
            text: '在這個不容易的時刻，我希望能陪伴您。',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '我可以協助您：',
            wrap: true,
            size: 'sm',
            margin: 'md',
            weight: 'bold',
            color: '#333333',
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: '• 回答醫療相關問題',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 提供法律權利說明',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 協助處理相關文件',
                size: 'sm',
                color: '#666666',
              },
            ],
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '請告訴我，您是：',
            wrap: true,
            size: 'sm',
            margin: 'md',
            weight: 'bold',
            color: '#333333',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 需要立即協助？點擊聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    },
    quickReply: {
      items: [
        {
          type: 'action',
          action: {
            type: 'postback',
            label: '1️⃣ 病患本人',
            data: 'action=select_role&role=patient',
            displayText: '病患本人',
          },
        },
        {
          type: 'action',
          action: {
            type: 'postback',
            label: '2️⃣ 家屬/照顧者',
            data: 'action=select_role&role=caregiver',
            displayText: '家屬/照顧者',
          },
        },
        {
          type: 'action',
          action: {
            type: 'postback',
            label: '3️⃣ 醫療社工',
            data: 'action=select_role&role=social_worker',
            displayText: '醫療社工',
          },
        },
        {
          type: 'action',
          action: {
            type: 'postback',
            label: '4️⃣ 只是想了解',
            data: 'action=select_role&role=just_browsing',
            displayText: '只是想了解',
          },
        },
      ],
    },
  };
}

/**
 * Create role-based follow-up message after role selection
 * 根據角色生成後續訊息
 * 
 * @param {string} role - 角色類型: 'patient' | 'caregiver' | 'social_worker' | 'just_browsing'
 * @returns {Object} LINE Flex Message with Quick Reply
 */
export function createRoleBasedFollowUpMessage(role) {
  const roleMessages = {
    patient: {
      title: '🤍 我了解，這一定很不容易。',
      description: '您希望我先協助您什麼呢？',
      features: [
        {
          label: '1️⃣ 了解我的醫療權利',
          description: '查詢臨床條件決策權力與法律依據',
        },
        {
          label: '2️⃣ 留下想說的話',
          description: '錄製數位遺言，保存珍貴回憶',
        },
        {
          label: '3️⃣ 處理一些文件事項',
          description: '協助處理遺願清單與相關文件',
        },
        {
          label: '4️⃣ 只是想先了解一下',
          description: '查看所有可用功能',
        },
      ],
      quickReply: [
        {
          type: 'action',
          action: {
            type: 'message',
            label: '1️⃣ 醫療權利',
            text: '查詢臨床條件',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '2️⃣ 數位遺言',
            text: '遺言錄製',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '3️⃣ 遺願清單',
            text: '告別式',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '4️⃣ 功能總覽',
            text: '幫助',
          },
        },
      ],
    },
    caregiver: {
      title: '🤍 辛苦了，照顧家人一定很不容易。',
      description: '我可以在這些方面協助您：',
      features: [
        {
          label: '1️⃣ 查詢醫療資訊與權利',
          description: '了解病患的醫療決策權與相關法律',
        },
        {
          label: '2️⃣ 查看病患狀態週報',
          description: '定期查看病患的醫療狀況摘要',
        },
        {
          label: '3️⃣ 家庭決策協助',
          description: '當家人意見分歧時，提供中立調解',
        },
        {
          label: '4️⃣ 處理相關文件',
          description: '協助處理遺願清單等文件事項',
        },
      ],
      quickReply: [
        {
          type: 'action',
          action: {
            type: 'message',
            label: '1️⃣ 醫療資訊',
            text: '查詢法律',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '2️⃣ 狀態週報',
            text: '週報',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '3️⃣ 決策協助',
            text: '需要調解',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '4️⃣ 文件處理',
            text: '告別式',
          },
        },
      ],
      note: '💡 小提示：某些功能需要連接醫療系統，我可以引導您完成設定。',
    },
    social_worker: {
      title: '👋 您好，醫療社工夥伴！',
      description: '我可以協助您：',
      features: [
        {
          label: '1️⃣ 快速查詢法律條文',
          description: '查詢安寧照護相關法規與條文',
        },
        {
          label: '2️⃣ 協助家屬理解權利',
          description: '提供法律權利說明與決策權查詢',
        },
        {
          label: '3️⃣ 生成病患狀態報告',
          description: '快速生成病患醫療狀況摘要',
        },
        {
          label: '4️⃣ 文化諮詢資源',
          description: '查詢不同族群的文化照護資源',
        },
      ],
      quickReply: [
        {
          type: 'action',
          action: {
            type: 'message',
            label: '1️⃣ 法律查詢',
            text: '查詢法律',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '2️⃣ 決策權查詢',
            text: '查詢臨床條件',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '3️⃣ 狀態報告',
            text: '週報',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '4️⃣ 文化資源',
            text: '文化諮詢',
          },
        },
      ],
      note: '🔐 專業功能需要登入醫療系統，點擊下方按鈕開始設定：',
      loginButton: true,
    },
    just_browsing: {
      title: '🤍 沒問題，隨時歡迎您了解。',
      description: '讓我簡單介紹我可以協助的服務：',
      features: [
        {
          label: '• 醫療資訊查詢',
          description: '回答醫療相關問題，查詢臨床條件決策權',
        },
        {
          label: '• 法律權利說明',
          description: '提供安寧照護相關法律條文與權利說明',
        },
        {
          label: '• 文件處理協助',
          description: '協助處理遺願清單、告別式規劃等',
        },
        {
          label: '• 情感陪伴支持',
          description: '提供心理支持與陪伴',
        },
      ],
      quickReply: [
        {
          type: 'action',
          action: {
            type: 'message',
            label: '📋 功能總覽',
            text: '幫助',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '📞 聯繫社工',
            text: '聯絡社工',
          },
        },
      ],
      note: '💡 當您需要時，隨時輸入「幫助」，我會為您詳細說明。',
    },
  };

  const config = roleMessages[role] || roleMessages.just_browsing;
  
  // Build body contents
  const bodyContents = [
    {
      type: 'text',
      text: config.title,
      wrap: true,
      size: 'md',
      margin: 'md',
      weight: 'bold',
    },
    {
      type: 'text',
      text: config.description,
      wrap: true,
      size: 'sm',
      margin: 'md',
      color: '#666666',
    },
    {
      type: 'separator',
      margin: 'md',
    },
  ];

  // Add features list
  const featuresBox = {
    type: 'box',
    layout: 'vertical',
    margin: 'md',
    spacing: 'sm',
    contents: config.features.map((feature) => ({
      type: 'text',
      text: feature.label,
      size: 'sm',
      color: '#333333',
      weight: 'bold',
      margin: 'xs',
    })),
  };
  bodyContents.push(featuresBox);

  // Add feature descriptions
  config.features.forEach((feature) => {
    if (feature.description) {
      bodyContents.push({
        type: 'text',
        text: `  ${feature.description}`,
        size: 'xs',
        color: '#666666',
        margin: 'xs',
        wrap: true,
      });
    }
  });

  // Add note if exists
  if (config.note) {
    bodyContents.push({
      type: 'separator',
      margin: 'md',
    });
    bodyContents.push({
      type: 'text',
      text: config.note,
      wrap: true,
      size: 'xs',
      margin: 'md',
      color: '#8B7D6B',
    });
  }

  // Build footer with login button if needed
  const footerContents = [];
  if (config.loginButton) {
    footerContents.push({
      type: 'button',
      style: 'primary',
      height: 'sm',
      action: {
        type: 'postback',
        label: '🔐 開始安全授權',
        data: 'action=login',
      },
      color: '#8B7D6B',
    });
  }

  // Add contact social worker button (always present)
  footerContents.push({
    type: 'button',
    style: 'link',
    height: 'sm',
    action: {
      type: 'uri',
      label: '📞 聯繫社工師',
      uri: 'tel:+886-2-1234-5678',
    },
  });

  // Build message object
  const message = {
    type: 'flex',
    altText: config.title,
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕊️',
            size: 'xl',
            align: 'center',
          },
        ],
        backgroundColor: '#F5F5DC',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: bodyContents,
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: footerContents,
        flex: 0,
      },
    },
    quickReply: {
      items: config.quickReply,
    },
  };

  return message;
 }

/**
 * Create welcome back message for returning users
 * 為回歸用戶生成「歡迎回來」訊息
 * 
 * @param {string} userId - LINE User ID
 * @returns {Object} LINE Flex Message
 */
export function createWelcomeBackMessage(userId) {
  return {
    type: 'flex',
    altText: '歡迎回來',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕊️ 歡迎回來',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '很高興再次見到您。',
            wrap: true,
            size: 'md',
            margin: 'md',
            weight: 'bold',
          },
          {
            type: 'text',
            text: '我隨時準備好協助您，請告訴我您需要什麼幫助。',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 需要協助？聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create pending actions message
 * 生成未完成動作提示訊息
 * 
 * @param {string[]} pendingActions - Array of pending action identifiers
 * @returns {Object|null} LINE Flex Message or null if no pending actions
 */
export function createPendingActionsMessage(pendingActions) {
  if (!pendingActions || pendingActions.length === 0) {
    return null;
  }

  // Map action identifiers to user-friendly messages
  const actionMessages = {
    select_role: {
      title: '1️⃣ 選擇您的角色',
      description: '請先選擇您的身份，以便我們提供更適合的服務。',
      action: {
        type: 'postback',
        label: '選擇角色',
        data: 'action=show_role_selection',
      },
    },
    fhir_auth: {
      title: '2️⃣ 完成醫療系統授權',
      description: '某些功能需要連接醫療系統，請完成授權設定。',
      action: {
        type: 'uri',
        label: '開始授權',
        uri: `https://liff.line.me/${process.env.LIFF_ID || ''}`,
      },
    },
    complete_fhir_auth: {
      title: '2️⃣ 完成醫療系統授權',
      description: '您的醫療系統授權尚未完成，請繼續完成設定。',
      action: {
        type: 'uri',
        label: '繼續授權',
        uri: `https://liff.line.me/${process.env.LIFF_ID || ''}`,
      },
    },
    provide_ethnic_background: {
      title: '3️⃣ 提供族群背景資訊',
      description: '提供族群背景資訊可讓我們提供更符合您文化的照護建議。',
      action: {
        type: 'postback',
        label: '設定族群背景',
        data: 'action=show_ethnic_selection',
      },
    },
    reactivate: {
      title: '重新啟用服務',
      description: '您的帳號目前為非活躍狀態，點擊下方按鈕重新啟用。',
      action: {
        type: 'postback',
        label: '重新啟用',
        data: 'action=reactivate_account',
      },
    },
  };

  // Build message body
  const bodyContents = [
    {
      type: 'text',
      text: '📋 您有未完成的動作',
      wrap: true,
      size: 'md',
      margin: 'md',
      weight: 'bold',
    },
    {
      type: 'text',
      text: '以下項目需要您的注意：',
      wrap: true,
      size: 'sm',
      margin: 'md',
      color: '#666666',
    },
    {
      type: 'separator',
      margin: 'md',
    },
  ];

  // Add pending actions
  const actionItems = [];
  pendingActions.forEach((action, index) => {
    const actionConfig = actionMessages[action];
    if (actionConfig) {
      bodyContents.push({
        type: 'box',
        layout: 'vertical',
        margin: 'md',
        spacing: 'xs',
        contents: [
          {
            type: 'text',
            text: actionConfig.title,
            wrap: true,
            size: 'sm',
            weight: 'bold',
            color: '#333333',
          },
          {
            type: 'text',
            text: actionConfig.description,
            wrap: true,
            size: 'xs',
            color: '#666666',
            margin: 'xs',
          },
        ],
      });

      // Add button for this action
      actionItems.push({
        type: 'button',
        style: index === 0 ? 'primary' : 'secondary',
        height: 'sm',
        action: actionConfig.action,
        color: index === 0 ? '#8B7D6B' : '#CCCCCC',
      });
    }
  });

  // Build footer with action buttons
  const footerContents = [
    ...actionItems,
    {
      type: 'button',
      style: 'link',
      height: 'sm',
      action: {
        type: 'uri',
        label: '📞 聯繫社工師',
        uri: 'tel:+886-2-1234-5678',
      },
    },
  ];

  return {
    type: 'flex',
    altText: '您有未完成的動作',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '📋 待處理事項',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: bodyContents,
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: footerContents,
        flex: 0,
      },
    },
  };
}

/**
 * Create transcription result Flex Message
 * @param {Object} transcriptionResult - Transcription result object
 * @param {string} recordingId - Recording ID
 * @returns {Object} LINE Flex Message (carousel)
 */
export function createTranscriptionResultMessage(transcriptionResult, recordingId) {
  const { transcription, emotionAnalysis } = transcriptionResult;
  const bubbles = [];

  // Transcription text bubble
  const transcriptionText = transcription.formatted || transcription.raw;
  const textChunks = splitTextIntoChunks(transcriptionText, 1000);

  textChunks.forEach((chunk, index) => {
    bubbles.push({
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: `📝 轉錄文字${textChunks.length > 1 ? ` (${index + 1}/${textChunks.length})` : ''}`,
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: chunk,
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'box',
            layout: 'baseline',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: '準確度：',
                size: 'xs',
                color: '#999999',
                flex: 0,
              },
              {
                type: 'text',
                text: `${Math.round(transcription.confidence * 100)}%`,
                size: 'xs',
                color: '#8B7D6B',
                weight: 'bold',
                flex: 0,
              },
            ],
          },
        ],
      },
    });
  });

  // Emotion analysis bubble
  if (emotionAnalysis && emotionAnalysis.overallEmotions) {
    const topEmotions = getTopEmotions(emotionAnalysis.overallEmotions, 3);
    
    if (topEmotions.length > 0) {
      const emotionContents = [
        {
          type: 'text',
          text: '整體情緒分析',
          weight: 'bold',
          size: 'md',
          margin: 'md',
        },
        {
          type: 'separator',
          margin: 'sm',
        },
      ];

      topEmotions.forEach(emotion => {
        const emoji = getEmotionEmoji(emotion.label);
        emotionContents.push({
          type: 'box',
          layout: 'baseline',
          margin: 'sm',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: `${emoji} ${emotion.labelZhTw}`,
              size: 'sm',
              flex: 2,
              weight: 'bold',
            },
            {
              type: 'text',
              text: formatEmotionScore(emotion.score),
              size: 'xs',
              flex: 1,
              align: 'end',
              color: '#8B7D6B',
            },
          ],
        });
      });

      if (emotionAnalysis.summary) {
        emotionContents.push({
          type: 'separator',
          margin: 'md',
        });
        emotionContents.push({
          type: 'text',
          text: emotionAnalysis.summary,
          wrap: true,
          size: 'xs',
          margin: 'md',
          color: '#666666',
        });
      }

      bubbles.push({
        type: 'bubble',
        header: {
          type: 'box',
          layout: 'vertical',
          contents: [
            {
              type: 'text',
              text: '🤍 情緒分析',
              weight: 'bold',
              size: 'xl',
              color: '#FFFFFF',
            },
          ],
          backgroundColor: '#8B7D6B',
          paddingAll: '20px',
        },
        body: {
          type: 'box',
          layout: 'vertical',
          contents: emotionContents,
        },
      });
    }
  }

  // Key moments bubble
  if (emotionAnalysis?.keyMoments && emotionAnalysis.keyMoments.length > 0) {
    const keyMomentsContents = [
      {
        type: 'text',
        text: '關鍵時刻',
        weight: 'bold',
        size: 'md',
        margin: 'md',
      },
      {
        type: 'separator',
        margin: 'sm',
      },
    ];

    emotionAnalysis.keyMoments.slice(0, 3).forEach((moment, index) => {
      const timeStr = formatTimestamp(moment.timestamp);
      keyMomentsContents.push({
        type: 'box',
        layout: 'vertical',
        margin: 'sm',
        spacing: 'xs',
        contents: [
          {
            type: 'text',
            text: `${index + 1}. ${timeStr} - ${moment.emotion}`,
            size: 'xs',
            weight: 'bold',
            color: '#8B7D6B',
          },
          {
            type: 'text',
            text: truncateText(moment.text, 100),
            wrap: true,
            size: 'xxs',
            margin: 'xs',
            color: '#666666',
          },
        ],
      });
    });

    bubbles.push({
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '⭐ 關鍵時刻',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: keyMomentsContents,
      },
    });
  }

  // Add footer with action buttons to last bubble
  if (bubbles.length > 0) {
    const lastBubble = bubbles[bubbles.length - 1];
    lastBubble.footer = {
      type: 'box',
      layout: 'vertical',
      spacing: 'sm',
      contents: [
        {
          type: 'button',
          style: 'primary',
          height: 'sm',
          action: {
            type: 'postback',
            label: '查看完整轉錄',
            data: `action=view_full_transcription&recordingId=${recordingId}`,
          },
          color: '#8B7D6B',
        },
        {
          type: 'button',
          style: 'link',
          height: 'sm',
          action: {
            type: 'uri',
            label: '📞 聯繫社工師',
            uri: 'tel:+886-2-1234-5678',
          },
        },
      ],
      flex: 0,
    };
  }

  return {
    type: 'flex',
    altText: '轉錄與情緒分析結果',
    contents: {
      type: 'carousel',
      contents: bubbles,
    },
  };
}

/**
 * Create emotion analysis summary message
 * @param {Object} emotionAnalysis - Emotion analysis object
 * @returns {Object} LINE Flex Message
 */
export function createEmotionAnalysisMessage(emotionAnalysis) {
  const topEmotions = getTopEmotions(emotionAnalysis.overallEmotions || [], 5);

  const emotionBars = topEmotions.map(emotion => {
    const emoji = getEmotionEmoji(emotion.label);
    const barWidth = Math.round(emotion.score * 100);
    
    return {
      type: 'box',
      layout: 'vertical',
      margin: 'sm',
      spacing: 'xs',
      contents: [
        {
          type: 'box',
          layout: 'baseline',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: `${emoji} ${emotion.labelZhTw}`,
              size: 'sm',
              flex: 2,
            },
            {
              type: 'text',
              text: formatEmotionScore(emotion.score),
              size: 'xs',
              flex: 1,
              align: 'end',
              color: '#8B7D6B',
            },
          ],
        },
        {
          type: 'box',
          layout: 'vertical',
          width: '100%',
          backgroundColor: '#E0E0E0',
          height: '6px',
          cornerRadius: '3px',
          contents: [
            {
              type: 'box',
              layout: 'vertical',
              width: `${barWidth}%`,
              height: '100%',
              backgroundColor: '#8B7D6B',
              cornerRadius: '3px',
            },
          ],
        },
      ],
    };
  });

  return {
    type: 'flex',
    altText: '情緒分析報告',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🤍 情緒分析報告',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          ...emotionBars,
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: emotionAnalysis.summary || '整體情緒較為平靜。',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Format timestamp to readable format
 * @param {number} seconds - Seconds
 * @returns {string} Formatted time string
 */
function formatTimestamp(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Create an error message for users
 * @param {string} [customMessage] - Optional custom error message
 * @returns {Object} LINE Text Message
 */
export function createErrorMessage(customMessage = null) {
  const message = customMessage || '抱歉，系統暫時無法處理您的請求。🤍\n\n請稍後再試，或聯繫我們的社工師尋求協助。';
  
  return {
    type: 'text',
    text: message,
  };
}

/**
 * Create a legacy recording invitation Flex Message
 * @param {string} liffUrl - LIFF URL for legacy recording
 * @returns {Object} LINE Flex Message
 */
/**
 * Create speech input message (for Taiwanese/Hakka voice recognition)
 * @param {string} liffUrl - LIFF URL for speech recording page
 * @returns {Object} LINE Flex Message
 */
export function createSpeechInputMessage(liffUrl) {
  return {
    type: 'flex',
    altText: '語音輸入 - 台語/客語辨識',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕊️ 語音輸入',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '使用台語或客語進行語音輸入',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: '• 支援台語語音辨識',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 支援客語語音辨識',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 離線錄製，網路恢復後自動上傳',
                size: 'sm',
                color: '#666666',
              },
            ],
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'uri',
              label: '🎤 開始語音輸入',
              uri: liffUrl,
            },
            color: '#8B7D6B',
          },
        ],
        flex: 0,
      },
    },
  };
}

export function createLegacyRecordingMessage(liffUrl) {
  return {
    type: 'flex',
    altText: '永恆的道別 - 遺言錄製',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕊️ 永恆的道別',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '錄製您的遺言，留下永恆的回憶與愛',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: '• 選擇主題：感念篇、叮嚀篇、回憶篇',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 支援錄音與錄影模式',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 可暫停、重錄、儲存草稿',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 安全加密儲存，保護您的隱私',
                size: 'sm',
                color: '#666666',
              },
            ],
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'uri',
              label: '🎬 開始錄製',
              uri: liffUrl,
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}
/**
 * Create a patient information Flex Message
 * @param {Object} patient - FHIR Patient resource
 * @returns {Object} LINE Flex Message
 */
export function createPatientInfoMessage(patient) {
  const name = patient.name && patient.name[0] 
    ? (patient.name[0].text || `${patient.name[0].family || ''} ${patient.name[0].given?.join(' ') || ''}`.trim())
    : '資料暫無更新';
  
  const birthDate = patient.birthDate || '資料暫無更新';
  const gender = patient.gender === 'male' ? '男' : patient.gender === 'female' ? '女' : '資料暫無更新';
  
  return {
    type: 'flex',
    altText: '病患資訊',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '📋 病患資訊',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: `姓名：${name}`,
                size: 'md',
                wrap: true,
              },
              {
                type: 'text',
                text: `出生日期：${birthDate}`,
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: `性別：${gender}`,
                size: 'sm',
                color: '#666666',
              },
            ],
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}
/**
 * Create clinical condition selection menu
 * @returns {Object} LINE Flex Message with condition selection buttons
 */
export function createConditionSelectionMenu() {
  return {
    type: 'flex',
    altText: '請選擇臨床條件',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕯️ 臨床條件查詢',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '請選擇您想了解的臨床條件：',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '末期病人',
              data: 'condition=terminal',
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '不可逆昏迷',
              data: 'condition=irreversible-coma',
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '永久植物人狀態',
              data: 'condition=permanent-vegetative-state',
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '極重度失智',
              data: 'condition=severe-dementia',
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '其他條件',
              data: 'condition=other-conditions',
            },
            color: '#8B7D6B',
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create clinical condition Flex Message with decision rights matrix
 * @param {Object} condition - Clinical condition object
 * @param {Array|null} [legalResults=null] - Optional legal query results from RAG system
 * @returns {Object} LINE Flex Message (carousel with multiple bubbles)
 */
export function createClinicalConditionFlexMessage(condition, legalResults = null) {
  const { displayName, description, legalBasis, decisionRights, examples, id: conditionId } = condition;
  
  // Main condition information bubble
  const mainBubble = {
    type: 'bubble',
    header: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'text',
          text: `🕯️ ${displayName}`,
          weight: 'bold',
          size: 'xl',
          color: '#FFFFFF',
        },
      ],
      backgroundColor: '#8B7D6B',
      paddingAll: '20px',
    },
    body: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'text',
          text: '條件說明',
          weight: 'bold',
          size: 'md',
          margin: 'md',
        },
        {
          type: 'text',
          text: description,
          wrap: true,
          size: 'sm',
          margin: 'sm',
          color: '#666666',
        },
        {
          type: 'separator',
          margin: 'md',
        },
        {
          type: 'text',
          text: '法律依據',
          weight: 'bold',
          size: 'sm',
          margin: 'md',
        },
        {
          type: 'text',
          text: legalBasis,
          wrap: true,
          size: 'sm',
          margin: 'sm',
          color: '#666666',
        },
      ],
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      spacing: 'sm',
      contents: [
        {
          type: 'button',
          style: 'link',
          height: 'sm',
          action: {
            type: 'uri',
            label: '📞 聯繫社工師',
            uri: 'tel:+886-2-1234-5678',
          },
        },
      ],
      flex: 0,
    },
  };
  
  // Decision rights matrix bubble
  const rightsBubble = {
    type: 'bubble',
    header: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'text',
          text: '📊 決策權力矩陣',
          weight: 'bold',
          size: 'xl',
          color: '#FFFFFF',
        },
      ],
      backgroundColor: '#8B7D6B',
      paddingAll: '20px',
    },
    body: {
      type: 'box',
      layout: 'vertical',
      contents: [
        // Patient rights
        {
          type: 'box',
          layout: 'vertical',
          margin: 'md',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: '👤 病患',
              weight: 'bold',
              size: 'md',
            },
            {
              type: 'text',
              text: decisionRights.patient.canDecide ? '✅ 可決策' : '❌ 無法決策',
              size: 'sm',
              color: decisionRights.patient.canDecide ? '#4CAF50' : '#F44336',
            },
            {
              type: 'text',
              text: decisionRights.patient.description,
              wrap: true,
              size: 'sm',
              margin: 'sm',
              color: '#666666',
            },
            ...(decisionRights.patient.limitations && decisionRights.patient.limitations.length > 0
              ? [
                  {
                    type: 'text',
                    text: '限制：',
                    size: 'xs',
                    margin: 'sm',
                    color: '#999999',
                  },
                  ...decisionRights.patient.limitations.map(limitation => ({
                    type: 'text',
                    text: `• ${limitation}`,
                    wrap: true,
                    size: 'xs',
                    margin: 'xs',
                    color: '#999999',
                  })),
                ]
              : []),
          ],
        },
        {
          type: 'separator',
          margin: 'md',
        },
        // Family rights
        {
          type: 'box',
          layout: 'vertical',
          margin: 'md',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: '👨‍👩‍👧‍👦 家屬',
              weight: 'bold',
              size: 'md',
            },
            {
              type: 'text',
              text: decisionRights.family.canDecide ? '✅ 可決策' : '❌ 無法決策',
              size: 'sm',
              color: decisionRights.family.canDecide ? '#4CAF50' : '#F44336',
            },
            {
              type: 'text',
              text: decisionRights.family.description,
              wrap: true,
              size: 'sm',
              margin: 'sm',
              color: '#666666',
            },
            ...(decisionRights.family.requirements && decisionRights.family.requirements.length > 0
              ? [
                  {
                    type: 'text',
                    text: '條件：',
                    size: 'xs',
                    margin: 'sm',
                    color: '#999999',
                  },
                  ...decisionRights.family.requirements.map(req => ({
                    type: 'text',
                    text: `• ${req}`,
                    wrap: true,
                    size: 'xs',
                    margin: 'xs',
                    color: '#999999',
                  })),
                ]
              : []),
            ...(decisionRights.family.limitations && decisionRights.family.limitations.length > 0
              ? [
                  {
                    type: 'text',
                    text: '限制：',
                    size: 'xs',
                    margin: 'sm',
                    color: '#999999',
                  },
                  ...decisionRights.family.limitations.map(limitation => ({
                    type: 'text',
                    text: `• ${limitation}`,
                    wrap: true,
                    size: 'xs',
                    margin: 'xs',
                    color: '#999999',
                  })),
                ]
              : []),
          ],
        },
        {
          type: 'separator',
          margin: 'md',
        },
        // Healthcare provider
        {
          type: 'box',
          layout: 'vertical',
          margin: 'md',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: '🏥 醫療機構',
              weight: 'bold',
              size: 'md',
            },
            {
              type: 'text',
              text: '職責：',
              size: 'xs',
              margin: 'sm',
              color: '#999999',
            },
            ...decisionRights.healthcareProvider.responsibilities.map(resp => ({
              type: 'text',
              text: `• ${resp}`,
              wrap: true,
              size: 'xs',
              margin: 'xs',
              color: '#666666',
            })),
            ...(decisionRights.healthcareProvider.limitations && decisionRights.healthcareProvider.limitations.length > 0
              ? [
                  {
                    type: 'text',
                    text: '限制：',
                    size: 'xs',
                    margin: 'sm',
                    color: '#999999',
                  },
                  ...decisionRights.healthcareProvider.limitations.map(limitation => ({
                    type: 'text',
                    text: `• ${limitation}`,
                    wrap: true,
                    size: 'xs',
                    margin: 'xs',
                    color: '#999999',
                  })),
                ]
              : []),
          ],
        },
      ],
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      spacing: 'sm',
      contents: [
        {
          type: 'button',
          style: 'link',
          height: 'sm',
          action: {
            type: 'uri',
            label: '📞 聯繫社工師',
            uri: 'tel:+886-2-1234-5678',
          },
        },
      ],
      flex: 0,
    },
  };
  
  // Examples bubble
  const examplesBubble = {
    type: 'bubble',
    header: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'text',
          text: '📝 案例說明',
          weight: 'bold',
          size: 'xl',
          color: '#FFFFFF',
        },
      ],
      backgroundColor: '#8B7D6B',
      paddingAll: '20px',
    },
    body: {
      type: 'box',
      layout: 'vertical',
      contents: examples.slice(0, 2).flatMap((example, index) => [
        {
          type: 'text',
          text: `案例 ${index + 1}`,
          weight: 'bold',
          size: 'sm',
          margin: index === 0 ? 'md' : 'lg',
        },
        {
          type: 'text',
          text: `情境：${example.scenario}`,
          wrap: true,
          size: 'xs',
          margin: 'sm',
          color: '#666666',
        },
        {
          type: 'text',
          text: `決定：${example.decision}`,
          wrap: true,
          size: 'xs',
          margin: 'sm',
          color: '#666666',
        },
        {
          type: 'text',
          text: `結果：${example.outcome}`,
          wrap: true,
          size: 'xs',
          margin: 'sm',
          color: '#666666',
        },
        ...(example.note
          ? [
              {
                type: 'text',
                text: `💡 ${example.note}`,
                wrap: true,
                size: 'xs',
                margin: 'sm',
                color: '#8B7D6B',
              },
            ]
          : []),
        ...(index < examples.length - 1 && index < 1
          ? [
              {
                type: 'separator',
                margin: 'md',
              },
            ]
          : []),
      ]),
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      spacing: 'sm',
      contents: [
        {
          type: 'button',
          style: 'primary',
          height: 'sm',
          action: {
            type: 'postback',
            label: '📜 查看相關法律條文',
            data: `action=view_legal&conditionId=${conditionId}`,
          },
          color: '#8B7D6B',
        },
        {
          type: 'button',
          style: 'link',
          height: 'sm',
          action: {
            type: 'uri',
            label: '📞 諮詢社工師',
            uri: 'tel:+886-2-1234-5678',
          },
        },
      ],
      flex: 0,
    },
  };
  
  // If legal results are provided, add a legal documents preview bubble
  const bubbles = [mainBubble, rightsBubble, examplesBubble];
  
  if (legalResults && legalResults.length > 0) {
    // Add legal documents preview bubble
    const legalBubble = {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '📜 相關法律條文',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: `找到 ${legalResults.length} 筆相關法律條文：`,
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
          ...legalResults.slice(0, 3).map((result, index) => ({
            type: 'box',
            layout: 'vertical',
            margin: 'sm',
            spacing: 'xs',
            contents: [
              {
                type: 'text',
                text: `${index + 1}. ${result.articleReference}`,
                weight: 'bold',
                size: 'xs',
                color: '#8B7D6B',
              },
              {
                type: 'text',
                text: result.chunk.chunkText.length > 100
                  ? `${result.chunk.chunkText.substring(0, 100)}...`
                  : result.chunk.chunkText,
                wrap: true,
                size: 'xxs',
                margin: 'xs',
                color: '#999999',
              },
            ],
          })),
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '查看完整法律條文',
              data: `action=view_legal_full&conditionId=${conditionId}`,
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    };
    
    bubbles.push(legalBubble);
  }
  
  // Return carousel with multiple bubbles
  return {
    type: 'flex',
    altText: `${displayName} - 決策權力說明`,
    contents: {
      type: 'carousel',
      contents: bubbles,
    },
  };
}

/**
 * Create legacy notification message (sent to recipients)
 * @param {string} recordingId - Recording ID
 * @param {string} senderUserId - Sender's LINE User ID
 * @param {string} [filePath] - Optional file path for audio
 * @returns {Object} LINE Flex Message
 */
export function createLegacyNotificationMessage(recordingId, senderUserId, filePath = null) {
  // In a real implementation, you would fetch recording details here
  // For now, we'll create a generic message
  return {
    type: 'flex',
    altText: '您收到一份遺言訊息',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕯️ 永恆的道別',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '您收到一份重要的遺言訊息。',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'text',
            text: '這份訊息是預先錄製的，希望能在此時傳達給您。',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '請點擊下方按鈕聆聽遺言。',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'uri',
              label: '🎧 聆聽遺言',
              uri: filePath || `${process.env.APP_URL || 'https://taiwancares.com'}/legacy/${recordingId}`,
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create transcription completion notification message
 * @param {string} recordingId - Recording ID
 * @param {Object} result - Transcription result
 * @returns {Object} LINE Flex Message
 */
export function createTranscriptionCompleteMessage(recordingId, result) {
  const previewText = result.transcription?.formatted 
    ? truncateText(result.transcription.formatted, 100)
    : '轉錄已完成';
  
  return {
    type: 'flex',
    altText: '轉錄已完成',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '✅ 轉錄完成',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '您的遺言錄製已完成轉錄與情緒分析。',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '預覽：',
            weight: 'bold',
            size: 'sm',
            margin: 'md',
            color: '#8B7D6B',
          },
          {
            type: 'text',
            text: previewText,
            wrap: true,
            size: 'sm',
            margin: 'sm',
            color: '#666666',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '📝 查看完整轉錄',
              data: `action=view_transcription&recordingId=${recordingId}`,
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create audio processing complete notification message
 * @param {string} recordingId - Recording ID
 * @param {Object} processingMetrics - Processing metrics (noise reduction, quality improvement, etc.)
 * @param {string} processedFileUrl - URL to the processed file (optional)
 * @returns {Object} LINE Flex Message
 */
export function createAudioProcessingCompleteMessage(recordingId, processingMetrics, processedFileUrl = null) {
  const qualityScore = processingMetrics?.qualityImprovementScore 
    ? `${Math.round(processingMetrics.qualityImprovementScore * 100)}%`
    : '已改善';
  
  const noiseLevel = processingMetrics?.noiseReductionLevel || 'standard';
  const noiseLevelText = {
    'low': '輕微降噪',
    'standard': '標準降噪',
    'high': '強力降噪',
  }[noiseLevel] || '標準降噪';
  
  return {
    type: 'flex',
    altText: '音訊處理完成',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '✅ 音訊處理完成',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '您的錄音檔案已完成降噪與音質增強處理。',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'box',
            layout: 'vertical',
            spacing: 'sm',
            margin: 'md',
            contents: [
              {
                type: 'box',
                layout: 'horizontal',
                contents: [
                  {
                    type: 'text',
                    text: '音質改善：',
                    size: 'sm',
                    color: '#666666',
                    flex: 2,
                  },
                  {
                    type: 'text',
                    text: qualityScore,
                    size: 'sm',
                    color: '#8B7D6B',
                    weight: 'bold',
                    flex: 1,
                    align: 'end',
                  },
                ],
              },
              {
                type: 'box',
                layout: 'horizontal',
                contents: [
                  {
                    type: 'text',
                    text: '降噪等級：',
                    size: 'sm',
                    color: '#666666',
                    flex: 2,
                  },
                  {
                    type: 'text',
                    text: noiseLevelText,
                    size: 'sm',
                    color: '#8B7D6B',
                    weight: 'bold',
                    flex: 1,
                    align: 'end',
                  },
                ],
              },
            ],
          },
        ],
      },
      footer: processedFileUrl ? {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'uri',
              label: '🎧 聆聽處理後的檔案',
              uri: processedFileUrl,
            },
          },
        ],
        flex: 0,
      } : undefined,
    },
  };
}

/**
 * Create trigger setup confirmation message
 * @param {Object} trigger - Trigger object
 * @returns {Object} LINE Flex Message
 */
export function createTriggerConfirmationMessage(trigger) {
  return {
    type: 'flex',
    altText: '觸發設定確認',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '✅ 觸發設定完成',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '您的遺言已設定為定時發送：',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: `📅 發送時間：${formatTriggerDate(trigger.triggerDate)}`,
                size: 'sm',
                wrap: true,
              },
              {
                type: 'text',
                text: `👥 收件人：${trigger.recipientIds.length} 位`,
                size: 'sm',
                wrap: true,
              },
              {
                type: 'text',
                text: `📊 狀態：${getStatusDisplayText(trigger.status)}`,
                size: 'sm',
                wrap: true,
              },
            ],
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '查看所有觸發設定',
              data: `action=view_triggers`,
            },
            color: '#8B7D6B',
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create trigger status list message
 * @param {Array} triggers - Array of trigger objects
 * @returns {Object} LINE Flex Message (carousel)
 */
export function createTriggerStatusListMessage(triggers) {
  if (triggers.length === 0) {
    return {
      type: 'text',
      text: '您目前沒有設定任何觸發。\n\n使用「設定觸發」來建立新的定時發送設定。',
    };
  }
  
  const bubbles = triggers.map(trigger => ({
    type: 'bubble',
    header: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'text',
          text: `📅 ${formatTriggerDate(trigger.triggerDate)}`,
          weight: 'bold',
          size: 'md',
          color: '#FFFFFF',
        },
      ],
      backgroundColor: '#8B7D6B',
      paddingAll: '15px',
    },
    body: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          margin: 'md',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: `狀態：${getStatusDisplayText(trigger.status)}`,
              size: 'sm',
              wrap: true,
            },
            {
              type: 'text',
              text: `收件人：${trigger.recipientIds.length} 位`,
              size: 'sm',
              wrap: true,
              color: '#666666',
            },
            ...(trigger.sentAt ? [{
              type: 'text',
              text: `已發送：${formatTriggerDate(trigger.sentAt)}`,
              size: 'xs',
              wrap: true,
              color: '#999999',
            }] : []),
          ],
        },
      ],
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      spacing: 'sm',
      contents: [
        ...(trigger.status === 'pending' ? [{
          type: 'button',
          style: 'primary',
          height: 'sm',
          action: {
            type: 'postback',
            label: '取消觸發',
            data: `action=cancel_trigger&triggerId=${trigger.triggerId}`,
          },
          color: '#F44336',
        }] : []),
      ],
      flex: 0,
    },
  }));
  
  return {
    type: 'flex',
    altText: '觸發設定列表',
    contents: {
      type: 'carousel',
      contents: bubbles,
    },
  };
}

/**
 * Create trigger setup form message
 * @returns {Object} LINE Flex Message
 */
export function createTriggerSetupFormMessage() {
  return {
    type: 'flex',
    altText: '設定遺言觸發',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕯️ 設定遺言觸發',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '您可以設定在特定日期自動發送遺言給指定收件人。',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '請依序提供以下資訊：',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: '1. 錄製 ID（遺言錄製的編號）',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '2. 發送日期（格式：YYYY-MM-DD HH:mm）',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '3. 收件人 LINE User ID（可多個，用逗號分隔）',
                size: 'sm',
                color: '#666666',
              },
            ],
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '開始設定',
              data: 'action=setup_trigger',
            },
            color: '#8B7D6B',
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create ethnic background selection message
 * @returns {Object} LINE Flex Message
 */
/**
 * Create ethnic background selection message with optimized UX
 * Includes context explanation, optional emphasis, and "稍後再說" / "不想回答" options
 * @returns {Object} LINE Flex Message
 */
export function createEthnicBackgroundSelectionMessage() {
  return {
    type: 'flex',
    altText: '請選擇您的族群背景（可選）',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🤍 族群背景',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '為了提供更符合您文化背景的服務建議，我們想了解您的族群背景。',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'text',
            text: '例如，我們可以在適當時機提供相關的喪葬習俗建議。',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '這是可選的，您可以選擇不回答。🤍',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#888888',
            style: 'italic',
          },
          {
            type: 'text',
            text: '請選擇您的族群背景：',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '原住民',
              data: 'ethnic=indigenous',
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '新住民',
              data: 'ethnic=new_immigrant',
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '客家',
              data: 'ethnic=hakka',
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '閩南',
              data: 'ethnic=minnan',
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '稍後再說',
              data: 'action=ethnic_skip&type=remind',
            },
            color: '#CCCCCC',
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'postback',
              label: '不想回答',
              data: 'action=ethnic_skip&type=dismiss',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create ethnic custom prompt message
 * @param {Object} prompt - Proactive prompt data
 * @param {Object} [customsData] - Optional customs data for detailed view
 * @returns {Object} LINE Flex Message
 */
export function createEthnicCustomPromptMessage(prompt, customsData = null) {
  const bodyContents = [
    {
      type: 'text',
      text: prompt.content,
      wrap: true,
      size: 'md',
      margin: 'md',
    },
  ];
  
  // Add detailed customs if available
  if (customsData?.ethnicGroup) {
    const group = customsData.ethnicGroup;
    bodyContents.push({
      type: 'separator',
      margin: 'md',
    });
    
    const highImportanceCustoms = group.customs.filter(c => c.importance === 'high');
    if (highImportanceCustoms.length > 0) {
      bodyContents.push({
        type: 'text',
        text: '重要事項：',
        weight: 'bold',
        size: 'sm',
        margin: 'sm',
        color: '#666666',
      });
    }
  }
  
  return {
    type: 'flex',
    altText: '族群喪葬習俗提醒',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🤍 文化習俗提醒',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: bodyContents,
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '查看完整習俗',
              data: `action=view_customs&promptId=${prompt.promptId}`,
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'postback',
              label: '暫時跳過',
              data: `action=dismiss_prompt&promptId=${prompt.promptId}`,
            },
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create religious guideline prompt message
 * @param {Object} prompt - Proactive prompt data
 * @param {Object} [guideline] - Optional religious guideline data
 * @returns {Object} LINE Flex Message
 */
export function createReligiousGuidelinePromptMessage(prompt, guideline = null) {
  const bodyContents = [
    {
      type: 'text',
      text: prompt.content,
      wrap: true,
      size: 'md',
      margin: 'md',
    },
  ];
  
  if (guideline && guideline.specificRequirements && guideline.specificRequirements.length > 0) {
    bodyContents.push({
      type: 'text',
      text: '📋 重要事項：',
      weight: 'bold',
      size: 'sm',
      margin: 'md',
    });
    
    guideline.specificRequirements.slice(0, 3).forEach(req => {
      bodyContents.push({
        type: 'text',
        text: `• ${req}`,
        wrap: true,
        size: 'sm',
        margin: 'sm',
        color: '#666666',
      });
    });
  }
  
  return {
    type: 'flex',
    altText: '宗教習俗提醒',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕯️ 宗教習俗提醒',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: bodyContents,
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'postback',
              label: '暫時跳過',
              data: `action=dismiss_prompt&promptId=${prompt.promptId}`,
            },
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create detailed ethnic customs message
 * @param {Object} customsData - Customs data from getCustomsForProfile
 * @returns {Object} LINE Flex Message (carousel)
 */
export function createDetailedEthnicCustomsMessage(customsData) {
  const bubbles = [];
  
  // Ethnic group customs bubble
  if (customsData.ethnicGroup) {
    const group = customsData.ethnicGroup;
    const customsList = group.customs.map(custom => {
      const items = [
        {
          type: 'text',
          text: custom.custom,
          weight: 'bold',
          size: 'md',
          margin: 'md',
        },
        {
          type: 'text',
          text: custom.description,
          wrap: true,
          size: 'sm',
          margin: 'sm',
          color: '#666666',
        },
      ];
      
      if (custom.timing) {
        items.push({
          type: 'text',
          text: `⏰ 時機：${custom.timing}`,
          size: 'xs',
          margin: 'sm',
          color: '#8B7D6B',
        });
      }
      
      if (custom.examples && custom.examples.length > 0) {
        items.push({
          type: 'text',
          text: '📋 範例：',
          size: 'xs',
          margin: 'sm',
          color: '#999999',
        });
        custom.examples.slice(0, 3).forEach(example => {
          items.push({
            type: 'text',
            text: `• ${example}`,
            wrap: true,
            size: 'xs',
            margin: 'xs',
            color: '#666666',
          });
        });
      }
      
      return items;
    }).flat();
    
    bubbles.push({
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: `🤍 ${group.name} 喪葬習俗`,
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: customsList,
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    });
  }
  
  // Religious guideline bubble
  if (customsData.religiousGuideline) {
    const guideline = customsData.religiousGuideline;
    const guidelineContents = [
      {
        type: 'text',
        text: `🕯️ ${guideline.name} 習俗指南`,
        weight: 'bold',
        size: 'md',
        margin: 'md',
      },
      {
        type: 'text',
        text: `⏰ 大體停放時間：${guideline.bodyStorageTime}`,
        size: 'sm',
        margin: 'sm',
        color: '#666666',
      },
    ];
    
    if (guideline.specificRequirements && guideline.specificRequirements.length > 0) {
      guidelineContents.push({
        type: 'separator',
        margin: 'md',
      });
      guidelineContents.push({
        type: 'text',
        text: '📋 重要事項：',
        weight: 'bold',
        size: 'sm',
        margin: 'md',
      });
      guideline.specificRequirements.forEach(req => {
        guidelineContents.push({
          type: 'text',
          text: `• ${req}`,
          wrap: true,
          size: 'sm',
          margin: 'sm',
          color: '#666666',
        });
      });
    }
    
    bubbles.push({
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: `🕯️ ${guideline.name} 習俗`,
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: guidelineContents,
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    });
  }
  
  if (bubbles.length === 0) {
    return {
      type: 'text',
      text: '目前沒有相關的習俗資料。',
    };
  }
  
  return {
    type: 'flex',
    altText: '族群喪葬習俗詳細資訊',
    contents: {
      type: 'carousel',
      contents: bubbles,
    },
  };
}


/**
 * Create a legal query result Flex Message
 * @param {Array<Object>} results - Array of legal query results
 * @param {string} query - Original user query
 * @returns {Object} LINE Flex Message (Carousel if multiple results, Bubble if single)
 */
export function createLegalQueryMessage(results, query) {
  if (!results || results.length === 0) {
    return {
      type: 'text',
      text: '我理解您想了解相關法律條文的心情。🤍\n\n很抱歉，我目前找不到與「' + query + '」直接相關的條文。\n\n建議您：\n• 嘗試使用不同的關鍵字\n• 或直接告訴我您的具體問題\n• 也可以聯繫我們的社工師，他們會很樂意協助您',
      quickReply: {
        items: [
          {
            type: 'action',
            action: {
              type: 'message',
              label: '📋 病人自主權利法',
              text: '病人自主權利法',
            },
          },
          {
            type: 'action',
            action: {
              type: 'message',
              label: '📋 安寧緩和醫療條例',
              text: '安寧緩和醫療條例',
            },
          },
          {
            type: 'action',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
      },
    };
  }

  // If only one result, return a single bubble with conversational intro
  if (results.length === 1) {
    const result = results[0];
    const confidence = Math.round(result.similarity * 100);
    
    return {
      type: 'flex',
      altText: `法律查詢結果：${result.articleReference}`,
      contents: {
        type: 'bubble',
        header: {
          type: 'box',
          layout: 'vertical',
          contents: [
            {
              type: 'text',
              text: '📜 法律條文',
              weight: 'bold',
              size: 'xl',
              color: '#FFFFFF',
            },
          ],
          backgroundColor: '#8B7D6B',
          paddingAll: '20px',
        },
        body: {
          type: 'box',
          layout: 'vertical',
          contents: [
            {
              type: 'text',
              text: `我為您找到了相關的法律條文。🤍\n\n這應該能幫助您了解「${query}」的相關規定：`,
              wrap: true,
              size: 'sm',
              margin: 'md',
              color: '#666666',
            },
            {
              type: 'separator',
              margin: 'md',
            },
            {
              type: 'text',
              text: result.articleReference,
              weight: 'bold',
              size: 'md',
              color: '#8B7D6B',
              margin: 'md',
            },
            {
              type: 'separator',
              margin: 'sm',
            },
            {
              type: 'text',
              text: result.chunk.chunkText,
              wrap: true,
              size: 'sm',
              margin: 'md',
              color: '#666666',
            },
            {
              type: 'box',
              layout: 'baseline',
              margin: 'md',
              spacing: 'sm',
              contents: [
                {
                  type: 'text',
                  text: '相關度：',
                  size: 'xs',
                  color: '#999999',
                  flex: 0,
                },
                {
                  type: 'text',
                  text: `${confidence}%`,
                  size: 'xs',
                  color: '#8B7D6B',
                  weight: 'bold',
                  flex: 0,
                },
              ],
            },
          ],
        },
        footer: {
          type: 'box',
          layout: 'vertical',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: '如果您還有其他問題，隨時告訴我。我會盡力協助您。🤍',
              wrap: true,
              size: 'xs',
              color: '#999999',
              margin: 'md',
            },
            {
              type: 'button',
              style: 'link',
              height: 'sm',
              action: {
                type: 'uri',
                label: '📞 聯繫社工師',
                uri: 'tel:+886-2-1234-5678',
              },
            },
          ],
          flex: 0,
        },
      },
      quickReply: {
        items: [
          {
            type: 'action',
            action: {
              type: 'message',
              label: '❓ 還有問題',
              text: '法律查詢',
            },
          },
          {
            type: 'action',
            action: {
              type: 'message',
              label: '📋 其他條文',
              text: '查詢法律',
            },
          },
        ],
      },
    };
  }

  // Multiple results - use carousel
  const bubbles = results.map((result, index) => {
    const confidence = Math.round(result.similarity * 100);
    const truncatedText = result.chunk.chunkText.length > 200
      ? result.chunk.chunkText.substring(0, 200) + '...'
      : result.chunk.chunkText;

    return {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: `📜 結果 ${index + 1}`,
            weight: 'bold',
            size: 'lg',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '15px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: result.articleReference,
            weight: 'bold',
            size: 'sm',
            color: '#8B7D6B',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'sm',
          },
          {
            type: 'text',
            text: truncatedText,
            wrap: true,
            size: 'xs',
            margin: 'md',
            color: '#666666',
          },
          {
            type: 'box',
            layout: 'baseline',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: '相關度：',
                size: 'xxs',
                color: '#999999',
                flex: 0,
              },
              {
                type: 'text',
                text: `${confidence}%`,
                size: 'xxs',
                color: '#8B7D6B',
                weight: 'bold',
                flex: 0,
              },
            ],
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    };
  });

  return {
    type: 'flex',
    altText: `找到 ${results.length} 筆相關法律條文`,
    contents: {
      type: 'carousel',
      contents: bubbles,
    },
  };
}

/**
 * Create a reminder message for legacy triggers
 * @param {Object} params - Reminder message parameters
 * @param {string|Date} params.triggerDate - Trigger date
 * @param {string} params.reminderType - '7d', '3d', or '1d'
 * @param {string} params.recordingId - Recording ID
 * @param {string} params.recipientRole - 'gatekeeper', 'family', or 'recorder'
 * @param {string} [params.recipientName] - Recipient name (optional)
 * @returns {Object} LINE Flex Message
 */
export function createReminderMessage({ triggerDate, reminderType, recordingId, recipientRole, recipientName }) {
  const days = parseInt(reminderType);
  const formattedDate = formatTriggerDate(triggerDate);
  
  let title = '';
  let subtitle = '';
  let preparationTips = [];
  
  if (days === 7) {
    title = '📅 一週後提醒';
    subtitle = '遺言將在 7 天後發送';
    preparationTips = [
      '您可以開始準備接收這份重要的訊息',
      '建議找一個安靜、適合的環境',
      '可以與家人一起準備'
    ];
  } else if (days === 3) {
    title = '📅 三天後提醒';
    subtitle = '遺言將在 3 天後發送';
    preparationTips = [
      '請準備好接收這份重要的訊息',
      '建議找一個安靜、適合的環境',
      '可以與家人一起準備'
    ];
  } else if (days === 1) {
    title = '📅 明天提醒';
    subtitle = '遺言將在明天發送';
    preparationTips = [
      '請確認您明天能夠接收這份重要的訊息',
      '建議找一個安靜、適合的環境',
      '可以與家人一起準備'
    ];
  } else {
    title = '📅 提醒';
    subtitle = '遺言即將發送';
    preparationTips = [
      '請準備好接收這份重要的訊息',
      '建議找一個安靜、適合的環境'
    ];
  }
  
  const roleText = recipientRole === 'gatekeeper' ? '（守門人）' : '';
  const nameText = recipientName ? ` ${recipientName}` : '';
  
  return {
    type: 'flex',
    altText: `${title} - 遺言發送提醒`,
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: title,
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: `🕯️ ${subtitle}`,
            wrap: true,
            size: 'md',
            margin: 'md',
            weight: 'bold',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: `📅 發送時間：${formattedDate}`,
                size: 'sm',
                wrap: true,
              },
              {
                type: 'text',
                text: `👤 收件人：${nameText}${roleText}`,
                size: 'sm',
                wrap: true,
                color: '#666666',
              },
            ],
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '💡 準備事項：',
            weight: 'bold',
            size: 'sm',
            margin: 'md',
          },
          ...preparationTips.map(tip => ({
            type: 'text',
            text: `• ${tip}`,
            wrap: true,
            size: 'sm',
            margin: 'xs',
            color: '#666666',
          })),
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create a message prompting user to query legal documents
 * @returns {Object} LINE Flex Message
 */
export function createLegalQueryPrompt() {
  return {
    type: 'text',
    text: '您好，我是您的法律查詢助手。🤍\n\n我可以協助您了解以下法律條文：\n\n📜 《病人自主權利法》\n📜 《安寧緩和醫療條例》\n\n請點擊下方選項，或直接告訴我您想了解的問題。',
    quickReply: {
      items: [
        {
          type: 'action',
          action: {
            type: 'message',
            label: '📋 病人自主權利法',
            text: '病人自主權利法',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '📋 安寧緩和醫療條例',
            text: '安寧緩和醫療條例',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '❓ 預立醫療決定',
            text: '預立醫療決定',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '❓ 不施行心肺復甦術',
            text: '不施行心肺復甦術',
          },
        },
        {
          type: 'action',
          action: {
            type: 'message',
            label: '❓ 末期病患決策權',
            text: '末期病患的決策權力',
          },
        },
        {
          type: 'action',
          action: {
            type: 'uri',
            label: '📞 聯繫社工師',
            uri: 'tel:+886-2-1234-5678',
          },
        },
      ],
    },
  };
}

/**
 * Create mediation result Flex Message
 * @param {Object} mediationResult - Mediation result object
 * @param {string} mediationId - Mediation ID
 * @returns {Object} LINE Flex Message (carousel)
 */
export function createMediationResultMessage(mediationResult, mediationId, patientId = null) {
  const { prognosisData, optionsComparison, disclaimer, socialWorkerContact, legalReferences } = mediationResult;
  const bubbles = [];

  // Prognosis data bubble
  if (prognosisData && prognosisData.summary) {
    const prognosisContents = [
      {
        type: 'text',
        text: '📊 醫療預後數據',
        weight: 'bold',
        size: 'md',
        margin: 'md',
      },
      {
        type: 'separator',
        margin: 'sm',
      },
      {
        type: 'text',
        text: prognosisData.summary,
        wrap: true,
        size: 'sm',
        margin: 'md',
        color: '#666666',
      },
    ];

    if (prognosisData.guidelineSummary) {
      prognosisContents.push({
        type: 'separator',
        margin: 'md',
      });
      prognosisContents.push({
        type: 'text',
        text: '📜 相關醫療指引：',
        weight: 'bold',
        size: 'sm',
        margin: 'md',
      });
      prognosisContents.push({
        type: 'text',
        text: prognosisData.guidelineSummary.substring(0, 200) + '...',
        wrap: true,
        size: 'xs',
        margin: 'sm',
        color: '#666666',
      });
    }

    bubbles.push({
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '📊 醫療預後數據',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: prognosisContents,
      },
    });
  }

  // Legal references bubble (if available)
  if (legalReferences && legalReferences.length > 0) {
    const legalContents = [
      {
        type: 'text',
        text: '📚 相關法律條文',
        weight: 'bold',
        size: 'md',
        margin: 'md',
      },
      {
        type: 'separator',
        margin: 'sm',
      },
    ];

    legalReferences.forEach((ref, index) => {
      if (index > 0) {
        legalContents.push({
          type: 'separator',
          margin: 'md',
        });
      }

      const lawDisplayName = ref.lawName === 'PatientAutonomyAct' 
        ? '病人自主權利法' 
        : ref.lawName === 'HospicePalliativeCareAct'
        ? '安寧緩和醫療條例'
        : ref.lawName;

      legalContents.push({
        type: 'text',
        text: `${lawDisplayName} 第 ${ref.articleNumber} 條`,
        weight: 'bold',
        size: 'sm',
        margin: 'md',
        color: '#8B7D6B',
      });

      if (ref.excerpt) {
        const excerptText = ref.excerpt.length > 150 
          ? ref.excerpt.substring(0, 150) + '...'
          : ref.excerpt;
        legalContents.push({
          type: 'text',
          text: excerptText,
          wrap: true,
          size: 'xs',
          margin: 'sm',
          color: '#666666',
        });
      }
    });

    bubbles.push({
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '📚 相關法律條文',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: legalContents,
      },
    });
  }

  // Options comparison bubble
  if (optionsComparison && optionsComparison.options && optionsComparison.comparison) {
    const comparisonContents = [
      {
        type: 'text',
        text: '🕯️ 緩和醫療選項對比',
        weight: 'bold',
        size: 'md',
        margin: 'md',
      },
      {
        type: 'separator',
        margin: 'sm',
      },
    ];

    // Add each option
    optionsComparison.options.forEach((option, index) => {
      if (index > 0) {
        comparisonContents.push({
          type: 'separator',
          margin: 'md',
        });
      }

      comparisonContents.push({
        type: 'text',
        text: `${index + 1}. ${option.name}`,
        weight: 'bold',
        size: 'sm',
        margin: 'md',
        color: '#8B7D6B',
      });
      comparisonContents.push({
        type: 'text',
        text: option.description,
        wrap: true,
        size: 'xs',
        margin: 'sm',
        color: '#666666',
      });

      // Add key dimensions
      const dimensions = ['painControl', 'qualityOfLife', 'familyBurden'];
      dimensions.forEach(dim => {
        const level = option[dim];
        const levelText = level === 'high' ? '高' : level === 'medium' ? '中' : '低';
        comparisonContents.push({
          type: 'box',
          layout: 'baseline',
          margin: 'xs',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: getDimensionName(dim) + '：',
              size: 'xxs',
              flex: 2,
              color: '#999999',
            },
            {
              type: 'text',
              text: levelText,
              size: 'xxs',
              flex: 1,
              align: 'end',
              color: '#8B7D6B',
            },
          ],
        });
      });
    });

    bubbles.push({
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕯️ 選項對比',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: comparisonContents,
      },
    });
  }

  // Disclaimer bubble
  bubbles.push({
    type: 'bubble',
    header: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'text',
          text: '⚠️ 重要提醒',
          weight: 'bold',
          size: 'xl',
          color: '#FFFFFF',
        },
      ],
      backgroundColor: '#F44336',
      paddingAll: '20px',
    },
    body: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'text',
          text: disclaimer || '此資訊僅供參考，不應取代專業醫療建議。所有醫療決策應與醫療團隊充分討論後做出。',
          wrap: true,
          size: 'sm',
          margin: 'md',
          color: '#666666',
        },
      ],
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      spacing: 'sm',
      contents: [
        {
          type: 'button',
          style: 'primary',
          height: 'sm',
          action: {
            type: 'uri',
            label: '📞 聯繫社工師',
            uri: socialWorkerContact?.contactUrl || 'tel:+886-2-1234-5678',
          },
          color: '#8B7D6B',
        },
        ...(patientId ? [{
          type: 'button',
          style: 'link',
          height: 'sm',
          action: {
            type: 'postback',
            label: '📊 查看週報趨勢',
            data: `action=weekly_report&patientId=${patientId}`,
          },
        }] : []),
        {
          type: 'button',
          style: 'link',
          height: 'sm',
          action: {
            type: 'postback',
            label: '記錄我的選擇',
            data: `action=log_mediation_selection&mediationId=${mediationId}${patientId ? `&patientId=${patientId}` : ''}&triggeredBy=user_request`,
          },
        },
      ],
      flex: 0,
    },
  });

  return {
    type: 'flex',
    altText: '中立調解結果',
    contents: {
      type: 'carousel',
      contents: bubbles,
    },
  };
}

/**
 * Get dimension name in Chinese
 * @param {string} dimensionId - Dimension ID
 * @returns {string} Dimension name
 */
function getDimensionName(dimensionId) {
  const names = {
    painControl: '疼痛控制',
    qualityOfLife: '生活品質',
    expectedDuration: '預期時間',
    familyBurden: '家屬負擔',
  };
  return names[dimensionId] || dimensionId;
}

/**
 * Create mediation prompt message (when conflict is detected)
 * @returns {Object} LINE Flex Message
 */
export function createMediationPromptMessage() {
  return {
    type: 'flex',
    altText: '需要調解協助嗎？',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🤍 中立調解服務',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '我注意到您可能遇到意見分歧的情況。',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'text',
            text: '我可以為您提供：',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: '• 醫療預後數據查詢',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 緩和醫療選項對比',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 客觀資訊協助決策',
                size: 'sm',
                color: '#666666',
              },
            ],
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '需要調解協助',
              data: 'action=request_mediation',
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 直接聯繫社工師',
              uri: 'tel:+886-2-1234-5678',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create weekly report Flex Message
 * @param {Object} report - Weekly report object
 * @returns {Object} LINE Flex Message (carousel)
 */
export function createWeeklyReportMessage(report) {
  const { patientName, weekStartDate, weekEndDate, painObservations, moodObservations, summary } = report;
  
  const bubbles = [];
  
  // Header bubble with summary
  const headerBubble = {
    type: 'bubble',
    header: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'text',
          text: '📊 週報',
          weight: 'bold',
          size: 'xl',
          color: '#FFFFFF',
        },
        {
          type: 'text',
          text: `${weekStartDate} ~ ${weekEndDate}`,
          size: 'sm',
          color: '#FFFFFF',
          margin: 'sm',
        },
      ],
      backgroundColor: '#8B7D6B',
      paddingAll: '20px',
    },
    body: {
      type: 'box',
      layout: 'vertical',
      contents: [
        {
          type: 'text',
          text: `病患：${patientName}`,
          weight: 'bold',
          size: 'md',
          margin: 'md',
        },
        {
          type: 'separator',
          margin: 'md',
        },
        {
          type: 'text',
          text: '📈 疼痛評估',
          weight: 'bold',
          size: 'sm',
          margin: 'md',
          color: '#8B7D6B',
        },
        {
          type: 'box',
          layout: 'baseline',
          margin: 'sm',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: '平均：',
              size: 'sm',
              flex: 1,
              color: '#666666',
            },
            {
              type: 'text',
              text: `${summary.avgPain.toFixed(1)} / 10`,
              size: 'sm',
              flex: 1,
              weight: 'bold',
              color: summary.avgPain >= 7 ? '#F44336' : summary.avgPain >= 4 ? '#FF9800' : '#4CAF50',
            },
          ],
        },
        {
          type: 'box',
          layout: 'baseline',
          margin: 'sm',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: '最高：',
              size: 'sm',
              flex: 1,
              color: '#666666',
            },
            {
              type: 'text',
              text: `${summary.maxPain} / 10`,
              size: 'sm',
              flex: 1,
              weight: 'bold',
            },
          ],
        },
        {
          type: 'box',
          layout: 'baseline',
          margin: 'sm',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: '最低：',
              size: 'sm',
              flex: 1,
              color: '#666666',
            },
            {
              type: 'text',
              text: `${summary.minPain} / 10`,
              size: 'sm',
              flex: 1,
              weight: 'bold',
            },
          ],
        },
        {
          type: 'box',
          layout: 'baseline',
          margin: 'sm',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: '趨勢：',
              size: 'sm',
              flex: 1,
              color: '#666666',
            },
            {
              type: 'text',
              text: summary.painTrend === 'increasing' ? '📈 上升' : 
                    summary.painTrend === 'decreasing' ? '📉 下降' : '➡️ 穩定',
              size: 'sm',
              flex: 1,
              weight: 'bold',
              color: summary.painTrend === 'increasing' ? '#F44336' : 
                     summary.painTrend === 'decreasing' ? '#4CAF50' : '#666666',
            },
          ],
        },
        {
          type: 'separator',
          margin: 'md',
        },
        {
          type: 'text',
          text: '🤍 心情評估',
          weight: 'bold',
          size: 'sm',
          margin: 'md',
          color: '#8B7D6B',
        },
        {
          type: 'text',
          text: summary.moodSummary,
          wrap: true,
          size: 'sm',
          margin: 'sm',
          color: '#666666',
        },
        // Add clinical conditions if available
        ...(report.clinicalConditions && report.clinicalConditions.length > 0 ? [
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '🏥 臨床條件',
            weight: 'bold',
            size: 'sm',
            margin: 'md',
            color: '#8B7D6B',
          },
          {
            type: 'text',
            text: report.clinicalConditions.map(c => c.display).join('、'),
            wrap: true,
            size: 'sm',
            margin: 'sm',
            color: '#666666',
          },
        ] : []),
      ],
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      spacing: 'sm',
      contents: [
        ...(report.mediationSuggestions && report.mediationSuggestions.length > 0 ? [{
          type: 'button',
          style: 'secondary',
          height: 'sm',
          action: {
            type: 'postback',
            label: '🤝 需要調解協助',
            data: `action=mediation&patientId=${report.patientId}&trigger=weekly_report`,
          },
          color: '#8B7D6B',
        }] : []),
        {
          type: 'button',
          style: 'link',
          height: 'sm',
          action: {
            type: 'uri',
            label: '📞 聯繫醫療團隊',
            uri: 'tel:+886-2-1234-5678',
          },
        },
      ],
      flex: 0,
    },
  };
  
  bubbles.push(headerBubble);
  
  // Pain trend chart bubble (text-based chart)
  if (painObservations.length > 0) {
    const chartBubble = {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '📈 疼痛趨勢圖',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: painObservations
          .sort((a, b) => new Date(a.effectiveDateTime) - new Date(b.effectiveDateTime))
          .slice(-7)
          .map((obs) => {
            const date = new Date(obs.effectiveDateTime);
            const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;
            const barLength = Math.round(obs.value * 2);
            const bar = '█'.repeat(barLength) + '░'.repeat(20 - barLength);
            
            return {
              type: 'box',
              layout: 'baseline',
              margin: 'xs',
              spacing: 'xs',
              contents: [
                {
                  type: 'text',
                  text: dateStr,
                  size: 'xxs',
                  flex: 0,
                  color: '#999999',
                  wrap: true,
                },
                {
                  type: 'text',
                  text: `${bar} ${obs.value.toFixed(1)}`,
                  size: 'xxs',
                  flex: 1,
                  color: obs.value >= 7 ? '#F44336' : obs.value >= 4 ? '#FF9800' : '#4CAF50',
                  wrap: false,
                },
              ],
            };
          }),
      },
    };
    
    bubbles.push(chartBubble);
  }
  
  // Recommendations bubble
  if (summary.recommendations && summary.recommendations.length > 0) {
    const recommendationsBubble = {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '💡 建議',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: summary.recommendations.map((rec, index) => ({
          type: 'box',
          layout: 'baseline',
          margin: index === 0 ? 'md' : 'sm',
          spacing: 'sm',
          contents: [
            {
              type: 'text',
              text: '•',
              size: 'sm',
              flex: 0,
              color: '#8B7D6B',
            },
            {
              type: 'text',
              text: rec,
              wrap: true,
              size: 'sm',
              flex: 1,
              color: '#666666',
            },
          ],
        })),
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📞 聯繫醫療團隊',
              uri: 'tel:+886-2-1234-5678',
            },
            color: '#8B7D6B',
          },
        ],
        flex: 0,
      },
    };
    
    bubbles.push(recommendationsBubble);
  }
  
  // If no data available
  if (painObservations.length === 0 && moodObservations.length === 0) {
    return {
      type: 'flex',
      altText: '週報 - 資料暫無更新',
      contents: {
        type: 'bubble',
        header: {
          type: 'box',
          layout: 'vertical',
          contents: [
            {
              type: 'text',
              text: '📊 週報',
              weight: 'bold',
              size: 'xl',
              color: '#FFFFFF',
            },
          ],
          backgroundColor: '#8B7D6B',
          paddingAll: '20px',
        },
        body: {
          type: 'box',
          layout: 'vertical',
          contents: [
            {
              type: 'text',
              text: `病患：${patientName}`,
              weight: 'bold',
              size: 'md',
              margin: 'md',
            },
            {
              type: 'text',
              text: `${weekStartDate} ~ ${weekEndDate}`,
              size: 'sm',
              color: '#666666',
              margin: 'sm',
            },
            {
              type: 'separator',
              margin: 'md',
            },
            {
              type: 'text',
              text: '過去一週沒有觀察資料。',
              wrap: true,
              size: 'md',
              margin: 'md',
              color: '#666666',
            },
          ],
        },
        footer: {
          type: 'box',
          layout: 'vertical',
          spacing: 'sm',
          contents: [
            {
              type: 'button',
              style: 'link',
              height: 'sm',
              action: {
                type: 'uri',
                label: '📞 聯繫醫療團隊',
                uri: 'tel:+886-2-1234-5678',
              },
            },
          ],
          flex: 0,
        },
      },
    };
  }
  
  return {
    type: 'flex',
    altText: `週報 - ${patientName} (${weekStartDate} ~ ${weekEndDate})`,
    contents: {
      type: 'carousel',
      contents: bubbles,
    },
  };
}

/**
 * Create a memoir question card
 * @param {Object} question - Question object with text and order
 * @param {number} currentIndex - Current question index (0-based)
 * @param {number} totalQuestions - Total number of questions
 * @returns {Object} LINE Flex Message
 */
export function createMemoirQuestionCard(question, currentIndex = 0, totalQuestions = 8) {
  return {
    type: 'flex',
    altText: `回憶錄問題 ${currentIndex + 1}/${totalQuestions}`,
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '📝 人生回憶錄',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
          {
            type: 'text',
            text: `問題 ${currentIndex + 1}/${totalQuestions}`,
            size: 'sm',
            color: '#FFFFFF',
            margin: 'sm',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: question.text,
            wrap: true,
            size: 'md',
            margin: 'md',
            weight: 'bold',
          },
          {
            type: 'separator',
            margin: 'lg',
          },
          {
            type: 'text',
            text: '💭 請分享您的想法，可以使用文字或語音回答',
            wrap: true,
            size: 'sm',
            margin: 'md',
            color: '#666666',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '⏭️ 跳過此題',
              data: JSON.stringify({
                action: 'memoir_skip',
                questionId: question.id,
              }),
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create a funeral style selection card
 * @param {Array} styles - Array of funeral style options
 * @returns {Object} LINE Flex Message
 */
export function createFuneralStyleSelectionCard(styles) {
  const styleButtons = styles.map((style) => ({
    type: 'button',
    style: 'primary',
    height: 'sm',
    action: {
      type: 'postback',
      label: style.label,
      data: JSON.stringify({
        action: 'funeral_style_select',
        style: style.value,
      }),
    },
    margin: 'sm',
  }));

  return {
    type: 'flex',
    altText: '選擇告別式風格',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕯️ 告別式風格選擇',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '請選擇您希望的告別式風格：',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'lg',
          },
          ...styles.map((style) => ({
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            contents: [
              {
                type: 'text',
                text: style.label,
                weight: 'bold',
                size: 'md',
                margin: 'sm',
              },
              {
                type: 'text',
                text: style.description,
                wrap: true,
                size: 'sm',
                color: '#666666',
                margin: 'xs',
              },
            ],
          })),
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: styleButtons,
        flex: 0,
      },
    },
  };
}

/**
 * Create a digital legacy guide card
 * @param {Array} platforms - Array of platform options
 * @param {Array} actions - Array of action preference options
 * @returns {Object} LINE Flex Message
 */
export function createDigitalLegacyGuideCard(platforms, actions) {
  return {
    type: 'flex',
    altText: '數位遺產處理指引',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '📱 數位遺產處理',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '您可以記錄社群帳號資訊，並選擇身後處理方式：',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'lg',
          },
          {
            type: 'text',
            text: '📌 處理選項：',
            weight: 'bold',
            size: 'sm',
            margin: 'md',
          },
          ...actions.map((action) => ({
            type: 'box',
            layout: 'vertical',
            margin: 'sm',
            contents: [
              {
                type: 'text',
                text: `• ${action.label}`,
                size: 'sm',
                margin: 'xs',
              },
              {
                type: 'text',
                text: action.description,
                wrap: true,
                size: 'xs',
                color: '#666666',
                margin: 'xs',
              },
            ],
          })),
          {
            type: 'separator',
            margin: 'lg',
          },
          {
            type: 'text',
            text: '💡 建議：可以下載「數位遺產委託書」範本，委託信任的親友處理。',
            wrap: true,
            size: 'sm',
            color: '#666666',
            margin: 'md',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '📝 開始記錄帳號',
              data: JSON.stringify({
                action: 'digital_legacy_start',
              }),
            },
          },
          {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '📄 下載委託書範本',
              data: JSON.stringify({
                action: 'digital_legacy_template',
              }),
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create a memoir preview card
 * @param {Object} memoir - Memoir object with title and content
 * @returns {Object} LINE Flex Message
 */
export function createMemoirPreviewCard(memoir) {
  // Truncate content for preview (first 500 characters)
  const previewText = memoir.content 
    ? (memoir.content.length > 500 ? memoir.content.substring(0, 500) + '...' : memoir.content)
    : '內容尚未生成';

  return {
    type: 'flex',
    altText: `回憶錄預覽 - ${memoir.title || '我的人生回憶錄'}`,
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '📖 回憶錄預覽',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
          {
            type: 'text',
            text: memoir.title || '我的人生回憶錄',
            size: 'md',
            color: '#FFFFFF',
            margin: 'sm',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: previewText,
            wrap: true,
            size: 'sm',
            margin: 'md',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '📄 查看完整內容',
              data: JSON.stringify({
                action: 'memoir_view_full',
                memoirId: memoir.id,
              }),
            },
          },
          {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '✏️ 編輯',
              data: JSON.stringify({
                action: 'memoir_edit',
                memoirId: memoir.id,
              }),
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create gatekeeper registration message
 * @param {string} liffUrl - LIFF URL for TOTP setup
 * @returns {Object} LINE Flex Message
 */
export function createGatekeeperRegistrationMessage(liffUrl) {
  return {
    type: 'flex',
    altText: '守門人註冊說明',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🔐 守門人註冊',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '守門人（Gatekeeper）是負責在病患過世後解鎖並傳遞遺言的重要角色。',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: '📋 守門人職責：',
                weight: 'bold',
                size: 'sm',
                color: '#666666',
              },
              {
                type: 'text',
                text: '• 在病患過世後解鎖遺言',
                size: 'sm',
                color: '#666666',
                margin: 'xs',
              },
              {
                type: 'text',
                text: '• 將遺言安全傳遞給指定家屬',
                size: 'sm',
                color: '#666666',
                margin: 'xs',
              },
              {
                type: 'text',
                text: '• 確保遺言資料的完整性',
                size: 'sm',
                color: '#666666',
                margin: 'xs',
              },
            ],
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '🔒 安全機制：',
            weight: 'bold',
            size: 'sm',
            color: '#666666',
            margin: 'md',
          },
          {
            type: 'text',
            text: '守門人需要使用雙重驗證（TOTP）來解鎖遺言，確保只有被授權的人員能夠存取。',
            wrap: true,
            size: 'sm',
            color: '#666666',
            margin: 'xs',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'uri',
              label: '🔐 開始註冊',
              uri: liffUrl,
            },
          },
          {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            action: {
              type: 'message',
              label: '❓ 了解更多',
              text: '守門人說明',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create gatekeeper TOTP setup message
 * @param {string} qrCodeUrl - QR Code data URL
 * @param {string} secret - TOTP secret (for manual entry)
 * @returns {Object} LINE Flex Message
 */
export function createGatekeeperTOTPSetupMessage(qrCodeUrl, secret) {
  return {
    type: 'flex',
    altText: 'TOTP 雙重驗證設定',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🔐 TOTP 雙重驗證設定',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '請使用 Google Authenticator 或類似 App 掃描 QR Code：',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'image',
            url: qrCodeUrl,
            size: 'full',
            aspectMode: 'fit',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '或手動輸入密鑰：',
            wrap: true,
            size: 'sm',
            color: '#666666',
            margin: 'md',
          },
          {
            type: 'text',
            text: secret,
            wrap: true,
            size: 'xs',
            color: '#000000',
            backgroundColor: '#F5F5F5',
            paddingAll: '10px',
            margin: 'md',
            fontFamily: 'monospace',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '✅ 已完成設定',
              data: JSON.stringify({
                action: 'gatekeeper_totp_verify',
              }),
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create gatekeeper authentication prompt message
 * @param {string} legacyId - Legacy recording ID
 * @returns {Object} LINE Flex Message
 */
export function createGatekeeperAuthenticationMessage(legacyId) {
  return {
    type: 'flex',
    altText: '守門人認證',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🔐 守門人認證',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '您需要提供 TOTP 驗證碼來解鎖遺言。',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '請在您的驗證 App（如 Google Authenticator）中取得 6 位數驗證碼，然後輸入。',
            wrap: true,
            size: 'sm',
            color: '#666666',
            margin: 'md',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '🔑 輸入驗證碼',
              data: JSON.stringify({
                action: 'gatekeeper_authenticate',
                legacyId: legacyId,
              }),
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create gatekeeper authentication success message
 * @param {string} legacyUrl - URL to access the legacy recording
 * @returns {Object} LINE Flex Message
 */
export function createGatekeeperAuthenticationSuccessMessage(legacyUrl) {
  return {
    type: 'flex',
    altText: '認證成功',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '✅ 認證成功',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#4CAF50',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '您已成功通過雙重驗證。',
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'text',
            text: '現在可以安全地存取遺言資料。',
            wrap: true,
            size: 'sm',
            color: '#666666',
            margin: 'md',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📄 查看遺言',
              uri: legacyUrl,
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create gatekeeper authentication failure message
 * @param {string} errorMessage - Error message
 * @returns {Object} LINE Flex Message
 */
export function createGatekeeperAuthenticationFailureMessage(errorMessage = '驗證碼錯誤') {
  return {
    type: 'flex',
    altText: '認證失敗',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '❌ 認證失敗',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#F44336',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: errorMessage,
            wrap: true,
            size: 'md',
            margin: 'md',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'text',
            text: '請確認：',
            weight: 'bold',
            size: 'sm',
            color: '#666666',
            margin: 'md',
          },
          {
            type: 'text',
            text: '• 驗證碼是否正確（6 位數）',
            size: 'sm',
            color: '#666666',
            margin: 'xs',
          },
          {
            type: 'text',
            text: '• 手機時間是否正確',
            size: 'sm',
            color: '#666666',
            margin: 'xs',
          },
          {
            type: 'text',
            text: '• 驗證碼是否在有效時間內（30 秒）',
            size: 'sm',
            color: '#666666',
            margin: 'xs',
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'message',
              label: '🔄 重試',
              text: '守門人認證',
            },
          },
        ],
        flex: 0,
      },
    },
  };
}

/**
 * Create FHIR authorization prompt message (non-technical language)
 * Phase 2.1: User-friendly authorization prompt without technical terms
 * @param {string} userId - LINE user ID
 * @param {string} featureName - Name of the feature requiring authorization (e.g., '查看醫療資料', '生成週報')
 * @param {string} liffUrl - LIFF URL for authorization page
 * @param {string} [privacyUrl] - Optional URL for privacy information page
 * @returns {Object} LINE Flex Message
 */
export function createFhirAuthorizationPrompt(userId, featureName, liffUrl, privacyUrl = null) {
  // Use non-technical language - avoid "SMART on FHIR", "OAuth", "PKCE"
  const featureDisplayName = featureName || '此功能';
  
  // Build privacy URL - use provided URL or default to LIFF privacy page
  const privacyPageUrl = privacyUrl || `${liffUrl}?page=privacy`;
  
  return {
    type: 'flex',
    altText: `連接醫療資料以使用${featureDisplayName}`,
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🤍 連接您的醫療資料',
            weight: 'bold',
            size: 'xl',
            color: '#FFFFFF',
          },
        ],
        backgroundColor: '#8B7D6B',
        paddingAll: '20px',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: `為了提供更精準的醫療建議，${featureDisplayName}需要安全地連接您的醫療資料。`,
            wrap: true,
            size: 'md',
            margin: 'md',
            color: '#333333',
          },
          {
            type: 'separator',
            margin: 'md',
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'xs',
            contents: [
              {
                type: 'text',
                text: '🔒 資料安全保證',
                weight: 'bold',
                size: 'sm',
                color: '#666666',
                margin: 'xs',
              },
              {
                type: 'text',
                text: '• 您的資料將受到嚴格保護',
                size: 'sm',
                color: '#666666',
                margin: 'xs',
              },
              {
                type: 'text',
                text: '• 僅用於提供醫療建議',
                size: 'sm',
                color: '#666666',
                margin: 'xs',
              },
              {
                type: 'text',
                text: '• 符合台灣個人資料保護法',
                size: 'sm',
                color: '#666666',
                margin: 'xs',
              },
            ],
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            height: 'sm',
            action: {
              type: 'uri',
              label: '✅ 開始授權',
              uri: liffUrl,
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📋 了解隱私保護',
              uri: privacyPageUrl,
            },
          },
          {
            type: 'box',
            layout: 'horizontal',
            spacing: 'sm',
            margin: 'md',
            contents: [
              {
                type: 'button',
                style: 'link',
                height: 'sm',
                flex: 1,
                action: {
                  type: 'postback',
                  label: '💡 了解更多',
                  data: JSON.stringify({
                    action: 'fhir_auth_info',
                    userId: userId,
                  }),
                },
              },
              {
                type: 'button',
                style: 'link',
                height: 'sm',
                flex: 1,
                action: {
                  type: 'postback',
                  label: '稍後再說',
                  data: JSON.stringify({
                    action: 'fhir_auth_later',
                    userId: userId,
                    featureName: featureDisplayName,
                  }),
                },
              },
            ],
          },
        ],
        flex: 0,
      },
    },
  };
}
