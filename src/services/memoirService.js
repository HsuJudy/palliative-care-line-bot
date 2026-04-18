/**
 * Memoir Service
 * Handles life memoir creation, questions, and content generation
 * @module services/memoirService
 */

import { getDatabase } from '../database/db.js';
import { 
  createMemoirId, 
  createQuestionId, 
  validateMemoir, 
  validateQuestion 
} from '../models/lifeMemoir.js';
import { saveConversationState, getConversationState } from './conversationStateService.js';
import { FlowTypes } from '../models/conversationState.js';

/**
 * Default memoir questions in Traditional Chinese
 * These questions are designed to be warm, empathetic, and non-intrusive
 */
export const DEFAULT_MEMOIR_QUESTIONS = [
  {
    order: 0,
    text: '您人生中最珍貴的回憶是什麼？可以與我們分享一個特別的時刻嗎？',
    category: 'memories'
  },
  {
    order: 1,
    text: '在您的生命中，有哪些人對您特別重要？您想對他們說什麼？',
    category: 'relationships'
  },
  {
    order: 2,
    text: '回顧這一生，您最引以為傲的成就是什麼？',
    category: 'achievements'
  },
  {
    order: 3,
    text: '如果只能給家人一個人生建議，您會說什麼？',
    category: 'wisdom'
  },
  {
    order: 4,
    text: '您希望家人如何記住您？',
    category: 'legacy'
  },
  {
    order: 5,
    text: '有什麼話是您一直想說，但還沒機會表達的？',
    category: 'unspoken'
  },
  {
    order: 6,
    text: '您對家人的感謝或愛意，想要如何表達？',
    category: 'gratitude'
  },
  {
    order: 7,
    text: '如果有一天家人想念您，您希望他們做什麼來紀念您？',
    category: 'remembrance'
  }
];

/**
 * Start a memoir flow for a user
 * @param {string} userId - LINE User ID
 * @returns {Promise<Object>} Memoir information with first question
 */
export async function startMemoirFlow(userId) {
  if (!userId) {
    throw new Error('缺少用戶 ID');
  }

  const db = getDatabase();
  const memoirId = createMemoirId(userId);

  // Create memoir record
  const insertMemoir = db.prepare(`
    INSERT INTO life_memoirs (id, user_id, status, created_at, updated_at)
    VALUES (?, ?, 'draft', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `);
  
  insertMemoir.run(memoirId, userId);

  // Create question records
  const insertQuestion = db.prepare(`
    INSERT INTO memoir_questions (id, memoir_id, question_text, question_order, created_at)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
  `);

  const questions = DEFAULT_MEMOIR_QUESTIONS.map((q, index) => {
    const questionId = createQuestionId(memoirId, index);
    insertQuestion.run(questionId, memoirId, q.text, q.order);
    return {
      id: questionId,
      text: q.text,
      order: q.order,
      category: q.category
    };
  });

  // Initialize conversation state
  await saveConversationState(userId, FlowTypes.MEMOIR, 0, {
    memoirId,
    questions,
    answers: [],
    currentQuestionIndex: 0
  });

  return {
    memoirId,
    firstQuestion: questions[0]
  };
}

/**
 * Submit an answer to a memoir question
 * @param {string} userId - LINE User ID
 * @param {string} memoirId - Memoir ID
 * @param {string} questionId - Question ID
 * @param {string} answerText - Answer text
 * @param {string} [audioUrl] - Optional audio URL
 * @returns {Promise<Object>} Next question or completion status
 */
export async function submitMemoirAnswer(userId, memoirId, questionId, answerText, audioUrl = null) {
  if (!userId || !memoirId || !questionId || !answerText) {
    throw new Error('缺少必要參數');
  }

  const db = getDatabase();

  // Update question with answer
  const updateQuestion = db.prepare(`
    UPDATE memoir_questions
    SET answer_text = ?, answer_audio_url = ?
    WHERE id = ? AND memoir_id = ?
  `);
  
  updateQuestion.run(answerText, audioUrl, questionId, memoirId);

  // Get current conversation state
  const state = await getConversationState(userId, FlowTypes.MEMOIR);
  if (!state || state.stateData.memoirId !== memoirId) {
    throw new Error('找不到對話狀態');
  }

  const { questions, currentQuestionIndex } = state.stateData;
  const answers = state.stateData.answers || [];
  
  // Add answer to state
  answers.push({
    questionId,
    answerText,
    audioUrl
  });

  const nextIndex = currentQuestionIndex + 1;
  const isComplete = nextIndex >= questions.length;

  // Update conversation state
  await saveConversationState(
    userId, 
    FlowTypes.MEMOIR, 
    isComplete ? currentQuestionIndex : nextIndex,
    {
      ...state.stateData,
      answers,
      currentQuestionIndex: nextIndex
    },
    isComplete ? 'completed' : 'active'
  );

  if (isComplete) {
    // Generate memoir content
    await generateMemoirContent(memoirId);
    
    return {
      isComplete: true,
      memoirId
    };
  }

  return {
    isComplete: false,
    nextQuestion: questions[nextIndex]
  };
}

