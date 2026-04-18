/**
 * LINE Service Welcome Back Tests
 * Tests for Phase 1.4: Welcome Back Logic for Returning Users
 * @module tests/services/lineService-welcome-back.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import {
  createWelcomeBackMessage,
  createPendingActionsMessage,
} from '../../src/utils/flexMessages.js';
import {
  getUserState,
  setUserState,
  initializeUserState,
  getPendingActions,
} from '../../src/services/userStateService.js';
import { UserState } from '../../src/models/userState.js';
import { getDatabase } from '../../src/database/db.js';

describe('Phase 1.4: Welcome Back Logic', () => {
  const testUserId = 'test-user-welcome-back-123';

  beforeEach(() => {
    // Clean up test data
    const db = getDatabase();
    db.prepare('DELETE FROM user_state_history WHERE user_id = ?').run(testUserId);
    db.prepare('DELETE FROM user_states WHERE user_id = ?').run(testUserId);
  });

  afterEach(() => {
    // Clean up test data
    const db = getDatabase();
    db.prepare('DELETE FROM user_state_history WHERE user_id = ?').run(testUserId);
    db.prepare('DELETE FROM user_states WHERE user_id = ?').run(testUserId);
  });

  describe('createWelcomeBackMessage', () => {
    it('should create a Flex Message with correct structure', () => {
      const message = createWelcomeBackMessage(testUserId);
      
      expect(message).toBeDefined();
      expect(message.type).toBe('flex');
      expect(message.altText).toBe('歡迎回來');
      expect(message.contents).toBeDefined();
      expect(message.contents.type).toBe('bubble');
    });

    it('should have welcoming tone in message', () => {
      const message = createWelcomeBackMessage(testUserId);
      const header = message.contents.header;
      const body = message.contents.body;
      
      // Check header
      const headerText = header.contents.find(c => c.type === 'text')?.text || '';
      expect(headerText).toContain('歡迎回來');
      
      // Check body
      const bodyTexts = body.contents
        .filter(content => content.type === 'text')
        .map(content => content.text)
        .join(' ');
      
      expect(bodyTexts).toContain('很高興');
    });

    it('should have social worker contact button', () => {
      const message = createWelcomeBackMessage(testUserId);
      const footer = message.contents.footer;
      
      expect(footer).toBeDefined();
      const contactButton = footer.contents.find(
        content => content.type === 'button' && content.action.type === 'uri'
      );
      
      expect(contactButton).toBeDefined();
      expect(contactButton.action.label).toContain('社工師');
      expect(contactButton.action.uri).toMatch(/^tel:/);
    });
  });

  describe('createPendingActionsMessage', () => {
    it('should return null for empty pending actions', () => {
      const message = createPendingActionsMessage([]);
      expect(message).toBeNull();
    });

    it('should return null for null pending actions', () => {
      const message = createPendingActionsMessage(null);
      expect(message).toBeNull();
    });

    it('should create message for select_role action', () => {
      const message = createPendingActionsMessage(['select_role']);
      
      expect(message).toBeDefined();
      expect(message.type).toBe('flex');
      expect(message.altText).toBe('您有未完成的動作');
      
      // Check that it contains role selection info (in box contents)
      const allTexts = message.contents.body.contents
        .flatMap(content => {
          if (content.type === 'box' && content.contents) {
            return content.contents
              .filter(c => c.type === 'text')
              .map(c => c.text);
          }
          return content.type === 'text' ? [content.text] : [];
        })
        .join(' ');
      
      expect(allTexts).toContain('選擇您的角色');
    });

    it('should create message for fhir_auth action', () => {
      const message = createPendingActionsMessage(['fhir_auth']);
      
      expect(message).toBeDefined();
      const allTexts = message.contents.body.contents
        .flatMap(content => {
          if (content.type === 'box' && content.contents) {
            return content.contents
              .filter(c => c.type === 'text')
              .map(c => c.text);
          }
          return content.type === 'text' ? [content.text] : [];
        })
        .join(' ');
      
      expect(allTexts).toContain('醫療系統授權');
    });

    it('should create message for complete_fhir_auth action', () => {
      const message = createPendingActionsMessage(['complete_fhir_auth']);
      
      expect(message).toBeDefined();
      const allTexts = message.contents.body.contents
        .flatMap(content => {
          if (content.type === 'box' && content.contents) {
            return content.contents
              .filter(c => c.type === 'text')
              .map(c => c.text);
          }
          return content.type === 'text' ? [content.text] : [];
        })
        .join(' ');
      
      expect(allTexts).toContain('授權尚未完成');
    });

    it('should create message for provide_ethnic_background action', () => {
      const message = createPendingActionsMessage(['provide_ethnic_background']);
      
      expect(message).toBeDefined();
      const allTexts = message.contents.body.contents
        .flatMap(content => {
          if (content.type === 'box' && content.contents) {
            return content.contents
              .filter(c => c.type === 'text')
              .map(c => c.text);
          }
          return content.type === 'text' ? [content.text] : [];
        })
        .join(' ');
      
      expect(allTexts).toContain('族群背景');
    });

    it('should create message for reactivate action', () => {
      const message = createPendingActionsMessage(['reactivate']);
      
      expect(message).toBeDefined();
      const allTexts = message.contents.body.contents
        .flatMap(content => {
          if (content.type === 'box' && content.contents) {
            return content.contents
              .filter(c => c.type === 'text')
              .map(c => c.text);
          }
          return content.type === 'text' ? [content.text] : [];
        })
        .join(' ');
      
      expect(allTexts).toContain('重新啟用');
    });

    it('should handle multiple pending actions', () => {
      const message = createPendingActionsMessage([
        'select_role',
        'fhir_auth',
        'provide_ethnic_background',
      ]);
      
      expect(message).toBeDefined();
      expect(message.contents.footer.contents.length).toBeGreaterThan(1);
    });

    it('should have action buttons in footer', () => {
      const message = createPendingActionsMessage(['select_role']);
      
      expect(message.contents.footer).toBeDefined();
      const buttons = message.contents.footer.contents.filter(
        content => content.type === 'button'
      );
      
      expect(buttons.length).toBeGreaterThan(0);
    });

    it('should have social worker contact button', () => {
      const message = createPendingActionsMessage(['select_role']);
      
      const contactButton = message.contents.footer.contents.find(
        content => content.type === 'button' && 
                   content.action.type === 'uri' &&
                   content.action.label.includes('社工')
      );
      
      expect(contactButton).toBeDefined();
    });
  });

  describe('Returning User Detection', () => {
    it('should identify new user correctly', async () => {
      const state = await getUserState(testUserId);
      expect(state).toBeNull();
    });

    it('should identify returning user correctly', async () => {
      await initializeUserState(testUserId);
      const state = await getUserState(testUserId);
      
      expect(state).toBeDefined();
      expect(state.currentState).toBe(UserState.NEW_USER);
    });

    it('should identify returning user with role selected', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' });
      
      const state = await getUserState(testUserId);
      expect(state).toBeDefined();
      expect(state.currentState).toBe(UserState.ROLE_SELECTED);
      expect(state.stateData.role).toBe('patient');
    });
  });

  describe('Pending Actions Detection', () => {
    it('should return select_role for new user', async () => {
      const actions = await getPendingActions(testUserId);
      expect(actions).toContain('select_role');
    });

    it('should return fhir_auth for ROLE_SELECTED state', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' });
      
      const actions = await getPendingActions(testUserId);
      expect(actions).toContain('fhir_auth');
    });

    it('should return complete_fhir_auth for FHIR_AUTH_PENDING state', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' }, true);
      await setUserState(testUserId, UserState.FHIR_AUTH_PENDING, {}, true);
      
      const actions = await getPendingActions(testUserId);
      expect(actions).toContain('complete_fhir_auth');
    });

    it('should return provide_ethnic_background for ETHNIC_PROMPT_PENDING state', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ETHNIC_PROMPT_PENDING, {}, true);
      
      const actions = await getPendingActions(testUserId);
      expect(actions).toContain('provide_ethnic_background');
    });

    it('should return reactivate for INACTIVE state', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ACTIVE, {}, true);
      await setUserState(testUserId, UserState.INACTIVE, {}, true);
      
      const actions = await getPendingActions(testUserId);
      expect(actions).toContain('reactivate');
    });

    it('should return empty array for ACTIVE state', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ACTIVE, {}, true);
      
      const actions = await getPendingActions(testUserId);
      expect(actions).toEqual([]);
    });
  });

  describe('Integration: Welcome Back Flow', () => {
    it('should handle returning user with no pending actions', async () => {
      // Setup: user is in ACTIVE state
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ACTIVE, {}, true);
      
      const state = await getUserState(testUserId);
      expect(state).toBeDefined();
      expect(state.currentState).toBe(UserState.ACTIVE);
      
      const actions = await getPendingActions(testUserId);
      expect(actions).toEqual([]);
      
      // Pending actions message should be null
      const pendingMessage = createPendingActionsMessage(actions);
      expect(pendingMessage).toBeNull();
    });

    it('should handle returning user with pending actions', async () => {
      // Setup: user is in ROLE_SELECTED state (has pending fhir_auth)
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' }, true);
      
      const actions = await getPendingActions(testUserId);
      expect(actions).toContain('fhir_auth');
      
      // Pending actions message should be created
      const pendingMessage = createPendingActionsMessage(actions);
      expect(pendingMessage).toBeDefined();
      expect(pendingMessage.type).toBe('flex');
    });

    it('should handle multiple pending actions', async () => {
      // Setup: user has multiple pending actions
      // Note: In practice, a user typically has one pending action at a time,
      // but we test the capability to handle multiple
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' }, true);
      
      const actions = await getPendingActions(testUserId);
      // Add another action manually for testing
      actions.push('provide_ethnic_background');
      
      const pendingMessage = createPendingActionsMessage(actions);
      expect(pendingMessage).toBeDefined();
      
      // Should have multiple action buttons
      const actionButtons = pendingMessage.contents.footer.contents.filter(
        content => content.type === 'button' && 
                   content.action.type !== 'uri' || 
                   !content.action.label.includes('社工')
      );
      expect(actionButtons.length).toBeGreaterThan(1);
    });
  });
});

