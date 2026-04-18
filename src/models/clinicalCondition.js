/**
 * Clinical Condition Data Model
 * Based on 病人自主權利法第 14 條
 */

/**
 * @typedef {Object} DecisionRights
 * @property {Object} patient - Patient decision rights
 * @property {boolean} patient.canDecide - Whether patient can make decisions
 * @property {string} patient.description - Description of patient rights
 * @property {string[]} [patient.limitations] - Limitations on patient rights
 * @property {Object} family - Family decision rights
 * @property {boolean} family.canDecide - Whether family can make decisions
 * @property {string} family.description - Description of family rights
 * @property {string[]} [family.requirements] - Requirements for family to exercise rights
 * @property {string[]} [family.limitations] - Limitations on family rights
 * @property {Object} healthcareProvider - Healthcare provider responsibilities
 * @property {string[]} healthcareProvider.responsibilities - Provider responsibilities
 * @property {string[]} healthcareProvider.limitations - Provider limitations
 */

/**
 * @typedef {Object} ClinicalCondition
 * @property {string} id - Unique identifier
 * @property {string} name - English name
 * @property {string} displayName - Traditional Chinese display name
 * @property {string} description - Condition description
 * @property {string} legalBasis - Legal basis (article reference)
 * @property {DecisionRights} decisionRights - Decision rights structure
 * @property {Array<Object>} examples - Case examples (de-identified)
 * @property {Array<Object>} [relatedArticles] - Related legal articles
 */

/**
 * Clinical Conditions Knowledge Base
 * Based on 病人自主權利法第 14 條
 */
