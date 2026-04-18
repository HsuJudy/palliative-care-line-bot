# Critical Security Issues & Bugs Report

Generated: 2024-12-19

This document identifies critical security vulnerabilities, bugs, and gaps in the palliative care LINE bot codebase.

## 🔴 CRITICAL SECURITY ISSUES

### 1. Missing Admin Authentication on Encryption Routes
**Location:** `src/routes/encryption.js`
**Severity:** CRITICAL
**Issue:**
- `/api/encryption/rotate-key` (line 172) - TODO comment, no admin check
- `/api/encryption/access-logs` (line 203) - TODO comment, no admin check  
- `/api/encryption/keys` (line 249) - TODO comment, no admin check
- `/api/encryption/initialize-default-key` (line 310) - TODO comment, no admin check

**Impact:** Anyone can rotate encryption keys, view access logs, list keys, and initialize default keys.

**Fix Required:**
```javascript
// Add middleware or check in each route
if (!isAdmin(req.user)) {
  return res.status(403).json({ status: 'error', message: '需要管理員權限' });
}
```

### 2. Access Control Always Returns True
**Location:** `src/services/accessControlService.js:70`
**Severity:** CRITICAL
**Issue:** `checkAccessPermission()` always returns `true` with a TODO comment. This means **anyone can access any recording** if they know the recordingId.

**Current Code:**
```javascript
export async function checkAccessPermission(userId, recordingId) {
  // TODO: Implement proper authorization logic
  // ...
  return true; // ⚠️ SECURITY ISSUE
}
```

**Impact:** Complete authorization bypass. Users can decrypt/view any recording regardless of ownership.

**Fix Required:** Implement proper database queries to verify:
- User is the recorder (check `legacy_recordings` table)
- User is in recipient list (check `legacy_triggers` table)  
- User is an administrator

### 3. Environment Variables Exposed in Client-Side HTML
**Location:** `server.js:74-84`
**Severity:** HIGH
**Issue:** FHIR configuration is injected directly into HTML:
```javascript
window.FHIR_SERVER_URL = ${JSON.stringify(process.env.FHIR_SERVER_URL || '')};
window.FHIR_CLIENT_ID = ${JSON.stringify(process.env.FHIR_CLIENT_ID || '')};
```

**Impact:** FHIR server URL and client ID are visible to anyone viewing the page source. While client ID is public by design, exposing server URL might reveal infrastructure details.

**Fix Required:** Consider if server URL should be public or if it needs to be fetched via API after authentication.

### 4. No Rate Limiting on Webhook Endpoint
**Location:** `src/routes/webhook.js`
**Severity:** HIGH
**Issue:** LINE webhook endpoint has no rate limiting. While LINE middleware validates signatures, an attacker could still overwhelm the server with valid signed requests.

**Impact:** DDoS vulnerability, resource exhaustion.

**Fix Required:** Add rate limiting middleware (e.g., `express-rate-limit`) for webhook endpoint.

### 5. Path Traversal Vulnerability in File Operations
**Location:** `src/routes/legacy.js:304`
**Severity:** HIGH
**Issue:** File path from request body used without validation:
```javascript
if (fs.existsSync(req.body.audioFileUrl)) {
  audioFile = fs.readFileSync(req.body.audioFileUrl);
}
```

**Impact:** Attacker could read arbitrary files using `../../` sequences.

**Fix Required:** Validate and sanitize file paths, restrict to allowed directories only.

### 6. Missing CORS Configuration
**Location:** `server.js`
**Severity:** MEDIUM-HIGH
**Issue:** No CORS middleware configured. API could be accessed from unauthorized origins.

**Impact:** Potential CSRF attacks, unauthorized API access.

**Fix Required:** Add `cors` middleware with appropriate origin restrictions.

### 7. File Upload Content Validation Missing
**Location:** `src/routes/legacy.js:36-52`
**Severity:** MEDIUM
**Issue:** Only MIME type validation, no actual file content verification. An attacker could upload a malicious file with correct MIME type.

**Impact:** Malicious file uploads, potential code execution if files are processed unsafely.

**Fix Required:** Validate file magic bytes, scan for malware (in production), limit file size more aggressively.

## 🐛 CRITICAL BUGS

### 8. Session Cleanup Not Automated
**Location:** `src/services/userSessionService.js:181-191`
**Severity:** MEDIUM
**Issue:** `cleanupExpiredSessions()` function exists but is never called automatically. Expired sessions accumulate in database.

