# Cron Service Weekly Report Test - Timeout Issue Investigation

**Date:** 2025-12-24  
**Test File:** `tests/services/cronServiceWeeklyReport.test.js`  
**Issue:** Test `should execute scheduled job callback` timing out (exceeding 6000ms)

## Current Test Implementation

```javascript
it('should execute scheduled job callback', (done) => {
  let callbackExecuted = false;
  const mockCallback = jest.fn(() => {
    if (!callbackExecuted) {
      callbackExecuted = true;
      cronJob.stop();
      expect(callbackExecuted).toBe(true);
      done();
    }
  });

  // Schedule to run every second (for testing)
  const testCronExpression = '* * * * * *'; // Every second
  cronJob = cron.schedule(testCronExpression, mockCallback, {
    scheduled: true,
    timezone: 'Asia/Taipei',
  });

  // Wait for job to run (but set a timeout to prevent hanging)
  setTimeout(() => {
    if (cronJob) {
      cronJob.stop();
    }
    if (!callbackExecuted) {
      done(new Error('Cron job callback did not execute within timeout'));
    }
  }, 2500);
}, 6000);
```

## Root Cause Analysis

### Issue 1: Race Condition with `done()` Callback

**Problem:**
- Both the cron callback and the setTimeout can potentially call `done()`
- Even with the `callbackExecuted` guard, there's a race condition window
- If `done()` is called twice, Jest throws: `Error: done() called multiple times`

**Scenario:**
1. Cron job fires at ~1000ms
2. Callback sets `callbackExecuted = true` and calls `done()`
3. setTimeout fires at 2500ms, checks `callbackExecuted` (should be true now)
4. But if there's any async delay, the setTimeout might check before the callback completes

**Current Status:** The guard `if (!callbackExecuted)` should prevent this, but it's not foolproof.

### Issue 2: Cron Expression Format with Timezone

**Problem:**
- Using `* * * * * *` (6 fields with seconds) with `timezone: 'Asia/Taipei'`
- node-cron may have timing issues with timezone conversion for second-precision expressions
- The job might not fire exactly when expected, causing delays

**Investigation Needed:**
- Verify if node-cron v3.0.3 properly handles second-precision cron expressions with timezones
- Test if the job fires reliably within 2.5 seconds

### Issue 3: Timing Sensitivity

**Problem:**
- Test waits only 2.5 seconds for a job that should fire "every second"
- If the cron job doesn't fire within the first second (due to scheduling delay), the test might fail
- System load or timing precision could cause delays

### Issue 4: No Guarantee of Execution Order

**Problem:**
- The setTimeout runs independently of the cron job
- If the cron job fires exactly at 2500ms, both might execute simultaneously
- No proper synchronization mechanism

## Test Execution Results

**Current Status:** Test is currently PASSING (as of investigation)
- Execution time: ~1003ms (successful)
- This suggests the issue might be:
  1. Intermittent (race condition that doesn't always occur)
  2. Environment-specific (timing differences)
  3. Already fixed (though code hasn't changed)

## Recommended Solutions

### Solution 1: Use Promise-Based Approach (Recommended)

Replace the `done` callback pattern with async/await and Promises:

```javascript
it('should execute scheduled job callback', async () => {
  return new Promise((resolve, reject) => {
    let callbackExecuted = false;
    const mockCallback = jest.fn(() => {
      if (!callbackExecuted) {
        callbackExecuted = true;
        cronJob.stop();
        expect(callbackExecuted).toBe(true);
        resolve();
      }
    });

    const testCronExpression = '* * * * * *'; // Every second
    cronJob = cron.schedule(testCronExpression, mockCallback, {
      scheduled: true,
      timezone: 'Asia/Taipei',
    });

    // Fallback timeout
    setTimeout(() => {
      if (cronJob) {
        cronJob.stop();
      }
      if (!callbackExecuted) {
        reject(new Error('Cron job callback did not execute within timeout'));
      }
    }, 2500);
  });
}, 6000);
```

### Solution 2: Add Proper Synchronization

Use a flag and ensure `done()` is only called once:

```javascript
it('should execute scheduled job callback', (done) => {
  let callbackExecuted = false;
  let doneCalled = false;
  
  const safeDone = (error) => {
    if (!doneCalled) {
      doneCalled = true;
      if (error) {
        done(error);
      } else {
        done();
      }
    }
  };

  const mockCallback = jest.fn(() => {
    if (!callbackExecuted) {
      callbackExecuted = true;
      cronJob.stop();
      expect(callbackExecuted).toBe(true);
      safeDone();
    }
  });

  const testCronExpression = '* * * * * *';
  cronJob = cron.schedule(testCronExpression, mockCallback, {
    scheduled: true,
    timezone: 'Asia/Taipei',
  });

  setTimeout(() => {
    if (cronJob) {
      cronJob.stop();
    }
    if (!callbackExecuted) {
      safeDone(new Error('Cron job callback did not execute within timeout'));
    }
  }, 2500);
}, 6000);
```

### Solution 3: Use Immediate Execution for Testing

Trigger the cron job immediately after scheduling for faster test execution:

```javascript
it('should execute scheduled job callback', (done) => {
  let callbackExecuted = false;
  const mockCallback = jest.fn(() => {
    callbackExecuted = true;
    cronJob.stop();
    expect(callbackExecuted).toBe(true);
    done();
  });

  // Use a faster cron expression or trigger manually
  const testCronExpression = '* * * * * *'; // Every second
  cronJob = cron.schedule(testCronExpression, mockCallback, {
    scheduled: true,
    timezone: 'Asia/Taipei',
  });

  // Manually trigger once for immediate execution
  cronJob.now();

  // Fallback timeout
  setTimeout(() => {
    if (cronJob) {
      cronJob.stop();
    }
    if (!callbackExecuted) {
      done(new Error('Cron job callback did not execute within timeout'));
    }
  }, 2500);
}, 6000);
```

### Solution 4: Remove Timezone for Test (If Not Critical)

If timezone testing is covered elsewhere, remove it for this specific test:

```javascript
it('should execute scheduled job callback', (done) => {
  // ... same as current implementation but without timezone option
  cronJob = cron.schedule(testCronExpression, mockCallback, {
    scheduled: true,
    // timezone: 'Asia/Taipei', // Remove for faster, more reliable test
  });
  // ...
}, 6000);
```

## Recommendation

**Preferred Solution:** Solution 1 (Promise-based approach) combined with Solution 2 (safeDone wrapper)

**Reasons:**
1. More modern and cleaner code
2. Better error handling
3. Prevents race conditions with proper synchronization
4. Easier to understand and maintain
5. Aligns with Jest best practices

## Additional Improvements

1. **Increase timeout buffer**: Change setTimeout from 2500ms to 3000ms to give more room
2. **Add logging for debugging**: Log when callback fires vs when timeout fires
3. **Test cron job status**: Verify `cronJob.running` is true before waiting
4. **Consider using `jest.useFakeTimers()`**: For more deterministic timing tests

## Related Issues

- Similar pattern exists in `should handle errors in scheduled job callback gracefully` test (line 78)
- Both tests should be updated together for consistency

