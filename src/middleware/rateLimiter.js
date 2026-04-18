/**
 * Rate Limiting Middleware
 * Prevents abuse and DDoS attacks by limiting request frequency
 * @module middleware/rateLimiter
 */

import rateLimit from 'express-rate-limit';

/**
 * Create rate limiter for webhook endpoint
 * LINE webhooks are expected to come frequently, so we allow more requests
 * Verification requests from LINE Console should not be rate limited
 */
export const webhookRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute window
  max: 200, // Increased limit for LINE webhooks (LINE sends many events)
  message: {
    status: 'error',
    message: '請求過於頻繁，請稍後再試'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  // Skip rate limiting for LINE Platform requests and verification requests
  skip: (req) => {
    const userAgent = req.get('user-agent') || '';
    const isLinePlatform = userAgent.includes('LineBotWebhook') || userAgent.includes('LINE');
    
    // Skip for verification requests (empty body or specific headers)
    const isVerificationRequest = 
      !req.body || 
      Object.keys(req.body).length === 0 ||
      req.get('x-line-signature') === undefined; // Verification requests may not have signature
    
    return isLinePlatform || isVerificationRequest;
  },
  // Skip for known LINE Platform IP ranges (optional, can be expanded)
  skipIf: (req) => {
    // LINE Platform typically uses specific IPs, but we rely on User-Agent for now
    return false;
  },
});

/**
 * Create rate limiter for API endpoints
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    status: 'error',
    message: '請求過於頻繁，請稍後再試'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Create rate limiter for file upload endpoints
 */
export const uploadRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Limit each IP to 10 uploads per hour
  message: {
    status: 'error',
    message: '上傳次數過於頻繁，請稍後再試'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

