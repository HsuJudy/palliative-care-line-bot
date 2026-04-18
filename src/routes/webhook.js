import express from 'express';
import { lineMiddleware, webhookErrorHandler } from '../middleware/lineAuth.js';
import { handleWebhook } from '../services/lineService.js';
import { getClient } from '../services/lineService.js';
import { createLegacyRecordingMessage } from '../utils/flexMessages.js';
import { webhookRateLimiter } from '../middleware/rateLimiter.js';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

/**
 * Middleware to prepare body for LINE signature validation and JSON parsing
 * When express.raw() is used, req.body is a Buffer
 * LINE SDK middleware checks req.rawBody first, then req.body
 * We set req.rawBody and parse JSON for later use
 */
router.use((req, res, next) => {
  if (req.method === 'POST' && Buffer.isBuffer(req.body)) {
    // Set rawBody for LINE SDK middleware (it checks this first)
    req.rawBody = req.body;
    
    // Parse JSON for use in handlers
    try {
      const parsedBody = JSON.parse(req.body.toString());
      req.body = parsedBody;
    } catch (err) {
      console.error('[WEBHOOK] Failed to parse JSON body:', err.message);
      req.body = {};
    }
  }
  next();
});

/**
 * Webhook event tracking for duplicate detection
 * Uses in-memory Set with TTL (24 hours) to track processed webhookEventIds
 * Per LINE docs: "The same webhook event may be sent to your bot server more than once"
 * Reference: https://developers.line.biz/en/docs/messaging-api/receiving-messages/#redeliver-a-webhook-that-failed-to-be-received
 */
const processedWebhookEvents = new Map(); // webhookEventId -> timestamp
const WEBHOOK_EVENT_TTL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

/**
 * Clean up old webhook event IDs periodically
 */
setInterval(() => {
  const now = Date.now();
  for (const [eventId, timestamp] of processedWebhookEvents.entries()) {
    if (now - timestamp > WEBHOOK_EVENT_TTL) {
      processedWebhookEvents.delete(eventId);
    }
  }
}, 60 * 60 * 1000); // Clean up every hour

/**
 * Check if webhook event is a duplicate
 * @param {string} webhookEventId - The webhook event ID from LINE
 * @returns {boolean} True if duplicate, false if new
 */
function isDuplicateWebhookEvent(webhookEventId) {
  if (!webhookEventId) {
    // Can't detect duplicates without ID - return false to allow processing
    // This is safe because events without IDs are typically one-time events
    return false;
  }
  
  if (processedWebhookEvents.has(webhookEventId)) {
    return true;
  }
  
  // Mark as processed (with timestamp for TTL cleanup)
  processedWebhookEvents.set(webhookEventId, Date.now());
  return false;
}

// Health check endpoint - validates webhook readiness (no auth required)
router.get('/health', (req, res) => {
  const checks = {
    channelSecret: {
      status: 'ok',
      message: 'Channel secret is configured',
    },
    middleware: {
      status: 'ok',
      message: 'Middleware is initialized',
    },
    server: {
      status: 'ok',
      message: 'Server is running',
    },
  };

  const issues = [];

  // Check channel secret
  const channelSecret = process.env.LINE_CHANNEL_SECRET;
  if (!channelSecret || channelSecret.trim().length === 0) {
    checks.channelSecret = {
      status: 'error',
      message: 'LINE_CHANNEL_SECRET is not set or empty',
    };
    issues.push('Missing LINE_CHANNEL_SECRET');
  } else if (channelSecret.trim().length < 20) {
    checks.channelSecret = {
      status: 'warning',
      message: 'LINE_CHANNEL_SECRET seems too short (typically 32+ chars)',
    };
  }

  // Check middleware initialization
  try {
    if (!lineMiddleware) {
      checks.middleware = {
        status: 'error',
        message: 'LINE middleware is not initialized',
      };
      issues.push('Middleware not initialized');
    }
  } catch (error) {
    checks.middleware = {
      status: 'error',
      message: `Middleware initialization failed: ${error.message}`,
    };
    issues.push('Middleware initialization error');
  }

  // Determine overall status
  const overallStatus = issues.length === 0 ? 'ready' : 'not_ready';
  const httpStatus = issues.length === 0 ? 200 : 503;

  res.status(httpStatus).json({
    status: overallStatus,
    timestamp: new Date().toISOString(),
    checks,
    issues,
    webhookUrl: process.env.APP_URL ? `${process.env.APP_URL}/webhook` : 'Not configured',
  });
});

// Test endpoint to verify webhook is accessible (no auth required for testing)
router.get('/test', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Webhook endpoint is accessible',
    timestamp: new Date().toISOString(),
    path: '/webhook'
  });
});

