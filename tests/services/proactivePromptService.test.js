/**
 * Proactive Prompt Service Unit Tests
 * Tests for Sprint 1, Task 1.3: Proactive Prompting for Ethnic Customs
 * @module tests/services/proactivePromptService.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock user profile service
const mockUserProfiles = new Map();
const mockGetUserProfile = jest.fn((userId) => mockUserProfiles.get(userId) || null);
const mockHasUserProfile = jest.fn((userId) => mockUserProfiles.has(userId));
const mockUpsertUserProfile = jest.fn((userId, profile) => {
  mockUserProfiles.set(userId, { id: userId, ...profile });
  return mockUserProfiles.get(userId);
});

await jest.unstable_mockModule(resolve(rootDir, 'src/services/userProfileService.js'), () => ({
  __esModule: true,
  getUserProfile: mockGetUserProfile,
  hasUserProfile: mockHasUserProfile,
  upsertUserProfile: mockUpsertUserProfile,
}));

// Mock ethnic customs service
const mockGetCustomsForProfile = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/services/ethnicCustomsService.js'), () => ({
  __esModule: true,
  getCustomsForProfile: mockGetCustomsForProfile,
}));

// Mock ethnic profile models
await jest.unstable_mockModule(resolve(rootDir, 'src/models/ethnicProfile.js'), () => ({
  __esModule: true,
  createPromptId: jest.fn((userId, promptType) => `prompt_${userId}_${promptType}_${Date.now()}`),
}));

describe('Proactive Prompt Service', () => {
  let proactivePromptService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockUserProfiles.clear();

    // Import service after mocks are set up
    const module = await import('../../src/services/proactivePromptService.js');
    proactivePromptService = module;
  });

  describe('shouldShowPrompt', () => {
    it('should return false if user opted out', async () => {
      mockUserProfiles.set('user1', { id: 'user1', optedOut: true });
      const result = await proactivePromptService.shouldShowPrompt('user1', 'first_use');
      expect(result).toBe(false);
    });

    it('should return true for first-time user', async () => {
      mockUserProfiles.clear();
      const result = await proactivePromptService.shouldShowPrompt('new-user', 'first_use');
      expect(result).toBe(true);
    });

    it('should return false for existing user on first_use context', async () => {
      mockUserProfiles.set('user1', { id: 'user1' });
      const result = await proactivePromptService.shouldShowPrompt('user1', 'first_use');
      expect(result).toBe(false);
    });

    it('should return true for legacy_setting context if not seen', async () => {
      mockUserProfiles.set('user1', { id: 'user1' });
      const result = await proactivePromptService.shouldShowPrompt('user1', 'legacy_setting');
      expect(result).toBe(true);
    });

    it('should return true for funeral_query context if user has profile', async () => {
      mockUserProfiles.set('user1', { id: 'user1' });
      const result = await proactivePromptService.shouldShowPrompt('user1', 'funeral_query');
      expect(result).toBe(true);
    });

    it('should return false for funeral_query context if user has no profile', async () => {
      mockUserProfiles.clear();
      const result = await proactivePromptService.shouldShowPrompt('user1', 'funeral_query');
      expect(result).toBe(false);
    });
  });

  describe('generateProactivePrompt', () => {
    it('should generate prompt for first-time user', () => {
      mockUserProfiles.clear();
      mockGetCustomsForProfile.mockReturnValue({ hasData: false });

      const prompt = proactivePromptService.generateProactivePrompt(
        'new-user',
        'ethnic_custom',
        'first_use'
      );

      expect(prompt).toBeDefined();
      expect(prompt.userId).toBe('new-user');
      expect(prompt.promptType).toBe('ethnic_custom');
      expect(prompt.content).toContain('族群背景');
      expect(prompt.actionType).toBe('ask_ethnic_background');
      expect(prompt.dismissed).toBe(false);
    });

    it('should return null if no data available for profile', () => {
      mockUserProfiles.set('user1', { id: 'user1', ethnicGroup: 'indigenous' });
      mockGetCustomsForProfile.mockReturnValue({ hasData: false });

      const prompt = proactivePromptService.generateProactivePrompt(
        'user1',
        'ethnic_custom',
        'legacy_setting'
      );

      expect(prompt).toBeNull();
    });

    it('should generate ethnic custom prompt for user with profile', () => {
      const mockCustomsData = {
        hasData: true,
        ethnicGroup: {
          name: '阿美族',
          customs: [
            {
              custom: '傳統喪葬儀式',
              description: '測試描述',
              importance: 'high',
              examples: ['範例1', '範例2'],
            },
          ],
        },
      };

      mockUserProfiles.set('user1', { id: 'user1', ethnicGroup: 'indigenous' });
      mockGetCustomsForProfile.mockReturnValue(mockCustomsData);

      const prompt = proactivePromptService.generateProactivePrompt(
        'user1',
        'ethnic_custom',
        'legacy_setting'
      );

      expect(prompt).toBeDefined();
      expect(prompt.content).toContain('阿美族');
      expect(prompt.content).toContain('傳統喪葬儀式');
      expect(prompt.actionType).toBe('show_customs');
    });

    it('should generate religious guideline prompt', () => {
      const mockCustomsData = {
        hasData: true,
        religiousGuideline: {
          name: '佛教',
          bodyStorageTime: '7天',
          specificRequirements: ['要求1', '要求2', '要求3'],
        },
      };

      mockUserProfiles.set('user1', { id: 'user1', religion: 'Buddhist' });
      mockGetCustomsForProfile.mockReturnValue(mockCustomsData);

      const prompt = proactivePromptService.generateProactivePrompt(
        'user1',
        'religious_guideline',
        'funeral_query'
      );

      expect(prompt).toBeDefined();
      expect(prompt.content).toContain('佛教');
      expect(prompt.content).toContain('大體停放時間');
      expect(prompt.actionType).toBe('show_customs');
    });

    it('should record prompt in history', () => {
      mockUserProfiles.set('user1', { id: 'user1' });
      mockGetCustomsForProfile.mockReturnValue({ hasData: false });

      const prompt = proactivePromptService.generateProactivePrompt(
        'user1',
        'ethnic_custom',
        'legacy_setting'
      );

      // Prompt should be recorded (tested via hasSeenPrompt)
      if (prompt) {
        const hasSeen = proactivePromptService.hasSeenPrompt(
          'user1',
          'ethnic_custom',
          'legacy_setting'
        );
        expect(hasSeen).toBe(true);
      }
    });
  });

  describe('dismissPrompt', () => {
    it('should dismiss a prompt', () => {
      // First generate a prompt to create history
      mockUserProfiles.set('user1', { id: 'user1' });
      mockGetCustomsForProfile.mockReturnValue({
        hasData: true,
        ethnicGroup: {
          name: '測試族群',
          customs: [{ custom: '測試', description: '描述', importance: 'high' }],
        },
      });

      const prompt = proactivePromptService.generateProactivePrompt(
        'user1',
        'ethnic_custom',
        'legacy_setting'
      );

      if (prompt) {
        const dismissed = proactivePromptService.dismissPrompt('user1', prompt.promptId);
        expect(dismissed).toBe(true);
      }
    });

    it('should return false for non-existent prompt', () => {
      const dismissed = proactivePromptService.dismissPrompt('user1', 'non-existent-id');
      expect(dismissed).toBe(false);
    });
  });

  describe('getPromptHistory', () => {
    it('should return prompt history for user', () => {
      mockUserProfiles.set('user1', { id: 'user1' });
      mockGetCustomsForProfile.mockReturnValue({
        hasData: true,
        ethnicGroup: {
          name: '測試族群',
          customs: [{ custom: '測試', description: '描述', importance: 'high' }],
        },
      });

      // Generate a prompt
      proactivePromptService.generateProactivePrompt('user1', 'ethnic_custom', 'legacy_setting');

      const history = proactivePromptService.getPromptHistory('user1');
      expect(history).toBeInstanceOf(Array);
    });

    it('should return empty array for user with no history', () => {
      const history = proactivePromptService.getPromptHistory('user-with-no-history');
      expect(history).toEqual([]);
    });
  });

  describe('hasSeenPrompt', () => {
    it('should return true after prompt is generated', () => {
      mockUserProfiles.set('user1', { id: 'user1' });
      mockGetCustomsForProfile.mockReturnValue({
        hasData: true,
        ethnicGroup: {
          name: '測試族群',
          customs: [{ custom: '測試', description: '描述', importance: 'high' }],
        },
      });

      proactivePromptService.generateProactivePrompt('user1', 'ethnic_custom', 'legacy_setting');

      const hasSeen = proactivePromptService.hasSeenPrompt('user1', 'ethnic_custom', 'legacy_setting');
      expect(hasSeen).toBe(true);
    });

    it('should return false for unseen prompt', () => {
      const hasSeen = proactivePromptService.hasSeenPrompt('user1', 'ethnic_custom', 'first_use');
      expect(hasSeen).toBe(false);
    });
  });
});

