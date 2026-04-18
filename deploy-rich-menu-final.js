import { initializeDefaultRichMenu, getDefaultRichMenuId, getRichMenu } from './src/services/richMenuService.js';
import { join } from 'path';
import dotenv from 'dotenv';

dotenv.config();

console.log('🚀 Deploying Updated Rich Menu...\n');

try {
  const imagePath = join(process.cwd(), 'assets', 'images', 'rich-menu-default.png');
  const richMenuId = await initializeDefaultRichMenu(imagePath);
  
  if (richMenuId) {
    console.log(`✅ Rich Menu deployed: ${richMenuId}\n`);
    
    // Verify
    const defaultId = await getDefaultRichMenuId();
    if (defaultId === richMenuId) {
      console.log('✅ Verified as default rich menu\n');
    }
    
    // Get details
    const menu = await getRichMenu(richMenuId);
    console.log('📋 Rich Menu Configuration:');
    console.log(`   Name: ${menu.name}`);
    console.log(`   Size: ${menu.size.width}x${menu.size.height}`);
    console.log(`   Areas: ${menu.areas.length}\n`);
    
    console.log('🎯 Areas & Actions:');
    menu.areas.forEach((area, index) => {
      const action = area.action;
      console.log(`   ${index + 1}. ${action.label || 'Unlabeled'}`);
      console.log(`      Type: ${action.type}`);
      if (action.type === 'postback') {
        console.log(`      Data: ${action.data}`);
      } else if (action.type === 'uri') {
        console.log(`      URI: ${action.uri.substring(0, 50)}...`);
      }
      console.log('');
    });
    
    console.log('✅ Deployment complete!');
  } else {
    console.error('❌ Deployment failed');
    process.exit(1);
  }
} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}