// Test endpoint for postback actions (bypasses signature verification in development)
// Only available when NODE_ENV is not 'production' or TEST_MODE is enabled
router.post('/test', async (req, res) => {
  const isTestMode = process.env.NODE_ENV !== 'production' || process.env.TEST_MODE === 'true';
  
  if (!isTestMode) {
    return res.status(403).json({
      status: 'error',
      message: 'Test endpoint is only available in development mode',
    });
  }
  
  const requestStartTime = Date.now();
  const requestId = req.id || req.headers['x-request-id'] || `test-webhook-${Date.now()}`;
  
  console.log('[WEBHOOK-TEST] Test request received:', {
    requestId,
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    contentType: req.get('content-type'),
    bodySize: req.body ? JSON.stringify(req.body).length : 0,
    timestamp: new Date().toISOString(),
  });
  
  try {
    const events = req.body.events || [];
    console.log('[WEBHOOK-TEST] Received events:', events.length);
    
    // Separate postback events (high priority - reply tokens expire quickly)
    const postbackEvents = [];
    const otherEvents = [];
    
    for (const event of events) {
      if (event.type === 'postback') {
        postbackEvents.push(event);
        console.log('[WEBHOOK-TEST] Postback event detected:', {
          requestId,
          data: event.postback?.data,
          replyToken: event.replyToken ? 'present' : 'missing',
          source: event.source?.type,
          userId: event.source?.userId,
        });
      } else {
        otherEvents.push(event);
        console.log('[WEBHOOK-TEST] Processing event type:', {
          requestId,
          type: event.type,
          source: event.source?.type,
          userId: event.source?.userId,
        });
      }
    }
    
    // Respond quickly
    res.status(200).send('OK');
    
    const responseTime = Date.now() - requestStartTime;
    console.log('[WEBHOOK-TEST] Response sent:', {
      requestId,
      statusCode: 200,
      responseTime: `${responseTime}ms`,
      eventsCount: events.length,
      postbackCount: postbackEvents.length,
    });
    
    // Process postback events FIRST (reply tokens expire quickly - typically 30 seconds)
    const postbackPromises = postbackEvents.map(event => 
      handleWebhook(event).catch(error => {
        console.error('[WEBHOOK-TEST] Error processing postback event:', {
          requestId,
          error: error.message,
          stack: error.stack,
          eventType: event.type,
          postbackData: event.postback?.data,
          userId: event.source?.userId,
        });
      })
    );
    
    // Process other events after postbacks
    const otherPromises = otherEvents.map(event =>
      handleWebhook(event).catch(error => {
        console.error('[WEBHOOK-TEST] Error processing event:', {
          requestId,
          error: error.message,
          stack: error.stack,
          eventType: event.type,
          userId: event.source?.userId,
        });
      })
    );
    
    // Wait for all events to be processed (but don't block the response)
    Promise.all([...postbackPromises, ...otherPromises]).catch(error => {
      console.error('[WEBHOOK-TEST] Unexpected error in event processing:', {
        requestId,
        error: error.message,
        stack: error.stack,
      });
    });
    
  } catch (error) {
    const responseTime = Date.now() - requestStartTime;
    console.error('[WEBHOOK-TEST] Error in test webhook handler:', {
      requestId,
      error: error.message,
      stack: error.stack,
      responseTime: `${responseTime}ms`,
    });
    
    if (!res.headersSent) {
      res.status(500).json({
        status: 'error',
        message: 'Internal Server Error',
        requestId,
        timestamp: new Date().toISOString(),
      });
    }
  }
});

/**
 * Log every POST to /webhook before signature verification.
 * If you see this line but not "[WEBHOOK] Request received", LINE reached you but
 * signature verification failed (wrong LINE_CHANNEL_SECRET or body altered).
 * If you never see this line, LINE is not hitting this server (webhook URL / ngrok / firewall).
 */
function logWebhookPostBeforeAuth(req, res, next) {
  const ua = req.get('user-agent') || '';
  const sig = req.get('x-line-signature');
  const len = req.rawBody
    ? req.rawBody.length
    : req.body
      ? (typeof req.body === 'string' ? req.body.length : JSON.stringify(req.body).length)
      : 0;
  console.log('[WEBHOOK-IN] POST /webhook (before LINE auth)', {
    timestamp: new Date().toISOString(),
    ip: req.ip,
    hasLineSignature: !!sig,
    signatureLength: sig ? sig.length : 0,
    rawBodyBytes: req.rawBody ? req.rawBody.length : null,
    parsedBodyEvents: Array.isArray(req.body?.events) ? req.body.events.length : null,
    userAgentSnippet: ua.slice(0, 80),
  });
  next();
}

