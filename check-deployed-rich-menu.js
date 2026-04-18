import dotenv from 'dotenv';
import {
  getDefaultRichMenuId,
  listRichMenus,
  getRichMenu,
} from './src/services/richMenuService.js';
import { createDefaultRichMenuConfig } from './src/services/richMenuService.js';

dotenv.config();

console.log('🔍 Checking Deployed Rich Menu Configuration...\n');

try {
  // Check if default rich menu exists
  let defaultRichMenuId;
  try {
    defaultRichMenuId = await getDefaultRichMenuId();
  } catch (error) {
    if (error.statusCode === 404) {
      console.log('ℹ️  No default rich menu is currently set (404 - this is normal if never deployed)');
      defaultRichMenuId = null;
    } else {
      throw error;
    }
  }

  // List all rich menus
  console.log('📋 All Rich Menus in Channel:');
  console.log('-'.repeat(60));
  
  let allRichMenus = [];
  try {
    allRichMenus = await listRichMenus();
  } catch (error) {
    console.error(`❌ Error listing rich menus: ${error.message}`);
    if (error.statusCode === 401) {
      console.error('   This usually means your LINE_CHANNEL_ACCESS_TOKEN is invalid or expired');
    }
    process.exit(1);
  }

  if (allRichMenus.length === 0) {
    console.log('ℹ️  No rich menus found in this channel');
    console.log('   This means no rich menu has been deployed yet.\n');
  } else {
    console.log(`✅ Found ${allRichMenus.length} rich menu(s):\n`);
    
    for (const rm of allRichMenus) {
      const isDefault = rm.richMenuId === defaultRichMenuId;
      console.log(`   ${isDefault ? '⭐' : '  '} ID: ${rm.richMenuId} ${isDefault ? '(DEFAULT)' : ''}`);
      console.log(`      Name: ${rm.name || 'N/A'}`);
      console.log(`      Size: ${rm.size?.width}x${rm.size?.height}`);
      console.log(`      Areas: ${rm.areas?.length || 0}`);
      console.log('');
    }
  }

  // Get detailed info about default rich menu
  if (defaultRichMenuId) {
    console.log('🎯 Default Rich Menu Details:');
    console.log('-'.repeat(60));
    
    try {
      const richMenu = await getRichMenu(defaultRichMenuId);
      if (!richMenu) {
        console.error(`   ❌ Rich Menu ${defaultRichMenuId} not found (404)`);
        console.error(`   ⚠️  The default rich menu ID exists but the rich menu was deleted`);
        console.error(`   💡 Solution: Run \`node deploy-rich-menu-updated.js\` to redeploy`);
      } else {
        console.log(`   ID: ${defaultRichMenuId}`);
        console.log(`   Name: ${richMenu.name || 'N/A'}`);
        console.log(`   Size: ${richMenu.size?.width}x${richMenu.size?.height}`);
        console.log(`   Areas: ${richMenu.areas?.length || 0} buttons\n`);
        
        console.log('   Postback Actions:');
        richMenu.areas.forEach((area, index) => {
          const action = area.action;
          const label = action?.label || action?.text || 'No label';
          const type = action?.type || 'unknown';
          
          console.log(`   ${index + 1}. ${label}`);
          console.log(`      Type: ${type}`);
          if (type === 'postback') {
            console.log(`      Data: ${action.data}`);
          } else if (type === 'uri') {
            console.log(`      URI: ${action.uri?.substring(0, 60)}${action.uri?.length > 60 ? '...' : ''}`);
          }
          console.log('');
        });
      }
    } catch (error) {
      console.error(`   ❌ Could not retrieve rich menu details: ${error.message}`);
      if (error.statusCode === 404) {
        console.error(`   ⚠️  Rich Menu ${defaultRichMenuId} was deleted or doesn't exist`);
        console.error(`   💡 Solution: Run \`node deploy-rich-menu-updated.js\` to redeploy`);
      }
    }
  }

  // Compare with expected configuration
  console.log('⚙️  Expected Configuration (from code):');
  console.log('-'.repeat(60));
  
  const expected = createDefaultRichMenuConfig();
  console.log(`   Name: ${expected.name}`);
  console.log(`   Size: ${expected.size.width}x${expected.size.height}`);
  console.log(`   Areas: ${expected.areas.length} buttons\n`);
  
  console.log('   Expected Postback Actions:');
  expected.areas.forEach((area, index) => {
    const action = area.action;
    const label = action?.label || 'No label';
    const type = action?.type || 'unknown';
    
    console.log(`   ${index + 1}. ${label}`);
    console.log(`      Type: ${type}`);
    if (type === 'postback') {
      console.log(`      Data: ${action.data}`);
    } else if (type === 'uri') {
      console.log(`      URI: ${action.uri?.substring(0, 60)}${action.uri?.length > 60 ? '...' : ''}`);
    }
    console.log('');
  });

  // Compare postback data
  if (defaultRichMenuId) {
    console.log('🔍 Postback Data Comparison:');
    console.log('-'.repeat(60));
    
    try {
      const deployed = await getRichMenu(defaultRichMenuId);
      if (!deployed) {
        console.error(`   ❌ Cannot compare: Rich Menu ${defaultRichMenuId} not found (404)`);
        console.error(`   💡 Solution: Run \`node deploy-rich-menu-updated.js\` to redeploy`);
      } else {
        const deployedPostbacks = deployed.areas
          .filter(a => a.action?.type === 'postback')
          .map(a => a.action.data)
          .sort();
        
        const expectedPostbacks = expected.areas
          .filter(a => a.action?.type === 'postback')
          .map(a => a.action.data)
          .sort();
        
        console.log('   Deployed postback actions:', deployedPostbacks);
        console.log('   Expected postback actions:', expectedPostbacks);
        
        const match = JSON.stringify(deployedPostbacks) === JSON.stringify(expectedPostbacks);
        
        if (match) {
          console.log('\n   ✅ Postback data matches code configuration!');
        } else {
          console.log('\n   ❌ Postback data mismatch!');
          console.log('   ⚠️  The deployed rich menu does not match the code.');
          console.log('   💡 Solution: Run `node deploy-rich-menu-updated.js` to redeploy');
        }
      }
    } catch (error) {
      console.error(`   ❌ Could not compare: ${error.message}`);
      if (error.statusCode === 404) {
        console.error(`   💡 Rich Menu was deleted. Run \`node deploy-rich-menu-updated.js\` to redeploy`);
      }
    }
  } else {
    console.log('💡 No default rich menu is set.');
    console.log('   Solution: Run `node deploy-rich-menu-updated.js` to deploy the rich menu');
  }

} catch (error) {
  console.error('❌ Error:', error.message);
  if (error.stack) {
    console.error(error.stack);
  }
  process.exit(1);
}

