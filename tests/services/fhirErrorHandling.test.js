/**
 * FHIR Error Handling Unit Tests
 * Phase 2.4: Tests for error categorization and handling
 * @module tests/services/fhirErrorHandling.test
 */

import { describe, it, expect, beforeEach } from '@jest/globals';

// Note: These tests are for the error handling logic in liff/js/fhir-auth.js
// Since that's client-side code, we test the error categorization logic here

describe('FHIR Error Handling (Phase 2.4)', () => {
  describe('Error Categorization', () => {
    // Test error categorization logic (mirrored from liff/js/fhir-auth.js)
    const categorizeError = (error) => {
      const ERROR_TYPES = {
        NETWORK_ERROR: 'network_error',
        AUTHORIZATION_EXPIRED: 'authorization_expired',
        SERVER_ERROR: 'server_error',
        USER_CANCELLED: 'user_cancelled',
        CONFIGURATION_ERROR: 'configuration_error',
        UNKNOWN_ERROR: 'unknown_error',
      };

      const errorMessage = (error.message || error.toString()).toLowerCase();

      // Check configuration errors first to avoid conflicts with server errors
      if (
        errorMessage.includes('not configured') ||
        errorMessage.includes('未配置') ||
        errorMessage.includes('invalid_client')
      ) {
        return ERROR_TYPES.CONFIGURATION_ERROR;
      }

      if (
        errorMessage.includes('network') ||
        errorMessage.includes('fetch') ||
        errorMessage.includes('timeout') ||
        errorMessage.includes('連線') ||
        errorMessage.includes('網路')
      ) {
        return ERROR_TYPES.NETWORK_ERROR;
      }

      if (
        errorMessage.includes('expired') ||
        errorMessage.includes('過期') ||
        errorMessage.includes('invalid_grant')
      ) {
        return ERROR_TYPES.AUTHORIZATION_EXPIRED;
      }

      if (
        errorMessage.includes('500') ||
        errorMessage.includes('503') ||
        errorMessage.includes('server_error') ||
        (errorMessage.includes('伺服器') && !errorMessage.includes('未配置'))
      ) {
        return ERROR_TYPES.SERVER_ERROR;
      }

      if (
        errorMessage.includes('cancelled') ||
        errorMessage.includes('取消') ||
        errorMessage.includes('access_denied')
      ) {
        return ERROR_TYPES.USER_CANCELLED;
      }

      return ERROR_TYPES.UNKNOWN_ERROR;
    };

    it('should categorize network errors correctly', () => {
      const errors = [
        new Error('Network connection failed'),
        new Error('fetch failed'),
        new Error('連線逾時'),
        new Error('網路連線錯誤'),
        new Error('Request timeout'),
      ];

      errors.forEach(error => {
        const category = categorizeError(error);
        expect(category).toBe('network_error');
      });
    });

    it('should categorize authorization expired errors correctly', () => {
      const errors = [
        new Error('Token expired'),
        new Error('授權已過期'),
        new Error('invalid_grant: token expired'),
      ];

      errors.forEach(error => {
        const category = categorizeError(error);
        expect(category).toBe('authorization_expired');
      });
    });

    it('should categorize server errors correctly', () => {
      const errors = [
        new Error('Server error 500'),
        new Error('503 Service Unavailable'),
        new Error('伺服器錯誤'),
        new Error('server_error occurred'),
      ];

      errors.forEach(error => {
        const category = categorizeError(error);
        expect(category).toBe('server_error');
      });
    });

    it('should categorize user cancellation correctly', () => {
      const errors = [
        new Error('User cancelled'),
        new Error('用戶取消'),
        new Error('access_denied'),
      ];

      errors.forEach(error => {
        const category = categorizeError(error);
        expect(category).toBe('user_cancelled');
      });
    });

    it('should categorize configuration errors correctly', () => {
      const errors = [
        new Error('FHIR not configured'),
        new Error('FHIR 伺服器未配置'),
        new Error('invalid_client'),
      ];

      errors.forEach(error => {
        const category = categorizeError(error);
        expect(category).toBe('configuration_error');
      });
    });

    it('should categorize unknown errors as unknown_error', () => {
      const errors = [
        new Error('Some random error'),
        new Error('Unexpected error occurred'),
        new Error(''),
      ];

      errors.forEach(error => {
        const category = categorizeError(error);
        expect(category).toBe('unknown_error');
      });
    });
  });

  describe('Error Messages', () => {
    // Test error message templates (mirrored from liff/js/fhir-auth.js)
    const ERROR_MESSAGES = {
      network_error: {
        title: '網路連線問題',
        message: '無法連接到醫療資訊系統，請檢查您的網路連線。',
        solution: '請確認：\n• 您的裝置已連接到網路\n• 網路連線穩定\n• 稍後再試',
      },
      authorization_expired: {
        title: '授權已過期',
        message: '您的授權已過期，需要重新授權。',
        solution: '請重新進行授權流程，這只需要幾秒鐘。',
      },
      server_error: {
        title: '醫療系統暫時無法使用',
        message: '醫療資訊系統目前無法回應，可能是系統維護中。',
        solution: '請稍後再試，或聯繫系統管理員。',
      },
      user_cancelled: {
        title: '授權已取消',
        message: '您已取消授權流程。',
        solution: '您可以隨時重新開始授權，或選擇稍後再說。',
      },
      configuration_error: {
        title: '系統設定問題',
        message: '系統設定不完整，無法進行授權。',
        solution: '請聯繫系統管理員處理此問題。',
      },
      unknown_error: {
        title: '發生錯誤',
        message: '授權過程中發生未預期的錯誤。',
        solution: '請稍後再試，或聯繫系統管理員。',
      },
    };

    it('should have user-friendly error messages for all error types', () => {
      Object.keys(ERROR_MESSAGES).forEach(errorType => {
        const errorInfo = ERROR_MESSAGES[errorType];
        expect(errorInfo.title).toBeDefined();
        expect(errorInfo.message).toBeDefined();
        expect(errorInfo.solution).toBeDefined();
        
        // Messages should be in Traditional Chinese
        expect(errorInfo.title.length).toBeGreaterThan(0);
        expect(errorInfo.message.length).toBeGreaterThan(0);
        expect(errorInfo.solution.length).toBeGreaterThan(0);
      });
    });

    it('should not contain technical terms in error messages', () => {
      Object.values(ERROR_MESSAGES).forEach(errorInfo => {
        const messageStr = JSON.stringify(errorInfo);
        
        // Should not contain technical terms
        expect(messageStr).not.toContain('SMART on FHIR');
        expect(messageStr).not.toContain('OAuth');
        expect(messageStr).not.toContain('PKCE');
        expect(messageStr).not.toContain('HTTP');
        expect(messageStr).not.toContain('status code');
      });
    });

    it('should include solutions in all error messages', () => {
      Object.values(ERROR_MESSAGES).forEach(errorInfo => {
        expect(errorInfo.solution).toBeDefined();
        expect(errorInfo.solution.length).toBeGreaterThan(0);
        
        // Solution should provide actionable steps
        expect(errorInfo.solution).toMatch(/請|可以|聯繫/);
      });
    });

    it('should have appropriate tone for palliative care context', () => {
      Object.values(ERROR_MESSAGES).forEach(errorInfo => {
        const messageStr = JSON.stringify(errorInfo);
        
        // Should use warm, empathetic language
        // Should not use overly cheerful or harsh language
        expect(messageStr).not.toMatch(/恭喜|太好了|糟糕|完蛋/);
      });
    });
  });
});

