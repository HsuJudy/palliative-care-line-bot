# Skipped Tests - Current Status & Recommendations
**Updated:** December 25, 2025

## Summary

Working on addressing skipped tests from `SKIPPED_TESTS_REPORT.md`. Progress made on file stream issues, but authentication tag handling needs further investigation.

## Progress Made

### ✅ File Stream Tests - Partially Fixed

**Tests:** 
- `encryptionService.test.js` - "should encrypt and decrypt file correctly"
- `encryptionService.test.js` - "should handle large files"

**Status:** Tests enabled (`.skip()` removed), but authentication tag issue remains.

**Changes Made:**
1. ✅ Improved stream error handling and cleanup
2. ✅ Added proper timeout handling
3. ✅ Fixed stream synchronization (waiting for cipher to finish)
4. ✅ Enabled tests (removed `.skip()`)

**Current Issue:**
- Authentication tag verification failing: "Unsupported state or unable to authenticate data"
- Root cause: Cipher stream finalization timing - need to ensure `cipher.final()` is called before getting tag
- File format: [IV (12 bytes)][encrypted data][tag (16 bytes)] - format is correct, but tag may not be written at correct time

**Next Steps for File Stream Fix:**
1. Ensure cipher stream properly calls `final()` before tag retrieval
2. Consider using `pipeline()` with custom writable that doesn't auto-close
3. Verify tag is written after all encrypted data is flushed
4. Test with both small and large files

### ⏳ ES Module Mocking Issues - Not Yet Addressed

**Tests:**
- `tests/routes/weeklyReport.test.js` (entire suite)
- `tests/services/weeklyReportService.test.js` (entire suite)
- `tests/services/weeklyReportSchedulerService.test.js` (entire suite)

**Status:** Pending - requires architectural decision

**Options:**
1. **Migrate to Vitest** (recommended) - Better ES module support
2. **Manual mocks** - Create `__mocks__` directories
3. **Test FHIR server** - More realistic but complex setup

**Impact:** Low - Core functionality is well-tested in:
- ✅ `weeklyReportHelpers.test.js`
- ✅ `weeklyReport.integration.test.js`
- ✅ `weeklyReportService.integration.test.js`

## Recommendations

### Immediate (File Stream Fix)

The encryption file stream issue is close to resolution. The authentication tag needs to be retrieved after the cipher stream fully completes. Consider:

1. **Use pipeline() with custom handling:**
   ```javascript
   // Write IV first
   // Use pipeline() for encryption (ensures proper stream completion)
   // Get tag after pipeline completes
   // Write tag
   // Close stream
   ```

2. **Alternative: Use buffer-based approach for small files:**
   - For files < 10MB, use `encryptData()` instead of streams
   - Only use streams for large files
   - This would simplify the implementation

### Long-term (ES Module Mocking)

1. **Evaluate Vitest migration** - Better ES module support, similar API to Jest
2. **OR implement manual mocks** - More work but keeps Jest
3. **OR accept integration tests only** - Current coverage is good

## Test Count Impact

- **Before:** 35 skipped tests
- **Current:** 35 skipped tests (2 tests enabled but failing)
- **After File Stream Fix:** ~33 skipped tests
- **After ES Module Fix:** ~0-5 skipped tests

## Files Modified

1. ✅ `src/services/encryptionService.js` - Improved stream handling
2. ✅ `tests/services/encryptionService.test.js` - Enabled skipped tests
3. 📝 `SKIPPED_TESTS_PROGRESS.md` - Progress tracking
4. 📝 `SKIPPED_TESTS_STATUS.md` - This file

## Next Actions

1. **Complete file stream fix** - Resolve authentication tag timing issue
2. **Re-run all tests** - Verify no regressions
3. **Evaluate ES module mocking approach** - Decide on Vitest vs manual mocks
4. **Update documentation** - Final status in SKIPPED_TESTS_REPORT.md

---

**Note:** The file stream encryption issue requires careful stream synchronization. The cipher must complete (`final()`) before the authentication tag can be retrieved and written to the file. Current implementation is close but needs refinement of the stream completion handling.