export const CLINICAL_CONDITIONS = [
  {
    id: 'terminal',
    name: 'terminal',
    displayName: '末期病人',
    description: '罹患嚴重傷病，經醫師診斷認為不可治癒，且有醫學上之證據，近期內病程進行至死亡已不可避免者。',
    legalBasis: '病人自主權利法第 14 條第 1 款',
    decisionRights: {
      patient: {
        canDecide: true,
        description: '可透過預立醫療決定表達意願',
        limitations: [
          '需完成預立醫療照護諮商',
          '需經公證或見證',
          '需在意識清楚時完成'
        ]
      },
      family: {
        canDecide: true,
        description: '可代理病患表達意願（需有醫療委任代理人）',
        requirements: [
          '需有醫療委任代理人指定',
          '需符合病患的價值觀與偏好'
        ],
        limitations: [
          '必須符合病患的價值觀與偏好',
          '需由二位專科醫師確診'
        ]
      },
      healthcareProvider: {
        responsibilities: [
          '確診末期病人（需二位專科醫師）',
          '提供緩和醫療照護',
          '尊重病患或代理人的決定'
        ],
        limitations: [
          '必須尊重病患或代理人的決定',
          '不得違反病患意願'
        ]
      }
    },
    examples: [
      {
        scenario: '王先生被診斷為末期癌症，已無法進食',
        decision: '可選擇拒絕或接受維持生命治療（如鼻胃管、呼吸器）',
        outcome: '醫療團隊需尊重其決定，提供緩和醫療照護',
        note: '需由二位專科醫師確診為末期病人'
      },
      {
        scenario: '李女士在預立醫療決定中明確表達不願接受心肺復甦術',
        decision: '當心跳停止時，醫療團隊不得進行心肺復甦術',
        outcome: '醫療團隊提供舒適照護，尊重病患意願',
        note: '預立醫療決定需在病患意識清楚時完成'
      }
    ],
    relatedArticles: [
      {
        lawName: '病人自主權利法',
        articleNumber: '第 14 條第 1 款'
      }
    ]
  },
  {
    id: 'irreversible-coma',
    name: 'irreversible-coma',
    displayName: '不可逆昏迷',
    description: '指病人因腦部病變，經醫師診斷為不可逆轉之昏迷狀態，且無恢復意識之可能者。',
    legalBasis: '病人自主權利法第 14 條第 2 款',
    decisionRights: {
      patient: {
        canDecide: false,
        description: '病患已無法表達意願（意識不清）',
        limitations: [
          '需在意識清楚時完成預立醫療決定',
          '若未完成預立醫療決定，需由代理人決定'
        ]
      },
      family: {
        canDecide: true,
        description: '可代理病患表達意願（需有醫療委任代理人）',
        requirements: [
          '需有醫療委任代理人指定',
          '需符合病患的價值觀與偏好',
          '需由二位專科醫師確診'
        ],
        limitations: [
          '必須符合病患的價值觀與偏好',
          '不得違反病患先前表達的意願'
        ]
      },
      healthcareProvider: {
        responsibilities: [
          '確診不可逆昏迷（需二位專科醫師）',
          '提供緩和醫療照護',
          '尊重代理人的決定'
        ],
        limitations: [
          '必須尊重代理人的決定',
          '不得違反病患先前表達的意願'
        ]
      }
    },
    examples: [
      {
        scenario: '陳先生因車禍導致嚴重腦傷，經二位專科醫師確診為不可逆昏迷',
        decision: '家屬可根據病患先前的價值觀，決定是否繼續維持生命治療',
        outcome: '醫療團隊尊重家屬決定，提供適當的緩和醫療照護',
        note: '需確認病患是否有預立醫療決定或指定醫療委任代理人'
      }
    ],
    relatedArticles: [
      {
        lawName: '病人自主權利法',
        articleNumber: '第 14 條第 2 款'
      }
    ]
  },
  {
    id: 'permanent-vegetative-state',
    name: 'permanent-vegetative-state',
    displayName: '永久植物人狀態',
    description: '指因腦部病變，經醫師診斷為永久性植物人狀態，且無恢復意識之可能者。',
    legalBasis: '病人自主權利法第 14 條第 3 款',
    decisionRights: {
      patient: {
        canDecide: false,
        description: '病患已無法表達意願（意識不清）',
        limitations: [
          '需在意識清楚時完成預立醫療決定',
          '若未完成預立醫療決定，需由代理人決定'
        ]
      },
      family: {
        canDecide: true,
        description: '可代理病患表達意願（需有醫療委任代理人）',
        requirements: [
          '需有醫療委任代理人指定',
          '需符合病患的價值觀與偏好',
          '需由二位專科醫師確診'
        ],
        limitations: [
          '必須符合病患的價值觀與偏好',
          '不得違反病患先前表達的意願'
        ]
      },
      healthcareProvider: {
        responsibilities: [
          '確診永久植物人狀態（需二位專科醫師）',
          '提供緩和醫療照護',
          '尊重代理人的決定'
        ],
        limitations: [
          '必須尊重代理人的決定',
          '不得違反病患先前表達的意願'
        ]
      }
    },
    examples: [
      {
        scenario: '林女士因中風導致永久植物人狀態，已持續超過 6 個月',
        decision: '家屬可根據病患先前的價值觀，決定是否繼續維持生命治療',
        outcome: '醫療團隊尊重家屬決定，提供適當的緩和醫療照護',
        note: '需確認病患是否有預立醫療決定或指定醫療委任代理人'
      }
    ],
    relatedArticles: [
      {
        lawName: '病人自主權利法',
        articleNumber: '第 14 條第 3 款'
      }
    ]
  },
  {
    id: 'severe-dementia',
    name: 'severe-dementia',
    displayName: '極重度失智',
    description: '指因失智症導致認知功能嚴重缺損，經醫師診斷為極重度失智，且無恢復認知功能之可能者。',
    legalBasis: '病人自主權利法第 14 條第 4 款',
    decisionRights: {
      patient: {
        canDecide: false,
        description: '病患已無法表達意願（認知功能嚴重缺損）',
        limitations: [
          '需在認知功能正常時完成預立醫療決定',
          '若未完成預立醫療決定，需由代理人決定'
        ]
      },
      family: {
        canDecide: true,
        description: '可代理病患表達意願（需有醫療委任代理人）',
        requirements: [
          '需有醫療委任代理人指定',
          '需符合病患的價值觀與偏好',
          '需由二位專科醫師確診'
        ],
        limitations: [
          '必須符合病患的價值觀與偏好',
          '不得違反病患先前表達的意願'
        ]
      },
      healthcareProvider: {
        responsibilities: [
          '確診極重度失智（需二位專科醫師）',
          '提供緩和醫療照護',
          '尊重代理人的決定'
        ],
        limitations: [
          '必須尊重代理人的決定',
          '不得違反病患先前表達的意願'
        ]
      }
    },
    examples: [
      {
        scenario: '張先生因阿茲海默症導致極重度失智，已無法辨識家人',
        decision: '家屬可根據病患先前的價值觀，決定是否繼續維持生命治療',
        outcome: '醫療團隊尊重家屬決定，提供適當的緩和醫療照護',
        note: '需確認病患是否有預立醫療決定或指定醫療委任代理人'
      }
    ],
    relatedArticles: [
      {
        lawName: '病人自主權利法',
        articleNumber: '第 14 條第 4 款'
      }
    ]
  },
  {
    id: 'other-conditions',
    name: 'other-conditions',
    displayName: '其他經中央主管機關公告之疾病或痛苦難以忍受、疾病無法治癒且依當時醫療水準無其他合適解決方法之情形',
    description: '指其他經中央主管機關公告之疾病或痛苦難以忍受、疾病無法治癒且依當時醫療水準無其他合適解決方法之情形。',
    legalBasis: '病人自主權利法第 14 條第 5 款',
    decisionRights: {
      patient: {
        canDecide: true,
        description: '可透過預立醫療決定表達意願',
        limitations: [
          '需完成預立醫療照護諮商',
          '需經公證或見證',
          '需在意識清楚時完成',
          '需符合中央主管機關公告之條件'
        ]
      },
      family: {
        canDecide: true,
        description: '可代理病患表達意願（需有醫療委任代理人）',
        requirements: [
          '需有醫療委任代理人指定',
          '需符合病患的價值觀與偏好',
          '需由二位專科醫師確診',
          '需符合中央主管機關公告之條件'
        ],
        limitations: [
          '必須符合病患的價值觀與偏好',
          '需符合中央主管機關公告之條件'
        ]
      },
      healthcareProvider: {
        responsibilities: [
          '確診符合條件（需二位專科醫師）',
          '提供緩和醫療照護',
          '尊重病患或代理人的決定',
          '確認符合中央主管機關公告之條件'
        ],
        limitations: [
          '必須尊重病患或代理人的決定',
          '不得違反病患意願',
          '需符合中央主管機關公告之條件'
        ]
      }
    },
    examples: [
      {
        scenario: '病患符合中央主管機關公告之特定疾病條件',
        decision: '可根據預立醫療決定或代理人決定，選擇是否接受維持生命治療',
        outcome: '醫療團隊尊重決定，提供適當的緩和醫療照護',
        note: '需確認是否符合中央主管機關最新公告之條件'
      }
    ],
    relatedArticles: [
      {
        lawName: '病人自主權利法',
        articleNumber: '第 14 條第 5 款'
      }
    ]
  }
];

/**
 * Get all clinical conditions
 * @returns {ClinicalCondition[]} Array of clinical conditions
 */
export function getAllConditions() {
  return CLINICAL_CONDITIONS;
}

/**
 * Get clinical condition by ID
 * @param {string} conditionId - Condition ID
 * @returns {ClinicalCondition|null} Clinical condition or null if not found
 */
export function getConditionById(conditionId) {
  return CLINICAL_CONDITIONS.find(condition => condition.id === conditionId) || null;
}

/**
 * Search conditions by keyword
 * @param {string} keyword - Search keyword
 * @returns {ClinicalCondition[]} Array of matching conditions
 */
export function searchConditions(keyword) {
  const lowerKeyword = keyword.toLowerCase();
  return CLINICAL_CONDITIONS.filter(condition => 
    condition.displayName.includes(keyword) ||
    condition.name.toLowerCase().includes(lowerKeyword) ||
    condition.description.includes(keyword)
  );
}