**Impact:** Database bloat, potential memory issues, PDPA compliance issue (old data not cleaned up).

**Fix Required:** Add cron job or call cleanup periodically.

### 9. Missing Input Validation on Critical IDs
**Location:** Multiple services
**Severity:** MEDIUM
**Issue:** No validation on format of:
- `recordingId` - Could allow invalid formats, SQL injection risk (mitigated by prepared statements, but validation would be better)
- `patientId` - Same issue
- `triggerId` - Same issue

**Impact:** Data integrity issues, potential security bypasses.

**Fix Required:** Add validation functions (e.g., `validateRecordingId()`, `validatePatientId()`).

### 10. Missing Error Handling for FHIR Client Initialization
**Location:** `src/services/fhirService.js:201-234`
**Severity:** MEDIUM
**Issue:** While errors are caught, some edge cases might not be handled properly (e.g., network timeout, malformed discovery response).

**Impact:** Silent failures, poor user experience.

**Fix Required:** Add more granular error handling and timeout configurations.

### 11. In-Memory Rate Limiting Not Scalable
**Location:** `src/services/accessControlService.js:226-256`
**Severity:** LOW-MEDIUM
**Issue:** Rate limiting uses in-memory Map, won't work across multiple server instances.

**Impact:** Rate limiting ineffective in multi-instance deployments.

**Fix Required:** Use Redis or similar distributed cache for rate limiting.

## ⚠️ DATA PRIVACY / PDPA COMPLIANCE ISSUES

### 12. Access Control Not Enforced
**Location:** See Issue #2
**Severity:** CRITICAL
**Issue:** Since `checkAccessPermission()` always returns true, PDPA requirements for data access control are not met.

### 13. No Automatic Data Retention Policy
**Location:** Database schema
**Severity:** MEDIUM
**Issue:** No automatic cleanup of old access logs, expired sessions, etc.

**Fix Required:** Implement data retention policies with automatic cleanup.

## 📋 MISSING FEATURES / GAPS

### 14. No HTTPS Enforcement
**Location:** `server.js`
**Severity:** HIGH (for production)
**Issue:** No middleware to enforce HTTPS in production.

**Fix Required:** Add `helmet` middleware and HTTPS redirect.

### 15. Missing Security Headers
**Location:** `server.js`
**Severity:** MEDIUM
**Issue:** No security headers set (Content-Security-Policy, X-Frame-Options, etc.).

**Fix Required:** Add `helmet` middleware.

### 16. No Request ID for Tracing
**Location:** Error handling
**Severity:** LOW
**Issue:** Hard to trace requests across services without request IDs.

**Fix Required:** Add request ID middleware.

### 17. Missing Environment Variable Validation
**Location:** `server.js`, `src/middleware/lineAuth.js`
**Severity:** MEDIUM
**Issue:** Some environment variables are checked (LINE_CHANNEL_SECRET), but others are not validated on startup (FHIR_SERVER_URL, FHIR_CLIENT_ID, etc.).

**Impact:** Application might start with invalid configuration, causing runtime errors.

**Fix Required:** Add startup validation for all required environment variables.

## 🔧 RECOMMENDATIONS

### Immediate Actions (Before Production):
1. ✅ **Fix Issue #2** - Implement proper access control
2. ✅ **Fix Issue #1** - Add admin authentication
3. ✅ **Fix Issue #4** - Add rate limiting to webhook
4. ✅ **Fix Issue #5** - Validate file paths
5. ✅ **Fix Issue #6** - Configure CORS
6. ✅ **Fix Issue #14** - Enforce HTTPS
7. ✅ **Fix Issue #17** - Validate environment variables on startup

### Short-term (Within 1-2 Sprints):
8. Fix Issue #7 - Add file content validation
9. Fix Issue #8 - Automate session cleanup
10. Fix Issue #9 - Add input validation
11. Fix Issue #15 - Add security headers
12. Fix Issue #11 - Use Redis for rate limiting

### Long-term:
13. Implement comprehensive audit logging
14. Add automated security scanning
15. Regular security audits
16. Implement data retention policies

## 📝 NOTES

- SQL Injection protection is good - using prepared statements throughout ✅
- Error handling generally good, but could be improved in some areas
- FHIR compliance looks good overall
- Database schema design is reasonable

---

**Report Generated By:** AI Code Review
**Date:** 2024-12-19
**Priority:** 🔴 = Critical, 🟠 = High, 🟡 = Medium, 🟢 = Low

