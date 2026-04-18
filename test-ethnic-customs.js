/**
 * Test script for Ethnic Funeral Customs System
 * Run with: node test-ethnic-customs.js
 */

import { 
  getEthnicGroupById, 
  getAllEthnicGroups, 
  getCustomsForEthnicGroup,
  getReligiousGuidelineByReligion,
  searchEthnicGroups 
} from './src/services/ethnicCustomsService.js';

import { 
  upsertUserProfile, 
  getUserProfile,
  updateOptedOutStatus 
} from './src/services/userProfileService.js';

import { 
  shouldShowPrompt, 
  generateProactivePrompt,
  dismissPrompt 
} from './src/services/proactivePromptService.js';

import { getCustomsForProfile } from './src/services/ethnicCustomsService.js';

console.log('🧪 Testing Ethnic Funeral Customs System\n');

// Test 1: Load knowledge base
console.log('Test 1: Loading knowledge base...');
try {
  const allGroups = getAllEthnicGroups();
  console.log(`✅ Loaded ${allGroups.length} ethnic groups`);
  console.log(`   Groups: ${allGroups.map(g => g.name).join(', ')}\n`);
} catch (error) {
  console.error('❌ Error loading knowledge base:', error.message);
  process.exit(1);
}

// Test 2: Get specific ethnic group
console.log('Test 2: Getting specific ethnic group (阿美族)...');
try {
  const amiGroup = getEthnicGroupById('indigenous_ami');
  if (amiGroup) {
    console.log(`✅ Found: ${amiGroup.name}`);
    console.log(`   Customs: ${amiGroup.funeralCustoms.length} items`);
    console.log(`   First custom: ${amiGroup.funeralCustoms[0]?.custom}\n`);
  } else {
    console.log('❌ Group not found\n');
  }
} catch (error) {
  console.error('❌ Error:', error.message);
}

// Test 3: Get customs with religion filter
console.log('Test 3: Getting customs with religion filter (Christianity)...');
try {
  const customs = getCustomsForEthnicGroup('indigenous_ami', 'christianity');
  if (customs) {
    console.log(`✅ Found customs for ${customs.name}`);
    console.log(`   Total customs: ${customs.customs.length}\n`);
  } else {
    console.log('❌ Customs not found\n');
  }
} catch (error) {
  console.error('❌ Error:', error.message);
}

// Test 4: Get religious guideline
console.log('Test 4: Getting religious guideline (Islam)...');
try {
  const guideline = getReligiousGuidelineByReligion('islam');
  if (guideline) {
    console.log(`✅ Found: ${guideline.name}`);
    console.log(`   Body storage time: ${guideline.bodyStorageTime}`);
    console.log(`   Requirements: ${guideline.specificRequirements.length} items\n`);
  } else {
    console.log('❌ Guideline not found\n');
  }
} catch (error) {
  console.error('❌ Error:', error.message);
}

// Test 5: User profile management
console.log('Test 5: User profile management...');
try {
  const testUserId = 'test_user_123';
  
  // Create profile
  const profile = upsertUserProfile(testUserId, {
    ethnicGroup: 'indigenous',
    ethnicSubgroup: 'ami',
    religion: 'christianity',
  });
  console.log(`✅ Created profile: ${profile.id}`);
  console.log(`   Ethnic: ${profile.ethnicGroup}, Subgroup: ${profile.ethnicSubgroup}`);
  
  // Get profile
  const retrievedProfile = getUserProfile(testUserId);
  if (retrievedProfile) {
    console.log(`✅ Retrieved profile: ${retrievedProfile.id}`);
  }
  
  // Get customs for profile
  const customsData = getCustomsForProfile(profile);
  console.log(`✅ Got customs data: ${customsData.hasData ? 'Yes' : 'No'}`);
  if (customsData.ethnicGroup) {
    console.log(`   Ethnic group: ${customsData.ethnicGroup.name}`);
  }
  if (customsData.religiousGuideline) {
    console.log(`   Religion: ${customsData.religiousGuideline.name}\n`);
  }
} catch (error) {
  console.error('❌ Error:', error.message);
}

// Test 6: Proactive prompt logic
console.log('Test 6: Proactive prompt logic...');
try {
  const testUserId2 = 'test_user_456';
  
  // Test first use
  const shouldShow = shouldShowPrompt(testUserId2, 'first_use');
  console.log(`✅ Should show prompt (first_use): ${shouldShow}`);
  
  if (shouldShow) {
    const prompt = generateProactivePrompt(testUserId2, 'ethnic_custom', 'first_use');
    if (prompt) {
      console.log(`✅ Generated prompt: ${prompt.promptType}`);
      console.log(`   Action: ${prompt.actionType}`);
      console.log(`   Content preview: ${prompt.content.substring(0, 50)}...\n`);
    }
  }
} catch (error) {
  console.error('❌ Error:', error.message);
}

// Test 7: Search ethnic groups
console.log('Test 7: Search ethnic groups...');
try {
  const results = searchEthnicGroups('阿美');
  console.log(`✅ Search results: ${results.length} groups`);
  results.forEach(group => {
    console.log(`   - ${group.name} (${group.id})`);
  });
  console.log();
} catch (error) {
  console.error('❌ Error:', error.message);
}

// Test 8: Opt-out functionality
console.log('Test 8: Opt-out functionality...');
try {
  const testUserId3 = 'test_user_789';
  upsertUserProfile(testUserId3, {
    ethnicGroup: 'hakka',
  });
  
  const profile = updateOptedOutStatus(testUserId3, true);
  console.log(`✅ Updated opt-out status: ${profile.optedOut}`);
  
  const shouldShowAfterOptOut = shouldShowPrompt(testUserId3, 'first_use');
  console.log(`✅ Should show prompt after opt-out: ${shouldShowAfterOptOut}\n`);
} catch (error) {
  console.error('❌ Error:', error.message);
}

console.log('✅ All tests completed!');

