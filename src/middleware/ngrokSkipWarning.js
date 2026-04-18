/**
 * Middleware to handle ngrok browser warning
 * 
 * For ngrok free tier, we can't directly skip the warning from LINE app
 * since we can't control the request headers. This middleware sets response
 * headers that might help, but the most reliable solution is to upgrade to
 * ngrok paid plan or use an alternative tunneling service.
 */

/**
 * Middleware to set ngrok skip warning headers
 * Note: This might not fully resolve the issue for LINE LIFF apps
 * as the request originates from LINE's servers, not directly from user's browser
 */
export const ngrokSkipWarningMiddleware = (req, res, next) => {
  // Set headers that might help with ngrok warning
  // However, for LINE LIFF apps, this may not be fully effective
  // since LINE servers make the request, not the user's browser directly
  
  // This header won't help with the initial warning page,
  // but it might help with subsequent requests
  res.setHeader('ngrok-skip-browser-warning', 'true');
  
  next();
};

