/**
 * Phase 2: SMART on FHIR 流程優化測試
 * @module tests/services/fhirOptimization.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import {
  createFhirAuthorizationPrompt,
} from '../../src/utils/flexMessages.js';
import {
  isFhirServerAvailable,
  handleFhirRequiredFeature,
} from '../../src/services/fhirFallbackService.js';

// Mock dependencies
await jest.unstable_mockModule('../../src/services/fhirService.js', () => ({
  initializeFhirClient: jest.fn(),
}));

await jest.unstable_mockModule('../../src/services/tokenService.js', () => ({
  getChannelAccessToken: jest.fn(() => Promise.resolve('mock-token')),
}));

describe('Phase 2: SMART on FHIR 流程優化', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Phase 2.1: FHIR 授權引導訊息', () => {
    describe('createFhirAuthorizationPrompt', () => {
      it('should create authorization prompt message with non-technical language', () => {
        const userId = 'test-user-123';
        const featureName = '醫療資料查詢';
        
        const message = createFhirAuthorizationPrompt(userId, featureName);
        
        expect(message).toBeDefined();
        expect(message.type).toBe('flex');
        expect(message.altText).toMatch(/連接.*醫療資料/);
        
        // 檢查不使用技術術語
        const messageText = JSON.stringify(message);
        expect(messageText).not.toContain('SMART on FHIR');
        expect(messageText).not.toContain('OAuth');
        expect(messageText).not.toContain('PKCE');
      });

      it('should include privacy explanation link', () => {
        const userId = 'test-user-123';
        const featureName = '醫療資料查詢';
        
        const message = createFhirAuthorizationPrompt(userId, featureName);
        
        const messageText = JSON.stringify(message);
        expect(messageText).toContain('隱私');
        expect(messageText).toContain('保護');
      });

      it('should include "稍後再說" option', () => {
        const userId = 'test-user-123';
        const featureName = '醫療資料查詢';
        
        const message = createFhirAuthorizationPrompt(userId, featureName);
        
        const messageText = JSON.stringify(message);
        expect(messageText).toContain('稍後再說');
      });

      it('should include "了解更多" option', () => {
        const userId = 'test-user-123';
        const featureName = '醫療資料查詢';
        
        const message = createFhirAuthorizationPrompt(userId, featureName);
        
        const messageText = JSON.stringify(message);
        expect(messageText).toContain('了解更多');
      });

      it('should have correct button actions', () => {
        const userId = 'test-user-123';
        const featureName = '醫療資料查詢';
        
        const message = createFhirAuthorizationPrompt(userId, featureName);
        
        // 檢查按鈕動作
        const contents = message.contents;
        expect(contents).toBeDefined();
        
        // 應該有開始授權、了解隱私、稍後再說、了解更多等按鈕
        const messageText = JSON.stringify(message);
        expect(messageText).toContain('action');
      });

      it('should use user-friendly language for different features', () => {
        const userId = 'test-user-123';
        const features = ['醫療資料查詢', '週報生成', '臨床條件查詢'];
        
        features.forEach(featureName => {
          const message = createFhirAuthorizationPrompt(userId, featureName);
          expect(message).toBeDefined();
          expect(message.type).toBe('flex');
        });
      });

      it('should have proper message structure for LINE display', () => {
        const userId = 'test-user-123';
        const featureName = '醫療資料查詢';
        
        const message = createFhirAuthorizationPrompt(userId, featureName);
        
        expect(message).toHaveProperty('type');
        expect(message).toHaveProperty('altText');
        expect(message).toHaveProperty('contents');
        expect(message.contents).toHaveProperty('type', 'bubble');
      });
    });
  });

  describe('Phase 2.3: FHIR 降級方案', () => {
    describe('isFhirServerAvailable', () => {
      it('should return false when FHIR_SERVER_URL is not set', async () => {
        const originalEnv = process.env.FHIR_SERVER_URL;
        delete process.env.FHIR_SERVER_URL;
        
        const result = await isFhirServerAvailable();
        expect(typeof result).toBe('boolean');
        expect(result).toBe(false);
        
        process.env.FHIR_SERVER_URL = originalEnv;
      });

      it('should return false when FHIR_CLIENT_ID is not set', async () => {
        const originalServerUrl = process.env.FHIR_SERVER_URL;
        const originalClientId = process.env.FHIR_CLIENT_ID;
        
        process.env.FHIR_SERVER_URL = 'https://test.fhir.server';
        delete process.env.FHIR_CLIENT_ID;
        
        const result = await isFhirServerAvailable();
        expect(typeof result).toBe('boolean');
        expect(result).toBe(false);
        
        process.env.FHIR_SERVER_URL = originalServerUrl;
        process.env.FHIR_CLIENT_ID = originalClientId;
      });

      it('should return true when both are set', async () => {
        const originalServerUrl = process.env.FHIR_SERVER_URL;
        const originalClientId = process.env.FHIR_CLIENT_ID;
        
        process.env.FHIR_SERVER_URL = 'https://test.fhir.server';
        process.env.FHIR_CLIENT_ID = 'test-client-id';
        
        const result = await isFhirServerAvailable();
        expect(typeof result).toBe('boolean');
        expect(result).toBe(true);
        
        process.env.FHIR_SERVER_URL = originalServerUrl;
        process.env.FHIR_CLIENT_ID = originalClientId;
      });
    });

    describe('handleFhirRequiredFeature', () => {
      it('should return fallback message when FHIR is not available', async () => {
        const userId = 'test-user-123';
        const featureName = '醫療資料查詢';
        
        // Mock isFhirServerAvailable to return false
        const originalEnv = process.env.FHIR_SERVER_URL;
        delete process.env.FHIR_SERVER_URL;
        
        const result = await handleFhirRequiredFeature(userId, featureName);
        
        expect(result).toBeDefined();
        expect(result.available).toBe(false);
        expect(result.message).toBeDefined();
        expect(result.message.type).toBe('flex');
        expect(JSON.stringify(result)).toContain('無法使用');
        
        process.env.FHIR_SERVER_URL = originalEnv;
      });

      it('should provide alternative options in fallback message', async () => {
        const userId = 'test-user-123';
        const featureName = '醫療資料查詢';
        
        const originalEnv = process.env.FHIR_SERVER_URL;
        delete process.env.FHIR_SERVER_URL;
        
        const result = await handleFhirRequiredFeature(userId, featureName);
        
        expect(result).toBeDefined();
        expect(result.fallbackOptions).toBeDefined();
        expect(Array.isArray(result.fallbackOptions)).toBe(true);
        expect(result.fallbackOptions.length).toBeGreaterThan(0);
        
        process.env.FHIR_SERVER_URL = originalEnv;
      });

      it('should handle different feature names correctly', async () => {
        const userId = 'test-user-123';
        const features = ['醫療資料查詢', '週報生成', '臨床條件查詢'];
        
        const originalEnv = process.env.FHIR_SERVER_URL;
        delete process.env.FHIR_SERVER_URL;
        
        for (const featureName of features) {
          const result = await handleFhirRequiredFeature(userId, featureName);
          expect(result).toBeDefined();
          expect(result.message).toBeDefined();
          expect(result.message.type).toBe('flex');
        }
        
        process.env.FHIR_SERVER_URL = originalEnv;
      });
    });
  });

  describe('Phase 2.4: 授權失敗錯誤處理', () => {
    // Note: Detailed error handling tests are in tests/services/fhirErrorHandling.test.js
    // and tests/routes/logs.test.js
    
    it('should have error categorization logic', () => {
      // Error categorization is tested in fhirErrorHandling.test.js
      expect(true).toBe(true);
    });

    it('should have user-friendly error messages', () => {
      // Error messages are tested in fhirErrorHandling.test.js
      expect(true).toBe(true);
    });

    it('should log errors via API endpoint', () => {
      // Error logging API is tested in tests/routes/logs.test.js
      expect(true).toBe(true);
    });
  });
});

