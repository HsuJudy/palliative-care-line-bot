# Test Issues Report
**Generated:** 2025-12-24 16:46:32
**Test Run Summary:** 21 failed, 13 passed, 3 skipped test suites | 34 failed, 238 passed, 35 skipped tests

---

## Executive Summary

The test suite has **307 total tests** with **34 failures** across **21 test suites**. The main issues fall into five categories:

1. **Database Schema Issues** (Most Critical - 13+ test suites affected)
2. **Module Resolution Issues** (14 test suites affected)
3. **Test Logic/Expectation Issues** (3 test suites affected)
4. **Missing Imports** (1 test suite affected)
5. **Timeout Issues** (1 test suite affected)

---

## 1. Database Schema Issues

### Issue Description
Multiple tests fail with `SqliteError: no such column: patient_id` when attempting to access the `transcription_analysis` table. The error occurs during database initialization when trying to create indexes or query the `patient_id` column.

### Root Cause
The `transcription_analysis` table creation includes `patient_id` in the CREATE TABLE statement (line 142 of `src/database/db.js`), but test databases may have been created with an older schema that doesn't include this column. When tests run against existing test databases, the column may be missing, causing failures.

### Affected Test Suites

#### Critical Failures (Cannot Initialize)
1. **`tests/services/accessControlService.test.js`**
   - Failure: `should create access_logs table`
   - Error: `SqliteError: no such column: patient_id` at database initialization

2. **`tests/services/fileStorageService.test.js`**
   - All 15 test cases failing
   - Error: `SqliteError: no such column: patient_id` at `initializeKeyManagement`
   - Affected tests:
     - `should create storage directories`
     - `should encrypt and store a file`
     - `should throw error if source file does not exist`
     - `should throw error for invalid file type`
     - `should support different file types`
     - `should decrypt and retrieve a file`
     - `should throw error if encrypted file does not exist`
     - `should verify checksum on decryption`
     - `should encrypt and store data`
     - `should store JSON data correctly`
     - `should decrypt and retrieve data`
     - `should throw error if data does not exist`
     - `should delete encrypted file`
     - `should not throw error if file does not exist`
     - `should return true if file exists`
     - `should return false if file does not exist`

3. **`tests/services/keyManagementService.test.js`**
   - Failure: `should create encryption_keys table`
   - Additional failure: `should filter keys by status` (expects >= 1 revoked keys, got 0)
   - Error: `SqliteError: no such column: patient_id` at database initialization

4. **`tests/bridging-features.test.js`**
   - Failure: `should fallback to access_logs if userId not provided`
   - Error: `SqliteError: no such column: patient_id` at database initialization

#### Integration Test Failures
5. **`tests/integration/sprints-1-2-3-bridge.test.js`**
   - Multiple failures related to `patient_id` column:
     - `should create and retrieve identity mapping`
     - `should link recording to patient` (querying `patient_id` from `transcription_analysis`)
     - `should include legacy emotion data in weekly report` (INSERT with `patient_id`)
     - `should complete full flow from recording to weekly report` (INSERT with `patient_id`)

### Recommended Fix
1. **Immediate:** Ensure test databases are cleaned/recreated before test runs, or add proper migration handling in test setup
2. **Long-term:** Update database initialization in `src/database/db.js` to handle schema migration more gracefully:
   - Check if column exists before creating indexes
   - Ensure ALTER TABLE statements run before index creation
   - Add proper migration scripts for test databases

### Code Location
- `src/database/db.js` lines 127-161
- Index creation at lines 149-150 may fail if column doesn't exist in existing tables

---

## 2. Module Resolution Issues

### Issue Description
Tests using `jest.unstable_mockModule()` fail with configuration errors indicating modules cannot be resolved. The error message shows Jest's module name mapper cannot locate the modules being mocked.

### Root Cause
Jest's `moduleNameMapper` configuration may not be compatible with `jest.unstable_mockModule()` when used with ES modules. The unstable mock module API may require different path resolution or the modules being mocked may not exist or have incorrect paths.

### Affected Test Suites

1. **`tests/services/triggerService.test.js`**
   - Cannot locate: `../../src/services/reminderService.js`
   - Error: Configuration error - module mapping issue

2. **`tests/services/reminderService.test.js`**
   - Cannot locate: `../../src/services/lineService.js`
   - Error: Configuration error - module mapping issue

3. **`tests/services/ragService.test.js`**
   - Cannot locate: `../../src/utils/embeddings.js`
   - Error: Configuration error - module mapping issue

4. **`tests/services/proactivePromptService.test.js`**
   - Cannot locate: `../../src/services/userProfileService.js`
   - Error: Configuration error - module mapping issue

5. **`tests/services/mediationService.test.js`**
   - Cannot locate: `../../src/services/conflictDetectionService.js`
   - Error: Configuration error - module mapping issue

