/**
 * Debug Rich Menu Postback Handling
 * 
 * This script helps debug why rich menu buttons aren't responding.
 * It shows what postback data the rich menu is configured to send.
 */

import dotenv from 'dotenv';
import { createDefaultRichMenuConfig, getDefaultRichMenuId, getRichMenu } from './src/services/richMenuService.js';

dotenv.config();

console.log('🔍 Rich Menu Postback Configuration Debug\n');
console.log('='.repeat(60));

try {
  // Show expected configuration
  console.log('\n📋 Expected Rich Menu Button Configuration:');
  console.log('-'.repeat(60));
  
  const config = createDefaultRichMenuConfig();
  console.log(`Total buttons: ${config.areas.length}\n`);
  
  config.areas.forEach((area, index) => {
    const action = area.action;
    const label = action.label || action.text || 'No label';
    const type = action.type;
    
    console.log(`${index + 1}. ${label}`);
    console.log(`   Type: ${type}`);
    
    if (type === 'postback') {
      const data = action.data || 'NO DATA SET!';
      console.log(`   Postback Data: ${data}`);
      console.log(`   ✅ This will trigger handlePostback() with data="${data}"`);
    } else if (type === 'uri') {
      const uri = action.uri || 'NO URI SET!';
      console.log(`   URI: ${uri}`);
      console.log(`   ✅ This will open a URL (no postback needed)`);
    }
    console.log('');
  });
  
  // Check current rich menu
  console.log('\n📱 Current Rich Menu Configuration:');
  console.log('-'.repeat(60));
  
  try {
    const defaultRichMenuId = await getDefaultRichMenuId();
    
    if (defaultRichMenuId) {
      console.log(`Default Rich Menu ID: ${defaultRichMenuId}\n`);
      
      try {
        const richMenu = await getRichMenu(defaultRichMenuId);
        console.log(`Name: ${richMenu.name || 'N/A'}`);
        console.log(`Buttons: ${richMenu.areas?.length || 0}\n`);
        
        if (richMenu.areas && richMenu.areas.length > 0) {
          richMenu.areas.forEach((area, index) => {
            const action = area.action;
            const label = action.label || action.text || 'No label';
            const type = action.type;
            
            console.log(`${index + 1}. ${label}`);
            console.log(`   Type: ${type}`);
            
            if (type === 'postback') {
              const data = action.data || 'NO DATA SET!';
              console.log(`   Postback Data: ${data}`);
              
              // Check if this matches expected handlers
              const expectedHandlers = [
                'action=legal_query',
                'action=wish_list',
                'action=weekly_report',
                'action=settings_help',
              ];
              
              if (expectedHandlers.includes(data)) {
                console.log(`   ✅ Matches expected handler in handlePostback()`);
              } else {
                console.log(`   ⚠️  WARNING: This postback data may not have a handler!`);
              }
            } else if (type === 'uri') {
              const uri = action.uri || 'NO URI SET!';
              console.log(`   URI: ${uri.substring(0, 60)}${uri.length > 60 ? '...' : ''}`);
            }
            console.log('');
          });
        }
      } catch (error) {
        console.error(`❌ Could not retrieve rich menu details: ${error.message}`);
        console.error('   This might be a token/auth issue');
      }
    } else {
      console.log('❌ No default rich menu set');
      console.log('   Run: node deploy-rich-menu-updated.js');
    }
  } catch (error) {
    console.error(`❌ Error checking rich menu: ${error.message}`);
  }
  
  // Show handlers that exist in code
  console.log('\n🔧 Postback Handlers in Code:');
  console.log('-'.repeat(60));
  
  const handlers = [
    { data: 'action=legal_query', description: 'Legal query prompt' },
    { data: 'action=wish_list', description: 'Wish list menu' },
    { data: 'action=weekly_report', description: 'Weekly report' },
    { data: 'action=settings_help', description: 'Settings and help menu' },
  ];
  
  handlers.forEach(handler => {
    console.log(`✅ ${handler.data}`);
    console.log(`   → ${handler.description}`);
  });
  
  // Debugging tips
  console.log('\n🐛 Debugging Tips:');
  console.log('='.repeat(60));
  console.log('If buttons are not responding:');
  console.log('');
  console.log('1. Check server logs when clicking a button:');
  console.log('   tail -f server.log | grep -i postback');
  console.log('');
  console.log('2. Verify webhook is receiving events:');
  console.log('   Check LINE Developers Console → Webhook URL is set correctly');
  console.log('');
  console.log('3. Check for errors in postback handler:');
  console.log('   Look for "[POSTBACK]" or "[ERROR]" in server logs');
  console.log('');
  console.log('4. Test webhook endpoint:');
  console.log('   curl http://localhost:3000/webhook/health');
  console.log('');
  console.log('5. Enable debug logging:');
  console.log('   DEBUG_WEBHOOK=true npm start');
  console.log('');
  
} catch (error) {
  console.error('❌ Error:', error.message);
  console.error(error.stack);
  process.exit(1);
}



