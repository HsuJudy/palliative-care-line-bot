#!/usr/bin/env node
/**
 * Basic FHIR Operations Test
 * Tests anonymous FHIR operations without Client ID
 * Based on: FHIR_INTEGRATION_TEST_REPORT.md
 */

import dotenv from 'dotenv';

dotenv.config();

const FHIR_SERVER_URL = process.env.FHIR_SERVER_URL || 'https://thas.mohw.gov.tw/v/r4/fhir';

console.log('🧪 Basic FHIR Operations Test (Anonymous Access)\n');
console.log('Based on: FHIR_INTEGRATION_TEST_REPORT.md\n');
console.log(`FHIR Server: ${FHIR_SERVER_URL}\n`);
console.log('─'.repeat(60));

// Test 1: Read Patient Resources (GET)
async function testReadPatients() {
  console.log('\n📋 Test 1: Read Patient Resources (Anonymous GET)');
  console.log('─'.repeat(60));
  
  try {
    const url = `${FHIR_SERVER_URL}/Patient?_count=5`;
    console.log(`Request: GET ${url}`);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/fhir+json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const bundle = await response.json();
    console.log(`✅ Success: HTTP ${response.status}`);
    console.log(`   Resource Type: ${bundle.resourceType}`);
    console.log(`   Total: ${bundle.total || 'N/A'}`);
    console.log(`   Entries: ${bundle.entry?.length || 0}`);
    
    if (bundle.entry && bundle.entry.length > 0) {
      const firstPatient = bundle.entry[0].resource;
      console.log(`\n   First Patient:`);
      console.log(`   - ID: ${firstPatient.id}`);
      console.log(`   - Name: ${firstPatient.name?.[0]?.text || 'N/A'}`);
      console.log(`   - Birth Date: ${firstPatient.birthDate || 'N/A'}`);
    }
    
    return bundle;
  } catch (error) {
    console.log(`❌ Failed: ${error.message}`);
    return null;
  }
}

// Test 2: Read Single Patient (GET by ID)
async function testReadSinglePatient(patientId = '1180') {
  console.log('\n📋 Test 2: Read Single Patient (Anonymous GET by ID)');
  console.log('─'.repeat(60));
  
  try {
    const url = `${FHIR_SERVER_URL}/Patient/${patientId}`;
    console.log(`Request: GET ${url}`);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/fhir+json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const patient = await response.json();
    console.log(`✅ Success: HTTP ${response.status}`);
    console.log(`   Resource Type: ${patient.resourceType}`);
    console.log(`   Patient ID: ${patient.id}`);
    
    if (patient.name && patient.name.length > 0) {
      const name = patient.name[0];
      console.log(`   Name: ${name.text || `${name.family || ''} ${name.given?.join(' ') || ''}`.trim()}`);
    }
    console.log(`   Birth Date: ${patient.birthDate || 'N/A'}`);
    console.log(`   Gender: ${patient.gender || 'N/A'}`);
    
    return patient;
  } catch (error) {
    console.log(`❌ Failed: ${error.message}`);
    return null;
  }
}

