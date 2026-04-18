/**
 * FHIR Authorization Flex Messages Unit Tests
 * Phase 2.1: Comprehensive tests for createFhirAuthorizationPrompt
 * @module tests/utils/flexMessagesFhirAuth.test
 */

import { describe, it, expect, beforeEach } from '@jest/globals';
import { createFhirAuthorizationPrompt } from '../../src/utils/flexMessages.js';

describe('FHIR Authorization Flex Messages (Phase 2.1)', () => {
  const testUserId = 'test-user-123';
  const testLiffUrl = 'https://liff.line.me/1234567890';
  const testPrivacyUrl = 'https://example.com/privacy';

  describe('createFhirAuthorizationPrompt', () => {
    it('should create a valid Flex Message structure', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl
      );

      expect(message).toBeDefined();
      expect(message.type).toBe('flex');
      expect(message.altText).toBeDefined();
      expect(message.contents).toBeDefined();
      expect(message.contents.type).toBe('bubble');
    });

    it('should use non-technical language (no SMART on FHIR, OAuth, PKCE)', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl
      );

      const messageStr = JSON.stringify(message);
      
      // Should NOT contain technical terms
      expect(messageStr).not.toContain('SMART on FHIR');
      expect(messageStr).not.toContain('SMART');
      expect(messageStr).not.toContain('OAuth');
      expect(messageStr).not.toContain('PKCE');
      expect(messageStr).not.toContain('OAuth2');
      
      // Should contain user-friendly terms
      expect(messageStr).toContain('連接');
      expect(messageStr).toContain('醫療資料');
    });

    it('should include privacy protection link', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl,
        testPrivacyUrl
      );

      const messageStr = JSON.stringify(message);
      expect(messageStr).toContain('隱私');
      expect(messageStr).toContain('保護');
      
      // Check for privacy button
      const footer = message.contents.footer;
      expect(footer).toBeDefined();
      const privacyButton = footer.contents.find(
        btn => btn.action && btn.action.label && btn.action.label.includes('隱私')
      );
      expect(privacyButton).toBeDefined();
    });

    it('should include "稍後再說" option', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl
      );

      const messageStr = JSON.stringify(message);
      expect(messageStr).toContain('稍後再說');
      
      // Check for "稍後再說" button - search recursively in footer contents
      const footer = message.contents.footer;
      expect(footer).toBeDefined();
      expect(footer.contents).toBeDefined();
      
      // Helper function to recursively find button
      const findButton = (items, labelText) => {
        for (const item of items) {
          if (item.action && item.action.label && item.action.label.includes(labelText)) {
            return item;
          }
          if (item.contents && Array.isArray(item.contents)) {
            const found = findButton(item.contents, labelText);
            if (found) return found;
          }
        }
        return null;
      };
      
      const laterButton = findButton(footer.contents, '稍後再說');
      expect(laterButton).toBeDefined();
      expect(laterButton.action.type).toBe('postback');
      expect(laterButton.action.data).toContain('fhir_auth_later');
    });

    it('should include "了解更多" option', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl
      );

      const messageStr = JSON.stringify(message);
      expect(messageStr).toContain('了解更多');
      
      // Check for "了解更多" button - search recursively in footer contents
      const footer = message.contents.footer;
      expect(footer).toBeDefined();
      expect(footer.contents).toBeDefined();
      
      // Helper function to recursively find button
      const findButton = (items, labelText) => {
        for (const item of items) {
          if (item.action && item.action.label && item.action.label.includes(labelText)) {
            return item;
          }
          if (item.contents && Array.isArray(item.contents)) {
            const found = findButton(item.contents, labelText);
            if (found) return found;
          }
        }
        return null;
      };
      
      const infoButton = findButton(footer.contents, '了解更多');
      expect(infoButton).toBeDefined();
      expect(infoButton.action.type).toBe('postback');
      expect(infoButton.action.data).toContain('fhir_auth_info');
    });

    it('should include "開始授權" button with correct LIFF URL', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl
      );

      const footer = message.contents.footer;
      const authButton = footer.contents.find(
        btn => btn.action && btn.action.label && btn.action.label.includes('授權')
      );
      
      expect(authButton).toBeDefined();
      expect(authButton.action.type).toBe('uri');
      expect(authButton.action.uri).toBe(testLiffUrl);
    });

    it('should include data security guarantees', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl
      );

      const messageStr = JSON.stringify(message);
      expect(messageStr).toContain('資料安全');
      expect(messageStr).toContain('保護');
      expect(messageStr).toContain('個人資料保護法');
    });

    it('should customize message for different feature names', () => {
      const features = [
        '查看臨床條件',
        '生成週報',
        '醫療資料查詢',
        '查看診斷資料',
      ];

      features.forEach(featureName => {
        const message = createFhirAuthorizationPrompt(
          testUserId,
          featureName,
          testLiffUrl
        );

        expect(message).toBeDefined();
        expect(message.altText).toContain(featureName);
        
        const bodyText = JSON.stringify(message.contents.body);
        expect(bodyText).toContain(featureName);
      });
    });

    it('should use default privacy URL if not provided', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl
      );

      const footer = message.contents.footer;
      const privacyButton = footer.contents.find(
        btn => btn.action && btn.action.label && btn.action.label.includes('隱私')
      );
      
      expect(privacyButton).toBeDefined();
      // Should use liffUrl with privacy page parameter
      expect(privacyButton.action.uri).toContain('privacy');
    });

    it('should use provided privacy URL if given', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl,
        testPrivacyUrl
      );

      const footer = message.contents.footer;
      const privacyButton = footer.contents.find(
        btn => btn.action && btn.action.label && btn.action.label.includes('隱私')
      );
      
      expect(privacyButton.action.uri).toBe(testPrivacyUrl);
    });

    it('should include userId in postback data', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl
      );

      const messageStr = JSON.stringify(message);
      expect(messageStr).toContain(testUserId);
    });

    it('should have proper button styling and layout', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl
      );

      const footer = message.contents.footer;
      expect(footer.layout).toBe('vertical');
      expect(footer.spacing).toBe('sm');
      
      // Primary button should have primary style
      const primaryButton = footer.contents.find(
        btn => btn.style === 'primary'
      );
      expect(primaryButton).toBeDefined();
    });

    it('should have warm, empathetic tone (check emoji usage)', () => {
      const message = createFhirAuthorizationPrompt(
        testUserId,
        '醫療資料查詢',
        testLiffUrl
      );

      const messageStr = JSON.stringify(message);
      // Should use warm emojis (🤍, ❤️, 🕊️, 🕯️) instead of cheerful ones
      const hasWarmEmoji = /🤍|❤️|🕊️|🕯️/.test(messageStr);
      expect(hasWarmEmoji).toBe(true);
    });

    it('should handle empty or null feature name gracefully', () => {
      const message1 = createFhirAuthorizationPrompt(
        testUserId,
        '',
        testLiffUrl
      );
      const message2 = createFhirAuthorizationPrompt(
        testUserId,
        null,
        testLiffUrl
      );

      expect(message1).toBeDefined();
      expect(message2).toBeDefined();
      expect(message1.type).toBe('flex');
      expect(message2.type).toBe('flex');
    });
  });
});

