import { initializeDefaultRichMenu } from './src/services/richMenuService.js';
import { join } from 'path';
import dotenv from 'dotenv';

dotenv.config();

console.log('🧪 Testing JWT Authentication...\n');

try {
  // Test if we can get a channel access token (which uses JWT)
  const { getChannelAccessToken } = await import('./src/services/tokenService.js');
  const token = await getChannelAccessToken();
  console.log('✅ JWT Authentication successful!');
  console.log(`   Token: ${token.substring(0, 30)}...\n`);
  
  console.log('🚀 Deploying Rich Menu...\n');
  const imagePath = join(process.cwd(), 'assets', 'images', 'rich-menu-default.png');
  const richMenuId = await initializeDefaultRichMenu(imagePath);
  
  if (richMenuId) {
    console.log(`\n✅ Rich Menu deployed successfully!`);
    console.log(`   Rich Menu ID: ${richMenuId}\n`);
    
    // Verify it's set as default
    const { getDefaultRichMenuId, getRichMenu } = await import('./src/services/richMenuService.js');
    const defaultId = await getDefaultRichMenuId();
    
    if (defaultId === richMenuId) {
      console.log('✅ Verified: Rich Menu is set as default\n');
      
      // Get details
      const richMenu = await getRichMenu(richMenuId);
      console.log('📋 Rich Menu Details:');
      console.log(`   Name: ${richMenu.name}`);
      console.log(`   Chat Bar Text: ${richMenu.chatBarText}`);
      console.log(`   Size: ${richMenu.size.width}x${richMenu.size.height}`);
      console.log(`   Areas: ${richMenu.areas.length} areas\n`);
      
      console.log('🎯 Areas:');
      richMenu.areas.forEach((area, index) => {
        const action = area.action;
        console.log(`   ${index + 1}. ${action.label || 'Unlabeled'} (${action.type})`);
      });
      
      process.exit(0);
    } else {
      console.log('⚠️  Warning: Rich Menu deployed but not set as default');
      process.exit(1);
    }
  } else {
    console.error('❌ Rich Menu deployment failed');
    process.exit(1);
  }
} catch (error) {
  console.error('❌ Error:', error.message);
  if (error.stack) {
    console.error(error.stack);
  }
  process.exit(1);
}



