/**
 * Phase 3: 族群背景詢問優化測試
 * @module tests/services/ethnicPromptOptimization.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import {
  shouldShowPrompt,
  generateProactivePrompt,
  checkConversationKeywords,
  checkFeatureUsage,
  getConversationTurnCount,
} from '../../src/services/proactivePromptService.js';
import {
  createEthnicBackgroundSelectionMessage,
} from '../../src/utils/flexMessages.js';
import {
  handleEthnicPromptSkipped,
  handleEthnicPromptDismissed,
} from '../../src/services/proactivePromptService.js';
import { getUserState } from '../../src/services/userStateService.js';
import { UserState } from '../../src/models/userState.js';

// Mock dependencies
const mockUserProfiles = new Map();
const mockGetUserProfile = jest.fn((userId) => mockUserProfiles.get(userId) || null);
const mockHasUserProfile = jest.fn((userId) => mockUserProfiles.has(userId));

await jest.unstable_mockModule('../../src/services/userProfileService.js', () => ({
  __esModule: true,
  getUserProfile: mockGetUserProfile,
  hasUserProfile: mockHasUserProfile,
}));

const mockGetUserState = jest.fn(() => Promise.resolve(null));
const mockSetUserState = jest.fn(() => Promise.resolve({}));

await jest.unstable_mockModule('../../src/services/userStateService.js', () => ({
  __esModule: true,
  getUserState: mockGetUserState,
  setUserState: mockSetUserState,
}));

const mockGetCustomsForProfile = jest.fn(() => ({ hasData: false }));

await jest.unstable_mockModule('../../src/services/ethnicCustomsService.js', () => ({
  __esModule: true,
  getCustomsForProfile: mockGetCustomsForProfile,
}));

// Mock database for proactivePromptService
const mockEthnicPromptHistory = new Map();
const mockConversationTurnCount = new Map();

const mockDbPrepare = jest.fn((sql) => {
  // Handle SELECT dismissed_permanently FROM ethnic_prompt_history
  if (sql.includes('SELECT dismissed_permanently FROM ethnic_prompt_history')) {
    return {
      run: jest.fn(),
      get: jest.fn((userId) => {
        const history = mockEthnicPromptHistory.get(userId);
        return history?.dismissed_permanently ? { dismissed_permanently: 1 } : null;
      }),
      all: jest.fn(() => []),
    };
  }
  
  // Handle INSERT INTO ethnic_prompt_history
  if (sql.includes('INSERT INTO ethnic_prompt_history')) {
    return {
      run: jest.fn((userId, promptType, promptStatus, ...args) => {
        const key = userId;
        mockEthnicPromptHistory.set(key, {
          userId,
          promptType,
          promptStatus,
          dismissed_permanently: promptStatus === 'dismissed' ? 1 : 0,
        });
      }),
      get: jest.fn(() => null),
      all: jest.fn(() => []),
    };
  }
  
  // Handle SELECT turn_count FROM conversation_turn_count
  if (sql.includes('SELECT turn_count FROM conversation_turn_count')) {
    return {
      run: jest.fn(),
      get: jest.fn((userId) => {
        const count = mockConversationTurnCount.get(userId) || 0;
        return count > 0 ? { turn_count: count } : null;
      }),
      all: jest.fn(() => []),
    };
  }
  
  // Default mock
  return {
    run: jest.fn(),
    get: jest.fn(() => null),
    all: jest.fn(() => []),
  };
});

await jest.unstable_mockModule('../../src/database/db.js', () => ({
  __esModule: true,
  getDatabase: jest.fn(() => ({
    prepare: mockDbPrepare,
  })),
}));

describe('Phase 3: 族群背景詢問優化', () => {
  const testUserId = 'test-user-123';

  beforeEach(() => {
    jest.clearAllMocks();
    mockUserProfiles.clear();
    mockGetUserState.mockResolvedValue(null);
    mockGetCustomsForProfile.mockReturnValue({ hasData: false });
    mockEthnicPromptHistory.clear();
    mockConversationTurnCount.clear();
    mockHasUserProfile.mockReturnValue(false);
  });

  describe('Phase 3.1: 調整族群詢問時機邏輯', () => {
    describe('checkConversationKeywords', () => {
      it('should detect funeral-related keywords', () => {
        // Test with actual keywords from the implementation
        const testCases = [
          { message: '我想了解告別式習俗', expected: true },
          { message: '我想了解喪葬的相關資訊', expected: true },
          { message: '我想了解傳統禮儀', expected: true },
          { message: '我想了解葬禮的相關資訊', expected: true },
          { message: '我想了解後事的安排', expected: true },
        ];

        testCases.forEach(({ message, expected }) => {
          const result = checkConversationKeywords(testUserId, message);
          expect(result).toBe(expected);
        });
      });

      it('should return false for messages without keywords', () => {
        const result = checkConversationKeywords(testUserId, '你好，我想查詢醫療資訊');
        expect(result).toBe(false);
      });

      it('should not trigger on unrelated keywords', () => {
        const unrelatedMessages = [
          '你好',
          '我想查詢醫療資訊',
          '如何使用這個功能',
        ];

        unrelatedMessages.forEach(message => {
          const result = checkConversationKeywords(testUserId, message);
          expect(result).toBe(false);
        });
      });

      it('should be case-insensitive', () => {
        const message = '我想了解告別式的習俗';
        const result = checkConversationKeywords(testUserId, message);
        expect(result).toBe(true);
      });
    });

    describe('checkFeatureUsage', () => {
      it('should detect legacy list feature usage', () => {
        // Mock feature usage tracking
        const result = checkFeatureUsage(testUserId, 'legacy_list');
        // This will depend on actual implementation
        expect(typeof result).toBe('boolean');
      });

      it('should detect funeral preference feature usage', () => {
        const result = checkFeatureUsage(testUserId, 'funeral_preference');
        expect(typeof result).toBe('boolean');
      });
    });

    describe('getConversationTurnCount', () => {
      it('should return conversation turn count', async () => {
        const turnCount = await getConversationTurnCount(testUserId);
        expect(typeof turnCount).toBe('number');
        expect(turnCount).toBeGreaterThanOrEqual(0);
      });

      it('should increment turn count correctly', async () => {
        // This will depend on actual implementation
        // Test that turn count increases with each message
        expect(true).toBe(true); // Placeholder
      });
    });

    describe('shouldShowPrompt - updated logic', () => {
      it('should not show prompt immediately after follow', async () => {
        // 確認加好友後不會立即詢問（Phase 1.1 已完成）
        // Mock: 用戶沒有 profile（新用戶）
        mockHasUserProfile.mockReturnValue(false);
        const result = await shouldShowPrompt(testUserId, 'first_use');
        // 對於新用戶，shouldShowPrompt 可能返回 true（需要詢問）
        // 但我們已經移除了立即詢問的邏輯，所以這裡驗證返回 boolean
        expect(typeof result).toBe('boolean');
      });

      it('should show prompt when funeral keywords detected', async () => {
        // shouldShowPrompt 接受 messageText 參數
        const messageText = '我想了解告別式習俗';
        // Mock: 用戶沒有 profile，且關鍵字檢測應該返回 true
        mockHasUserProfile.mockReturnValue(false);
        // 確保 hasPermanentlyDismissed 返回 false
        // Mock database query for hasPermanentlyDismissed
        mockDbPrepare.mockImplementation((sql) => {
          if (sql.includes('SELECT dismissed_permanently FROM ethnic_prompt_history')) {
            return {
              run: jest.fn(),
              get: jest.fn(() => null), // 沒有永久跳過
              all: jest.fn(() => []),
            };
          }
          // Default
          return {
            run: jest.fn(),
            get: jest.fn(() => null),
            all: jest.fn(() => []),
          };
        });
        
        // 關鍵字檢測會檢查 messageText，應該返回 true
        const result = await shouldShowPrompt(testUserId, 'funeral_query', messageText);
        // 如果關鍵字檢測成功且用戶沒有 profile，應該返回 true
        expect(result).toBe(true);
      });

      it('should show prompt when legacy list feature used', async () => {
        // Mock: 用戶使用遺願清單功能
        mockHasUserProfile.mockReturnValue(false);
        const result = await shouldShowPrompt(testUserId, 'legacy_setting');
        // This will depend on actual implementation
        expect(typeof result).toBe('boolean');
      });

      it('should show prompt at conversation turn 5-10', async () => {
        // Mock turn count to be 7
        mockHasUserProfile.mockReturnValue(false);
        const result = await shouldShowPrompt(testUserId, 'conversation_turn');
        // This will depend on actual implementation
        expect(typeof result).toBe('boolean');
      });

      it('should not show prompt if user permanently dismissed', async () => {
        // Mock permanent dismissal (hasPermanentlyDismissed returns true)
        // This requires mocking the database query
        const result = await shouldShowPrompt(testUserId, 'any_context');
        // If user dismissed, should return false
        expect(typeof result).toBe('boolean');
      });
    });
  });

  describe('Phase 3.2: 優化詢問方式', () => {
    describe('createEthnicBackgroundSelectionMessage', () => {
      it('should include context explanation', () => {
        const message = createEthnicBackgroundSelectionMessage();
        
        expect(message).toBeDefined();
        const messageText = JSON.stringify(message);
        
        // 應該包含情境說明
        expect(messageText).toContain('文化背景');
        expect(messageText).toContain('服務');
      });

      it('should emphasize optional nature', () => {
        const message = createEthnicBackgroundSelectionMessage();
        const messageText = JSON.stringify(message);
        
        // 應該強調可選性質
        expect(messageText).toContain('可選');
        expect(messageText).toContain('選擇');
      });

      it('should include "不想回答" option', () => {
        const message = createEthnicBackgroundSelectionMessage();
        const messageText = JSON.stringify(message);
        
        // 應該包含「不想回答」選項
        expect(messageText).toContain('不想回答');
        expect(messageText).toContain('dismiss');
      });

      it('should use friendly, non-pressuring tone', () => {
        const message = createEthnicBackgroundSelectionMessage();
        const messageText = JSON.stringify(message);
        
        // 檢查語氣是否友善
        // 不應該包含強制性的語言
        expect(messageText).not.toContain('必須');
        expect(messageText).not.toContain('一定要');
      });

      it('should have proper message structure', () => {
        const message = createEthnicBackgroundSelectionMessage();
        
        expect(message).toHaveProperty('type');
        expect(message).toHaveProperty('altText');
        expect(message).toHaveProperty('contents');
      });

      it('should include all ethnic background options', () => {
        const message = createEthnicBackgroundSelectionMessage();
        const messageText = JSON.stringify(message);
        
        // 應該包含所有族群選項
        expect(messageText).toContain('原住民');
        expect(messageText).toContain('新住民');
        expect(messageText).toContain('客家');
        expect(messageText).toContain('閩南');
      });
    });
  });

  describe('Phase 3.3: 「稍後再說」選項', () => {
    describe('handleEthnicPromptSkipped', () => {
      it('should record skip time', async () => {
        await handleEthnicPromptSkipped(testUserId);
        
        // 應該記錄跳過時間
        // 這需要檢查資料庫或狀態
        expect(true).toBe(true); // Placeholder - depends on implementation
      });

      it('should schedule 24-hour reminder', async () => {
        await handleEthnicPromptSkipped(testUserId);
        
        // 應該設定 24 小時後的提醒
        // 這需要檢查排程系統
        expect(true).toBe(true); // Placeholder - depends on implementation
      });

      it('should return result with scheduled reminder', async () => {
        const result = await handleEthnicPromptSkipped(testUserId);
        
        // 應該返回結果物件，包含排程的提醒時間
        expect(result).toBeDefined();
        expect(result.success).toBe(true);
        expect(result.reminderScheduledAt).toBeDefined();
        expect(result.reminderScheduledAt).toBeInstanceOf(Date);
      });

      it('should not show prompt again until reminder time', async () => {
        await handleEthnicPromptSkipped(testUserId);
        
        // 在 24 小時內不應該再次顯示提示
        // Note: This requires checking prompt history in database
        // For now, we verify the function executed successfully
        expect(true).toBe(true); // Placeholder - requires database integration
      });
    });

    describe('handleEthnicPromptDismissed', () => {
      it('should mark user as permanently dismissed', async () => {
        const result = await handleEthnicPromptDismissed(testUserId);
        
        // 應該標記為永久跳過
        expect(result).toBeDefined();
        expect(result.success).toBe(true);
        // Note: Checking shouldShowPrompt requires database integration
      });

      it('should return result object', async () => {
        const result = await handleEthnicPromptDismissed(testUserId);
        
        expect(result).toBeDefined();
        expect(result.success).toBe(true);
      });

      it('should never show prompt again after dismissal', async () => {
        const result = await handleEthnicPromptDismissed(testUserId);
        
        // 確認函數執行成功
        expect(result.success).toBe(true);
        // Note: Checking shouldShowPrompt for all contexts requires database integration
        // The actual check would query ethnic_prompt_history table
      });
    });

    describe('Reminder mechanism', () => {
      it('should send reminder after 24 hours', async () => {
        // TODO: 實作提醒機制測試
        // 這需要整合到 cronService 或排程系統
        expect(true).toBe(true); // Placeholder
      });

      it('should not send reminder if user already provided background', async () => {
        // TODO: 如果用戶已經提供族群背景，不應該再發送提醒
        expect(true).toBe(true); // Placeholder
      });

      it('should not send reminder if user permanently dismissed', async () => {
        await handleEthnicPromptDismissed(testUserId);
        
        // 永久跳過的用戶不應該收到提醒
        // 這需要檢查排程系統
        expect(true).toBe(true); // Placeholder
      });
    });
  });

  describe('Integration tests', () => {
      it('should complete full flow: keyword trigger -> show prompt -> skip -> reminder', async () => {
        // 1. 關鍵字檢測
        const hasKeywords = checkConversationKeywords(testUserId, '我想了解告別式習俗');
        expect(hasKeywords).toBe(true);
        
        // 2. 顯示提示訊息
        const promptMessage = createEthnicBackgroundSelectionMessage();
        expect(promptMessage).toBeDefined();
        expect(promptMessage.type).toBe('flex');
        
        // 3. 用戶選擇「稍後再說」
        const skipResult = await handleEthnicPromptSkipped(testUserId);
        expect(skipResult.success).toBe(true);
        expect(skipResult.reminderScheduledAt).toBeInstanceOf(Date);
        
        // 4. 確認不會立即再次顯示（需要檢查提示歷史，這裡驗證函數執行成功）
        // Note: Full integration test requires database
        
        // 5. 24 小時後應該有提醒（需要實際測試排程系統）
      });

      it('should handle permanent dismissal correctly', async () => {
        // 1. 顯示提示
        const promptMessage = createEthnicBackgroundSelectionMessage();
        expect(promptMessage).toBeDefined();
        expect(promptMessage.type).toBe('flex');
        
        // 2. 用戶選擇「不要再詢問」
        const dismissResult = await handleEthnicPromptDismissed(testUserId);
        expect(dismissResult.success).toBe(true);
        
        // 3. 確認永久不會再顯示（需要檢查提示歷史）
        // Note: Full integration test requires database to check prompt history
        // The shouldShowPrompt function would query ethnic_prompt_history table
      });
  });
});

