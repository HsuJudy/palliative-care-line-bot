/**
 * Structured logging utility for error tracking and debugging
 * Provides consistent error logging format with context information
 * while protecting sensitive user data
 */

/**
 * Sanitize error object to remove sensitive information
 * @param {Error|Object} error - Error object or error-like object
 * @returns {Object} Sanitized error object
 */
function sanitizeError(error) {
  if (!error) {
    return { message: 'Unknown error' };
  }

  const sanitized = {
    message: error.message || String(error),
    name: error.name || 'Error',
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
  };

  // Remove sensitive patterns (passwords, tokens, secrets)
  const sensitivePatterns = [
    /password['"]?\s*[:=]\s*['"]?[^'",}\s]+/gi,
    /token['"]?\s*[:=]\s*['"]?[^'",}\s]+/gi,
    /secret['"]?\s*[:=]\s*['"]?[^'",}\s]+/gi,
    /authorization['"]?\s*[:=]\s*['"]?[^'",}\s]+/gi,
    /api[_-]?key['"]?\s*[:=]\s*['"]?[^'",}\s]+/gi,
  ];

  const sanitizeString = (str) => {
    if (typeof str !== 'string') return str;
    let sanitized = str;
    sensitivePatterns.forEach(pattern => {
      sanitized = sanitized.replace(pattern, '[REDACTED]');
    });
    return sanitized;
  };

  sanitized.message = sanitizeString(sanitized.message);
  if (sanitized.stack) {
    sanitized.stack = sanitizeString(sanitized.stack);
  }

  return sanitized;
}

/**
 * Create structured error log entry
 * @param {Error|Object} error - Error object
 * @param {Object} context - Additional context information
 * @returns {Object} Structured log entry
 */
export function createErrorLog(error, context = {}) {
  const sanitized = sanitizeError(error);
  
  return {
    timestamp: new Date().toISOString(),
    level: 'error',
    error: {
      name: sanitized.name,
      message: sanitized.message,
      stack: sanitized.stack,
    },
    context: {
      // Include safe context information
      userId: context.userId || null,
      endpoint: context.endpoint || null,
      method: context.method || null,
      statusCode: context.statusCode || null,
      // Include additional safe context
      ...Object.fromEntries(
        Object.entries(context).filter(([key]) => 
          !['password', 'token', 'secret', 'authorization', 'apiKey', 'api_key'].includes(key.toLowerCase())
        )
      ),
    },
  };
}

/**
 * Log error with structured format
 * @param {Error|Object} error - Error object
 * @param {Object} context - Additional context information
 */
export function logError(error, context = {}) {
  const logEntry = createErrorLog(error, context);
  
  // Log to console with structured format
  console.error('[ERROR]', JSON.stringify(logEntry, null, 2));
  
  // In production, you might want to send to external logging service
  // e.g., Sentry, CloudWatch, etc.
  if (process.env.NODE_ENV === 'production' && process.env.ERROR_LOG_SERVICE) {
    // TODO: Integrate with external logging service if needed
  }
  
  return logEntry;
}

/**
 * Create user-friendly error message without exposing sensitive information
 * @param {Error|Object} error - Error object
 * @param {string} defaultMessage - Default message if error cannot be parsed
 * @returns {string} User-friendly error message in Traditional Chinese
 */
export function createUserFriendlyErrorMessage(error, defaultMessage = '系統發生錯誤，請稍後再試。') {
  if (!error) {
    return defaultMessage;
  }

  const errorMessage = error.message || String(error);
  
  // Map common error patterns to user-friendly messages
  const errorMappings = [
    {
      pattern: /network|connection|timeout|ECONNREFUSED/i,
      message: '無法連接到伺服器，請檢查網路連線後再試。',
    },
    {
      pattern: /authentication|unauthorized|401/i,
      message: '認證失敗，請重新登入。',
    },
    {
      pattern: /permission|forbidden|403/i,
      message: '您沒有權限執行此操作。',
    },
    {
      pattern: /not found|404/i,
      message: '找不到請求的資源。',
    },
    {
      pattern: /validation|invalid|格式/i,
      message: '輸入的資料格式不正確，請檢查後再試。',
    },
    {
      pattern: /database|db|sql/i,
      message: '資料庫操作失敗，請稍後再試。',
    },
    {
      pattern: /file|storage|upload/i,
      message: '檔案處理失敗，請確認檔案格式正確後再試。',
    },
    {
      pattern: /fhir|醫療/i,
      message: '無法取得醫療資料，請稍後再試或聯繫醫療團隊。',
    },
  ];

  // Check if error matches any known pattern
  for (const mapping of errorMappings) {
    if (mapping.pattern.test(errorMessage)) {
      return mapping.message;
    }
  }

  // Return default message for unknown errors
  return defaultMessage;
}

/**
 * Log warning with structured format
 * @param {string} message - Warning message
 * @param {Object} context - Additional context information
 */
export function logWarning(message, context = {}) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    level: 'warning',
    message,
    context,
  };
  
  console.warn('[WARNING]', JSON.stringify(logEntry, null, 2));
  
  return logEntry;
}

/**
 * Log info with structured format
 * @param {string} message - Info message
 * @param {Object} context - Additional context information
 */
export function logInfo(message, context = {}) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    level: 'info',
    message,
    context,
  };
  
  console.log('[INFO]', JSON.stringify(logEntry, null, 2));
  
  return logEntry;
}

