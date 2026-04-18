/**
 * Cultural Consultation Flex Messages
 * Creates LINE Flex Messages for cultural consultation features
 * @module utils/culturalFlexMessages
 */

/**
 * Create cultural background selection message
 * @returns {Object} LINE Flex Message
 */
export function createCulturalBackgroundSelectionMessage() {
  return {
    type: 'flex',
    altText: '請選擇文化背景',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🤍 文化背景選擇',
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
            text: '為了提供更符合您文化需求的照護建議，請選擇您的文化背景：',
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
              label: '原住民',
              data: 'action=cultural_background&background=indigenous',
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
              data: 'action=cultural_background&background=new-immigrant',
            },
            color: '#8B7D6B',
          },
          {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            action: {
              type: 'postback',
              label: '漢人',
              data: 'action=cultural_background&background=han-chinese',
            },
          },
          {
            type: 'button',
            style: 'link',
            height: 'sm',
            action: {
              type: 'postback',
              label: '稍後再設定',
              data: 'action=cultural_background&background=skip',
            },
          },
        ],
      },
    },
  };
}

/**
 * Create indigenous ethnicity selection message
 * @returns {Object} LINE Flex Message
 */
export function createIndigenousEthnicitySelectionMessage() {
  // Show first 10 ethnicities in buttons, rest in a carousel if needed
  const ethnicities = [
    { id: 'ami', name: '阿美族' },
    { id: 'paiwan', name: '排灣族' },
    { id: 'bunun', name: '布農族' },
    { id: 'tayal', name: '泰雅族' },
    { id: 'rukai', name: '魯凱族' },
    { id: 'saisiyat', name: '賽夏族' },
    { id: 'tsou', name: '鄒族' },
    { id: 'yami', name: '雅美族（達悟族）' },
    { id: 'thao', name: '邵族' },
    { id: 'kavalan', name: '噶瑪蘭族' },
    { id: 'taroko', name: '太魯閣族' },
    { id: 'sakizaya', name: '撒奇萊雅族' },
    { id: 'seediq', name: '賽德克族' },
    { id: 'hla_alua', name: '拉阿魯哇族' },
    { id: 'kanakanavu', name: '卡那卡那富族' },
    { id: 'puyuma', name: '卑南族' },
  ];
  
  // Create buttons for first 12 (limit for single bubble)
  const buttons = ethnicities.slice(0, 12).map(eth => ({
    type: 'button',
    style: 'secondary',
    height: 'sm',
    action: {
      type: 'postback',
      label: eth.name,
      data: `action=cultural_ethnicity&ethnicity=${eth.id}`,
    },
  }));
  
  return {
    type: 'flex',
    altText: '請選擇原住民族群',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🕊️ 選擇原住民族群',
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
            text: '請選擇您的原住民族群：',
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
        contents: buttons,
      },
    },
  };
}

/**
 * Create new immigrant nationality selection message
 * @returns {Object} LINE Flex Message
 */
export function createNewImmigrantNationalitySelectionMessage() {
  const nationalities = [
    { id: 'vietnam', name: '越南' },
    { id: 'indonesia', name: '印尼' },
    { id: 'thailand', name: '泰國' },
    { id: 'philippines', name: '菲律賓' },
    { id: 'myanmar', name: '緬甸' },
    { id: 'cambodia', name: '柬埔寨' },
    { id: 'malaysia', name: '馬來西亞' },
    { id: 'other', name: '其他' },
  ];
  
  const buttons = nationalities.map(nat => ({
    type: 'button',
    style: 'secondary',
    height: 'sm',
    action: {
      type: 'postback',
      label: nat.name,
      data: `action=cultural_nationality&nationality=${nat.id}`,
    },
  }));
  
  return {
    type: 'flex',
    altText: '請選擇新住民國籍',
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🤍 選擇新住民國籍',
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
            text: '請選擇您的國籍：',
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
        contents: buttons,
      },
    },
  };
}

/**
 * Create cultural resources list message
 * @param {Object[]} resources - Array of cultural resources
 * @returns {Object} LINE Flex Message
 */
