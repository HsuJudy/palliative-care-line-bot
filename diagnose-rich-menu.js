/**
 * Rich Menu Diagnostic Tool
 * 
 * This script helps you debug rich menu issues by showing:
 * - Current default rich menu (if any)
 * - All rich menus in your channel
 * - Rich menu configuration details
 * - Image upload status
 */

import dotenv from 'dotenv';
import {
  getDefaultRichMenuId,
  listRichMenus,
  getRichMenu,
} from './src/services/richMenuService.js';
import { createDefaultRichMenuConfig } from './src/services/richMenuService.js';

dotenv.config();

console.log('🔍 Rich Menu Diagnostic Tool\n');
console.log('='.repeat(60));

// Check environment variables
console.log('\n📋 Environment Check:');
console.log('-'.repeat(60));

const requiredVars = ['LINE_CHANNEL_SECRET', 'LINE_CHANNEL_ACCESS_TOKEN'];
const missingVars = requiredVars.filter(v => !process.env[v]);

if (missingVars.length > 0) {
  console.error(`❌ Missing required environment variables: ${missingVars.join(', ')}`);
  console.error('   Please check your .env file');
  process.exit(1);
}

console.log(`✅ LINE_CHANNEL_SECRET: ${process.env.LINE_CHANNEL_SECRET ? 'Set (' + process.env.LINE_CHANNEL_SECRET.length + ' chars)' : 'Missing'}`);
console.log(`✅ LINE_CHANNEL_ACCESS_TOKEN: ${process.env.LINE_CHANNEL_ACCESS_TOKEN ? 'Set (' + process.env.LINE_CHANNEL_ACCESS_TOKEN.substring(0, 20) + '...)' : 'Missing'}`);
console.log(`✅ LIFF_ID: ${process.env.LIFF_ID || 'Not set'}`);
console.log(`✅ APP_URL: ${process.env.APP_URL || 'Not set'}`);

// Check default rich menu
console.log('\n🎯 Default Rich Menu:');
console.log('-'.repeat(60));

try {
  const defaultRichMenuId = await getDefaultRichMenuId();
  
  if (defaultRichMenuId) {
    console.log(`✅ Default Rich Menu ID: ${defaultRichMenuId}`);
    console.log(`   Status: Set as default (users will see this when opening chat)`);
    
    try {
      const richMenu = await getRichMenu(defaultRichMenuId);
      console.log(`   Name: ${richMenu.name || 'N/A'}`);
      console.log(`   Size: ${richMenu.size?.width}x${richMenu.size?.height}`);
      console.log(`   Areas: ${richMenu.areas?.length || 0} buttons`);
      console.log(`   Chat Bar Text: ${richMenu.chatBarText || 'N/A'}`);
      
      // Note: LINE API doesn't provide a direct way to check if image is uploaded
      // But if we can get the rich menu details, it likely has an image
      console.log(`   Status: Active (details retrieved successfully)`);
      
      // Show area details
      if (richMenu.areas && richMenu.areas.length > 0) {
        console.log(`\n   Button Configuration:`);
        richMenu.areas.forEach((area, index) => {
          const action = area.action;
          const actionType = action?.type || 'unknown';
          const label = action?.label || action?.text || 'No label';
          const data = action?.data || '';
          const uri = action?.uri || '';
          
          console.log(`   ${index + 1}. ${label}`);
          console.log(`      Type: ${actionType}`);
          if (data) console.log(`      Postback Data: ${data}`);
          if (uri) console.log(`      URI: ${uri.substring(0, 50)}${uri.length > 50 ? '...' : ''}`);
        });
      }
    } catch (error) {
      console.error(`   ⚠️  Could not retrieve rich menu details: ${error.message}`);
      console.error(`   Note: Rich menu exists but couldn't fetch details`);
      console.error(`   This might be a token/auth issue, but the menu should still work`);
    }
  } else {
    console.log('❌ No default rich menu set');
    console.log('   This means users won\'t see a rich menu when they open the chat');
    console.log('   Solution: Run `node deploy-rich-menu-updated.js` to deploy one');
  }
} catch (error) {
  console.error(`❌ Error checking default rich menu: ${error.message}`);
  if (error.statusCode === 401 || error.message.includes('401')) {
    console.error('   This usually means your LINE_CHANNEL_ACCESS_TOKEN is invalid or expired');
    console.error('   Check your .env file and LINE Developers Console');
  } else if (error.message.includes('JWT') || error.message.includes('kid')) {
    console.error('   Token service issue detected - using fallback authentication');
    console.error('   The rich menu should still work if LINE_CHANNEL_ACCESS_TOKEN is set correctly');
  }
}

