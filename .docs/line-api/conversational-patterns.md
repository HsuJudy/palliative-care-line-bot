# LINE Bot 對話式介面設計模式

## 概述

本文檔說明如何在 LINE Messaging API 中實作對話式介面（Conversational Interface），特別適用於需要多步驟引導的流程，如遺願清單助理、回憶錄整理等。

## 核心概念

### 1. 狀態機模式 (State Machine Pattern)

對話流程應使用狀態機管理，避免複雜的 if-else 邏輯。

```javascript
// 對話狀態定義
const conversationStates = {
  IDLE: 'idle',
  MEMOIR_START: 'memoir_start',
  MEMOIR_QUESTION_1: 'memoir_q1',
  MEMOIR_QUESTION_2: 'memoir_q2',
  // ... 更多狀態
  MEMOIR_COMPLETE: 'memoir_complete'
};

// 狀態轉換規則
const stateTransitions = {
  [conversationStates.IDLE]: {
    'start_memoir': conversationStates.MEMOIR_START
  },
  [conversationStates.MEMOIR_START]: {
    'continue': conversationStates.MEMOIR_QUESTION_1
  },
  // ... 更多轉換
};
```

### 2. 會話狀態儲存

每個用戶的對話狀態需持久化儲存，支援中斷後繼續。

**資料庫設計：**
```sql
CREATE TABLE conversation_states (
  user_id VARCHAR(255) PRIMARY KEY,
  flow_type VARCHAR(50) NOT NULL, -- 'memoir', 'funeral', 'digital_legacy'
  current_step INTEGER DEFAULT 0,
  state_data JSON,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**實作範例：**
```javascript
// 儲存對話狀態
async function saveConversationState(userId, flowType, step, data) {
  await db.query(
    'INSERT INTO conversation_states (user_id, flow_type, current_step, state_data) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE current_step = ?, state_data = ?',
    [userId, flowType, step, JSON.stringify(data), step, JSON.stringify(data)]
  );
}

// 取得對話狀態
async function getConversationState(userId, flowType) {
  const result = await db.query(
    'SELECT * FROM conversation_states WHERE user_id = ? AND flow_type = ?',
    [userId, flowType]
  );
  return result[0];
}
```

### 3. 問題庫設計

問題應預先設計並儲存在資料庫或配置檔中，便於維護與更新。

```javascript
// 問題庫範例
const memoirQuestions = [
  {
    id: 'q1',
    text: '請告訴我，您人生中最珍貴的回憶是什麼？',
    type: 'open', // open, multiple_choice, yes_no
    order: 1,
    skipable: true
  },
  {
    id: 'q2',
    text: '您想對家人說些什麼話？',
    type: 'open',
    order: 2,
    skipable: true
  },
  // ... 更多問題
];
```

## 實作模式

### 模式 1: 線性對話流程

最簡單的模式，問題依序提出，用戶逐一回答。

```javascript
async function handleLinearFlow(userId, userMessage) {
  const state = await getConversationState(userId, 'memoir');
  
  if (!state) {
    // 開始新流程
    await saveConversationState(userId, 'memoir', 0, {});
    return sendQuestion(userId, memoirQuestions[0]);
  }
  
  const currentStep = state.current_step;
  const currentQuestion = memoirQuestions[currentStep];
  
  // 處理用戶回答
  if (userMessage === '跳過' && currentQuestion.skipable) {
    // 跳過問題
    const nextStep = currentStep + 1;
    if (nextStep < memoirQuestions.length) {
      await saveConversationState(userId, 'memoir', nextStep, state.state_data);
      return sendQuestion(userId, memoirQuestions[nextStep]);
    } else {
      // 完成流程
      await completeFlow(userId, 'memoir');
      return sendCompletionMessage(userId);
    }
  }
  
  // 儲存回答
  const stateData = JSON.parse(state.state_data);
  stateData[currentQuestion.id] = userMessage;
  
  // 移至下一題
  const nextStep = currentStep + 1;
  if (nextStep < memoirQuestions.length) {
    await saveConversationState(userId, 'memoir', nextStep, stateData);
    return sendQuestion(userId, memoirQuestions[nextStep]);
  } else {
    // 完成流程
    await completeFlow(userId, 'memoir', stateData);
    return sendCompletionMessage(userId);
  }
}
```

### 模式 2: 分支對話流程

根據用戶回答決定下一問題，支援條件式跳轉。

```javascript
async function handleBranchingFlow(userId, userMessage) {
  const state = await getConversationState(userId, 'funeral');
  const currentStep = state.current_step;
  const stateData = JSON.parse(state.state_data);
  
  // 根據當前問題與回答決定下一問題
  const nextQuestion = determineNextQuestion(currentStep, userMessage, stateData);
  
  if (nextQuestion) {
    await saveConversationState(userId, 'funeral', nextQuestion.order, stateData);
    return sendQuestion(userId, nextQuestion);
  } else {
    await completeFlow(userId, 'funeral', stateData);
    return sendCompletionMessage(userId);
  }
}

