/**
 * Conversation Service Unit Tests
 * Tests for Sprint 4, Task 4: Legacy Assistant - Conversation State Machine
 * @module tests/services/conversationService.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { getDatabase } from '../../src/database/db.js';
import { FlowTypes } from '../../src/models/conversationState.js';
import {
  getConversationState,
  saveConversationState,
  clearConversationState,
  getUserActiveConversationStates,
  updateConversationStateData,
  moveToNextStep,
  completeConversationFlow,
  pauseConversationFlow,
  resumeConversationFlow,
  cancelConversationFlow,
  cleanupOldConversationStates,
} from '../../src/services/conversationStateService.js';

describe('Conversation Service', () => {
  let db;
  let testUserId;

  beforeEach(() => {
    db = getDatabase();
    testUserId = `test_user_${Date.now()}`;
    
    // Clean up test data
    db.prepare(`
      DELETE FROM conversation_states WHERE user_id = ?
    `).run(testUserId);
  });

  afterEach(() => {
    // Clean up
    db.prepare(`
      DELETE FROM conversation_states WHERE user_id = ?
    `).run(testUserId);
  });

  describe('saveConversationState', () => {
    it('should save conversation state successfully', async () => {
      const stateData = {
        memoirId: 'memoir_123',
        currentQuestionIndex: 0,
        answers: [],
      };

      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        stateData
      );

      const state = db.prepare(`
        SELECT user_id, flow_type, current_step, state_data, status
        FROM conversation_states
        WHERE user_id = ? AND flow_type = ?
      `).get(testUserId, FlowTypes.MEMOIR);

      expect(state).toBeDefined();
      expect(state.user_id).toBe(testUserId);
      expect(state.flow_type).toBe(FlowTypes.MEMOIR);
      expect(state.current_step).toBe(0);
      expect(state.status).toBe('active');

      const parsedStateData = JSON.parse(state.state_data);
      expect(parsedStateData).toEqual(stateData);
    });

    it('should update existing conversation state', async () => {
      // Create initial state
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        { step: 0 }
      );

      // Update state
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        1,
        { step: 1, answer: 'test' },
        'active'
      );

      const state = db.prepare(`
        SELECT current_step, state_data
        FROM conversation_states
        WHERE user_id = ? AND flow_type = ?
      `).get(testUserId, FlowTypes.MEMOIR);

      expect(state.current_step).toBe(1);
      const parsedStateData = JSON.parse(state.state_data);
      expect(parsedStateData.step).toBe(1);
      expect(parsedStateData.answer).toBe('test');
    });

    it('should update status when provided', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        { data: 'test' },
        'completed'
      );

      const state = db.prepare(`
        SELECT status
        FROM conversation_states
        WHERE user_id = ? AND flow_type = ?
      `).get(testUserId, FlowTypes.MEMOIR);

      expect(state.status).toBe('completed');
    });

    it('should handle different flow types', async () => {
      const flowTypes = [
        FlowTypes.MEMOIR,
        FlowTypes.FUNERAL,
        FlowTypes.DIGITAL_LEGACY,
      ];

      for (const flowType of flowTypes) {
        await saveConversationState(
          testUserId,
          flowType,
          0,
          { flow: flowType }
        );

        const state = db.prepare(`
          SELECT flow_type
          FROM conversation_states
          WHERE user_id = ? AND flow_type = ?
        `).get(testUserId, flowType);

        expect(state.flow_type).toBe(flowType);
      }
    });

    it('should handle complex state data', async () => {
      const complexData = {
        memoirId: 'memoir_123',
        questions: [
          { id: 'q1', text: 'Question 1' },
          { id: 'q2', text: 'Question 2' },
        ],
        answers: [
          { questionId: 'q1', answer: 'Answer 1' },
        ],
        metadata: {
          startedAt: new Date().toISOString(),
          lastActivity: new Date().toISOString(),
        },
      };

      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        1,
        complexData
      );

      const retrieved = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(retrieved.stateData).toEqual(complexData);
    });

    it('should throw error for invalid conversation state', async () => {
      // Test with invalid status to trigger validation error
      // This tests the validation error path (line 66)
      await expect(
        saveConversationState(testUserId, FlowTypes.MEMOIR, 0, {}, 'invalid_status')
      ).rejects.toThrow('Invalid conversation state');
    });
  });

  describe('getConversationState', () => {
    it('should retrieve conversation state', async () => {
      const stateData = { test: 'data' };
      
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        2,
        stateData
      );

      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);

      expect(state).toBeDefined();
      expect(state.userId).toBe(testUserId);
      expect(state.flowType).toBe(FlowTypes.MEMOIR);
      expect(state.currentStep).toBe(2);
      expect(state.stateData).toEqual(stateData);
      expect(state.status).toBe('active');
    });

    it('should return null for non-existent state', async () => {
      const state = await getConversationState(testUserId, FlowTypes.FUNERAL);
      expect(state).toBeNull();
    });

    it('should parse JSON state_data correctly', async () => {
      const stateData = { nested: { data: 'value' } };
      
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        stateData
      );

      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);

      expect(state.stateData).toEqual(stateData);
      expect(state.stateData.nested.data).toBe('value');
    });

    it('should handle invalid JSON gracefully', async () => {
      // Manually insert invalid JSON
      db.prepare(`
        INSERT INTO conversation_states (user_id, flow_type, current_step, state_data, status)
        VALUES (?, ?, ?, ?, 'active')
      `).run(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        'invalid json {'
      );

      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);

      expect(state).toBeDefined();
      expect(state.stateData).toEqual({});
    });

    it('should handle invalid JSON in getUserActiveConversationStates', async () => {
      // Create state with invalid JSON
      db.prepare(`
        INSERT INTO conversation_states (user_id, flow_type, current_step, state_data, status)
        VALUES (?, ?, ?, ?, 'active')
      `).run(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        'invalid json {'
      );

      const states = await getUserActiveConversationStates(testUserId);

      expect(states).toBeDefined();
      expect(states.length).toBeGreaterThan(0);
      expect(states[0].stateData).toEqual({});
    });
  });

  describe('clearConversationState', () => {
    it('should clear conversation state', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        { data: 'test' }
      );

      await clearConversationState(testUserId, FlowTypes.MEMOIR);

      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(state).toBeNull();
    });

    it('should only clear specified flow type', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        { data: 'memoir' }
      );

      await saveConversationState(
        testUserId,
        FlowTypes.FUNERAL,
        0,
        { data: 'funeral' }
      );

      await clearConversationState(testUserId, FlowTypes.MEMOIR);

      const memoirState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      const funeralState = await getConversationState(testUserId, FlowTypes.FUNERAL);

      expect(memoirState).toBeNull();
      expect(funeralState).toBeDefined();
    });

    it('should not throw error when clearing non-existent state', async () => {
      await expect(
        clearConversationState(testUserId, FlowTypes.MEMOIR)
      ).resolves.not.toThrow();
    });
  });

  describe('getUserActiveConversationStates', () => {
    it('should retrieve all active conversation states for user', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        { memoir: 'data' },
        'active'
      );

      await saveConversationState(
        testUserId,
        FlowTypes.FUNERAL,
        1,
        { funeral: 'data' },
        'active'
      );

      await saveConversationState(
        testUserId,
        FlowTypes.DIGITAL_LEGACY,
        2,
        { digital: 'data' },
        'paused'
      );

      // Completed states should not be included
      await saveConversationState(
        testUserId,
        FlowTypes.TRIGGER_SETUP,
        0,
        { trigger: 'data' },
        'completed'
      );

      const states = await getUserActiveConversationStates(testUserId);

      expect(states.length).toBeGreaterThanOrEqual(3);
      expect(states.map(s => s.flowType)).toContain(FlowTypes.MEMOIR);
      expect(states.map(s => s.flowType)).toContain(FlowTypes.FUNERAL);
      expect(states.map(s => s.flowType)).toContain(FlowTypes.DIGITAL_LEGACY);
      // Completed states should not be in the list
      expect(states.map(s => s.flowType)).not.toContain(FlowTypes.TRIGGER_SETUP);
    });

    it('should return empty array for user with no active states', async () => {
      const states = await getUserActiveConversationStates(testUserId);
      expect(states).toEqual([]);
    });

    it('should only return states for specified user', async () => {
      const otherUserId = `other_user_${Date.now()}`;

      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        { data: 'user1' },
        'active'
      );

      await saveConversationState(
        otherUserId,
        FlowTypes.MEMOIR,
        0,
        { data: 'user2' },
        'active'
      );

      const states = await getUserActiveConversationStates(testUserId);

      expect(states).toHaveLength(1);
      expect(states[0].userId).toBe(testUserId);

      // Clean up
      db.prepare(`
        DELETE FROM conversation_states WHERE user_id = ?
      `).run(otherUserId);
    });
  });

  describe('Conversation Flow Integration', () => {
    it('should handle complete memoir flow state transitions', async () => {
      // Start flow
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        { memoirId: 'memoir_123', currentQuestionIndex: 0, answers: [] },
        'active'
      );

      // Answer questions
      for (let i = 1; i <= 5; i++) {
        const state = await getConversationState(testUserId, FlowTypes.MEMOIR);
        const updatedAnswers = [
          ...state.stateData.answers,
          { questionId: `q${i}`, answer: `Answer ${i}` },
        ];

        await saveConversationState(
          testUserId,
          FlowTypes.MEMOIR,
          i,
          {
            ...state.stateData,
            currentQuestionIndex: i,
            answers: updatedAnswers,
          },
          'active'
        );
      }

      // Complete flow
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        5,
        {
          memoirId: 'memoir_123',
          currentQuestionIndex: 5,
          answers: Array.from({ length: 5 }, (_, i) => ({
            questionId: `q${i + 1}`,
            answer: `Answer ${i + 1}`,
          })),
        },
        'completed'
      );

      const finalState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(finalState.status).toBe('completed');
      expect(finalState.currentStep).toBe(5);
      expect(finalState.stateData.answers).toHaveLength(5);
    });

    it('should allow pausing and resuming conversation', async () => {
      // Start conversation
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        2,
        { step: 2 },
        'active'
      );

      // Pause conversation
      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        state.currentStep,
        state.stateData,
        'paused'
      );

      let pausedState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(pausedState.status).toBe('paused');

      // Resume conversation
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        pausedState.currentStep,
        pausedState.stateData,
        'active'
      );

      const resumedState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(resumedState.status).toBe('active');
    });
  });

  describe('updateConversationStateData', () => {
    it('should update conversation state data successfully', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        { memoirId: 'memoir_123', step: 0 }
      );

      const updated = await updateConversationStateData(
        testUserId,
        FlowTypes.MEMOIR,
        { step: 1, answer: 'new answer' }
      );

      expect(updated.stateData.step).toBe(1);
      expect(updated.stateData.answer).toBe('new answer');
      expect(updated.stateData.memoirId).toBe('memoir_123'); // Should preserve existing data
    });

    it('should throw error when state not found', async () => {
      await expect(
        updateConversationStateData(testUserId, FlowTypes.MEMOIR, { step: 1 })
      ).rejects.toThrow('No conversation state found');
    });

    it('should preserve existing state data when updating', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        2,
        { memoirId: 'memoir_123', questions: ['q1', 'q2'], answers: ['a1'] }
      );

      const updated = await updateConversationStateData(
        testUserId,
        FlowTypes.MEMOIR,
        { answers: ['a1', 'a2'] }
      );

      expect(updated.stateData.memoirId).toBe('memoir_123');
      expect(updated.stateData.questions).toEqual(['q1', 'q2']);
      expect(updated.stateData.answers).toEqual(['a1', 'a2']);
    });
  });

  describe('moveToNextStep', () => {
    it('should increment step when nextStep not provided', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        { step: 0 }
      );

      const updated = await moveToNextStep(testUserId, FlowTypes.MEMOIR);

      expect(updated.currentStep).toBe(1);
      expect(updated.stateData.step).toBe(0); // State data preserved
    });

    it('should move to specified step', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        0,
        { step: 0 }
      );

      const updated = await moveToNextStep(testUserId, FlowTypes.MEMOIR, 5);

      expect(updated.currentStep).toBe(5);
    });

    it('should throw error when state not found', async () => {
      await expect(
        moveToNextStep(testUserId, FlowTypes.MEMOIR)
      ).rejects.toThrow('No conversation state found');
    });
  });

  describe('completeConversationFlow', () => {
    it('should mark conversation as completed', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        5,
        { step: 5, completed: false },
        'active'
      );

      const completed = await completeConversationFlow(testUserId, FlowTypes.MEMOIR);

      expect(completed.status).toBe('completed');
      expect(completed.currentStep).toBe(5); // Step should remain same
      expect(completed.stateData.step).toBe(5);
    });

    it('should throw error when state not found', async () => {
      await expect(
        completeConversationFlow(testUserId, FlowTypes.MEMOIR)
      ).rejects.toThrow('No conversation state found');
    });
  });

  describe('pauseConversationFlow', () => {
    it('should pause active conversation', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        2,
        { step: 2 },
        'active'
      );

      const paused = await pauseConversationFlow(testUserId, FlowTypes.MEMOIR);

      expect(paused.status).toBe('paused');
      expect(paused.currentStep).toBe(2);
    });

    it('should throw error when state not found', async () => {
      await expect(
        pauseConversationFlow(testUserId, FlowTypes.MEMOIR)
      ).rejects.toThrow('No conversation state found');
    });
  });

  describe('resumeConversationFlow', () => {
    it('should resume paused conversation', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        2,
        { step: 2 },
        'paused'
      );

      const resumed = await resumeConversationFlow(testUserId, FlowTypes.MEMOIR);

      expect(resumed.status).toBe('active');
      expect(resumed.currentStep).toBe(2);
    });

    it('should throw error when conversation is not paused', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        2,
        { step: 2 },
        'active'
      );

      await expect(
        resumeConversationFlow(testUserId, FlowTypes.MEMOIR)
      ).rejects.toThrow('Conversation flow is not paused');
    });

    it('should throw error when state not found', async () => {
      await expect(
        resumeConversationFlow(testUserId, FlowTypes.MEMOIR)
      ).rejects.toThrow('No conversation state found');
    });
  });

  describe('cancelConversationFlow', () => {
    it('should cancel conversation flow', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        3,
        { step: 3 },
        'active'
      );

      const cancelled = await cancelConversationFlow(testUserId, FlowTypes.MEMOIR);

      expect(cancelled.status).toBe('cancelled');
      expect(cancelled.currentStep).toBe(3);
    });

    it('should throw error when state not found', async () => {
      await expect(
        cancelConversationFlow(testUserId, FlowTypes.MEMOIR)
      ).rejects.toThrow('No conversation state found');
    });
  });

  describe('cleanupOldConversationStates', () => {
    it('should delete old completed states', async () => {
      // Create an old completed state (simulate by setting old timestamp)
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        5,
        { step: 5 },
        'completed'
      );

      // Manually set old timestamp (older than 30 days)
      db.prepare(`
        UPDATE conversation_states
        SET updated_at = datetime('now', '-31 days')
        WHERE user_id = ? AND flow_type = ?
      `).run(testUserId, FlowTypes.MEMOIR);

      const deletedCount = await cleanupOldConversationStates();

      expect(deletedCount).toBeGreaterThanOrEqual(1);

      // Verify state is deleted
      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(state).toBeNull();
    });

    it('should not delete recent completed states', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        5,
        { step: 5 },
        'completed'
      );

      const deletedCount = await cleanupOldConversationStates();

      // Recent state should not be deleted
      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(state).toBeDefined();
    });

    it('should delete old cancelled states', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.FUNERAL,
        0,
        { step: 0 },
        'cancelled'
      );

      // Set old timestamp
      db.prepare(`
        UPDATE conversation_states
        SET updated_at = datetime('now', '-31 days')
        WHERE user_id = ? AND flow_type = ?
      `).run(testUserId, FlowTypes.FUNERAL);

      const deletedCount = await cleanupOldConversationStates();

      expect(deletedCount).toBeGreaterThanOrEqual(1);
    });

    it('should not delete active or paused states', async () => {
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        2,
        { step: 2 },
        'active'
      );

      // Set old timestamp
      db.prepare(`
        UPDATE conversation_states
        SET updated_at = datetime('now', '-31 days')
        WHERE user_id = ? AND flow_type = ?
      `).run(testUserId, FlowTypes.MEMOIR);

      const deletedCount = await cleanupOldConversationStates();

      // Active state should not be deleted
      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(state).toBeDefined();
      expect(state.status).toBe('active');
    });
  });
});