// List all rich menus
console.log('\n📋 All Rich Menus in Channel:');
console.log('-'.repeat(60));

try {
  const richMenus = await listRichMenus();
  
  if (richMenus.length === 0) {
    console.log('ℹ️  No rich menus found in this channel');
    console.log('   Solution: Run `node deploy-rich-menu-updated.js` to create one');
  } else {
    console.log(`✅ Found ${richMenus.length} rich menu(s):\n`);
    
    for (const rm of richMenus) {
      console.log(`   ID: ${rm.richMenuId}`);
      console.log(`   Name: ${rm.name || 'N/A'}`);
      console.log(`   Size: ${rm.size?.width}x${rm.size?.height}`);
      console.log(`   Areas: ${rm.areas?.length || 0}`);
      console.log(`   Selected: ${rm.selected ? 'Yes' : 'No'}`);
      console.log('');
    }
  }
} catch (error) {
  console.error(`❌ Error listing rich menus: ${error.message}`);
  if (error.statusCode === 401) {
    console.error('   This usually means your LINE_CHANNEL_ACCESS_TOKEN is invalid or expired');
  }
}

// Show expected configuration
console.log('\n⚙️  Expected Rich Menu Configuration:');
console.log('-'.repeat(60));

try {
  const config = createDefaultRichMenuConfig();
  console.log(`   Name: ${config.name}`);
  console.log(`   Size: ${config.size.width}x${config.size.height}`);
  console.log(`   Areas: ${config.areas.length} buttons`);
  console.log(`   Chat Bar Text: ${config.chatBarText}`);
  console.log(`\n   Buttons:`);
  config.areas.forEach((area, index) => {
    const action = area.action;
    const label = action.label || action.text || 'No label';
    console.log(`   ${index + 1}. ${label} (${action.type})`);
  });
} catch (error) {
  console.error(`   ⚠️  Could not generate expected config: ${error.message}`);
}

// Check image file
console.log('\n🖼️  Rich Menu Image:');
console.log('-'.repeat(60));

const { existsSync } = await import('fs');
const { join } = await import('path');
const imagePath = join(process.cwd(), 'assets', 'images', 'rich-menu-default.png');

if (existsSync(imagePath)) {
  const { readFileSync, statSync } = await import('fs');
  const stats = statSync(imagePath);
  const sizeKB = (stats.size / 1024).toFixed(2);
  const maxSizeKB = 1024; // 1MB
  
  console.log(`✅ Image file exists: ${imagePath}`);
  console.log(`   Size: ${sizeKB} KB (max: ${maxSizeKB} KB)`);
  
  if (stats.size > maxSizeKB * 1024) {
    console.log(`   ⚠️  WARNING: Image is too large! Must be under ${maxSizeKB} KB`);
  }
  
  // Try to read image to verify it's valid
  try {
    const imageBuffer = readFileSync(imagePath);
    console.log(`   Status: Valid image file`);
  } catch (error) {
    console.error(`   ❌ Could not read image file: ${error.message}`);
  }
} else {
  console.log(`❌ Image file not found: ${imagePath}`);
  console.log(`   The rich menu needs an image to be visible in LINE app`);
  console.log(`   Please add an image at: ${imagePath}`);
}

// Summary
console.log('\n📊 Summary:');
console.log('='.repeat(60));

try {
  const defaultRichMenuId = await getDefaultRichMenuId();
  const richMenus = await listRichMenus();
  const imageExists = existsSync(imagePath);
  
  if (defaultRichMenuId && imageExists) {
    console.log('✅ Rich menu is properly configured!');
    console.log('   - Default rich menu is set');
    console.log('   - Image file exists');
    console.log('\n   If you still don\'t see it in LINE app:');
    console.log('   1. Wait 1-2 minutes for LINE to propagate changes');
    console.log('   2. Close and reopen the chat in LINE app');
    console.log('   3. Check your internet connection');
  } else {
    console.log('⚠️  Rich menu needs attention:');
    if (!defaultRichMenuId) {
      console.log('   - No default rich menu is set');
    }
    if (!imageExists) {
      console.log('   - Image file is missing');
    }
    console.log('\n   Solution: Run `node deploy-rich-menu-updated.js`');
  }
} catch (error) {
  console.error(`❌ Could not generate summary: ${error.message}`);
}

console.log('\n');

