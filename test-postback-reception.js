/**
 * Test if webhook is receiving postback events
 * 
 * Run this script and then click a rich menu button.
 * This will help diagnose if the issue is with:
 * 1. Webhook not receiving events
 * 2. Postback handler errors
 * 3. Message sending failures
 */

import { watch } from 'fs';
import { readFileSync, statSync } from 'fs';

const logFile = 'server.log';
let lastSize = 0;

// Try to get initial file size
try {
  const stats = statSync(logFile);
  lastSize = stats.size;
} catch (error) {
  console.log('⚠️  server.log not found. Make sure server is running.');
  console.log('   Start server with: npm start\n');
  process.exit(1);
}

console.log('🔍 Monitoring server.log for postback events...');
console.log('='.repeat(60));
console.log('Click a rich menu button now!\n');
console.log('Looking for:');
console.log('  - [WEBHOOK] Postback event detected');
console.log('  - [POSTBACK] Postback received');
console.log('  - [ERROR] messages\n');
console.log('Press Ctrl+C to stop\n');

// Watch for new content in log file
const readNewContent = () => {
  try {
    const stats = statSync(logFile);
    const currentSize = stats.size;
    
    if (currentSize > lastSize) {
      const fd = require('fs').openSync(logFile, 'r');
      const buffer = Buffer.alloc(currentSize - lastSize);
      require('fs').readSync(fd, buffer, 0, buffer.length, lastSize);
      require('fs').closeSync(fd);
      
      const newContent = buffer.toString('utf8');
      const lines = newContent.split('\n');
      
      for (const line of lines) {
        if (line.includes('postback') || line.includes('POSTBACK') || line.includes('ERROR') || line.includes('Error')) {
          const timestamp = new Date().toISOString();
          console.log(`[${timestamp}] ${line}`);
        }
      }
      
      lastSize = currentSize;
    }
  } catch (error) {
    // File might be rotated or deleted, reset
    try {
      const stats = statSync(logFile);
      lastSize = stats.size;
    } catch (e) {
      // File doesn't exist, exit
      console.log('\n⚠️  server.log file disappeared. Server may have stopped.');
      process.exit(0);
    }
  }
};

// Check every 500ms
const interval = setInterval(readNewContent, 500);

// Cleanup on exit
process.on('SIGINT', () => {
  clearInterval(interval);
  console.log('\n\nStopped monitoring.');
  process.exit(0);
});



