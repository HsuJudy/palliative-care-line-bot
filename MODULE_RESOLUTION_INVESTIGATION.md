# Module Resolution Issue Investigation

## Problem Summary

Tests using `jest.unstable_mockModule()` with relative paths fail with:
```
Configuration error:
Could not locate module ../../src/services/reminderService.js mapped as: $1.js.
```

## Root Cause

1. **Path Resolution Context**: `jest.unstable_mockModule()` resolves paths relative to `tests/setup.js`, NOT the test file itself. This is a known limitation of Jest's ES module mocking.

2. **moduleNameMapper Interference**: The `moduleNameMapper` configuration (`^(\\.{1,2}/.*)\\.js$": "$1.js"`) is being applied to the paths passed to `jest.unstable_mockModule()`, causing resolution failures.

3. **ES Module Limitations**: Jest's support for ES modules with `jest.unstable_mockModule()` is still experimental and has limitations with relative path resolution.

## Findings

### What Works
- ✅ External packages: `jest.unstable_mockModule('openai', ...)` works fine
- ✅ External scoped packages: `jest.unstable_mockModule('@chroma-core/default-embed', ...)` works fine

### What Doesn't Work
- ❌ Relative paths from test file: `jest.unstable_mockModule('../../src/services/reminderService.js', ...)` fails
- ❌ Absolute paths with `resolve()`: Still fails because Jest resolves from setup file
- ❌ File URLs: URL encoding issues with special characters in paths
- ❌ Paths without `.js` extension: ES modules require explicit extensions

## Attempted Solutions

1. ✅ **Using `await`**: Required for ES modules - already applied
2. ✅ **Adding `__esModule: true`**: Required for ES module mocks - already applied
3. ❌ **Absolute paths with `resolve()`**: Still resolves relative to setup file
4. ❌ **File URLs**: Encoding issues with Chinese characters in path
5. ❌ **Removing moduleNameMapper**: Breaks normal imports
6. ❌ **Paths relative to project root**: Still resolves from setup file

## Recommended Solution

### Option 1: Use Paths Relative to `tests/setup.js` (Quick Fix)

Since `jest.unstable_mockModule()` resolves from `tests/setup.js`, use paths relative to that file:

```javascript
// From tests/services/triggerService.test.js
// tests/setup.js is at tests/setup.js
// src/services/reminderService.js is at ../src/services/reminderService.js from tests/

await jest.unstable_mockModule('../src/services/reminderService.js', () => ({
  __esModule: true,
  logTriggerHistory: mockLogTriggerHistory,
}));
```

### Option 2: Create a Helper Function (Better Solution)

Create a utility function that resolves paths correctly:

```javascript
// tests/utils/mockHelper.js
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Resolves a path relative to tests/setup.js for jest.unstable_mockModule()
 * @param {string} relativePath - Path relative to project root (e.g., 'src/services/reminderService.js')
 * @returns {string} Path relative to tests/setup.js
 */
export function resolveMockPath(relativePath) {
  // tests/setup.js is at tests/setup.js
  // Project root is one level up
  return resolve(__dirname, '..', relativePath);
}
```

Then use it in tests:

```javascript
import { resolveMockPath } from '../utils/mockHelper.js';

await jest.unstable_mockModule(resolveMockPath('src/services/reminderService.js'), () => ({
  __esModule: true,
  logTriggerHistory: mockLogTriggerHistory,
}));
```

### Option 3: Use Dynamic Imports with Manual Mocking (Alternative)

Instead of `jest.unstable_mockModule()`, use dynamic imports and manual mocking:

```javascript
// In test file
let reminderService;
beforeAll(async () => {
  // Mock the dependencies first
  const mockModule = await import('../../src/services/reminderService.js');
  // Manually replace exports
  reminderService = {
    ...mockModule,
    logTriggerHistory: jest.fn(),
  };
});
```

## Affected Test Files

All test files using `jest.unstable_mockModule()` with relative paths need to be updated:

1. `tests/services/triggerService.test.js`
2. `tests/services/reminderService.test.js`
3. `tests/services/ragService.test.js`
4. `tests/services/proactivePromptService.test.js`
5. `tests/services/clinicalConditionService.test.js`
6. `tests/services/documentProcessor.test.js`
7. `tests/services/legacyRecordingService.test.js`
8. `tests/services/mediationService.test.js`
9. `tests/services/audioProcessingService.test.js`
10. `tests/routes/mediation.test.js`
11. `tests/routes/legacy.test.js`
12. `tests/routes/clinical.test.js`
13. `tests/routes/encryption.test.js`
14. `tests/routes/legal.test.js`
15. `tests/routes/webhook-security.test.js`
16. `tests/routes/legacy-security.test.js`

## Next Steps

1. **Immediate**: Apply Option 1 (paths relative to `tests/setup.js`) to fix the failing tests
2. **Short-term**: Implement Option 2 (helper function) for better maintainability
3. **Long-term**: Monitor Jest updates for better ES module support, or consider alternative testing approaches

## References

- Jest ES Modules: https://jestjs.io/docs/ecmascript-modules
- jest.unstable_mockModule: https://jestjs.io/docs/next/api#jestunstable_mockmodulemodulename-factory-options
- Known Issues: https://github.com/jestjs/jest/issues/14608



