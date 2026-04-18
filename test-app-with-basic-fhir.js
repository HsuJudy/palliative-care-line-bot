#!/usr/bin/env node
/**
 * Test App with Basic FHIR Operations
 * Demonstrates using the app with anonymous FHIR access
 */

import dotenv from 'dotenv';
import { getPatientById, searchPatients, getObservations, createObservation } from './src/services/fhirAnonymousService.js';

dotenv.config();

console.log('🚀 Testing App with Basic FHIR Operations\n');
console.log('─'.repeat(60));

// Test 1: Get Patient
async function testGetPatient() {
  console.log('\n📋 Test 1: Get Patient by ID');
  console.log('─'.repeat(60));
  
  try {
    const patient = await getPatientById('1180');
    console.log('✅ Success!');
    console.log(`   Patient ID: ${patient.id}`);
    console.log(`   Name: ${patient.name?.[0]?.text || 'N/A'}`);
    console.log(`   Birth Date: ${patient.birthDate || 'N/A'}`);
    return patient;
  } catch (error) {
    console.log(`❌ Failed: ${error.message}`);
    return null;
  }
}

// Test 2: Search Patients
async function testSearchPatients() {
  console.log('\n📋 Test 2: Search Patients');
  console.log('─'.repeat(60));
  
  try {
    const bundle = await searchPatients({ _count: 3 });
    console.log('✅ Success!');
    console.log(`   Found ${bundle.entry?.length || 0} patients`);
    if (bundle.entry && bundle.entry.length > 0) {
      bundle.entry.slice(0, 3).forEach((entry, index) => {
        const patient = entry.resource;
        console.log(`   ${index + 1}. ${patient.id} - ${patient.name?.[0]?.text || 'N/A'}`);
      });
    }
    return bundle;
  } catch (error) {
    console.log(`❌ Failed: ${error.message}`);
    return null;
  }
}

// Test 3: Get Observations
async function testGetObservations() {
  console.log('\n📋 Test 3: Get Observations');
  console.log('─'.repeat(60));
  
  try {
    const bundle = await getObservations({ _count: 3 });
    console.log('✅ Success!');
    console.log(`   Found ${bundle.entry?.length || 0} observations`);
    if (bundle.entry && bundle.entry.length > 0) {
      bundle.entry.slice(0, 3).forEach((entry, index) => {
        const obs = entry.resource;
        console.log(`   ${index + 1}. ${obs.id} - ${obs.code?.text || 'N/A'} (${obs.status || 'N/A'})`);
      });
    }
    return bundle;
  } catch (error) {
    console.log(`❌ Failed: ${error.message}`);
    return null;
  }
}

// Test 4: Create Observation
async function testCreateObservation() {
  console.log('\n📋 Test 4: Create Observation');
  console.log('─'.repeat(60));
  
  try {
    const observation = {
      resourceType: 'Observation',
      status: 'final',
      code: {
        coding: [{
          system: 'http://loinc.org',
          code: '8480-6',
          display: 'Systolic blood pressure',
        }],
        text: 'Systolic blood pressure',
      },
      subject: {
        reference: 'Patient/1180',
      },
      valueQuantity: {
        value: 120,
        unit: 'mmHg',
        system: 'http://unitsofmeasure.org',
        code: 'mm[Hg]',
      },
    };
    
    const created = await createObservation(observation);
    console.log('✅ Success!');
    console.log(`   Created Observation ID: ${created.id}`);
    console.log(`   Status: ${created.status}`);
    console.log(`   Code: ${created.code?.text || 'N/A'}`);
    return created;
  } catch (error) {
    console.log(`❌ Failed: ${error.message}`);
    return null;
  }
}

// Run all tests
async function runTests() {
  const results = {
    getPatient: await testGetPatient(),
    searchPatients: await testSearchPatients(),
    getObservations: await testGetObservations(),
    createObservation: await testCreateObservation(),
  };
  
  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 Test Summary');
  console.log('='.repeat(60));
  
  const passed = Object.values(results).filter(r => r !== null).length;
  const total = Object.keys(results).length;
  
  console.log(`\n✅ Passed: ${passed}/${total}`);
  console.log(`❌ Failed: ${total - passed}/${total}`);
  
  console.log('\n💡 Conclusion:');
  if (passed === total) {
    console.log('   ✅ App can use basic FHIR operations without Client ID!');
    console.log('   ✅ Anonymous FHIR service is working correctly');
    console.log('   ⚠️  For SMART on FHIR Launch, Client ID is still required');
  } else {
    console.log('   ⚠️  Some operations failed - check errors above');
  }
  
  console.log('\n📚 Next Steps:');
  console.log('   1. Use fhirAnonymousService for development/testing');
  console.log('   2. Continue with Client ID application for production');
  console.log('   3. Use SMART on FHIR for user-authorized operations\n');
}

runTests().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