6. **`tests/services/documentProcessor.test.js`**
   - Cannot locate: `../../src/models/legalDocument.js`
   - Error: Configuration error - module mapping issue

7. **`tests/services/clinicalConditionService.test.js`**
   - Cannot locate: `../../src/services/ragService.js`
   - Error: Configuration error - module mapping issue

8. **`tests/services/audioProcessingService.test.js`**
   - Cannot locate: `../../src/utils/audioUtils.js`
   - Error: Configuration error - module mapping issue

9. **`tests/routes/encryption.test.js`**
   - Cannot locate: `../../src/services/fileStorageService.js`
   - Error: Configuration error - module mapping issue

10. **`tests/routes/webhook-security.test.js`**
    - Cannot locate: `../../src/services/lineService.js`
    - Error: Configuration error - module mapping issue

11. **`tests/routes/legacy-security.test.js`**
    - Cannot locate: `../../src/services/transcriptionAnalysisService.js`
    - Error: Configuration error - module mapping issue

12. **`tests/routes/legal.test.js`**
    - Cannot locate: `../../src/services/ragService.js`
    - Error: Configuration error - module mapping issue

13. **`tests/routes/clinical.test.js`**
    - Cannot locate: `../../src/services/clinicalConditionService.js`
    - Error: Configuration error - module mapping issue

### Recommended Fix
1. Verify all module paths in `jest.unstable_mockModule()` calls are correct
2. Consider using `jest.mock()` instead of `jest.unstable_mockModule()` for more stable mocking
3. Check if modules exist at the specified paths
4. Update Jest configuration to better handle ES module mocking
5. Ensure `package.json` type is set to `"module"` (which it is) and Jest is configured accordingly

### Investigation Needed
- Check if mocked modules actually exist at the specified paths
- Verify Jest version compatibility with ES modules and unstable mock module API
- Consider using dynamic imports in mocks instead of `jest.unstable_mockModule()`

---

## 3. Test Logic/Expectation Issues

### Issue Description
Tests have incorrect expectations that don't match the actual implementation behavior.

### Affected Test Suites

#### 3.1 `tests/services/conflictDetectionService.test.js`

**Issue 1: Missing `keywords` property**
- **Test:** `should detect conflict from message and user context`
- **Expected:** Result object should have `keywords` property
- **Actual:** Result has `triggerContext.keywords` instead of top-level `keywords`
- **Location:** Line 123
- **Current Result Structure:**
  ```javascript
  {
    confidence: 1,
    hasConflict: true,
    triggerContext: {
      emotionScore: 0.3,
      emotionType: "neutral",
      keywords: ["意見分歧", "看法不同"],
      userMessage: "我們意見分歧，家人對這件事看法不同"
    }
  }
  ```

**Issue 2: Missing `userId` property**
- **Test:** `should include user ID in result`
- **Expected:** Result should have top-level `userId` property
- **Actual:** `userId` is not in the result object
- **Location:** Line 133

**Fix Required:**
- Update test expectations to match actual result structure
- Or update service implementation to match test expectations

#### 3.2 `tests/services/aiAudioService.test.js`

**Issue 1: Error Handling Test**
- **Test:** `should throw error when ffmpeg is not available`
- **Expected:** Function should reject/throw error
- **Actual:** Promise resolves successfully with result object
- **Location:** Line 168
- **Note:** Test expects error but function succeeds, suggesting mock or test logic needs adjustment

**Issue 2: Directory Creation Test**
- **Test:** `should create output directory if it does not exist`
- **Expected:** `mockMkdirSync` should be called
- **Actual:** `mockMkdirSync` never called (0 calls)
- **Location:** Line 243
- **Note:** Either directory already exists or implementation doesn't create it

**Issue 3: File Reading Test**
- **Test:** `should read file when file path is provided` (Deepgram Provider)
- **Error:** `ENOENT: no such file or directory, open '/tmp/test_input.wav'`
- **Location:** Line 298
- **Issue:** Test file doesn't exist at expected path

**Fix Required:**
- Create test fixtures/files before tests
- Update mocks to properly simulate error conditions
- Verify test file paths are correct

#### 3.3 `tests/services/keyManagementService.test.js`

**Issue: Missing Test Data**
- **Test:** `should filter keys by status`
- **Expected:** At least 1 revoked key should exist
- **Actual:** 0 revoked keys found
- **Location:** Line 235
- **Fix Required:** Setup test data with revoked keys before running this test

---

## 4. Missing Imports

### Issue Description
Tests use Jest functions without proper imports from `@jest/globals`.

### Affected Test Suite

**`tests/integration/sprints-1-2-3-bridge.test.js`**

**Multiple failures with `ReferenceError: jest is not defined`**
- Line 174: `jest.fn().mockResolvedValue(...)`
- Line 203: `jest.fn().mockResolvedValue(...)`
- Line 247: `jest.fn().mockImplementation(...)`
- Line 282: `jest.fn().mockImplementation(...)`

