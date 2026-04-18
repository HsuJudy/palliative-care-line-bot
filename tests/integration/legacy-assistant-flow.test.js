/**
 * Legacy Assistant Integration Tests
 * Tests for Sprint 4, Task 4: Complete conversation flows for Legacy Assistant
 * @module tests/integration/legacy-assistant-flow.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { getDatabase } from '../../src/database/db.js';
import {
  startMemoirFlow,
  submitMemoirAnswer,
  generateMemoirContent,
} from '../../src/services/memoirService.js';
import {
  saveConversationState,
  getConversationState,
  clearConversationState,
} from '../../src/services/conversationStateService.js';
import { FlowTypes } from '../../src/models/conversationState.js';

describe('Legacy Assistant Integration Tests', () => {
  let db;
  let testUserId;

  beforeEach(() => {
    db = getDatabase();
    testUserId = `test_user_${Date.now()}`;
    
    // Clean up test data
    db.prepare(`
      DELETE FROM memoir_questions WHERE memoir_id LIKE ?
    `).run(`memoir_${testUserId}_%`);
    
    db.prepare(`
      DELETE FROM life_memoirs WHERE user_id = ?
    `).run(testUserId);
    
    db.prepare(`
      DELETE FROM conversation_states WHERE user_id = ?
    `).run(testUserId);
    
    db.prepare(`
      DELETE FROM funeral_preferences WHERE user_id = ?
    `).run(testUserId);
    
    db.prepare(`
      DELETE FROM digital_legacy_accounts WHERE user_id = ?
    `).run(testUserId);
  });

  afterEach(() => {
    // Clean up
    db.prepare(`
      DELETE FROM memoir_questions WHERE memoir_id LIKE ?
    `).run(`memoir_${testUserId}_%`);
    
    db.prepare(`
      DELETE FROM life_memoirs WHERE user_id = ?
    `).run(testUserId);
    
    db.prepare(`
      DELETE FROM conversation_states WHERE user_id = ?
    `).run(testUserId);
    
    db.prepare(`
      DELETE FROM funeral_preferences WHERE user_id = ?
    `).run(testUserId);
    
    db.prepare(`
      DELETE FROM digital_legacy_accounts WHERE user_id = ?
    `).run(testUserId);
  });

  describe('Complete Memoir Flow', () => {
    it('should complete full memoir creation flow', async () => {
      // Start memoir flow
      const startResult = await startMemoirFlow(testUserId);
      const memoirId = startResult.memoirId;
      expect(startResult.firstQuestion).toBeDefined();

      // Get conversation state
      let state = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(state).toBeDefined();
      expect(state.status).toBe('active');
      expect(state.currentStep).toBe(0);

      // Answer all questions (8 questions total)
      const answers = [
        '最珍貴的回憶是與家人共度的時光',
        '我對家人想說的話：謝謝你們的愛',
        '我最引以為傲的成就',
        '給家人的建議：要快樂',
        '我希望家人記住我的好',
        '我想說的話',
        '我的感謝',
        '紀念方式',
      ];

      const questions = state.stateData.questions;
      let lastResult;

      for (let i = 0; i < questions.length; i++) {
        lastResult = await submitMemoirAnswer(
          testUserId,
          memoirId,
          questions[i].id,
          answers[i]
        );

        // Check state after each answer
        state = await getConversationState(testUserId, FlowTypes.MEMOIR);
        
        if (i < questions.length - 1) {
          expect(lastResult.isComplete).toBe(false);
          expect(lastResult.nextQuestion).toBeDefined();
          expect(state.currentStep).toBe(i + 1);
          expect(state.stateData.answers).toHaveLength(i + 1);
        } else {
          expect(lastResult.isComplete).toBe(true);
          expect(lastResult).toHaveProperty('memoirId');
          expect(state.status).toBe('completed');
        }
      }

      // Generate memoir content
      const markdown = await generateMemoirContent(memoirId);
      expect(markdown).toContain('我的人生回憶錄');
      expect(markdown).toContain(answers[0]);
      
      // Verify all answers are in markdown
      answers.forEach(answer => {
        expect(markdown).toContain(answer);
      });

      // Verify memoir status
      const memoir = db.prepare(`
        SELECT status, content
        FROM life_memoirs
        WHERE id = ?
      `).get(memoirId);

      expect(memoir.status).toBe('completed');
      expect(memoir.content).toBe(markdown);
    });

    it('should handle pausing and resuming memoir flow', async () => {
      // Start flow
      const startResult = await startMemoirFlow(testUserId);
      const memoirId = startResult.memoirId;

      // Answer first question
      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);
      const questions = state.stateData.questions;

      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questions[0].id,
        '答案1'
      );

      // Pause conversation
      const pausedState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        pausedState.currentStep,
        pausedState.stateData,
        'paused'
      );

      let currentState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(currentState.status).toBe('paused');

      // Resume conversation
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        currentState.currentStep,
        currentState.stateData,
        'active'
      );

      currentState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(currentState.status).toBe('active');

      // Continue answering
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questions[1].id,
        '答案2'
      );

      const updatedState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(updatedState.stateData.answers).toHaveLength(2);
    });

    it('should handle incomplete memoir flow', async () => {
      // Start flow
      const startResult = await startMemoirFlow(testUserId);
      const memoirId = startResult.memoirId;

      // Answer only first 3 questions
      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);
      const questions = state.stateData.questions;

      for (let i = 0; i < 3; i++) {
        await submitMemoirAnswer(
          testUserId,
          memoirId,
          questions[i].id,
          `答案${i + 1}`
        );
      }

      // Verify memoir is still in draft status
      const memoir = db.prepare(`
        SELECT status
        FROM life_memoirs
        WHERE id = ?
      `).get(memoirId);

      expect(memoir.status).toBe('draft');

      // Verify conversation state
      const currentState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(currentState.status).toBe('active');
      expect(currentState.currentStep).toBe(3);
      expect(currentState.stateData.answers).toHaveLength(3);
    });
  });

  describe('Multi-Flow Integration', () => {
    it('should handle multiple conversation flows simultaneously', async () => {
      // Start memoir flow
      const memoirResult = await startMemoirFlow(testUserId);

      // Start funeral preference flow
      await saveConversationState(
        testUserId,
        FlowTypes.FUNERAL,
        0,
        {
          style: null,
          preferredDate: null,
          location: null,
        },
        'active'
      );

      // Start digital legacy flow
      await saveConversationState(
        testUserId,
        FlowTypes.DIGITAL_LEGACY,
        0,
        {
          accounts: [],
          currentPlatform: null,
        },
        'active'
      );

      // Verify all flows are active
      const memoirState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      const funeralState = await getConversationState(testUserId, FlowTypes.FUNERAL);
      const digitalState = await getConversationState(testUserId, FlowTypes.DIGITAL_LEGACY);

      expect(memoirState).toBeDefined();
      expect(memoirState.status).toBe('active');
      expect(funeralState).toBeDefined();
      expect(funeralState.status).toBe('active');
      expect(digitalState).toBeDefined();
      expect(digitalState.status).toBe('active');
    });

    it('should allow switching between flows', async () => {
      // Start memoir flow
      const memoirResult = await startMemoirFlow(testUserId);
      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);
      const questions = state.stateData.questions;

      // Answer first question
      await submitMemoirAnswer(
        testUserId,
        memoirResult.memoirId,
        questions[0].id,
        '答案1'
      );

      // Pause memoir and start funeral flow
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        1,
        (await getConversationState(testUserId, FlowTypes.MEMOIR)).stateData,
        'paused'
      );

      await saveConversationState(
        testUserId,
        FlowTypes.FUNERAL,
        0,
        { style: 'simple' },
        'active'
      );

      // Resume memoir flow
      const pausedMemoir = await getConversationState(testUserId, FlowTypes.MEMOIR);
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        pausedMemoir.currentStep,
        pausedMemoir.stateData,
        'active'
      );

      // Verify memoir flow can continue
      await submitMemoirAnswer(
        testUserId,
        memoirResult.memoirId,
        questions[1].id,
        '答案2'
      );

      const updatedMemoir = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(updatedMemoir.stateData.answers).toHaveLength(2);
    });
  });

  describe('Data Consistency', () => {
    it('should maintain data consistency across services', async () => {
      // Start memoir flow
      const startResult = await startMemoirFlow(testUserId);
      const memoirId = startResult.memoirId;

      // Verify data in database
      const memoir = db.prepare(`
        SELECT id, user_id, status
        FROM life_memoirs
        WHERE id = ?
      `).get(memoirId);

      expect(memoir).toBeDefined();
      expect(memoir.user_id).toBe(testUserId);

      const questions = db.prepare(`
        SELECT COUNT(*) as count
        FROM memoir_questions
        WHERE memoir_id = ?
      `).get(memoirId);

      expect(questions.count).toBeGreaterThan(0);

      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(state).toBeDefined();
      expect(state.stateData.memoirId).toBe(memoirId);

      // Answer question
      const stateData = state.stateData;
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        stateData.questions[0].id,
        '答案'
      );

      // Verify answer is saved
      const questionAnswer = db.prepare(`
        SELECT answer_text
        FROM memoir_questions
        WHERE memoir_id = ? AND question_order = 0
      `).get(memoirId);

      expect(questionAnswer.answer_text).toBe('答案');

      // Verify conversation state is updated
      const updatedState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(updatedState.stateData.answers).toHaveLength(1);
      expect(updatedState.currentStep).toBe(1);
    });
  });

  describe('Error Recovery', () => {
    it('should recover from interrupted flow', async () => {
      // Start flow
      const startResult = await startMemoirFlow(testUserId);
      const memoirId = startResult.memoirId;

      // Answer first question
      const state = await getConversationState(testUserId, FlowTypes.MEMOIR);
      const questions = state.stateData.questions;

      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questions[0].id,
        '答案1'
      );

      // Simulate interruption (clear conversation state)
      await clearConversationState(testUserId, FlowTypes.MEMOIR);

      // Recover by creating new state with existing memoir
      const memoir = db.prepare(`
        SELECT id, user_id, status
        FROM life_memoirs
        WHERE id = ?
      `).get(memoirId);

      expect(memoir).toBeDefined();
      
      const answeredQuestions = db.prepare(`
        SELECT id, question_order, answer_text
        FROM memoir_questions
        WHERE memoir_id = ?
        ORDER BY question_order ASC
      `).all(memoirId);

      // Reconstruct state
      await saveConversationState(
        testUserId,
        FlowTypes.MEMOIR,
        1,
        {
          memoirId,
          questions: questions.map(q => ({
            id: q.id,
            text: q.text,
            order: q.order,
          })),
          answers: answeredQuestions
            .filter(q => q.answer_text)
            .map(q => ({
              questionId: q.id,
              answerText: q.answer_text,
            })),
          currentQuestionIndex: 1,
        },
        'active'
      );

      // Verify recovery
      const recoveredState = await getConversationState(testUserId, FlowTypes.MEMOIR);
      expect(recoveredState).toBeDefined();
      expect(recoveredState.currentStep).toBe(1);
      expect(recoveredState.stateData.answers).toHaveLength(1);
    });
  });
});

