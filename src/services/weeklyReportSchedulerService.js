/**
 * Weekly Report Scheduler Service
 * Handles scheduled weekly report generation and delivery
 * @module services/weeklyReportSchedulerService
 */

import { initializeFhirClient } from './fhirService.js';
import { generateWeeklyReport, getFamilyMembers, getActivePatients } from './weeklyReportService.js';
import { createWeeklyReportMessage } from '../utils/flexMessages.js';
import { getClient as getLineClient } from './lineService.js';

/**
 * Send weekly reports to all active patients' family members
 * @returns {Promise<Object>} Result object with statistics
 */
export async function sendWeeklyReportsToAllPatients() {
  const fhirServerUrl = process.env.FHIR_SERVER_URL;
  const fhirClientId = process.env.FHIR_CLIENT_ID;
  
  if (!fhirServerUrl || !fhirClientId) {
    console.error('❌ FHIR server configuration missing');
    throw new Error('FHIR server URL and client ID must be configured');
  }
  
  let fhirClient;
  try {
    fhirClient = await initializeFhirClient(
      fhirServerUrl,
      fhirClientId,
      `${process.env.APP_URL || 'http://localhost:3000'}/liff`
    );
  } catch (error) {
    console.error('❌ Failed to initialize FHIR client:', error);
    throw error;
  }
  
  // Get active patients
  let patientIds;
  try {
    patientIds = await getActivePatients(fhirClient);
    console.log(`📋 Found ${patientIds.length} active patient(s)`);
  } catch (error) {
    console.error('❌ Failed to get active patients:', error);
    // Continue with empty list rather than failing completely
    patientIds = [];
  }
  
  const result = {
    totalPatients: patientIds.length,
    totalSent: 0,
    totalFailed: 0,
    totalSkipped: 0,
    patientResults: [],
  };
  
  const lineClient = await getLineClient();
  
  // Process each patient
  for (const patientId of patientIds) {
    try {
      // Generate weekly report
      const report = await generateWeeklyReport(fhirClient, patientId);
      
      // Get family members
      const familyMembers = await getFamilyMembers(fhirClient, patientId);
      
      if (familyMembers.length === 0) {
        console.log(`⏭️  Skipping patient ${patientId}: no family members with LINE User IDs`);
        result.totalSkipped++;
        result.patientResults.push({
          patientId,
          status: 'skipped',
          reason: 'no_family_members',
        });
        continue;
      }
      
      // Generate Flex Message
      const flexMessage = createWeeklyReportMessage(report);
      
      // Send to each family member
      const patientResult = {
        patientId,
        status: 'success',
        sentTo: [],
        failed: [],
      };
      
      for (const member of familyMembers) {
        try {
          await lineClient.pushMessage(member.lineUserId, flexMessage);
          patientResult.sentTo.push(member.lineUserId);
          result.totalSent++;
          console.log(`✅ Sent weekly report for patient ${patientId} to ${member.lineUserId}`);
        } catch (error) {
          console.error(`❌ Failed to send report to ${member.lineUserId} for patient ${patientId}:`, error);
          patientResult.failed.push({
            lineUserId: member.lineUserId,
            error: error.message,
          });
          result.totalFailed++;
        }
      }
      
      result.patientResults.push(patientResult);
      
      // Add small delay between patients to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (error) {
      console.error(`❌ Error processing patient ${patientId}:`, error);
      result.totalFailed++;
      result.patientResults.push({
        patientId,
        status: 'error',
        error: error.message,
      });
    }
  }
  
  return result;
}

/**
 * Send weekly report for a specific patient
 * @param {string} patientId - Patient ID
 * @returns {Promise<Object>} Result object with statistics
 */
export async function sendWeeklyReportForPatient(patientId) {
  const fhirServerUrl = process.env.FHIR_SERVER_URL;
  const fhirClientId = process.env.FHIR_CLIENT_ID;
  
  if (!fhirServerUrl || !fhirClientId) {
    throw new Error('FHIR server configuration missing');
  }
  
  const fhirClient = await initializeFhirClient(
    fhirServerUrl,
    fhirClientId,
    `${process.env.APP_URL || 'http://localhost:3000'}/liff`
  );
  
  // Generate weekly report
  const report = await generateWeeklyReport(fhirClient, patientId);
  
  // Get family members
  const familyMembers = await getFamilyMembers(fhirClient, patientId);
  
  if (familyMembers.length === 0) {
    return {
      patientId,
      status: 'skipped',
      reason: 'no_family_members',
      sentTo: [],
      failed: [],
    };
  }
  
  // Generate Flex Message
  const flexMessage = createWeeklyReportMessage(report);
  
  // Send to each family member
  const lineClient = await getLineClient();
  const result = {
    patientId,
    status: 'success',
    sentTo: [],
    failed: [],
  };
  
  for (const member of familyMembers) {
    try {
      await lineClient.pushMessage(member.lineUserId, flexMessage);
      result.sentTo.push(member.lineUserId);
    } catch (error) {
      console.error(`Failed to send report to ${member.lineUserId}:`, error);
      result.failed.push({
        lineUserId: member.lineUserId,
        error: error.message,
      });
    }
  }
  
  return result;
}

