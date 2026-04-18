/**
 * User State Service Tests
 * @module tests/services/userStateService.test
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import {
  getUserState,
  setUserState,
  initializeUserState,
  getPendingActions,
  getStateHistory,
  hasState,
  updateStateData,
  resetUserState,
} from '../../src/services/userStateService.js';
import { UserState, canTransition } from '../../src/models/userState.js';
import { getDatabase, closeDatabase } from '../../src/database/db.js';

describe('UserStateService', () => {
  const testUserId = 'test-user-123';

  beforeEach(() => {
    // Clean up test data before each test
    const db = getDatabase();
    db.prepare('DELETE FROM user_state_history WHERE user_id = ?').run(testUserId);
    db.prepare('DELETE FROM user_states WHERE user_id = ?').run(testUserId);
  });

  afterEach(() => {
    // Clean up test data after each test
    const db = getDatabase();
    db.prepare('DELETE FROM user_state_history WHERE user_id = ?').run(testUserId);
    db.prepare('DELETE FROM user_states WHERE user_id = ?').run(testUserId);
  });

  describe('initializeUserState', () => {
    it('should initialize a new user with NEW_USER state', async () => {
      const state = await initializeUserState(testUserId);
      
      expect(state).toBeDefined();
      expect(state.currentState).toBe(UserState.NEW_USER);
      expect(state.userId).toBe(testUserId);
      expect(state.stateData).toEqual({});
    });

    it('should initialize with custom data', async () => {
      const customData = { role: 'patient' };
      const state = await initializeUserState(testUserId, customData);
      
      expect(state.stateData).toEqual(customData);
    });
  });

  describe('getUserState', () => {
    it('should return null for non-existent user', async () => {
      const state = await getUserState(testUserId);
      expect(state).toBeNull();
    });

    it('should return user state after initialization', async () => {
      await initializeUserState(testUserId);
      const state = await getUserState(testUserId);
      
      expect(state).toBeDefined();
      expect(state.currentState).toBe(UserState.NEW_USER);
    });

    it('should parse JSON state data correctly', async () => {
      const testData = { role: 'patient', name: 'Test User' };
      await setUserState(testUserId, UserState.NEW_USER, testData, true);
      const state = await getUserState(testUserId);
      
      expect(state.stateData).toEqual(testData);
    });
  });

  describe('setUserState', () => {
    beforeEach(async () => {
      await initializeUserState(testUserId);
    });

    it('should update user state with valid transition', async () => {
      const state = await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' });
      
      expect(state.currentState).toBe(UserState.ROLE_SELECTED);
      expect(state.previousState).toBe(UserState.NEW_USER);
      expect(state.stateData.role).toBe('patient');
    });

    it('should reject invalid state transition', async () => {
      await expect(
        setUserState(testUserId, UserState.FHIR_AUTH_COMPLETED, {})
      ).rejects.toThrow('Invalid state transition');
    });

    it('should allow transition with skipValidation flag', async () => {
      const state = await setUserState(
        testUserId,
        UserState.FHIR_AUTH_COMPLETED,
        {},
        true
      );
      
      expect(state.currentState).toBe(UserState.FHIR_AUTH_COMPLETED);
    });

    it('should update previous_state correctly', async () => {
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' });
      await setUserState(testUserId, UserState.FHIR_AUTH_PENDING, {});
      
      const state = await getUserState(testUserId);
      expect(state.currentState).toBe(UserState.FHIR_AUTH_PENDING);
      expect(state.previousState).toBe(UserState.ROLE_SELECTED);
    });

    it('should record state change history', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' });
      await setUserState(testUserId, UserState.ACTIVE, {});
      
      const history = await getStateHistory(testUserId, 10);
      expect(history.length).toBeGreaterThanOrEqual(3); // NEW_USER -> ROLE_SELECTED -> ACTIVE
      
      // Check latest history entry (should be ACTIVE)
      const latest = history[0];
      expect(latest.newState).toBe(UserState.ACTIVE);
      expect(latest.previousState).toBe(UserState.ROLE_SELECTED);
      
      // Check second entry (should be ROLE_SELECTED)
      if (history.length >= 2) {
        expect(history[1].newState).toBe(UserState.ROLE_SELECTED);
        expect(history[1].previousState).toBe(UserState.NEW_USER);
      }
    });
  });

  describe('getPendingActions', () => {
    it('should return select_role for new user', async () => {
      const actions = await getPendingActions(testUserId);
      expect(actions).toContain('select_role');
    });

    it('should return appropriate actions for ROLE_SELECTED state', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' }, true);
      
      const actions = await getPendingActions(testUserId);
      expect(actions).toContain('fhir_auth');
    });

    it('should return empty array for ACTIVE state', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ACTIVE, {}, true);
      
      const actions = await getPendingActions(testUserId);
      expect(actions).toEqual([]);
    });
  });

  describe('getStateHistory', () => {
    it('should return empty array for user with no history', async () => {
      const history = await getStateHistory(testUserId);
      expect(history).toEqual([]);
    });

    it('should return state history in descending order', async () => {
      await initializeUserState(testUserId);
      // Add small delay to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 10));
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' });
      await new Promise(resolve => setTimeout(resolve, 10));
      await setUserState(testUserId, UserState.ACTIVE, {});
      
      const history = await getStateHistory(testUserId, 10);
      expect(history.length).toBeGreaterThanOrEqual(3); // NEW_USER -> ROLE_SELECTED -> ACTIVE
      
      // Latest should be first (sorted by id DESC, which is auto-increment)
      expect(history[0].newState).toBe(UserState.ACTIVE);
    });

    it('should respect limit parameter', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ROLE_SELECTED, {});
      await setUserState(testUserId, UserState.ACTIVE, {});
      await setUserState(testUserId, UserState.INACTIVE, {});
      
      const history = await getStateHistory(testUserId, 2);
      expect(history.length).toBeLessThanOrEqual(2);
    });
  });

  describe('hasState', () => {
    it('should return false for non-existent user', async () => {
      const result = await hasState(testUserId, UserState.NEW_USER);
      expect(result).toBe(false);
    });

    it('should return true when user has the specified state', async () => {
      await initializeUserState(testUserId);
      const result = await hasState(testUserId, UserState.NEW_USER);
      expect(result).toBe(true);
    });

    it('should return false when user has different state', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ROLE_SELECTED, {}, true);
      
      const result = await hasState(testUserId, UserState.NEW_USER);
      expect(result).toBe(false);
    });
  });

  describe('updateStateData', () => {
    beforeEach(async () => {
      await initializeUserState(testUserId);
    });

    it('should update state data without changing state', async () => {
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' });
      await updateStateData(testUserId, { role: 'caregiver', name: 'Test User' });
      
      const state = await getUserState(testUserId);
      expect(state.currentState).toBe(UserState.ROLE_SELECTED);
      expect(state.stateData.role).toBe('caregiver');
      expect(state.stateData.name).toBe('Test User');
    });

    it('should merge data with existing state data', async () => {
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient', existing: 'data' });
      await updateStateData(testUserId, { newField: 'value' });
      
      const state = await getUserState(testUserId);
      expect(state.stateData.role).toBe('patient');
      expect(state.stateData.existing).toBe('data');
      expect(state.stateData.newField).toBe('value');
    });

    it('should throw error for non-existent user', async () => {
      await expect(
        updateStateData('non-existent-user', {})
      ).rejects.toThrow('User state not found');
    });
  });

  describe('resetUserState', () => {
    it('should reset user state to NEW_USER', async () => {
      await initializeUserState(testUserId);
      await setUserState(testUserId, UserState.ROLE_SELECTED, { role: 'patient' });
      
      const resetState = await resetUserState(testUserId);
      expect(resetState.currentState).toBe(UserState.NEW_USER);
      
      const state = await getUserState(testUserId);
      expect(state.currentState).toBe(UserState.NEW_USER);
    });
  });

  describe('State Transitions', () => {
    it('should allow valid transitions', () => {
      expect(canTransition(UserState.NEW_USER, UserState.ROLE_SELECTED)).toBe(true);
      expect(canTransition(UserState.ROLE_SELECTED, UserState.ACTIVE)).toBe(true);
      expect(canTransition(UserState.ACTIVE, UserState.INACTIVE)).toBe(true);
      expect(canTransition(UserState.INACTIVE, UserState.ACTIVE)).toBe(true);
    });

    it('should reject invalid transitions', () => {
      expect(canTransition(UserState.NEW_USER, UserState.FHIR_AUTH_COMPLETED)).toBe(false);
      expect(canTransition(UserState.ROLE_SELECTED, UserState.NEW_USER)).toBe(false);
      expect(canTransition(UserState.ACTIVE, UserState.NEW_USER)).toBe(false);
    });

    it('should allow first state for new users', () => {
      expect(canTransition(null, UserState.NEW_USER)).toBe(true);
      expect(canTransition(null, UserState.ROLE_SELECTED)).toBe(true);
      expect(canTransition(null, UserState.ACTIVE)).toBe(true);
    });
  });
});

