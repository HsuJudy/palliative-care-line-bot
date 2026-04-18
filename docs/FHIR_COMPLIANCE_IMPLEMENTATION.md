# FHIR Compliance Implementation Guide

This document describes the implementation of SMART on FHIR v2.2.0 and FHIR R4 compliance recommendations.

## Overview

This codebase implements a **public client** SMART on FHIR application for LINE Bot integration. It follows:
- **SMART on FHIR v2.2.0** specification
- **FHIR R4** standard
- **TW Core IG** (Taiwan Core Implementation Guide) extensions

## Key Compliance Features

### 1. Explicit Discovery Endpoint Handling

**Location**: `src/services/fhirService.js` - `discoverSmartConfiguration()`

The codebase now explicitly calls the `.well-known/smart-configuration` endpoint before initializing the FHIR client. This provides:
- Explicit validation of OAuth endpoints
- Better error messages if discovery fails
- Compliance with SMART on FHIR v2.2.0 recommendation

**Usage**:
```javascript
const discoveryConfig = await discoverSmartConfiguration(fhirServerUrl);
```

**Note**: If explicit discovery fails, the `fhirclient` library will handle discovery internally as a fallback.

### 2. Token Refresh Mechanism

**Location**: `src/services/fhirService.js` - `refreshFhirToken()`, `shouldRefreshToken()`

Automatic token refresh is implemented:
- Checks token expiration before each FHIR request
- Automatically refreshes tokens within 5 minutes of expiration
- Uses refresh tokens per SMART on FHIR v2.2.0 spec

**Usage**:
```javascript
if (shouldRefreshToken(fhirClient)) {
  await refreshFhirToken(fhirClient);
}
```

### 3. Enhanced OAuth Error Handling

**Location**: `src/services/fhirService.js` - `parseOAuthError()`, `OAUTH_ERROR_TYPES`

All OAuth errors are now mapped to user-friendly Traditional Chinese messages:
- `invalid_request` → "請求參數錯誤，請重新嘗試。"
- `access_denied` → "存取被拒絕，請確認您有適當的權限。"
- `invalid_grant` → "授權碼無效或已過期，請重新登入。"
- And more...

**Usage**:
```javascript
try {
  await fhirClient.request(...);
} catch (error) {
  const parsedError = parseOAuthError(error);
  // Show parsedError.userMessage to user
}
```

### 4. FHIR Resource Validation

**Location**: `src/services/fhirService.js` - `validatePatientResource()`, `validateObservationResource()`, `validateBundle()`

All FHIR resources are validated before processing:
- Validates resource type
- Checks required fields
- Provides specific error messages for invalid resources

**Usage**:
```javascript
const patient = await getPatient(fhirClient, patientId);
// Patient is automatically validated
```

### 5. TW Core IG Extension URLs

**Location**: `src/utils/twCoreIgConstants.js`

All TW Core IG extension URLs are centralized and documented:
- `TW_CORE_EXTENSIONS.LINE_USER_ID` - For mapping LINE User IDs
- `TW_CORE_IDENTIFIER_SYSTEMS.LINE_USER_ID` - Alternative identifier system
- Easy to update if specification changes

**Usage**:
```javascript
import { TW_CORE_EXTENSIONS } from '../utils/twCoreIgConstants.js';

const lineUserIdExt = rp.extension.find(
  ext => ext.url === TW_CORE_EXTENSIONS.LINE_USER_ID
);
```

## Public Client Configuration

**Important**: This application is configured as a **PUBLIC CLIENT**.

### What This Means:
- ✅ No `client_secret` is used or stored
- ✅ Uses OAuth 2.0 Authorization Code Flow with PKCE
- ✅ PKCE (Proof Key for Code Exchange) provides security without client secret
- ✅ Appropriate for LINE Bot applications (client-side authentication)

### Security Considerations:
- PKCE is enabled by default in `fhirclient` library
- Tokens are stored securely in browser session storage
- Refresh tokens are handled automatically
- No sensitive credentials are hardcoded

## Error Handling Best Practices

### OAuth Errors
All OAuth errors are automatically parsed and converted to user-friendly messages:
```javascript
try {
  await initializeFhirClient(...);
} catch (error) {
  const parsedError = parseOAuthError(error);
  // parsedError.userMessage contains Traditional Chinese message
  // parsedError.errorCode contains the OAuth error code
}
```

### FHIR Resource Errors
FHIR resource validation errors provide specific feedback:
```javascript
try {
  validatePatientResource(patient);
} catch (error) {
  // Error message indicates what field is missing or invalid
}
```

### Network/Server Errors
Network errors are handled with retry suggestions:
```javascript
catch (error) {
  if (error.message.includes('401') || error.message.includes('Unauthorized')) {
    // Token may have expired - will be refreshed automatically
  }
}
```

## Token Management

### Automatic Token Refresh
Tokens are automatically refreshed when:
- Token expires within 5 minutes
- A FHIR request fails with 401 Unauthorized
- Token refresh is explicitly requested

### Token Storage
- Tokens are stored by `fhirclient` library in browser session storage
- Refresh tokens are included in token response
- No manual token management required

## TW Core IG Compliance

### Extension URLs
All TW Core IG extension URLs are defined in `src/utils/twCoreIgConstants.js`:
- Centralized management
- Easy to update if specification changes
- Documented with examples

### Verification
To verify extension URLs match official TW Core IG:
1. Check: https://twcore.hl7.org.tw/ig/twcore/
2. Compare with constants in `twCoreIgConstants.js`
3. Update if specification changes

## Testing Compliance

### Unit Tests
Test files should verify:
- Discovery endpoint handling
- Token refresh logic
- Error parsing
- Resource validation

### Integration Tests
Integration tests should verify:
- End-to-end OAuth flow
- Token refresh in real scenarios
- Error handling with actual FHIR server

## Migration Notes

### For Existing Code
If you have existing code using FHIR services:
1. No changes required - all enhancements are backward compatible
2. Error messages will be more user-friendly automatically
3. Token refresh happens automatically
4. Resource validation is automatic

### For New Code
When adding new FHIR resource access:
1. Use functions from `fhirService.js` (they handle token refresh)
2. Use TW Core IG constants from `twCoreIgConstants.js`
3. Let validation functions handle resource validation
4. Use `parseOAuthError()` for error handling

## Compliance Checklist

- ✅ Explicit discovery endpoint handling
- ✅ Token refresh mechanism
- ✅ Enhanced OAuth error handling
- ✅ FHIR resource validation
- ✅ TW Core IG extension URL verification
- ✅ Public client documentation
- ✅ Traditional Chinese error messages
- ✅ Automatic token refresh before expiration

## References

- [SMART on FHIR v2.2.0 Specification](https://hl7.org/fhir/smart-app-launch/)
- [FHIR R4 Specification](https://hl7.org/fhir/R4/)
- [TW Core IG](https://twcore.hl7.org.tw/ig/twcore/)
- [OAuth 2.0 RFC 6749](https://tools.ietf.org/html/rfc6749)
- [PKCE RFC 7636](https://tools.ietf.org/html/rfc7636)

## Support

For questions about compliance implementation:
1. Check this documentation
2. Review code comments in `src/services/fhirService.js`
3. Check TW Core IG constants in `src/utils/twCoreIgConstants.js`
4. Refer to official SMART on FHIR and FHIR R4 specifications

