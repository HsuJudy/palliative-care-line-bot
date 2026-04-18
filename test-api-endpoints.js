/**
 * Test API endpoints for Ethnic Funeral Customs System
 * Run with: node test-api-endpoints.js
 * Note: This requires the server to be running on port 3000
 */

const BASE_URL = 'http://localhost:3000';

async function testAPI() {
  console.log('🧪 Testing API Endpoints\n');

  // Test 1: Create user profile
  console.log('Test 1: POST /api/ethnic/profile');
  try {
    const response = await fetch(`${BASE_URL}/api/ethnic/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_api_user_001',
        ethnicGroup: 'indigenous',
        ethnicSubgroup: 'ami',
        religion: 'christianity',
      }),
    });
    const data = await response.json();
    if (response.ok) {
      console.log('✅ Profile created:', data.profileId);
      console.log(`   Prompts generated: ${data.prompts?.length || 0}\n`);
    } else {
      console.log('❌ Error:', data.message || 'Unknown error\n');
    }
  } catch (error) {
    console.log('❌ Connection error - is server running?', error.message);
    console.log('   Start server with: npm start\n');
    return;
  }

  // Test 2: Get user profile
  console.log('Test 2: GET /api/ethnic/profile/:userId');
  try {
    const response = await fetch(`${BASE_URL}/api/ethnic/profile/test_api_user_001`);
    const data = await response.json();
    if (response.ok) {
      console.log('✅ Profile retrieved:', data.profile.ethnicGroup);
      console.log(`   Subgroup: ${data.profile.ethnicSubgroup}\n`);
    } else {
      console.log('❌ Error:', data.message || 'Unknown error\n');
    }
  } catch (error) {
    console.log('❌ Error:', error.message, '\n');
  }

  // Test 3: Get customs for profile
  console.log('Test 3: GET /api/ethnic/customs/profile/:userId');
  try {
    const response = await fetch(`${BASE_URL}/api/ethnic/customs/profile/test_api_user_001`);
    const data = await response.json();
    if (response.ok) {
      console.log('✅ Customs retrieved');
      if (data.ethnicGroup) {
        console.log(`   Ethnic group: ${data.ethnicGroup.name}`);
        console.log(`   Customs: ${data.ethnicGroup.customs?.length || 0} items`);
      }
      if (data.religiousGuideline) {
        console.log(`   Religion: ${data.religiousGuideline.name}\n`);
      }
    } else {
      console.log('❌ Error:', data.message || 'Unknown error\n');
    }
  } catch (error) {
    console.log('❌ Error:', error.message, '\n');
  }

  // Test 4: Query customs directly
  console.log('Test 4: GET /api/ethnic/customs');
  try {
    const response = await fetch(
      `${BASE_URL}/api/ethnic/customs?ethnicGroup=indigenous&ethnicSubgroup=ami&religion=christianity`
    );
    const data = await response.json();
    if (response.ok) {
      console.log('✅ Customs queried');
      if (data.ethnicGroup) {
        console.log(`   Group: ${data.ethnicGroup.name}\n`);
      }
    } else {
      console.log('❌ Error:', data.message || 'Unknown error\n');
    }
  } catch (error) {
    console.log('❌ Error:', error.message, '\n');
  }

  // Test 5: Search ethnic groups
  console.log('Test 5: GET /api/ethnic/search');
  try {
    const response = await fetch(`${BASE_URL}/api/ethnic/search?keyword=阿美`);
    const data = await response.json();
    if (response.ok) {
      console.log(`✅ Search results: ${data.count} groups`);
      data.results.forEach(group => {
        console.log(`   - ${group.name}`);
      });
      console.log();
    } else {
      console.log('❌ Error:', data.message || 'Unknown error\n');
    }
  } catch (error) {
    console.log('❌ Error:', error.message, '\n');
  }

  // Test 6: Dismiss prompt
  console.log('Test 6: POST /api/ethnic/prompt/dismiss');
  try {
    // First create a prompt by generating one
    const { generateProactivePrompt } = await import('./src/services/proactivePromptService.js');
    const prompt = generateProactivePrompt('test_api_user_001', 'ethnic_custom', 'test');
    
    if (prompt) {
      const response = await fetch(`${BASE_URL}/api/ethnic/prompt/dismiss`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promptId: prompt.promptId,
          userId: 'test_api_user_001',
        }),
      });
      const data = await response.json();
      if (response.ok) {
        console.log('✅ Prompt dismissed\n');
      } else {
        console.log('❌ Error:', data.message || 'Unknown error\n');
      }
    } else {
      console.log('⚠️  No prompt to dismiss\n');
    }
  } catch (error) {
    console.log('❌ Error:', error.message, '\n');
  }

  // Test 7: Opt-out
  console.log('Test 7: POST /api/ethnic/profile/opt-out');
  try {
    const response = await fetch(`${BASE_URL}/api/ethnic/profile/opt-out`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_api_user_001',
        optedOut: true,
      }),
    });
    const data = await response.json();
    if (response.ok) {
      console.log(`✅ Opt-out updated: ${data.profile.optedOut}\n`);
    } else {
      console.log('❌ Error:', data.message || 'Unknown error\n');
    }
  } catch (error) {
    console.log('❌ Error:', error.message, '\n');
  }

  console.log('✅ API tests completed!');
}

// Run tests
testAPI().catch(console.error);

