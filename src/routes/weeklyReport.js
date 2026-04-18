/**
 * Weekly Report API Routes
 * @module routes/weeklyReport
 */

import express from 'express';
import { generateWeeklyReport, getFamilyMembers } from '../services/weeklyReportService.js';
import { initializeFhirClient } from '../services/fhirService.js';
import { createWeeklyReportMessage } from '../utils/flexMessages.js';
import { getClient as getLineClient } from '../services/lineService.js';
import { errorHandler } from '../middleware/errorHandler.js';

const router = express.Router();

/**
 * GET /api/weekly-report/:patientId
 * Get weekly report for a patient
 * Query params: weekStartDate (optional, ISO 8601 format)
 */
router.get('/:patientId', async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { weekStartDate } = req.query;
    
    // Get FHIR client (requires authentication token)
    // Note: In production, this should be extracted from authenticated session
    // For now, we'll require FHIR credentials in request or environment
    const fhirServerUrl = process.env.FHIR_SERVER_URL;
    const fhirClientId = process.env.FHIR_CLIENT_ID;
    
    if (!fhirServerUrl || !fhirClientId) {
      return res.status(500).json({
        error: 'FHIR server configuration missing',
        message: 'FHIR server URL and client ID must be configured',
      });
    }
    
    // Initialize FHIR client
    // Note: In production, this should use authenticated session/context
    // For now, this is a placeholder - actual implementation depends on auth flow
    const fhirClient = await initializeFhirClient(
      fhirServerUrl,
      fhirClientId,
      `${process.env.APP_URL || 'http://localhost:3000'}/liff`
    );
    
    // Generate weekly report
    const report = await generateWeeklyReport(fhirClient, patientId, weekStartDate);
    
    // Generate Flex Message
    const flexMessage = createWeeklyReportMessage(report);
    
    res.json({
      report,
      flexMessage,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/weekly-report/generate
 * Generate weekly report (for scheduled jobs or admin use)
 * Body: { patientId: string, weekStartDate?: string }
 */
router.post('/generate', async (req, res, next) => {
  try {
    const { patientId, weekStartDate } = req.body;
    
    if (!patientId) {
      return res.status(400).json({
        error: 'Missing required parameter',
        message: 'patientId is required',
      });
    }
    
    const fhirServerUrl = process.env.FHIR_SERVER_URL;
    const fhirClientId = process.env.FHIR_CLIENT_ID;
    
    if (!fhirServerUrl || !fhirClientId) {
      return res.status(500).json({
        error: 'FHIR server configuration missing',
      });
    }
    
    const fhirClient = await initializeFhirClient(
      fhirServerUrl,
      fhirClientId,
      `${process.env.APP_URL || 'http://localhost:3000'}/liff`
    );
    
    const report = await generateWeeklyReport(fhirClient, patientId, weekStartDate);
    
    res.json({
      status: 'success',
      reportId: `${patientId}-${report.weekStartDate}`,
      report,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/weekly-report/send
 * Send weekly report to family members via LINE
 * Body: { patientId: string, reportId?: string, weekStartDate?: string }
 */
router.post('/send', async (req, res, next) => {
  try {
    const { patientId, reportId, weekStartDate } = req.body;
    
    if (!patientId) {
      return res.status(400).json({
        error: 'Missing required parameter',
        message: 'patientId is required',
      });
    }
    
    const fhirServerUrl = process.env.FHIR_SERVER_URL;
    const fhirClientId = process.env.FHIR_CLIENT_ID;
    
    if (!fhirServerUrl || !fhirClientId) {
      return res.status(500).json({
        error: 'FHIR server configuration missing',
      });
    }
    
    const fhirClient = await initializeFhirClient(
      fhirServerUrl,
      fhirClientId,
      `${process.env.APP_URL || 'http://localhost:3000'}/liff`
    );
    
    // Generate report if not provided
    let report;
    if (reportId) {
      // In production, retrieve from cache/database
      // For now, regenerate
      report = await generateWeeklyReport(fhirClient, patientId, weekStartDate);
    } else {
      report = await generateWeeklyReport(fhirClient, patientId, weekStartDate);
    }
    
    // Get family members
    const familyMembers = await getFamilyMembers(fhirClient, patientId);
    
    if (familyMembers.length === 0) {
      return res.json({
        status: 'success',
        message: 'No family members found with LINE User IDs',
        sentTo: [],
      });
    }
    
    // Generate Flex Message
    const flexMessage = createWeeklyReportMessage(report);
    
    // Send to each family member via LINE
    const lineClient = await getLineClient();
    const sentTo = [];
    const failed = [];
    
    for (const member of familyMembers) {
      try {
        await lineClient.pushMessage(member.lineUserId, flexMessage);
        sentTo.push(member.lineUserId);
      } catch (error) {
        console.error(`Failed to send report to ${member.lineUserId}:`, error);
        failed.push(member.lineUserId);
      }
    }
    
    res.json({
      status: 'success',
      sentTo,
      failed,
      totalFamilyMembers: familyMembers.length,
    });
  } catch (error) {
    next(error);
  }
});

export default router;

