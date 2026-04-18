import { getDefaultRichMenuId, getRichMenu } from './src/services/richMenuService.js';
import dotenv from 'dotenv';

dotenv.config();

console.log('🔍 Testing Rich Menu Postback Configuration...\n');

try {
  const defaultId = await getDefaultRichMenuId();
  
  if (!defaultId) {
    console.error('❌ No default rich menu found!');
    console.log('💡 Run deploy-rich-menu-final.js to create and set a default rich menu.');
    process.exit(1);
  }
  
  console.log(`✅ Default Rich Menu ID: ${defaultId}\n`);
  
  const menu = await getRichMenu(defaultId);
  console.log('📋 Rich Menu Configuration:');
  console.log(`   Name: ${menu.name}`);
  console.log(`   Size: ${menu.size.width}x${menu.size.height}`);
  console.log(`   Selected: ${menu.selected}`);
  console.log(`   Chat Bar Text: ${menu.chatBarText}`);
  console.log(`   Areas: ${menu.areas.length}\n`);
  
  console.log('🎯 Postback Actions Check:');
  const postbackActions = menu.areas.filter(area => area.action.type === 'postback');
  const uriActions = menu.areas.filter(area => area.action.type === 'uri');
  
  console.log(`   Postback actions: ${postbackActions.length}`);
  console.log(`   URI actions: ${uriActions.length}\n`);
  
  if (postbackActions.length === 0) {
    console.error('❌ No postback actions found in rich menu!');
    process.exit(1);
  }
  
  console.log('📝 Postback Actions Details:');
  postbackActions.forEach((area, index) => {
    const action = area.action;
    console.log(`\n   ${index + 1}. ${action.label || 'Unlabeled'}`);
    console.log(`      Type: ${action.type}`);
    console.log(`      Data: ${action.data}`);
    console.log(`      Bounds: x=${area.bounds.x}, y=${area.bounds.y}, w=${area.bounds.width}, h=${area.bounds.height}`);
    
    // Validate postback data format
    if (!action.data || action.data.length === 0) {
      console.error(`      ⚠️  WARNING: Postback data is empty!`);
    }
    if (action.data.length > 300) {
      console.error(`      ⚠️  WARNING: Postback data exceeds 300 character limit (${action.data.length} chars)`);
    }
  });
  
  console.log('\n✅ Rich menu configuration looks correct!');
  console.log('\n💡 Next steps:');
  console.log('   1. Check your webhook URL is correctly configured in LINE Developers Console');
  console.log('   2. Verify webhook is receiving events (check server logs)');
  console.log('   3. Test clicking a rich menu button and watch for:');
  console.log('      - [WEBHOOK] Postback event detected');
  console.log('      - [DEBUG] Postback received: action=legal_query (or similar)');
  console.log('      - [DEBUG] Reply token: present');
  
} catch (error) {
  console.error('❌ Error:', error.message);
  console.error(error.stack);
  process.exit(1);
}

