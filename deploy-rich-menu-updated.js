import { createRichMenu, uploadRichMenuImage, setDefaultRichMenu, deleteRichMenu, getDefaultRichMenuId } from './src/services/richMenuService.js';
import { createDefaultRichMenuConfig } from './src/services/richMenuService.js';
import { join } from 'path';
import dotenv from 'dotenv';

dotenv.config();

console.log('🚀 Deploying Updated Rich Menu (Force Update)...\n');

try {
  const imagePath = join(process.cwd(), 'assets', 'images', 'rich-menu-default.png');
  
  // Step 1: Delete old default rich menu if exists
  const existingId = await getDefaultRichMenuId();
  if (existingId) {
    console.log(`🗑️  Deleting old rich menu: ${existingId}`);
    try {
      await deleteRichMenu(existingId);
      console.log('✅ Old rich menu deleted\n');
    } catch (error) {
      console.warn(`⚠️  Could not delete old rich menu: ${error.message}\n`);
    }
  }
  
  // Step 2: Create new rich menu (according to LINE API docs)
  console.log('📋 Creating new rich menu...');
  const config = createDefaultRichMenuConfig();
  const richMenuId = await createRichMenu(config);
  console.log(`✅ Rich Menu created: ${richMenuId}\n`);
  
  // Step 3: Upload image (according to LINE API docs)
  console.log('📸 Uploading rich menu image...');
  await uploadRichMenuImage(richMenuId, imagePath);
  console.log('✅ Image uploaded\n');
  
  // Step 4: Set as default (according to LINE API docs)
  console.log('⚙️  Setting as default rich menu...');
  await setDefaultRichMenu(richMenuId);
  console.log('✅ Set as default\n');
  
  console.log('✅ Deployment complete!');
  console.log(`   Rich Menu ID: ${richMenuId}`);
  console.log(`   Image: ${imagePath}`);
  console.log(`   Areas: ${config.areas.length}`);
  
  process.exit(0);
} catch (error) {
  console.error('❌ Error:', error.message);
  if (error.stack) {
    console.error(error.stack);
  }
  process.exit(1);
}



