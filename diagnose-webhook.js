import dotenv from 'dotenv';
dotenv.config();

console.log('🔍 Webhook Configuration Diagnostic\n');

// Check environment variables
console.log('📋 Environment Variables:');
console.log(`   LINE_CHANNEL_SECRET: ${process.env.LINE_CHANNEL_SECRET ? '✅ Set' : '❌ Missing'}`);
console.log(`   LINE_CHANNEL_ACCESS_TOKEN: ${process.env.LINE_CHANNEL_ACCESS_TOKEN ? '✅ Set' : '❌ Missing'}`);
console.log(`   APP_URL: ${process.env.APP_URL || 'Not set'}`);
console.log(`   WEBHOOK_URL: ${process.env.WEBHOOK_URL || 'Not set'}\n`);

// Expected webhook URL
const expectedWebhookPath = '/webhook';
const appUrl = process.env.APP_URL || 'https://taiwancares.com';
const expectedWebhookUrl = `${appUrl}${expectedWebhookPath}`;

console.log('🌐 Expected Webhook URL:');
console.log(`   ${expectedWebhookUrl}\n`);

console.log('📝 Instructions:');
console.log('   1. Go to LINE Developers Console: https://developers.line.biz/console/');
console.log('   2. Select your channel');
console.log('   3. Go to "Messaging API" tab');
console.log('   4. Check "Webhook URL" - it should match the URL above');
console.log('   5. Click "Verify" to test the webhook connection');
console.log('   6. Make sure "Use webhook" is enabled\n');

console.log('🧪 Testing Steps:');
console.log('   1. Open your LINE bot chat');
console.log('   2. Click on a rich menu button (e.g., "法律查詢")');
console.log('   3. Check your server console for these logs:');
console.log('      - [WEBHOOK] Received events: 1');
console.log('      - [WEBHOOK] Postback event detected');
console.log('      - [WEBHOOK] Postback data: action=legal_query');
console.log('      - [DEBUG] Postback received: action=legal_query\n');

console.log('⚠️  If you don\'t see these logs:');
console.log('   - Webhook URL might not be configured correctly');
console.log('   - Webhook might not be enabled');
console.log('   - LINE might not be sending events to your server');
console.log('   - Check firewall/network settings\n');

console.log('✅ If you see the logs but no response:');
console.log('   - Check for error messages in the logs');
console.log('   - Verify replyToken is present');
console.log('   - Check if createLegalQueryPrompt() is working\n');

