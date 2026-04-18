import { middleware } from '@line/bot-sdk';
import dotenv from 'dotenv';

dotenv.config();

// Validate and normalize channel secret
let channelSecret = process.env.LINE_CHANNEL_SECRET;
const channelAccessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN || '';

// Trim whitespace and validate
if (channelSecret) {
  channelSecret = channelSecret.trim();
}

if (!channelSecret || channelSecret.length === 0) {
  throw new Error('LINE_CHANNEL_SECRET must be set in .env');
}

// Validate channel secret format (LINE secrets are typically 32+ characters)
if (channelSecret.length < 20) {
  console.warn('⚠️  LINE_CHANNEL_SECRET seems too short. LINE secrets are typically 32+ characters.');
}

const config = {
  channelSecret: channelSecret,
  channelAccessToken: channelAccessToken,
};

// Debug: Log config (without exposing secret value)
console.log('[LINE_AUTH] Middleware config initialized:', {
  channelSecretPresent: !!config.channelSecret,
  channelSecretLength: config.channelSecret ? config.channelSecret.length : 0,
  channelAccessTokenPresent: !!config.channelAccessToken,
  channelAccessTokenLength: config.channelAccessToken ? config.channelAccessToken.length : 0,
});

// Initialize middleware with error handling
let lineMiddleware;
try {
  lineMiddleware = middleware(config);
  console.log('[LINE_AUTH] Middleware initialized successfully');
} catch (error) {
  console.error('❌ Failed to initialize LINE middleware:', error.message);
  console.error('[LINE_AUTH] Config state:', {
    channelSecretPresent: !!config.channelSecret,
    channelSecretLength: config.channelSecret ? config.channelSecret.length : 0,
  });
  throw new Error(`LINE middleware initialization failed: ${error.message}`);
}

// Create error handler wrapper for webhook route
// LINE verification requests must return 200 OK, not 500
function webhookErrorHandler(err, req, res, next) {
  // Log the error with context
  const sigHint =
    err.message?.includes('signature') || err.message?.includes('invalid')
      ? ' Likely causes: LINE_CHANNEL_SECRET does not match this channel, or the request body was modified before verification (proxy altering JSON).'
      : '';
  console.error('[WEBHOOK] Middleware error:', {
    message: err.message,
    stack: err.stack,
    endpoint: req.path,
    method: req.method,
    hasBody: !!req.body,
    bodySize: req.body ? JSON.stringify(req.body).length : 0,
    userAgent: req.get('user-agent'),
    ip: req.ip,
  });
  if (sigHint) {
    console.error('[WEBHOOK] Signature / middleware hint:' + sigHint);
  }

  // CRITICAL: If middleware can't find channel secret, this is a configuration error
  // The server needs to be restarted with proper environment variables
  if (err.message?.includes('no channel secret')) {
    console.error('[WEBHOOK] ❌ CRITICAL: LINE_CHANNEL_SECRET is missing at runtime!');
    console.error('[WEBHOOK] Server must be restarted with proper .env configuration.');
    console.error('[WEBHOOK] Current config state:', {
      channelSecretPresent: !!config.channelSecret,
      channelSecretLength: config.channelSecret ? config.channelSecret.length : 0,
      envVarPresent: !!process.env.LINE_CHANNEL_SECRET,
      envVarLength: process.env.LINE_CHANNEL_SECRET ? process.env.LINE_CHANNEL_SECRET.length : 0,
    });
  }

  // Check if this is a verification request (LINE Console verification)
  const isVerificationRequest = 
    !req.body || 
    Object.keys(req.body).length === 0 ||
    req.get('user-agent')?.includes('LineBotWebhook') ||
    req.path === '/webhook';

  // For verification requests, LINE expects 200 OK
  // For actual webhook events, return appropriate error codes
  if (isVerificationRequest) {
    // Return 200 OK for verification, but log the error
    if (!res.headersSent) {
      res.status(200).json({
        status: 'error',
        message: 'Webhook configuration error',
        details: err.message,
        timestamp: new Date().toISOString(),
      });
    }
  } else {
    // For actual webhook events, return appropriate status
    if (!res.headersSent) {
      if (err.message?.includes('signature') || err.message?.includes('invalid')) {
        res.status(401).json({
          status: 'error',
          message: 'Invalid signature',
        });
      } else {
        res.status(500).json({
          status: 'error',
          message: 'Internal server error',
        });
      }
    }
  }
}

export { lineMiddleware, webhookErrorHandler };

