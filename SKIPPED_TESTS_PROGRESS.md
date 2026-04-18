# Skipped Tests - Progress Report
**Updated:** December 25, 2025

## Current Status

### ✅ File Stream Issues - IN PROGRESS

**Issue:** 2 tests in `encryptionService.test.js` were skipped due to stream handling problems.

**Progress:**
- ✅ Fixed stream error handling in `encryptFile` function
- ✅ Improved stream cleanup and timeout handling
- ✅ Enabled tests (removed `.skip()`)
- ⚠️ **Current Issue:** Authentication tag verification failing during decryption
  - Error: "Unsupported state or unable to authenticate data"
  - Likely cause: Cipher stream not properly finalizing before tag is written
  - Need to ensure cipher.final() is called before getting tag

**Next Steps:**
1. Fix cipher stream finalization - ensure cipher completes before writing tag
2. Verify file format: [IV (12 bytes)][encrypted data][tag (16 bytes)]
3. Test with both small and large files
4. Re-run tests to verify fix

### ⏳ ES Module Mocking Issues - PENDING

**Issue:** 3 test suites skipped due to Jest ES module mocking limitations.

**Affected Files:**
- `tests/routes/weeklyReport.test.js`
- `tests/services/weeklyReportService.test.js`
- `tests/services/weeklyReportSchedulerService.test.js`

**Status:** Not yet addressed - requires evaluation of:
1. Migration to Vitest (better ES module support)
2. Manual mock implementation
3. Test FHIR server setup

**Impact:** Low - Core functionality is tested in:
- `weeklyReportHelpers.test.js` ✅
- `weeklyReport.integration.test.js` ✅
- `weeklyReportService.integration.test.js` ✅

## Recommendations

### Priority 1: Complete File Stream Fix
The encryption service stream issue is close to resolution. Once the authentication tag issue is fixed, both file encryption tests should pass.

### Priority 2: ES Module Mocking
Consider one of these approaches:
- **Option A:** Migrate to Vitest (recommended for long-term)
- **Option B:** Implement manual mocks for weekly report services
- **Option C:** Set up test FHIR server for integration testing

## Test Count Impact

- **Before:** 35 skipped tests
- **After File Stream Fix:** ~33 skipped tests (2 tests re-enabled)
- **After ES Module Fix:** ~0-5 skipped tests (depending on approach)

---

**Note:** The file stream encryption issue requires careful stream synchronization. The cipher must complete (`final()`) before the authentication tag can be retrieved and written to the file.

