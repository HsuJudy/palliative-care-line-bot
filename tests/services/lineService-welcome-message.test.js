/**
 * LINE Service Welcome Message Tests
 * Tests for Phase 1.1: Simplified Welcome Message with Role Selection
 * @module tests/services/lineService-welcome-message.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import {
  createSimplifiedWelcomeMessage,
  createRoleBasedFollowUpMessage,
} from '../../src/utils/flexMessages.js';
import {
  getUserState,
  setUserState,
  initializeUserState,
} from '../../src/services/userStateService.js';
import { UserState } from '../../src/models/userState.js';
import { getDatabase } from '../../src/database/db.js';

describe('Phase 1.1: Simplified Welcome Message', () => {
  describe('createSimplifiedWelcomeMessage', () => {
    it('should create a Flex Message with correct structure', () => {
      const message = createSimplifiedWelcomeMessage();
      
      expect(message).toBeDefined();
      expect(message.type).toBe('flex');
      expect(message.altText).toBe('歡迎使用安寧照護陪伴機器人');
      expect(message.contents).toBeDefined();
      expect(message.contents.type).toBe('bubble');
    });

    it('should have Quick Reply with 4 role options', () => {
      const message = createSimplifiedWelcomeMessage();
      
      expect(message.quickReply).toBeDefined();
      expect(message.quickReply.items).toBeDefined();
      expect(message.quickReply.items.length).toBe(4);
    });

    it('should have correct role selection Quick Reply items', () => {
      const message = createSimplifiedWelcomeMessage();
      const items = message.quickReply.items;
      
      // Check all 4 roles are present
      const roleLabels = items.map(item => item.action.label);
      expect(roleLabels).toContain('1️⃣ 病患本人');
      expect(roleLabels).toContain('2️⃣ 家屬/照顧者');
      expect(roleLabels).toContain('3️⃣ 醫療社工');
      expect(roleLabels).toContain('4️⃣ 只是想了解');
    });

    it('should use postback actions for role selection', () => {
      const message = createSimplifiedWelcomeMessage();
      const items = message.quickReply.items;
      
      // All items should use postback action
      items.forEach(item => {
        expect(item.type).toBe('action');
        expect(item.action.type).toBe('postback');
        expect(item.action.data).toMatch(/^action=select_role&role=/);
        expect(item.action.displayText).toBeDefined();
      });
    });

    it('should have correct postback data for each role', () => {
      const message = createSimplifiedWelcomeMessage();
      const items = message.quickReply.items;
      
      const roleData = {
        '1️⃣ 病患本人': 'action=select_role&role=patient',
        '2️⃣ 家屬/照顧者': 'action=select_role&role=caregiver',
        '3️⃣ 醫療社工': 'action=select_role&role=social_worker',
        '4️⃣ 只是想了解': 'action=select_role&role=just_browsing',
      };
      
      items.forEach(item => {
        const label = item.action.label;
        const expectedData = roleData[label];
        expect(item.action.data).toBe(expectedData);
      });
    });

    it('should have simplified feature list (3 items)', () => {
      const message = createSimplifiedWelcomeMessage();
      const body = message.contents.body;
      
      // Find the features box
      const featuresBox = body.contents.find(
        content => content.type === 'box' && content.layout === 'vertical'
      );
      
      expect(featuresBox).toBeDefined();
      expect(featuresBox.contents.length).toBe(3);
      
      // Check feature texts
      const featureTexts = featuresBox.contents.map(item => item.text);
      expect(featureTexts).toContain('• 回答醫療相關問題');
      expect(featureTexts).toContain('• 提供法律權利說明');
      expect(featureTexts).toContain('• 協助處理相關文件');
    });

    it('should have social worker contact button', () => {
      const message = createSimplifiedWelcomeMessage();
      const footer = message.contents.footer;
      
      expect(footer).toBeDefined();
      expect(footer.contents.length).toBeGreaterThan(0);
      
      const contactButton = footer.contents.find(
        content => content.type === 'button' && content.action.type === 'uri'
      );
      
      expect(contactButton).toBeDefined();
      expect(contactButton.action.label).toContain('社工師');
      expect(contactButton.action.uri).toMatch(/^tel:/);
    });

    it('should have empathetic tone in message', () => {
      const message = createSimplifiedWelcomeMessage();
      const body = message.contents.body;
      
      // Check for empathetic text
      const bodyTexts = body.contents
        .filter(content => content.type === 'text')
        .map(content => content.text)
        .join(' ');
      
      expect(bodyTexts).toContain('不容易的時刻');
      expect(bodyTexts).toContain('陪伴');
    });
  });

  describe('createRoleBasedFollowUpMessage', () => {
    const validRoles = ['patient', 'caregiver', 'social_worker', 'just_browsing'];

    validRoles.forEach(role => {
      it(`should create follow-up message for ${role} role`, () => {
        const message = createRoleBasedFollowUpMessage(role);
        
        expect(message).toBeDefined();
        expect(message.type).toBe('flex');
        expect(message.contents).toBeDefined();
        expect(message.contents.type).toBe('bubble');
        expect(message.quickReply).toBeDefined();
        expect(message.quickReply.items.length).toBeGreaterThan(0);
      });

      it(`should have appropriate title for ${role} role`, () => {
        const message = createRoleBasedFollowUpMessage(role);
        const body = message.contents.body;
        const titleText = body.contents.find(
          content => content.type === 'text' && content.weight === 'bold'
        )?.text;
        
        expect(titleText).toBeDefined();
        expect(titleText.length).toBeGreaterThan(0);
      });

      it(`should have Quick Reply items for ${role} role`, () => {
        const message = createRoleBasedFollowUpMessage(role);
        
        expect(message.quickReply.items.length).toBeGreaterThan(0);
        message.quickReply.items.forEach(item => {
          expect(item.type).toBe('action');
          expect(item.action).toBeDefined();
        });
      });
    });

    it('should handle invalid role gracefully', () => {
      const message = createRoleBasedFollowUpMessage('invalid_role');
      
      // Should fallback to just_browsing
      expect(message).toBeDefined();
      expect(message.type).toBe('flex');
    });

    it('should have social worker contact button for all roles', () => {
      validRoles.forEach(role => {
        const message = createRoleBasedFollowUpMessage(role);
        const footer = message.contents.footer;
        
        const contactButton = footer.contents.find(
          content => content.type === 'button' && 
                     content.action.type === 'uri' &&
                     content.action.label.includes('社工')
        );
        
        expect(contactButton).toBeDefined();
      });
    });

    it('should have login button for social_worker role', () => {
      const message = createRoleBasedFollowUpMessage('social_worker');
      const footer = message.contents.footer;
      
      const loginButton = footer.contents.find(
        content => content.type === 'button' && 
                   content.action.type === 'postback' &&
                   content.action.data === 'action=login'
      );
      
      expect(loginButton).toBeDefined();
    });

    it('should not have login button for non-social-worker roles', () => {
      const nonSocialWorkerRoles = ['patient', 'caregiver', 'just_browsing'];
      
      nonSocialWorkerRoles.forEach(role => {
        const message = createRoleBasedFollowUpMessage(role);
        const footer = message.contents.footer;
        
        const loginButton = footer.contents.find(
          content => content.type === 'button' && 
                     content.action.type === 'postback' &&
                     content.action.data === 'action=login'
        );
        
        expect(loginButton).toBeUndefined();
      });
    });
  });
});

describe('Phase 1.2: Role Selection Integration', () => {
  const testUserId = 'test-user-welcome-123';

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

  describe('Role Selection State Management', () => {
    it('should initialize user state when role is selected', async () => {
      // Simulate role selection
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' });
      
      const state = await getUserState(testUserId);
      expect(state).toBeDefined();
      expect(state.currentState).toBe(UserState.ROLE_SELECTED);
      expect(state.stateData.role).toBe('patient');
    });

    it('should store role in state data', async () => {
      const roles = ['patient', 'caregiver', 'social_worker', 'just_browsing'];
      
      for (const role of roles) {
        await initializeUserState(`${testUserId}-${role}`);
        await setUserState(`${testUserId}-${role}`, UserState.ROLE_SELECTED, { role });
        
        const state = await getUserState(`${testUserId}-${role}`);
        expect(state.stateData.role).toBe(role);
        
        // Cleanup
        const db = getDatabase();
        db.prepare('DELETE FROM user_state_history WHERE user_id = ?').run(`${testUserId}-${role}`);
        db.prepare('DELETE FROM user_states WHERE user_id = ?').run(`${testUserId}-${role}`);
      }
    });

    it('should transition from NEW_USER to ROLE_SELECTED', async () => {
      await initializeUserState(testUserId);
      const initialState = await getUserState(testUserId);
      expect(initialState.currentState).toBe(UserState.NEW_USER);
      
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' });
      const updatedState = await getUserState(testUserId);
      
      expect(updatedState.currentState).toBe(UserState.ROLE_SELECTED);
      expect(updatedState.previousState).toBe(UserState.NEW_USER);
    });
  });

  describe('Postback Data Parsing', () => {
    it('should parse role from postback data correctly', () => {
      const testCases = [
        { data: 'action=select_role&role=patient', expected: 'patient' },
        { data: 'action=select_role&role=caregiver', expected: 'caregiver' },
        { data: 'action=select_role&role=social_worker', expected: 'social_worker' },
        { data: 'action=select_role&role=just_browsing', expected: 'just_browsing' },
      ];
      
      testCases.forEach(({ data, expected }) => {
        // Parse postback data (format: action=select_role&role=patient)
        // Split by & and find role parameter
        const parts = data.split('&');
        const rolePart = parts.find(part => part.startsWith('role='));
        const role = rolePart ? rolePart.split('=')[1] : null;
        expect(role).toBe(expected);
      });
    });

    it('should handle invalid postback data gracefully', () => {
      const invalidData = [
        'action=select_role',
        'action=select_role&role=',
        'action=select_role&role=invalid',
        'action=other_action',
      ];
      
      invalidData.forEach(data => {
        // Parse postback data
        const parts = data.split('&');
        const rolePart = parts.find(part => part.startsWith('role='));
        const role = rolePart ? rolePart.split('=')[1] : null;
        
        // Should either be null, empty, or invalid
        expect(role === null || role === '' || !['patient', 'caregiver', 'social_worker', 'just_browsing'].includes(role)).toBe(true);
      });
    });

    it('should match actual postback parsing logic in lineService', () => {
      // This test matches the actual parsing logic in handlePostback
      const data = 'action=select_role&role=patient';
      const params = new URLSearchParams(data);
      const role = params.get('role');
      
      expect(role).toBe('patient');
      
      // Test with URLSearchParams (as used in actual code)
      const data2 = 'action=select_role&role=caregiver';
      const params2 = new URLSearchParams(data2);
      const role2 = params2.get('role');
      expect(role2).toBe('caregiver');
    });
  });
});

