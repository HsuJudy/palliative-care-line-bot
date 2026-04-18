# Integration Tests

This directory contains integration tests for the weekly report feature. These tests use a different approach than unit tests - instead of relying on Jest's module mocking (which has limitations with ES modules), they:

1. **Use dependency injection patterns** - Test the actual service logic by injecting mock dependencies
2. **Test the full flow** - Verify the complete data transformation pipeline
3. **Avoid Jest module mocking issues** - Work around ES module mocking limitations

## Test Structure

### `weeklyReport.integration.test.js`

Tests the weekly report generation flow by:
- Creating mock FHIR service functions
- Testing the actual helper utilities and business logic
- Verifying data transformation from FHIR resources to report format
- Testing family member extraction logic

## Running Integration Tests

```bash
# Run all integration tests
npm test -- tests/integration/

# Run specific integration test
npm test -- tests/integration/weeklyReport.integration.test.js
```

## Differences from Unit Tests

| Aspect | Unit Tests | Integration Tests |
|--------|-----------|-------------------|
| Module Mocking | Jest module mocks | Manual mock functions |
| Dependencies | Mocked at module level | Injected as parameters |
| Test Scope | Individual functions | Full data flow |
| Jest ES Module Issues | May fail | Works around limitations |

## Why Integration Tests?

The weekly report service depends on the FHIR service module, and Jest's ES module mocking has known limitations. Integration tests allow us to:

1. ✅ Test the actual business logic
2. ✅ Verify data transformations work correctly
3. ✅ Test error handling and edge cases
4. ✅ Avoid Jest module resolution issues

## Future Enhancements

For complete integration testing, consider:

1. **Test FHIR Server**: Set up a HAPI FHIR test server
2. **Test LINE API**: Use LINE's test API or mock HTTP client
3. **End-to-End Tests**: Test the complete flow from API request to LINE message
4. **Database Tests**: Test data persistence and retrieval

