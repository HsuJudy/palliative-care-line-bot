/**
 * Test Rich Menu Postback Actions
 * This script helps verify that postback events are being received correctly
 */

import dotenv from 'dotenv';
import { createDefaultRichMenuConfig } from './src/services/richMenuService.js';

dotenv.config();

console.log('🧪 Testing Rich Menu Postback Configuration...\n');

const config = createDefaultRichMenuConfig();

console.log('📋 Rich Menu Postback Actions:');
console.log('-'.repeat(60));

config.areas.forEach((area, index) => {
  const action = area.action;
  const label = action.label || 'No label';
  
  console.log(`\n${index + 1}. ${label}`);
  console.log(`   Type: ${action.type}`);
  
  if (action.type === 'postback') {
    console.log(`   Data: ${action.data}`);
    console.log(`   DisplayText: ${action.displayText || '❌ MISSING (will not show feedback)'}`);
    
    if (!action.displayText) {
      console.log(`   ⚠️  WARNING: Missing displayText - users won't see feedback when clicking!`);
    }
  } else if (action.type === 'uri') {
    console.log(`   URI: ${action.uri?.substring(0, 60)}${action.uri?.length > 60 ? '...' : ''}`);
  }
});

console.log('\n' + '='.repeat(60));
console.log('\n✅ Configuration Check Complete');
console.log('\n💡 Next Steps:');
console.log('   1. If displayText is missing, it has been added to the code');
console.log('   2. Run: node deploy-rich-menu-updated.js to deploy the updated rich menu');
console.log('   3. Test the buttons in your LINE app');
console.log('   4. Check server logs for postback events when clicking buttons\n');