/**
 * Generate memoir content in Markdown format
 * @param {string} memoirId - Memoir ID
 * @returns {Promise<string>} Generated Markdown content
 */
export async function generateMemoirContent(memoirId) {
  const db = getDatabase();

  // Get memoir with all questions and answers
  const memoirStmt = db.prepare(`
    SELECT id, user_id, title, status, created_at
    FROM life_memoirs
    WHERE id = ?
  `);
  const memoir = memoirStmt.get(memoirId);
  
  if (!memoir) {
    throw new Error('找不到回憶錄');
  }

  const questionsStmt = db.prepare(`
    SELECT id, question_text, answer_text, question_order
    FROM memoir_questions
    WHERE memoir_id = ?
    ORDER BY question_order ASC
  `);
  const questions = questionsStmt.all(memoirId);

  // Generate Markdown content
  const title = memoir.title || '我的人生回憶錄';
  let markdown = `# ${title}\n\n`;
  const createdAt = memoir.created_at || memoir.createdAt;
  if (createdAt) {
    markdown += `*建立時間：${new Date(createdAt).toLocaleDateString('zh-TW')}*\n\n`;
  }
  markdown += `---\n\n`;

  for (const q of questions) {
    if (q.answer_text) {
      markdown += `## ${q.question_text}\n\n`;
      markdown += `${q.answer_text}\n\n`;
      markdown += `---\n\n`;
    }
  }

  // Update memoir with generated content
  const updateMemoir = db.prepare(`
    UPDATE life_memoirs
    SET content = ?, status = 'completed', updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);
  
  updateMemoir.run(markdown, memoirId);

  return markdown;
}

/**
 * Get memoir by ID
 * @param {string} memoirId - Memoir ID
 * @returns {Promise<Object|null>} Memoir object or null
 */
export async function getMemoirById(memoirId) {
  const db = getDatabase();
  
  const memoirStmt = db.prepare(`
    SELECT id, user_id as userId, title, content, status, 
           created_at as createdAt, updated_at as updatedAt
    FROM life_memoirs
    WHERE id = ?
  `);
  const memoir = memoirStmt.get(memoirId);
  
  if (!memoir) {
    return null;
  }

  // Get questions
  const questionsStmt = db.prepare(`
    SELECT id, question_text as questionText, answer_text as answerText,
           answer_audio_url as answerAudioUrl, question_order as questionOrder,
           created_at as createdAt
    FROM memoir_questions
    WHERE memoir_id = ?
    ORDER BY question_order ASC
  `);
  const questions = questionsStmt.all(memoirId);

  return {
    ...memoir,
    questions
  };
}

/**
 * Get all memoirs for a user
 * @param {string} userId - LINE User ID
 * @returns {Promise<Array>} Array of memoir objects
 */
export async function getUserMemoirs(userId) {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, user_id as userId, title, status, 
           created_at as createdAt, updated_at as updatedAt
    FROM life_memoirs
    WHERE user_id = ?
    ORDER BY created_at DESC
  `);
  
  return stmt.all(userId);
}

/**
 * Update memoir
 * @param {string} memoirId - Memoir ID
 * @param {Object} updates - Update fields (title, content, status)
 * @returns {Promise<Object>} Updated memoir
 */
export async function updateMemoir(memoirId, updates) {
  const db = getDatabase();
  
  const allowedFields = ['title', 'content', 'status'];
  const fieldsToUpdate = Object.keys(updates).filter(key => allowedFields.includes(key));
  
  if (fieldsToUpdate.length === 0) {
    throw new Error('沒有可更新的欄位');
  }

  const setClause = fieldsToUpdate.map(field => `${field} = ?`).join(', ');
  const values = fieldsToUpdate.map(field => updates[field]);
  values.push(memoirId);

  const updateStmt = db.prepare(`
    UPDATE life_memoirs
    SET ${setClause}, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);
  
  updateStmt.run(...values);

  return await getMemoirById(memoirId);
}