// LINE Webhook endpoint - requires signature verification and rate limiting
// Add error handler to catch middleware errors
router.post('/', logWebhookPostBeforeAuth, webhookRateLimiter, lineMiddleware, webhookErrorHandler, async (req, res) => {
  const requestStartTime = Date.now();
  const requestId = req.id || req.headers['x-request-id'] || `webhook-${Date.now()}`;
  
  // Log request context
  const requestContext = {
    requestId,
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    contentType: req.get('content-type'),
    bodySize: req.body ? JSON.stringify(req.body).length : 0,
    hasSignature: !!req.get('x-line-signature'),
    channelSecretPresent: !!process.env.LINE_CHANNEL_SECRET,
    channelSecretLength: process.env.LINE_CHANNEL_SECRET ? process.env.LINE_CHANNEL_SECRET.length : 0,
  };
  
  console.log('[WEBHOOK] Request received:', {
    ...requestContext,
    timestamp: new Date().toISOString(),
  });
  
  try {
    const events = req.body.events || [];
    console.log('[WEBHOOK] Received events:', events.length);
    
    // Separate postback events (high priority - reply tokens expire quickly)
    const postbackEvents = [];
    const otherEvents = [];
    const duplicateEvents = [];
    const redeliveredEvents = [];
    
    for (const event of events) {
      // Check for duplicate webhook events (per LINE docs requirement)
      const webhookEventId = event.webhookEventId;
      const isRedelivery = event.deliveryContext?.isRedelivery === true;
      
      // Only check for duplicates if webhookEventId exists
      // Events without webhookEventId cannot be deduplicated but should still be processed
      let isDuplicate = false;
      if (webhookEventId) {
        isDuplicate = isDuplicateWebhookEvent(webhookEventId);
      }
      
      if (isDuplicate) {
        duplicateEvents.push(event);
        console.log('[WEBHOOK] Duplicate event detected (skipping):', {
          requestId,
          webhookEventId,
          eventType: event.type,
          timestamp: event.timestamp,
          isRedelivery,
          userId: event.source?.userId,
          postbackData: event.postback?.data,
        });
        continue; // Skip processing duplicate events
      }
      
      if (isRedelivery) {
        redeliveredEvents.push(event);
        console.log('[WEBHOOK] Redelivered event detected:', {
          requestId,
          webhookEventId: webhookEventId || 'missing',
          eventType: event.type,
          timestamp: event.timestamp,
          userId: event.source?.userId,
        });
      }
      
      if (event.type === 'postback') {
        postbackEvents.push(event);
        console.log('[WEBHOOK] Postback event detected:', {
          requestId,
          webhookEventId: webhookEventId || 'missing',
          data: event.postback?.data,
          replyToken: event.replyToken ? 'present' : 'missing',
          source: event.source?.type,
          userId: event.source?.userId,
          isRedelivery,
        });
        // Only log full event in debug mode to avoid log spam
        if (process.env.DEBUG_WEBHOOK === 'true') {
          console.log('[WEBHOOK] Full postback event:', JSON.stringify(event, null, 2));
        }
      } else {
        otherEvents.push(event);
        console.log('[WEBHOOK] Processing event type:', {
          requestId,
          webhookEventId: webhookEventId || 'missing',
          type: event.type,
          source: event.source?.type,
          userId: event.source?.userId,
          timestamp: event.timestamp,
          isRedelivery,
        });
      }
    }
    
    // Log summary of event processing
    if (duplicateEvents.length > 0 || redeliveredEvents.length > 0) {
      console.log('[WEBHOOK] Event processing summary:', {
        requestId,
        totalEvents: events.length,
        newEvents: postbackEvents.length + otherEvents.length,
        duplicateEvents: duplicateEvents.length,
        redeliveredEvents: redeliveredEvents.length,
      });
    }
    
    // Respond quickly to LINE (within timeout window)
    res.status(200).send('OK');
    
    const responseTime = Date.now() - requestStartTime;
    console.log('[WEBHOOK] Response sent:', {
      requestId,
      statusCode: 200,
      responseTime: `${responseTime}ms`,
      eventsCount: events.length,
      postbackCount: postbackEvents.length,
      duplicateCount: duplicateEvents.length,
      redeliveredCount: redeliveredEvents.length,
    });
    
    // Process postback events FIRST (reply tokens expire quickly - typically 30 seconds)
    // Process them in parallel but await all to catch errors
    const postbackPromises = postbackEvents.map(event => 
      handleWebhook(event).catch(error => {
        console.error('[WEBHOOK] Error processing postback event:', {
          requestId,
          error: error.message,
          stack: error.stack,
          eventType: event.type,
          postbackData: event.postback?.data,
          userId: event.source?.userId,
        });
        console.error('[WEBHOOK] Postback event that failed:', JSON.stringify(event, null, 2));
      })
    );
    
    // Process other events after postbacks
    const otherPromises = otherEvents.map(event =>
      handleWebhook(event).catch(error => {
        console.error('[WEBHOOK] Error processing event:', {
          requestId,
          error: error.message,
          stack: error.stack,
          eventType: event.type,
          userId: event.source?.userId,
        });
        console.error('[WEBHOOK] Event that failed:', JSON.stringify(event, null, 2));
      })
    );
    
    // Wait for all events to be processed (but don't block the response)
    Promise.all([...postbackPromises, ...otherPromises]).catch(error => {
      console.error('[WEBHOOK] Unexpected error in event processing:', {
        requestId,
        error: error.message,
        stack: error.stack,
      });
    });
    
  } catch (error) {
    const responseTime = Date.now() - requestStartTime;
    console.error('[WEBHOOK] Error in webhook handler:', {
      requestId,
      error: error.message,
      stack: error.stack,
      responseTime: `${responseTime}ms`,
      ...requestContext,
    });
    
    // Try to send error response if not already sent
    if (!res.headersSent) {
      res.status(500).json({
        status: 'error',
        message: 'Internal Server Error',
        requestId,
        timestamp: new Date().toISOString(),
      });
    }
  }
});

export default router;

