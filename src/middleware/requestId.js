/**
 * Request ID Middleware
 * Adds a unique request ID to each request for tracing and debugging
 * @module middleware/requestId
 */

import { randomUUID } from 'crypto';

/**
 * Middleware to add request ID to each request
 * The request ID is:
 * - Added to req.id
 * - Included in response headers (X-Request-ID)
 * - Available for logging and error tracking
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
export function requestIdMiddleware(req, res, next) {
  // Generate or use existing request ID from header
  // Allows clients to provide their own request ID for distributed tracing
  const requestId = req.headers['x-request-id'] || randomUUID();
  
  // Attach to request object
  req.id = requestId;
  
  // Add to response headers for client tracking
  res.setHeader('X-Request-ID', requestId);
  
  next();
}