// Test 3: Create Patient (POST)
async function testCreatePatient() {
  console.log('\n📋 Test 3: Create Patient (Anonymous POST)');
  console.log('─'.repeat(60));
  
  try {
    const testPatient = {
      resourceType: 'Patient',
      name: [{
        family: 'Test',
        given: ['Anonymous', 'FHIR'],
      }],
      birthDate: '1990-01-01',
      gender: 'other',
    };
    
    const url = `${FHIR_SERVER_URL}/Patient`;
    console.log(`Request: POST ${url}`);
    console.log(`Body: ${JSON.stringify(testPatient, null, 2)}`);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/fhir+json',
        'Accept': 'application/fhir+json',
      },
      body: JSON.stringify(testPatient),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${response.statusText}\n${errorText}`);
    }
    
    const createdPatient = await response.json();
    console.log(`✅ Success: HTTP ${response.status}`);
    console.log(`   Created Patient ID: ${createdPatient.id}`);
    console.log(`   Location: ${response.headers.get('Location') || 'N/A'}`);
    
    return createdPatient;
  } catch (error) {
    console.log(`❌ Failed: ${error.message}`);
    return null;
  }
}

// Test 4: Search Observations
async function testSearchObservations() {
  console.log('\n📋 Test 4: Search Observations (Anonymous GET)');
  console.log('─'.repeat(60));
  
  try {
    const url = `${FHIR_SERVER_URL}/Observation?_count=3`;
    console.log(`Request: GET ${url}`);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/fhir+json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const bundle = await response.json();
    console.log(`✅ Success: HTTP ${response.status}`);
    console.log(`   Resource Type: ${bundle.resourceType}`);
    console.log(`   Entries: ${bundle.entry?.length || 0}`);
    
    if (bundle.entry && bundle.entry.length > 0) {
      const firstObs = bundle.entry[0].resource;
      console.log(`\n   First Observation:`);
      console.log(`   - ID: ${firstObs.id}`);
      console.log(`   - Status: ${firstObs.status || 'N/A'}`);
      console.log(`   - Code: ${firstObs.code?.text || 'N/A'}`);
    }
    
    return bundle;
  } catch (error) {
    console.log(`❌ Failed: ${error.message}`);
    return null;
  }
}

// Test 5: Search Conditions
async function testSearchConditions() {
  console.log('\n📋 Test 5: Search Conditions (Anonymous GET)');
  console.log('─'.repeat(60));
  
  try {
    const url = `${FHIR_SERVER_URL}/Condition?_count=3`;
    console.log(`Request: GET ${url}`);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/fhir+json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const bundle = await response.json();
    console.log(`✅ Success: HTTP ${response.status}`);
    console.log(`   Resource Type: ${bundle.resourceType}`);
    console.log(`   Entries: ${bundle.entry?.length || 0}`);
    
    return bundle;
  } catch (error) {
    console.log(`❌ Failed: ${error.message}`);
    return null;
  }
}

// Test 6: Server Metadata
async function testServerMetadata() {
  console.log('\n📋 Test 6: Server Metadata (Anonymous GET)');
  console.log('─'.repeat(60));
  
  try {
    const url = `${FHIR_SERVER_URL}/metadata`;
    console.log(`Request: GET ${url}`);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/fhir+json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const metadata = await response.json();
    console.log(`✅ Success: HTTP ${response.status}`);
    console.log(`   Server: ${metadata.software?.name || 'N/A'}`);
    console.log(`   Version: ${metadata.software?.version || 'N/A'}`);
    console.log(`   FHIR Version: ${metadata.fhirVersion || 'N/A'}`);
    
    return metadata;
  } catch (error) {
    console.log(`❌ Failed: ${error.message}`);
    return null;
  }
}

// Run all tests
async function runAllTests() {
  console.log('🚀 Starting Basic FHIR Operations Tests\n');
  console.log('Note: These tests use anonymous access (no Client ID required)');
  console.log('Based on findings in FHIR_INTEGRATION_TEST_REPORT.md\n');
  
  const results = {
    readPatients: await testReadPatients(),
    readSinglePatient: await testReadSinglePatient(),
    createPatient: await testCreatePatient(),
    searchObservations: await testSearchObservations(),
    searchConditions: await testSearchConditions(),
    serverMetadata: await testServerMetadata(),
  };
  
  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 Test Summary');
  console.log('='.repeat(60));
  
  const passed = Object.values(results).filter(r => r !== null).length;
  const total = Object.keys(results).length;
  
  console.log(`\n✅ Passed: ${passed}/${total}`);
  console.log(`❌ Failed: ${total - passed}/${total}`);
  
  console.log('\n📋 Results:');
  Object.entries(results).forEach(([test, result]) => {
    const status = result !== null ? '✅' : '❌';
    console.log(`   ${status} ${test}`);
  });
  
  console.log('\n💡 Conclusion:');
  if (passed === total) {
    console.log('   ✅ All basic FHIR operations work without Client ID!');
    console.log('   ✅ You can use anonymous access for development and testing');
    console.log('   ⚠️  But SMART on FHIR Launch still requires Client ID');
  } else {
    console.log('   ⚠️  Some operations failed - check errors above');
  }
  
  console.log('\n📚 Reference:');
  console.log('   - FHIR_INTEGRATION_TEST_REPORT.md');
  console.log('   - FHIR_CLIENT_ID_ANALYSIS.md\n');
}

// Run tests
runAllTests().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

