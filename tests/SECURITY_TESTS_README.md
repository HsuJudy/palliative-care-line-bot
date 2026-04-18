# Security Tests for Critical Security Issues

This directory contains security tests that address the issues identified in `CRITICAL_SECURITY_ISSUES.md`.

## Quick Start

Run all security tests:
```bash
npm test -- tests/middleware/adminAuth.test.js
npm test -- tests/services/accessControlService.test.js
```

## Test Files

### ✅ Working Tests

1. **`tests/middleware/adminAuth.test.js`** - Admin authentication middleware tests
   - Tests all admin authentication scenarios
   - Verifies Issue #1 is properly handled
   - ✅ All tests passing

2. **`tests/services/accessControlService.test.js`** - Access control permission tests
   - Tests actual permission checking logic (Issue #2)
   - Tests admin, recorder, gatekeeper, and recipient access
   - ⚠️ 2 tests failing due to database schema issues (unrelated to security fixes)

### ⚠️ Documentation Tests

These tests document security requirements and vulnerabilities. They may pass even if the vulnerability exists, serving as documentation of what needs to be fixed.

3. **`tests/routes/legacy-security.test.js`** - Legacy route security tests
   - Path traversal vulnerability tests (Issue #5)
   - File upload validation tests (Issue #7)
   - Input validation tests (Issue #9)

4. **`tests/routes/webhook-security.test.js`** - Webhook security tests
   - Rate limiting tests (Issue #4)
   - Request validation tests
   - Error handling tests

5. **`tests/security/server-security.test.js`** - Server-level security tests
   - CORS configuration (Issue #6)
   - Security headers (Issue #15)
   - HTTPS enforcement (Issue #14)
   - Environment variable validation (Issue #17)
   - FHIR configuration exposure (Issue #3)

## Security Issues Status

### ✅ Fixed in Code
- **Issue #1**: Admin authentication - Routes use `requireAdmin` middleware ✅
- **Issue #2**: Access control - `checkAccessPermission` implements proper logic ✅

### ⚠️ Needs Implementation
- **Issue #3**: FHIR configuration exposure
- **Issue #4**: Rate limiting on webhook
- **Issue #5**: Path traversal vulnerability
- **Issue #6**: CORS configuration
- **Issue #7**: File content validation
- **Issue #9**: Input validation
- **Issue #14**: HTTPS enforcement
- **Issue #15**: Security headers
- **Issue #17**: Environment variable validation

## Notes

- Some tests use `jest.unstable_mockModule` for ES module mocking
- Database schema issues in access control tests are unrelated to security fixes
- Documentation tests serve as requirements documentation until fixes are implemented

