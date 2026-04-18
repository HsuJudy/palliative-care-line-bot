# Weekly Report Test Suite Summary

This document summarizes the comprehensive test suite created for Sprint 3 Task 2: Mood and Pain Weekly Reports.

## Test Files Created

### 1. `tests/services/weeklyReportService.test.js`
Tests for the core weekly report generation service.

**Coverage:**
- ✅ Weekly report generation with pain and mood observations
- ✅ Handling empty/no observations gracefully
- ✅ Pain statistics calculation (average, max, min, trend)
- ✅ Pain trend detection (increasing, decreasing, stable)
- ✅ Error handling for missing patients
- ✅ FHIR query error handling
- ✅ Family member extraction with LINE User IDs
- ✅ LINE User ID extraction from extensions and identifiers
- ✅ Active patient retrieval

**Key Test Scenarios:**
- Full data scenario (pain + mood observations)
- No data scenario (empty observations)
- Partial data scenario (only pain or only mood)
- Error scenarios (FHIR failures, missing data)

### 2. `tests/utils/weeklyReportHelpers.test.js`
Tests for utility functions used in weekly report generation.

**Coverage:**
- ✅ Pain trend calculation (increasing/decreasing/stable)
- ✅ Pain statistics calculation
- ✅ Mood summary generation in Traditional Chinese
- ✅ Recommendation generation based on pain and mood
- ✅ Pain value extraction from FHIR Observation
- ✅ Mood value extraction from FHIR Observation
- ✅ Week range calculation

**Key Test Scenarios:**
- Trend detection with various data patterns
- Statistics with empty, partial, and full data
- Recommendation generation for high/low pain
- Date handling (Sunday week start)

### 3. `tests/utils/flexMessagesWeeklyReport.test.js`
Tests for Flex Message generation for weekly reports.

**Coverage:**
- ✅ Valid Flex Message structure
- ✅ Patient name and date range display
- ✅ Pain statistics display
- ✅ Pain trend chart generation
- ✅ Recommendations display
- ✅ Handling no data scenario
- ✅ Contact button inclusion
- ✅ Color coding for pain levels
- ✅ Date formatting

**Key Test Scenarios:**
- Full report with data
- Empty report (no observations)
- High pain scores with appropriate colors
- Increasing/decreasing trends

### 4. `tests/services/weeklyReportSchedulerService.test.js`
Tests for scheduled weekly report delivery.

**Coverage:**
- ✅ Sending reports to all active patients
- ✅ Handling patients without family members
- ✅ FHIR client initialization errors
- ✅ Individual patient error handling
- ✅ LINE message send failures
- ✅ Sending report for specific patient
- ✅ Partial send failures

**Key Test Scenarios:**
- Batch processing multiple patients
- Skipping patients with no family members
- Error recovery for individual failures
- LINE API error handling

### 5. `tests/routes/weeklyReport.test.js`
Tests for weekly report API endpoints.

**Coverage:**
- ✅ GET `/api/weekly-report/:patientId` endpoint
- ✅ POST `/api/weekly-report/generate` endpoint
- ✅ POST `/api/weekly-report/send` endpoint
- ✅ Query parameter handling (weekStartDate)
- ✅ Error responses (missing parameters, FHIR config)
- ✅ Integration with services

**Key Test Scenarios:**
- Successful report generation
- Missing required parameters
- FHIR configuration errors
- LINE message sending

### 6. `tests/services/fhirServiceObservation.test.js`
Tests for FHIR Observation query functions.

**Coverage:**
- ✅ Generic Observation query with filters
- ✅ Pain observation queries (LOINC 72514-3)
- ✅ Mood observation queries (LOINC 76513-1 and survey category)
- ✅ Date range filtering
- ✅ Category and code filtering
- ✅ Bundle response handling
- ✅ Error handling

**Key Test Scenarios:**
- Basic query functionality
- Filter combinations (category + date range)
- Empty responses
- Query errors

### 7. `tests/services/cronServiceWeeklyReport.test.js`
Tests for cron job scheduling.

**Coverage:**
- ✅ Cron expression validation (Sunday 8:00 PM)
- ✅ Timezone configuration (Asia/Taipei)
- ✅ Job execution
- ✅ Error handling in scheduled jobs
- ✅ Cron expression format validation

**Key Test Scenarios:**
- Valid cron expressions
- Invalid cron expressions
- Job execution and error handling

## Test Data Sources

All test data is based on real FHIR examples from `.docs/fhir-r4/`:
- `observation-example-pain.json` - Pain assessment examples
- `observation-example-mood.json` - Mood assessment examples
- `relatedperson-example-family.json` - Family member examples
- `careteam-example-family.json` - Care team examples
- `patient-example.json` - Patient examples

## Running the Tests

### Run all weekly report tests:
```bash
npm test -- tests/services/weeklyReportService.test.js
npm test -- tests/utils/weeklyReportHelpers.test.js
npm test -- tests/utils/flexMessagesWeeklyReport.test.js
npm test -- tests/services/weeklyReportSchedulerService.test.js
npm test -- tests/routes/weeklyReport.test.js
npm test -- tests/services/fhirServiceObservation.test.js
npm test -- tests/services/cronServiceWeeklyReport.test.js
```

### Run all tests with coverage:
```bash
npm run test:coverage
```

### Run specific test pattern:
```bash
npm test -- --testNamePattern="should generate weekly report"
```

## Test Coverage Areas

✅ **FHIR Observation Queries**
- Query with various filters (category, code, date range)
- Pain and mood specific queries
- Bundle response handling
- Error scenarios

✅ **Weekly Report Generation**
- Full data scenarios
- Empty data scenarios
- Partial data scenarios
- Error handling

✅ **Helper Utilities**
- Trend calculation algorithms
- Statistics calculations
- Text generation (mood summaries, recommendations)
- Data extraction from FHIR resources

✅ **Flex Message Generation**
- Message structure validation
- Data display correctness
- Handling edge cases (no data, high pain, etc.)
- UI elements (buttons, charts, colors)

✅ **Scheduling & Delivery**
- Cron job configuration
- Batch processing
- Error recovery
- LINE integration

✅ **API Endpoints**
- Request/response handling
- Parameter validation
- Error responses
- Service integration

## Mocking Strategy

- **FHIR Service**: Mocked to avoid external dependencies
- **LINE Service**: Mocked to avoid actual API calls
- **FHIR Client**: Mocked with controlled responses
- **Cron**: Uses real node-cron but with test schedules

## Notes

1. **FHIR Authentication**: Tests assume FHIR client is properly initialized. Actual authentication flow testing should be done separately.

2. **LINE User ID Mapping**: Tests verify extraction from extensions and identifiers, but actual FHIR server implementation may vary.

3. **Timezone**: Cron tests use Asia/Taipei timezone as specified in requirements.

4. **Test Data**: Uses sample data from `.docs/` directory, ensuring consistency with real FHIR structures.

## Future Enhancements

- Integration tests with mock FHIR server
- End-to-end tests with actual LINE API (sandbox)
- Performance tests for batch processing
- Load tests for concurrent report generation

