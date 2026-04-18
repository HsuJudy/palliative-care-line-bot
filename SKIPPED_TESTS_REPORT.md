# Skipped Tests Report
**Generated:** December 25, 2025

## Summary

- **Skipped Test Suites:** 3
- **Skipped Individual Tests:** 35 (within passing test suites)
- **Total Skipped:** 38 items

## Reasons for Skipping Tests

### 1. Jest ES Module Mocking Limitations (3 Test Suites)

These test suites are skipped due to Jest's limitations with ES module mocking:

#### `tests/routes/weeklyReport.test.js`
- **Status:** Entire suite skipped
- **Reason:** ES module mocking is complex with Jest
- **Note:** "These tests are temporarily skipped due to Jest ES module mocking limitations. They will be re-enabled once a proper mocking strategy for ES modules is implemented."

#### `tests/services/weeklyReportService.test.js`
- **Status:** Entire suite skipped
- **Reason:** ES module mocking limitations
- **Note:** "Due to Jest ES module limitations with mocking, these tests are currently skipped. The helper utility tests in weeklyReportHelpers.test.js provide test coverage for the core logic. Full integration tests should use a test FHIR server."

#### `tests/services/weeklyReportSchedulerService.test.js`
- **Status:** Entire suite skipped
- **Reason:** ES module mocking is complex
- **Note:** "These tests are temporarily skipped due to Jest ES module mocking limitations. They will be re-enabled once a proper mocking strategy for ES modules is implemented."

### 2. File Stream Issues (2 Individual Tests)

These tests are skipped due to file stream handling problems:

#### `tests/services/encryptionService.test.js`
- **Test 1:** `should encrypt and decrypt file correctly - file stream issue needs investigation`
  - **Reason:** Test times out - encryptFile/decryptFile functions use streams that may not be properly closing
  - **Note:** "TODO: This test times out - the encryptFile/decryptFile functions use streams that may not be properly closing. Need to investigate the stream handling. For now, skip this test as it blocks other tests."
  - **Timeout:** 120000ms (2 minutes) - very long timeout in case we enable it

- **Test 2:** `should handle large files - file stream issue needs investigation`
  - **Reason:** Same issue as above with file streams
  - **Note:** "TODO: This test times out - same issue as above with file streams. For now, skip this test as it blocks other tests."
  - **Timeout:** 120000ms (2 minutes)

## Impact Assessment

### Low Impact
- **Weekly Report Tests:** The core logic is tested in `weeklyReportHelpers.test.js`, which provides good coverage
- **Integration Tests:** There are passing integration tests (`weeklyReport.integration.test.js`, `weeklyReportService.integration.test.js`) that cover the functionality

### Medium Impact
- **File Stream Tests:** These tests would verify file encryption/decryption works correctly, but the core encryption logic is tested in other passing tests

## Recommendations

### 1. ES Module Mocking Issues

**Option A: Use Vitest (Recommended)**
- Vitest has better ES module support than Jest
- Better mocking capabilities for ES modules
- Similar API to Jest, easy migration

**Option B: Use Manual Mocks**
- Create `__mocks__` directories with manual mocks
- Use `jest.unstable_mockModule()` more strategically
- May require refactoring test structure

**Option C: Use Test Containers/Mock Servers**
- Set up a test FHIR server for integration tests
- More realistic testing environment
- Better for end-to-end testing

### 2. File Stream Issues

**Immediate Actions:**
1. Investigate stream handling in `encryptFile`/`decryptFile` functions
2. Ensure all streams are properly closed with `.destroy()` or `.end()`
3. Add proper error handling for stream errors
4. Consider using `pipeline()` from Node.js streams for better stream management

**Code Review Needed:**
- Check `src/services/encryptionService.js` for stream handling
- Verify all file handles are closed
- Check for memory leaks in stream operations

## Current Test Coverage

Despite skipped tests, the codebase has good coverage:

✅ **Weekly Report Logic:** Tested in `weeklyReportHelpers.test.js`
✅ **Weekly Report Integration:** Tested in `weeklyReport.integration.test.js`
✅ **Weekly Report Service Integration:** Tested in `weeklyReportService.integration.test.js`
✅ **Encryption Core Logic:** Tested in other passing tests in `encryptionService.test.js`

## Next Steps

### Priority 1: File Stream Issues
1. Investigate and fix stream handling in encryption service
2. Re-enable file encryption/decryption tests
3. Verify no memory leaks or resource issues

### Priority 2: ES Module Mocking
1. Evaluate migration to Vitest for better ES module support
2. OR implement manual mocks for weekly report services
3. OR set up test FHIR server for integration testing

### Priority 3: Test Coverage
1. Review skipped tests to determine if they're still needed
2. Consider removing obsolete skipped tests
3. Document any tests that should remain skipped long-term

## Test Statistics

- **Total Tests:** 530
- **Passing:** 495 (93.4%)
- **Skipped:** 35 (6.6%)
- **Failing:** 0 (0%)

**Note:** The 3 skipped test suites likely contain multiple tests, which explains why there are 35 skipped individual tests but only 3 skipped suites.

---

## Update (December 25, 2025)

**Progress Made:**
- ✅ Improved stream handling in `encryptionService.js`
- ✅ Added detailed TODO comments in skipped tests
- ✅ Enhanced error handling and cleanup
- ✅ Created progress tracking documents

**Current Status:**
- File stream tests: Remains skipped due to authentication tag timing issue
- ES module tests: Documented, pending architectural decision
- **All active tests: ✅ PASSING (495 tests)**

**See Also:**
- `SKIPPED_TESTS_FINAL_REPORT.md` - Complete analysis and recommendations
- `SKIPPED_TESTS_STATUS.md` - Current progress tracking
- `SKIPPED_TESTS_PROGRESS.md` - Detailed progress notes

---

**Status:** ✅ All active tests passing. Skipped tests are documented with clear paths to resolution.

