/**
 * Test Postback Handling
 * Simulates a postback event to test if handlers are working
 */

import dotenv from 'dotenv';
import { handleWebhook } from './src/services/lineService.js';

dotenv.config();

// Simulate a postback event
const testPostbackEvent = {
  type: 'postback',
  replyToken: 'test-reply-token-' + Date.now(),
  source: {
    type: 'user',
    userId: 'test-user-id',
  },
  postback: {
    data: 'action=legal_query',
  },
  timestamp: Date.now(),
  webhookEventId: 'test-webhook-event-id',
};

console.log('🧪 Testing postback handling...\n');
console.log('Test event:', JSON.stringify(testPostbackEvent, null, 2));
console.log('\n---\n');

try {
  await handleWebhook(testPostbackEvent);
  console.log('\n✅ Postback handling completed');
} catch (error) {
  console.error('\n❌ Error in postback handling:', {
    message: error.message,
    stack: error.stack,
  });
  process.exit(1);
}

