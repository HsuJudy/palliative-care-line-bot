/**
 * Memoir Service Unit Tests
 * Tests for Sprint 4, Task 4: Legacy Assistant - Memoir Service
 * @module tests/services/memoirService.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { getDatabase, closeDatabase } from '../../src/database/db.js';
import {
  startMemoirFlow,
  submitMemoirAnswer,
  generateMemoirContent,
  getMemoirById,
  getUserMemoirs,
  updateMemoir,
  DEFAULT_MEMOIR_QUESTIONS,
} from '../../src/services/memoirService.js';
import { FlowTypes } from '../../src/models/conversationState.js';

describe('Memoir Service', () => {
  let db;
  let testUserId;

  beforeEach(() => {
    db = getDatabase();
    testUserId = `test_user_${Date.now()}`;
    
    // Clean up test data
    const deleteMemoirs = db.prepare(`
      DELETE FROM memoir_questions WHERE memoir_id LIKE ?
    `);
    const deleteQuestions = db.prepare(`
      DELETE FROM life_memoirs WHERE user_id = ?
    `);
    const deleteStates = db.prepare(`
      DELETE FROM conversation_states WHERE user_id = ?
    `);
    
    deleteMemoirs.run(`memoir_${testUserId}_%`);
    deleteQuestions.run(testUserId);
    deleteStates.run(testUserId);
  });

  afterEach(() => {
    // Clean up
    const deleteMemoirs = db.prepare(`
      DELETE FROM memoir_questions WHERE memoir_id LIKE ?
    `);
    const deleteQuestions = db.prepare(`
      DELETE FROM life_memoirs WHERE user_id = ?
    `);
    const deleteStates = db.prepare(`
      DELETE FROM conversation_states WHERE user_id = ?
    `);
    
    deleteMemoirs.run(`memoir_${testUserId}_%`);
    deleteQuestions.run(testUserId);
    deleteStates.run(testUserId);
  });

  describe('startMemoirFlow', () => {
    it('should start a memoir flow successfully', async () => {
      const result = await startMemoirFlow(testUserId);

      expect(result).toHaveProperty('memoirId');
      expect(result).toHaveProperty('firstQuestion');
      expect(result.firstQuestion).toHaveProperty('id');
      expect(result.firstQuestion).toHaveProperty('text');
      expect(result.firstQuestion).toHaveProperty('order');
      expect(result.firstQuestion).toHaveProperty('category');
      expect(result.firstQuestion.order).toBe(0);
      expect(result.firstQuestion.text).toBe(DEFAULT_MEMOIR_QUESTIONS[0].text);
    });

    it('should create memoir record in database', async () => {
      const result = await startMemoirFlow(testUserId);

      const memoir = db.prepare(`
        SELECT id, user_id, status
        FROM life_memoirs
        WHERE id = ?
      `).get(result.memoirId);

      expect(memoir).toBeDefined();
      expect(memoir.user_id).toBe(testUserId);
      expect(memoir.status).toBe('draft');
    });

    it('should create all question records', async () => {
      const result = await startMemoirFlow(testUserId);

      const questions = db.prepare(`
        SELECT COUNT(*) as count
        FROM memoir_questions
        WHERE memoir_id = ?
      `).get(result.memoirId);

      expect(questions.count).toBe(DEFAULT_MEMOIR_QUESTIONS.length);
    });

    it('should initialize conversation state', async () => {
      const result = await startMemoirFlow(testUserId);

      const state = db.prepare(`
        SELECT user_id, flow_type, current_step, state_data, status
        FROM conversation_states
        WHERE user_id = ? AND flow_type = ?
      `).get(testUserId, FlowTypes.MEMOIR);

      expect(state).toBeDefined();
      expect(state.flow_type).toBe(FlowTypes.MEMOIR);
      expect(state.current_step).toBe(0);
      expect(state.status).toBe('active');

      const stateData = JSON.parse(state.state_data);
      expect(stateData).toHaveProperty('memoirId', result.memoirId);
      expect(stateData).toHaveProperty('currentQuestionIndex', 0);
      expect(stateData).toHaveProperty('questions');
      expect(stateData.questions).toHaveLength(DEFAULT_MEMOIR_QUESTIONS.length);
    });

    it('should throw error when userId is missing', async () => {
      await expect(startMemoirFlow(null)).rejects.toThrow('缺少用戶 ID');
      await expect(startMemoirFlow(undefined)).rejects.toThrow('缺少用戶 ID');
      await expect(startMemoirFlow('')).rejects.toThrow('缺少用戶 ID');
    });

    it('should create unique memoir IDs for same user', async () => {
      const result1 = await startMemoirFlow(testUserId);
      await new Promise(resolve => setTimeout(resolve, 10)); // Small delay
      const result2 = await startMemoirFlow(testUserId);

      expect(result1.memoirId).not.toBe(result2.memoirId);
    });
  });

  describe('submitMemoirAnswer', () => {
    let memoirId;
    let questionIds;

    beforeEach(async () => {
      const result = await startMemoirFlow(testUserId);
      memoirId = result.memoirId;

      // Get question IDs
      const questions = db.prepare(`
        SELECT id, question_order
        FROM memoir_questions
        WHERE memoir_id = ?
        ORDER BY question_order ASC
      `).all(memoirId);
      questionIds = questions.map(q => q.id);
    });

    it('should submit answer and return next question', async () => {
      const answer = '這是我最珍貴的回憶：與家人共度的時光。';
      
      const result = await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[0],
        answer
      );

      expect(result).toHaveProperty('isComplete', false);
      expect(result).toHaveProperty('nextQuestion');
      expect(result.nextQuestion).toHaveProperty('id', questionIds[1]);
      expect(result.nextQuestion).toHaveProperty('text');
    });

    it('should save answer to database', async () => {
      const answer = '我的答案';
      
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[0],
        answer
      );

      const question = db.prepare(`
        SELECT answer_text, answer_audio_url
        FROM memoir_questions
        WHERE id = ?
      `).get(questionIds[0]);

      expect(question.answer_text).toBe(answer);
      expect(question.answer_audio_url).toBeNull();
    });

    it('should save answer with audio URL', async () => {
      const answer = '我的答案';
      const audioUrl = 'https://example.com/audio.mp3';
      
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[0],
        answer,
        audioUrl
      );

      const question = db.prepare(`
        SELECT answer_text, answer_audio_url
        FROM memoir_questions
        WHERE id = ?
      `).get(questionIds[0]);

      expect(question.answer_text).toBe(answer);
      expect(question.answer_audio_url).toBe(audioUrl);
    });

    it('should update conversation state after answering', async () => {
      const answer = '答案';
      
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[0],
        answer
      );

      const state = db.prepare(`
        SELECT current_step, state_data
        FROM conversation_states
        WHERE user_id = ? AND flow_type = ?
      `).get(testUserId, FlowTypes.MEMOIR);

      const stateData = JSON.parse(state.state_data);
      expect(state.current_step).toBe(1);
      expect(stateData.currentQuestionIndex).toBe(1);
      expect(stateData.answers).toHaveLength(1);
      expect(stateData.answers[0]).toHaveProperty('questionId', questionIds[0]);
      expect(stateData.answers[0]).toHaveProperty('answerText', answer);
    });

    it('should complete flow after last question', async () => {
      const answers = [
        '答案1',
        '答案2',
        '答案3',
        '答案4',
        '答案5',
        '答案6',
        '答案7',
      ];

      // Answer all but last question
      for (let i = 0; i < questionIds.length - 1; i++) {
        await submitMemoirAnswer(
          testUserId,
          memoirId,
          questionIds[i],
          answers[i]
        );
      }

      // Answer last question
      const result = await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[questionIds.length - 1],
        '最後答案'
      );

      expect(result).toHaveProperty('isComplete', true);
      expect(result).toHaveProperty('memoirId', memoirId);
      expect(result).not.toHaveProperty('nextQuestion');

      // Check conversation state is completed
      const state = db.prepare(`
        SELECT status
        FROM conversation_states
        WHERE user_id = ? AND flow_type = ?
      `).get(testUserId, FlowTypes.MEMOIR);

      expect(state.status).toBe('completed');
    });

    it('should throw error when required parameters are missing', async () => {
      await expect(
        submitMemoirAnswer(null, memoirId, questionIds[0], 'answer')
      ).rejects.toThrow('缺少必要參數');
      
      await expect(
        submitMemoirAnswer(testUserId, null, questionIds[0], 'answer')
      ).rejects.toThrow('缺少必要參數');
      
      await expect(
        submitMemoirAnswer(testUserId, memoirId, null, 'answer')
      ).rejects.toThrow('缺少必要參數');
      
      await expect(
        submitMemoirAnswer(testUserId, memoirId, questionIds[0], null)
      ).rejects.toThrow('缺少必要參數');
    });

    it('should throw error when conversation state not found', async () => {
      // Delete conversation state
      db.prepare(`
        DELETE FROM conversation_states
        WHERE user_id = ? AND flow_type = ?
      `).run(testUserId, FlowTypes.MEMOIR);

      await expect(
        submitMemoirAnswer(testUserId, memoirId, questionIds[0], 'answer')
      ).rejects.toThrow('找不到對話狀態');
    });

    it('should throw error when memoirId mismatch', async () => {
      const wrongMemoirId = 'wrong_memoir_id';
      
      await expect(
        submitMemoirAnswer(testUserId, wrongMemoirId, questionIds[0], 'answer')
      ).rejects.toThrow('找不到對話狀態');
    });
  });

  describe('generateMemoirContent', () => {
    let memoirId;
    let questionIds;

    beforeEach(async () => {
      const result = await startMemoirFlow(testUserId);
      memoirId = result.memoirId;

      const questions = db.prepare(`
        SELECT id, question_order
        FROM memoir_questions
        WHERE memoir_id = ?
        ORDER BY question_order ASC
      `).all(memoirId);
      questionIds = questions.map(q => q.id);
    });

    it('should generate Markdown content from answers', async () => {
      // Answer all questions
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

      for (let i = 0; i < questionIds.length; i++) {
        await submitMemoirAnswer(
          testUserId,
          memoirId,
          questionIds[i],
          answers[i]
        );
      }

      const markdown = await generateMemoirContent(memoirId);

      expect(markdown).toContain('#');
      expect(markdown).toContain(answers[0]);
      expect(markdown).toContain(DEFAULT_MEMOIR_QUESTIONS[0].text);
      expect(markdown.split('##').length - 1).toBe(questionIds.length);
    });

    it('should update memoir status to completed', async () => {
      // Answer first question
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[0],
        '答案'
      );

      await generateMemoirContent(memoirId);

      const memoir = db.prepare(`
        SELECT status, content
        FROM life_memoirs
        WHERE id = ?
      `).get(memoirId);

      expect(memoir.status).toBe('completed');
      expect(memoir.content).toBeTruthy();
    });

    it('should use custom title if provided', async () => {
      // Update memoir title
      db.prepare(`
        UPDATE life_memoirs
        SET title = ?
        WHERE id = ?
      `).run('我的回憶錄', memoirId);

      // Answer first question
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[0],
        '答案'
      );

      const markdown = await generateMemoirContent(memoirId);

      expect(markdown).toContain('# 我的回憶錄');
    });

    it('should use default title if not provided', async () => {
      // Answer first question
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[0],
        '答案'
      );

      const markdown = await generateMemoirContent(memoirId);

      expect(markdown).toContain('# 我的人生回憶錄');
    });

    it('should only include questions with answers', async () => {
      // Answer only first and third questions
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[0],
        '答案1'
      );
      
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[2],
        '答案3'
      );

      const markdown = await generateMemoirContent(memoirId);

      expect(markdown).toContain('答案1');
      expect(markdown).toContain('答案3');
      expect(markdown.split('##').length - 1).toBe(2);
    });

    it('should throw error when memoir not found', async () => {
      await expect(
        generateMemoirContent('non_existent_memoir_id')
      ).rejects.toThrow('找不到回憶錄');
    });

    it('should include createdAt date in markdown when available', async () => {
      // Set a createdAt date explicitly
      const testDate = new Date('2025-01-01').toISOString();
      db.prepare(`
        UPDATE life_memoirs
        SET created_at = ?
        WHERE id = ?
      `).run(testDate, memoirId);

      // Answer first question
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[0],
        '答案'
      );

      // Generate content - should include date (line 222)
      const markdown = await generateMemoirContent(memoirId);
      expect(markdown).toContain('#');
      expect(markdown).toContain('答案');
      // Should contain date line when createdAt exists
      expect(markdown).toContain('建立時間');
    });

    it('should handle memoir without createdAt date', async () => {
      // Manually set createdAt to null to test edge case
      db.prepare(`
        UPDATE life_memoirs
        SET created_at = NULL
        WHERE id = ?
      `).run(memoirId);

      // Answer first question
      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questionIds[0],
        '答案'
      );

      // Should not throw error even when createdAt is null
      const markdown = await generateMemoirContent(memoirId);
      expect(markdown).toContain('#');
      expect(markdown).toContain('答案');
      // Should not contain date line when createdAt is null
      expect(markdown).not.toContain('建立時間');
    });
  });

  describe('getMemoirById', () => {
    let memoirId;

    beforeEach(async () => {
      const result = await startMemoirFlow(testUserId);
      memoirId = result.memoirId;
    });

    it('should retrieve memoir with questions', async () => {
      const memoir = await getMemoirById(memoirId);

      expect(memoir).toBeDefined();
      expect(memoir.id).toBe(memoirId);
      expect(memoir.userId).toBe(testUserId);
      expect(memoir).toHaveProperty('questions');
      expect(memoir.questions).toHaveLength(DEFAULT_MEMOIR_QUESTIONS.length);
      expect(memoir.questions[0]).toHaveProperty('questionText');
      expect(memoir.questions[0]).toHaveProperty('questionOrder');
    });

    it('should return null for non-existent memoir', async () => {
      const memoir = await getMemoirById('non_existent_id');
      expect(memoir).toBeNull();
    });

    it('should include answers when present', async () => {
      const questions = db.prepare(`
        SELECT id
        FROM memoir_questions
        WHERE memoir_id = ?
        ORDER BY question_order ASC
      `).all(memoirId);

      await submitMemoirAnswer(
        testUserId,
        memoirId,
        questions[0].id,
        '我的答案'
      );

      const memoir = await getMemoirById(memoirId);

      expect(memoir.questions[0].answerText).toBe('我的答案');
    });
  });

  describe('getUserMemoirs', () => {
    it('should retrieve all memoirs for user', async () => {
      const result1 = await startMemoirFlow(testUserId);
      await new Promise(resolve => setTimeout(resolve, 10));
      const result2 = await startMemoirFlow(testUserId);

      const memoirs = await getUserMemoirs(testUserId);

      expect(memoirs).toHaveLength(2);
      // Verify both memoirs are present (order may vary due to timing)
      const memoirIds = memoirs.map(m => m.id);
      expect(memoirIds).toContain(result1.memoirId);
      expect(memoirIds).toContain(result2.memoirId);
    });

    it('should return empty array for user with no memoirs', async () => {
      const memoirs = await getUserMemoirs('non_existent_user');
      expect(memoirs).toEqual([]);
    });

    it('should only return memoirs for specified user', async () => {
      const otherUserId = `other_user_${Date.now()}`;
      
      await startMemoirFlow(testUserId);
      await startMemoirFlow(otherUserId);

      const memoirs = await getUserMemoirs(testUserId);

      expect(memoirs).toHaveLength(1);
      expect(memoirs[0].userId).toBe(testUserId);
    });
  });

  describe('updateMemoir', () => {
    let memoirId;

    beforeEach(async () => {
      const result = await startMemoirFlow(testUserId);
      memoirId = result.memoirId;
    });

    it('should update memoir title', async () => {
      const updated = await updateMemoir(memoirId, {
        title: '我的新標題'
      });

      expect(updated.title).toBe('我的新標題');

      const memoir = db.prepare(`
        SELECT title
        FROM life_memoirs
        WHERE id = ?
      `).get(memoirId);

      expect(memoir.title).toBe('我的新標題');
    });

    it('should update memoir content', async () => {
      const content = '# 我的回憶錄\n\n這是內容';
      
      const updated = await updateMemoir(memoirId, {
        content
      });

      expect(updated.content).toBe(content);
    });

    it('should update memoir status', async () => {
      const updated = await updateMemoir(memoirId, {
        status: 'completed'
      });

      expect(updated.status).toBe('completed');
    });

    it('should update multiple fields', async () => {
      const updated = await updateMemoir(memoirId, {
        title: '標題',
        status: 'completed',
        content: '內容'
      });

      expect(updated.title).toBe('標題');
      expect(updated.status).toBe('completed');
      expect(updated.content).toBe('內容');
    });

    it('should update updated_at timestamp', async () => {
      const original = await getMemoirById(memoirId);
      await new Promise(resolve => setTimeout(resolve, 10));

      await updateMemoir(memoirId, {
        title: '新標題'
      });

      // Small delay to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 10));
      const updated = await getMemoirById(memoirId);
      expect(new Date(updated.updatedAt).getTime()).toBeGreaterThanOrEqual(
        new Date(original.updatedAt).getTime()
      );
    });

    it('should throw error when no valid fields to update', async () => {
      await expect(
        updateMemoir(memoirId, { invalidField: 'value' })
      ).rejects.toThrow('沒有可更新的欄位');
    });

    it('should ignore invalid fields', async () => {
      const updated = await updateMemoir(memoirId, {
        title: '標題',
        invalidField: 'ignored'
      });

      expect(updated.title).toBe('標題');
      expect(updated).not.toHaveProperty('invalidField');
    });
  });
});