**Fix Required:**
Add import statement at top of file:
```javascript
import { jest } from '@jest/globals';
```

**Additional Issues in Same File:**
- Database schema issues (covered in Section 1)
- ChromaDB cleanup issues: "You are trying to `import` a file after the Jest environment has been torn down"

---

## 5. Timeout Issues

### Issue Description
Test exceeds Jest timeout without completing.

### Affected Test Suite

**`tests/services/cronServiceWeeklyReport.test.js`**

**Test:** `should execute scheduled job callback`
- **Timeout:** Exceeds 6000ms (6 seconds)
- **Location:** Line 49
- **Issue:** Test uses `done` callback pattern but callback is never invoked, or job takes too long

**Fix Required:**
1. Increase test timeout for this specific test
2. Ensure cron job callback is properly invoked in test
3. Add proper cleanup/teardown for cron jobs

**Current Timeout Configuration:**
- Global timeout: 30 seconds (set in `tests/setup.js` line 63)
- This test seems to have a custom 6000ms timeout that's being exceeded

---

## 6. ChromaDB Cleanup Issues

### Issue Description
ChromaDB operations attempt to import modules after Jest environment teardown, causing warnings/errors.

### Affected Test Suite

**`tests/integration/sprints-1-2-3-bridge.test.js`**

**Multiple `ReferenceError: You are trying to import a file after the Jest environment has been torn down`**
- Occurs during `chromaClient.getOrCreateCollection()` calls
- Happens in `initializeChromaDB` function
- Appears after test completion, suggesting async operations not properly awaited or cleaned up

**Fix Required:**
1. Ensure all ChromaDB operations are properly awaited
2. Add proper cleanup in `afterAll` hooks
3. Close ChromaDB connections before Jest teardown

---

## Test Suites Status Summary

### ✅ Passing (13 suites)
1. `tests/services/weeklyReportService.integration.test.js`
2. `tests/services/ethnicCustomsService.test.js`
3. `tests/security/server-security.test.js`
4. `tests/services/optionsComparisonService.test.js`
5. `tests/services/transcriptionService.test.js`
6. `tests/utils/flexMessagesWeeklyReport.test.js`
7. `tests/services/weeklyReportServiceIntegration.test.js`
8. `tests/services/weeklyReportService.test.js` (likely)
9. `tests/services/emotionAnalysisService.test.js` (likely)
10. `tests/services/clinicalConditionService.test.js` (partial - some passing)
11. Additional passing suites (not detailed in output)

### ❌ Failing (21 suites)
1. Database schema issues (5 suites)
2. Module resolution issues (14 suites)
3. Test logic issues (3 suites - some overlap with above)
4. Missing imports (1 suite - overlaps with integration test)
5. Timeout issues (1 suite)

### ⏭️ Skipped (3 suites)
- Not detailed in test output

---

## Priority Fix Recommendations

### 🔴 Critical Priority (Blocks Multiple Tests)
1. **Fix database schema initialization** - This blocks 5+ test suites
   - Update `src/database/db.js` to handle existing tables gracefully
   - Ensure `patient_id` column exists before creating indexes
   - Add proper migration logic for test databases

2. **Fix module resolution for mocks** - This blocks 14 test suites
   - Investigate `jest.unstable_mockModule()` compatibility
   - Verify module paths exist
   - Consider alternative mocking strategies

### 🟡 High Priority (Functional Issues)
3. **Fix test expectations in conflictDetectionService.test.js**
   - Update tests to match actual service response structure

4. **Fix missing jest import in sprints-1-2-3-bridge.test.js**
   - Simple import fix

5. **Fix aiAudioService.test.js file handling**
   - Create proper test fixtures
   - Fix mock implementations

### 🟢 Medium Priority (Quality Issues)
6. **Fix timeout in cronServiceWeeklyReport.test.js**
   - Adjust test timing or increase timeout

7. **Fix ChromaDB cleanup issues**
   - Proper async cleanup

---

## Next Steps

1. **Immediate Actions:**
   - Fix database schema initialization for tests
   - Add missing jest import
   - Verify module paths for mocked services

2. **Short-term:**
   - Update test expectations to match implementations
   - Fix test fixtures and mocks
   - Resolve timeout issues

3. **Long-term:**
   - Standardize mocking approach across all tests
   - Add database migration testing
   - Improve test isolation and cleanup

---

## Notes

- Total test count: 307 tests
- Pass rate: 77.5% (238/307)
- Failure rate: 11.1% (34/307)
- Skip rate: 11.4% (35/307)

- Many failures are related to infrastructure/setup issues rather than actual code bugs
- Database schema issues suggest need for better migration handling
- Module resolution issues suggest Jest ES module configuration may need adjustment