export function createCulturalResourcesListMessage(resources) {
  if (!resources || resources.length === 0) {
    return {
      type: 'flex',
      altText: '目前沒有相關的文化資源',
      contents: {
        type: 'bubble',
        body: {
          type: 'box',
          layout: 'vertical',
          contents: [
            {
              type: 'text',
              text: '目前沒有相關的文化資源',
              wrap: true,
              size: 'md',
            },
          ],
        },
      },
    };
  }
  
  // Create a carousel if more than 10 resources, otherwise use a single bubble
  if (resources.length <= 10) {
    const contents = resources.map((resource, index) => ({
      type: 'box',
      layout: 'vertical',
      spacing: 'sm',
      contents: [
        {
          type: 'box',
          layout: 'horizontal',
          contents: [
            {
              type: 'text',
              text: resource.title,
              weight: 'bold',
              size: 'md',
              flex: 5,
              wrap: true,
            },
          ],
        },
        ...(resource.description ? [{
          type: 'text',
          text: resource.description.substring(0, 100) + (resource.description.length > 100 ? '...' : ''),
          wrap: true,
          size: 'sm',
          color: '#666666',
        }] : []),
        {
          type: 'button',
          style: 'primary',
          height: 'sm',
          action: {
            type: 'postback',
            label: '查看詳情',
            data: `action=cultural_resource_detail&resourceId=${resource.id}`,
          },
          color: '#8B7D6B',
        },
      ],
    }));
    
    return {
      type: 'flex',
      altText: `文化資源列表（${resources.length}項）`,
      contents: {
        type: 'bubble',
        header: {
          type: 'box',
          layout: 'vertical',
          contents: [
            {
              type: 'text',
              text: '🤍 文化資源',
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
          spacing: 'md',
          contents,
        },
      },
    };
  }
  
  // For more than 10 resources, create a carousel (simplified - show first 10)
  return createCulturalResourcesListMessage(resources.slice(0, 10));
}

/**
 * Create cultural resource detail message
 * @param {Object} resource - Cultural resource object
 * @returns {Object} LINE Flex Message
 */
export function createCulturalResourceDetailMessage(resource) {
  const contents = [
    {
      type: 'text',
      text: resource.title,
      weight: 'bold',
      size: 'xl',
      wrap: true,
      margin: 'md',
    },
  ];
  
  if (resource.description) {
    contents.push({
      type: 'text',
      text: resource.description,
      wrap: true,
      size: 'md',
      margin: 'md',
      color: '#666666',
    });
  }
  
  if (resource.contactInfo && Object.keys(resource.contactInfo).length > 0) {
    contents.push({
      type: 'separator',
      margin: 'md',
    });
    
    if (resource.contactInfo.phone) {
      contents.push({
        type: 'text',
        text: `電話：${resource.contactInfo.phone}`,
        wrap: true,
        size: 'sm',
        margin: 'md',
      });
    }
    
    if (resource.contactInfo.email) {
      contents.push({
        type: 'text',
        text: `電子郵件：${resource.contactInfo.email}`,
        wrap: true,
        size: 'sm',
        margin: 'md',
      });
    }
  }
  
  const footerButtons = [];
  
  if (resource.resourceUrl) {
    footerButtons.push({
      type: 'button',
      style: 'primary',
      height: 'sm',
      action: {
        type: 'uri',
        label: '開啟連結',
        uri: resource.resourceUrl,
      },
      color: '#8B7D6B',
    });
  }
  
  if (resource.resourceType === 'consultant') {
    footerButtons.push({
      type: 'button',
      style: 'primary',
      height: 'sm',
      action: {
        type: 'postback',
        label: '申請轉介',
        data: `action=cultural_referral&resourceId=${resource.id}`,
      },
      color: '#8B7D6B',
    });
  }
  
  return {
    type: 'flex',
    altText: resource.title,
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: '🤍 文化資源詳情',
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
        contents,
      },
      ...(footerButtons.length > 0 ? {
        footer: {
          type: 'box',
          layout: 'vertical',
          spacing: 'sm',
          contents: footerButtons,
        },
      } : {}),
    },
  };
}

/**
 * Create cultural suggestions message
 * @param {Object} suggestions - Suggestions object with suggestions and culturalNotes arrays
 * @param {string} context - Context (palliative-care, end-of-life, bereavement)
 * @returns {Object} LINE Flex Message
 */
export function createCulturalSuggestionsMessage(suggestions, context = 'palliative-care') {
  const contextNames = {
    'palliative-care': '安寧照護',
    'end-of-life': '臨終照護',
    'bereavement': '喪葬服務',
  };
  
  const contents = [
    {
      type: 'text',
      text: `🤍 ${contextNames[context] || '照護'}建議`,
      weight: 'bold',
      size: 'xl',
      margin: 'md',
    },
  ];
  
  if (suggestions.suggestions && suggestions.suggestions.length > 0) {
    contents.push({
      type: 'separator',
      margin: 'md',
    });
    
    suggestions.suggestions.forEach(suggestion => {
      contents.push({
        type: 'text',
        text: `• ${suggestion}`,
        wrap: true,
        size: 'md',
        margin: 'md',
      });
    });
  }
  
  if (suggestions.culturalNotes && suggestions.culturalNotes.length > 0) {
    contents.push({
      type: 'separator',
      margin: 'xl',
    });
    
    contents.push({
      type: 'text',
      text: '文化注意事項：',
      weight: 'bold',
      size: 'md',
      margin: 'md',
      color: '#8B7D6B',
    });
    
    suggestions.culturalNotes.forEach(note => {
      contents.push({
        type: 'text',
        text: `• ${note}`,
        wrap: true,
        size: 'sm',
        margin: 'md',
        color: '#666666',
      });
    });
  }
  
  return {
    type: 'flex',
    altText: `文化敏感的${contextNames[context]}建議`,
    contents: {
      type: 'bubble',
      body: {
        type: 'box',
        layout: 'vertical',
        contents,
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
              label: '查看更多資源',
              data: 'action=cultural_resources',
            },
            color: '#8B7D6B',
          },
        ],
      },
    },
  };
}

