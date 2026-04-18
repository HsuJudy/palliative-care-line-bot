/**
 * Admin Authentication Middleware
 * Verifies that the requesting user has administrator privileges
 * @module middleware/adminAuth
 */

/**
 * Middleware to check if user is an administrator
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
export function requireAdmin(req, res, next) {
  // Get user ID from various sources (header, body, or query)
  const userId = req.headers['x-user-id'] || 
                 req.body.userId || 
                 req.query.userId;
  
  if (!userId) {
    return res.status(401).json({
      status: 'error',
      message: '需要用戶身份驗證'
    });
  }
  
  // Check if user is administrator
  const adminUserIds = process.env.ADMIN_USER_IDS;
  if (!adminUserIds) {
    console.warn('ADMIN_USER_IDS environment variable not set. Admin access denied.');
    return res.status(403).json({
      status: 'error',
      message: '管理員功能未配置'
    });
  }
  
  const adminList = adminUserIds.split(',').map(id => id.trim());
  if (!adminList.includes(userId)) {
    return res.status(403).json({
      status: 'error',
      message: '需要管理員權限'
    });
  }
  
  // User is admin, proceed
  req.user = { id: userId, isAdmin: true };
  next();
}