function determineNextQuestion(currentStep, answer, stateData) {
  // 根據邏輯決定下一問題
  if (currentStep === 0 && answer === '簡約') {
    return funeralQuestions.find(q => q.id === 'simple_details');
  } else if (currentStep === 0 && answer === '傳統') {
    return funeralQuestions.find(q => q.id === 'traditional_details');
  }
  // ... 更多邏輯
}
```

### 模式 3: 多選項快速回覆

使用 LINE 的 Quick Reply 功能提供選項。

```javascript
function sendQuestionWithOptions(userId, question) {
  const quickReply = {
    items: question.options.map(option => ({
      type: 'action',
      action: {
        type: 'message',
        label: option.label,
        text: option.value
      }
    }))
  };
  
  return lineClient.replyMessage(userId, {
    type: 'text',
    text: question.text,
    quickReply: quickReply
  });
}
```

## Flex Message 整合

使用 Flex Messages 呈現問題與選項，提升視覺體驗。

```javascript
function createQuestionFlexMessage(question) {
  return {
    type: 'flex',
    altText: question.text,
    contents: {
      type: 'bubble',
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: question.text,
            wrap: true,
            size: 'lg',
            weight: 'bold'
          }
        ]
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        contents: question.options.map(option => ({
          type: 'button',
          style: 'primary',
          action: {
            type: 'message',
            label: option.label,
            text: option.value
          }
        }))
      }
    }
  };
}
```

## 最佳實踐

### 1. 提供「跳過」與「稍後繼續」選項

```javascript
const quickReply = {
  items: [
    { type: 'action', action: { type: 'message', label: '跳過', text: '跳過' } },
    { type: 'action', action: { type: 'message', label: '稍後繼續', text: '稍後繼續' } }
  ]
};
```

### 2. 儲存草稿功能

允許用戶隨時儲存進度，稍後繼續。

```javascript
async function saveDraft(userId, flowType, data) {
  await saveConversationState(userId, flowType, -1, data); // -1 表示草稿狀態
  return sendMessage(userId, '已儲存草稿，您可以隨時輸入「繼續」來完成。');
}

async function resumeDraft(userId, flowType) {
  const state = await getConversationState(userId, flowType);
  if (state && state.current_step === -1) {
    // 恢復草稿
    const lastQuestion = findLastAnsweredQuestion(state.state_data);
    await saveConversationState(userId, flowType, lastQuestion.order + 1, state.state_data);
    return sendQuestion(userId, memoirQuestions[lastQuestion.order + 1]);
  }
}
```

### 3. 進度提示

讓用戶知道目前進度。

```javascript
function sendQuestionWithProgress(userId, question, currentStep, totalSteps) {
  const progressText = `(${currentStep + 1}/${totalSteps})`;
  return sendMessage(userId, `${progressText} ${question.text}`);
}
```

### 4. 錯誤處理與重試

```javascript
async function handleUserInput(userId, userMessage) {
  try {
    const state = await getConversationState(userId, 'memoir');
    if (!state) {
      return handleLinearFlow(userId, userMessage);
    }
    // ... 處理邏輯
  } catch (error) {
    console.error('對話處理錯誤:', error);
    return sendMessage(userId, '抱歉，發生了一些問題。請輸入「重新開始」或「稍後繼續」。');
  }
}
```

### 5. 超時處理

長時間未回應時，發送提醒或重置狀態。

```javascript
// 使用 Cron Job 或 Queue 檢查超時
async function checkTimeoutConversations() {
  const timeoutThreshold = 24 * 60 * 60 * 1000; // 24 小時
  const timeoutStates = await db.query(
    'SELECT * FROM conversation_states WHERE updated_at < ? AND current_step != -1',
    [new Date(Date.now() - timeoutThreshold)]
  );
  
  for (const state of timeoutStates) {
    await sendMessage(state.user_id, '您有未完成的流程，輸入「繼續」來繼續完成。');
  }
}
```

## 語音輸入處理

整合 LINE Speech API 或第三方語音轉文字服務。

```javascript
async function handleVoiceMessage(userId, audioMessageId) {
  // 取得音訊內容
  const audioContent = await lineClient.getMessageContent(audioMessageId);
  
  // 轉換為文字（使用 LINE Speech API 或第三方服務）
  const text = await speechToText(audioContent);
  
  // 當作文字訊息處理
  return handleUserInput(userId, text);
}
```

## 參考資源

- [LINE Messaging API - Quick Reply](https://developers.line.biz/en/docs/messaging-api/using-quick-reply/)
- [LINE Messaging API - Flex Messages](https://developers.line.biz/en/docs/messaging-api/using-flex-messages/)
- [State Machine Pattern](https://en.wikipedia.org/wiki/Finite-state_machine)
