/**
 * FHIR Fallback Service Unit Tests
 * Phase 2.3: Comprehensive tests for fallback service
 * @module tests/services/fhirFallbackService.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import {
  isFhirServerAvailable,
  handleFhirRequiredFeature,
  createFallbackMessageWithOptions,
} from '../../src/services/fhirFallbackService.js';

// Mock logger
jest.mock('../../src/utils/logger.js', () => ({
  logError: jest.fn(),
}));

describe('FHIR Fallback Service (Phase 2.3)', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Restore original environment
    process.env = { ...originalEnv };
  });

  describe('isFhirServerAvailable', () => {
    it('should return false when FHIR_SERVER_URL is not set', async () => {
      delete process.env.FHIR_SERVER_URL;
      delete process.env.FHIR_CLIENT_ID;

      const result = await isFhirServerAvailable();
      expect(result).toBe(false);
    });

    it('should return false when FHIR_CLIENT_ID is not set', async () => {
      process.env.FHIR_SERVER_URL = 'https://test.fhir.server';
      delete process.env.FHIR_CLIENT_ID;

      const result = await isFhirServerAvailable();
      expect(result).toBe(false);
    });

    it('should return false when FHIR_SERVER_URL contains placeholder', async () => {
      process.env.FHIR_SERVER_URL = 'https://your-fhir-server.com';
      process.env.FHIR_CLIENT_ID = 'test-client-id';

      const result = await isFhirServerAvailable();
      expect(result).toBe(false);
    });

    it('should return false when FHIR_CLIENT_ID contains placeholder', async () => {
      process.env.FHIR_SERVER_URL = 'https://test.fhir.server';
      process.env.FHIR_CLIENT_ID = 'your_fhir_client_id';

      const result = await isFhirServerAvailable();
      expect(result).toBe(false);
    });

    it('should return true when both are properly configured', async () => {
      process.env.FHIR_SERVER_URL = 'https://test.fhir.server';
      process.env.FHIR_CLIENT_ID = 'test-client-id';

      const result = await isFhirServerAvailable();
      expect(result).toBe(true);
    });

    it('should perform health check when checkHealth option is true', async () => {
      process.env.FHIR_SERVER_URL = 'https://test.fhir.server';
      process.env.FHIR_CLIENT_ID = 'test-client-id';

      // Mock fetch for health check
      global.fetch = jest.fn(() =>
        Promise.resolve({
          ok: true,
          status: 200,
        })
      );

      const result = await isFhirServerAvailable({ checkHealth: true });
      expect(result).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('.well-known/smart-configuration'),
        expect.any(Object)
      );

      delete global.fetch;
    });

    it('should return false when health check fails', async () => {
      process.env.FHIR_SERVER_URL = 'https://test.fhir.server';
      process.env.FHIR_CLIENT_ID = 'test-client-id';

      // Mock fetch to fail
      global.fetch = jest.fn(() =>
        Promise.reject(new Error('Network error'))
      );

      const result = await isFhirServerAvailable({ checkHealth: true });
      expect(result).toBe(false);

      delete global.fetch;
    });

    it('should return false when health check times out', async () => {
      process.env.FHIR_SERVER_URL = 'https://test.fhir.server';
      process.env.FHIR_CLIENT_ID = 'test-client-id';

      // Mock fetch to timeout
      global.fetch = jest.fn(() =>
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Timeout')), 6000);
        })
      );

      const result = await isFhirServerAvailable({ checkHealth: true });
      expect(result).toBe(false);

      delete global.fetch;
    }, 10000); // Increase timeout to 10 seconds
  });

  describe('handleFhirRequiredFeature', () => {
    it('should return unavailable when FHIR server is not configured', async () => {
      delete process.env.FHIR_SERVER_URL;
      delete process.env.FHIR_CLIENT_ID;

      const result = await handleFhirRequiredFeature('user-123', '生成週報');

      expect(result.available).toBe(false);
      expect(result.reason).toBe('fhir_unavailable');
      expect(result.message).toBeDefined();
      expect(result.fallbackOptions).toBeDefined();
    });

    it('should return available when FHIR is properly configured', async () => {
      process.env.FHIR_SERVER_URL = 'https://test.fhir.server';
      process.env.FHIR_CLIENT_ID = 'test-client-id';

      const result = await handleFhirRequiredFeature('user-123', '生成週報', {
        checkUserAuthorization: false,
      });

      expect(result.available).toBe(true);
      expect(result.reason).toBeNull();
      expect(result.message).toBeNull();
      expect(result.fallbackOptions).toBeNull();
    });

    it('should return fallback message with correct structure', async () => {
      delete process.env.FHIR_SERVER_URL;

      const result = await handleFhirRequiredFeature('user-123', '生成週報');

      expect(result.message).toBeDefined();
      expect(result.message.type).toBe('flex');
      expect(result.message.altText).toBeDefined();
      expect(result.message.contents).toBeDefined();
    });

    it('should include feature name in fallback message', async () => {
      delete process.env.FHIR_SERVER_URL;

      const result = await handleFhirRequiredFeature('user-123', '生成週報');
      const messageStr = JSON.stringify(result.message);

      expect(messageStr).toContain('生成週報');
    });

    it('should provide fallback options', async () => {
      delete process.env.FHIR_SERVER_URL;

      const result = await handleFhirRequiredFeature('user-123', '生成週報');

      expect(result.fallbackOptions).toBeDefined();
      expect(Array.isArray(result.fallbackOptions)).toBe(true);
      expect(result.fallbackOptions.length).toBeGreaterThan(0);
    });

    it('should include "稍後再試" in fallback options', async () => {
      delete process.env.FHIR_SERVER_URL;

      const result = await handleFhirRequiredFeature('user-123', '生成週報');

      const hasRetryOption = result.fallbackOptions.some(
        opt => opt.label.includes('稍後再試') || opt.label.includes('再試')
      );
      expect(hasRetryOption).toBe(true);
    });

    it('should include "使用其他功能" in fallback options', async () => {
      delete process.env.FHIR_SERVER_URL;

      const result = await handleFhirRequiredFeature('user-123', '生成週報');

      const hasOtherOption = result.fallbackOptions.some(
        opt => opt.label.includes('其他功能') || opt.label.includes('其他')
      );
      expect(hasOtherOption).toBe(true);
    });

    it('should provide feature-specific fallback options for clinical conditions', async () => {
      delete process.env.FHIR_SERVER_URL;

      const result = await handleFhirRequiredFeature('user-123', '查看臨床條件');

      const hasManualOption = result.fallbackOptions.some(
        opt => opt.label.includes('手動') || opt.label.includes('輸入')
      );
      expect(hasManualOption).toBe(true);
    });

    it('should provide feature-specific fallback options for weekly reports', async () => {
      delete process.env.FHIR_SERVER_URL;

      const result = await handleFhirRequiredFeature('user-123', '生成週報');

      const hasBasicInfoOption = result.fallbackOptions.some(
        opt => opt.label.includes('基本') || opt.label.includes('資訊')
      );
      expect(hasBasicInfoOption).toBe(true);
    });

    it('should handle different feature names correctly', async () => {
      delete process.env.FHIR_SERVER_URL;

      const features = [
        '查看臨床條件',
        '生成週報',
        '醫療資料查詢',
        '查看診斷資料',
      ];

      for (const featureName of features) {
        const result = await handleFhirRequiredFeature('user-123', featureName);
        expect(result.available).toBe(false);
        expect(result.message).toBeDefined();
        const messageStr = JSON.stringify(result.message);
        expect(messageStr).toContain(featureName);
      }
    });
  });

  describe('createFallbackMessageWithOptions', () => {
    it('should create fallback message with options', () => {
      const fallbackOptions = [
        {
          label: '稍後再試',
          action: {
            type: 'postback',
            data: JSON.stringify({ action: 'retry' }),
          },
        },
        {
          label: '使用其他功能',
          action: {
            type: 'postback',
            data: JSON.stringify({ action: 'show_menu' }),
          },
        },
      ];

      const message = createFallbackMessageWithOptions(
        '生成週報',
        'fhir_unavailable',
        fallbackOptions
      );

      expect(message).toBeDefined();
      expect(message.type).toBe('flex');
      expect(message.contents.footer).toBeDefined();
      
      // Check that options are added as buttons
      const buttons = message.contents.footer.contents.filter(
        item => item.type === 'button'
      );
      expect(buttons.length).toBeGreaterThanOrEqual(fallbackOptions.length);
    });

    it('should handle empty fallback options', () => {
      const message = createFallbackMessageWithOptions(
        '生成週報',
        'fhir_unavailable',
        []
      );

      expect(message).toBeDefined();
      expect(message.type).toBe('flex');
    });

    it('should handle null fallback options', () => {
      const message = createFallbackMessageWithOptions(
        '生成週報',
        'fhir_unavailable',
        null
      );

      expect(message).toBeDefined();
      expect(message.type).toBe('flex');
    });

    it('should create message for user_not_authorized reason', () => {
      const message = createFallbackMessageWithOptions(
        '生成週報',
        'user_not_authorized',
        []
      );

      expect(message).toBeDefined();
      const messageStr = JSON.stringify(message);
      expect(messageStr).toContain('授權');
    });

    it('should create message for fhir_unavailable reason', () => {
      const message = createFallbackMessageWithOptions(
        '生成週報',
        'fhir_unavailable',
        []
      );

      expect(message).toBeDefined();
      const messageStr = JSON.stringify(message);
      expect(messageStr).toContain('無法使用');
    });
  });
});

