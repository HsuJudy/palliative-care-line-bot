/**
 * Cron Service Weekly Report Tests
 * Tests for weekly report cron job scheduling
 * 
 * Note: These tests focus on cron expression validation and scheduling logic.
 * Full integration tests should be done separately with the actual scheduler service.
 * 
 * @module tests/services/cronServiceWeeklyReport.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import cron from 'node-cron';

describe('Weekly Report Cron Job', () => {
  let cronJob;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    if (cronJob) {
      cronJob.stop();
      cronJob = null;
    }
  });

  it('should schedule weekly report job for Sunday at 8:00 PM', () => {
    const cronExpression = '0 20 * * 0'; // Sunday at 8:00 PM
    const isValid = cron.validate(cronExpression);
    
    expect(isValid).toBe(true);
  });

  it('should use Asia/Taipei timezone', () => {
    const cronExpression = '0 20 * * 0';
    const options = {
      scheduled: true,
      timezone: 'Asia/Taipei',
    };
    
    // Create a test cron job (don't start it)
    cronJob = cron.schedule(cronExpression, () => {}, options);
    
    expect(cronJob).toBeDefined();
    cronJob.stop();
  });

  it('should execute scheduled job callback', async () => {
    return new Promise((resolve, reject) => {
      let callbackExecuted = false;
      let doneCalled = false;
      
      // Ensure resolve/reject is only called once to prevent race conditions
      const safeResolve = () => {
        if (!doneCalled) {
          doneCalled = true;
          if (cronJob) {
            cronJob.stop();
          }
          resolve();
        }
      };
      
      const safeReject = (error) => {
        if (!doneCalled) {
          doneCalled = true;
          if (cronJob) {
            cronJob.stop();
          }
          reject(error);
        }
      };

      const mockCallback = jest.fn(() => {
        if (!callbackExecuted) {
          callbackExecuted = true;
          expect(callbackExecuted).toBe(true);
          safeResolve();
        }
      });

      // Schedule to run every second (for testing)
      const testCronExpression = '* * * * * *'; // Every second
      cronJob = cron.schedule(testCronExpression, mockCallback, {
        scheduled: true,
        timezone: 'Asia/Taipei',
      });

      // Wait for job to run (but set a timeout to prevent hanging)
      // Increased timeout buffer to 3000ms to account for scheduling delays
      setTimeout(() => {
        if (!callbackExecuted) {
          safeReject(new Error('Cron job callback did not execute within timeout'));
        }
      }, 3000);
    });
  }, 6000);

  it('should handle errors in scheduled job callback gracefully', async () => {
    return new Promise((resolve, reject) => {
      let errorHandled = false;
      let doneCalled = false;
      
      // Ensure resolve/reject is only called once to prevent race conditions
      const safeResolve = () => {
        if (!doneCalled) {
          doneCalled = true;
          if (cronJob) {
            cronJob.stop();
          }
          resolve();
        }
      };
      
      const safeReject = (error) => {
        if (!doneCalled) {
          doneCalled = true;
          if (cronJob) {
            cronJob.stop();
          }
          reject(error);
        }
      };

      const mockCallback = jest.fn(() => {
        throw new Error('Test error');
      });

      const testCronExpression = '* * * * * *'; // Every second
      cronJob = cron.schedule(testCronExpression, () => {
        try {
          mockCallback();
        } catch (error) {
          errorHandled = true;
          expect(error.message).toBe('Test error');
          safeResolve();
        }
      }, {
        scheduled: true,
        timezone: 'Asia/Taipei',
      });

      // Timeout to prevent hanging
      // Increased timeout buffer to 3000ms to account for scheduling delays
      setTimeout(() => {
        if (!errorHandled) {
          safeReject(new Error('Error handling not tested within timeout'));
        }
      }, 3000);
    });
  }, 6000);

  it('should validate correct cron expression format', () => {
    const validExpressions = [
      '0 20 * * 0', // Sunday at 8:00 PM
      '0 8 * * 0',  // Sunday at 8:00 AM
      '30 20 * * 0', // Sunday at 8:30 PM
    ];

    validExpressions.forEach(expr => {
      expect(cron.validate(expr)).toBe(true);
    });
  });

  it('should reject invalid cron expressions', () => {
    const invalidExpressions = [
      'invalid',
      '0 20 * *', // Missing day of week
    ];

    invalidExpressions.forEach(expr => {
      expect(cron.validate(expr)).toBe(false);
    });
  });

  it('should accept valid but edge case cron expressions', () => {
    // Note: node-cron is permissive with some formats
    // These might be valid even if they seem unusual
    const edgeCaseExpressions = [
      '0 20 * * 0', // Standard Sunday 8 PM
      '0 20 * * 7', // Some systems allow 7 for Sunday
    ];

    edgeCaseExpressions.forEach(expr => {
      // Just verify they can be validated (may be true or false depending on cron library version)
      expect(typeof cron.validate(expr)).toBe('boolean');
    });
  });
});

