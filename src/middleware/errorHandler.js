import { logError, createUserFriendlyErrorMessage } from '../utils/logger.js';

/**
 * Global error handler middleware
 * Ensures sensitive error information is not exposed to users
 * Logs errors with structured format for tracking and debugging
 */
export function errorHandler(err, req, res, next) {
  // Get request ID from request (set by requestIdMiddleware)
  const requestId = req.id || req.headers['x-request-id'] || 'unknown';
  
  // Create structured error log with request context
  const context = {
    requestId,
    endpoint: req.path,
    method: req.method,
    statusCode: err.statusCode || 500,
    userId: req.user?.id || req.body?.userId || null,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  };
  
  // Log error with structured format
  logError(err, context);
  
  // Don't expose internal error details to clients
  const statusCode = err.statusCode || 500;
  const userMessage = createUserFriendlyErrorMessage(err);
  
  // Ensure response headers include request ID
  if (!res.getHeader('X-Request-ID')) {
    res.setHeader('X-Request-ID', requestId);
  }
  
  res.status(statusCode).json({
    error: userMessage,
    timestamp: new Date().toISOString(),
    requestId,
    // Include error ID for tracking if available
    ...(err.errorId && { errorId: err.errorId }),
  });
}

