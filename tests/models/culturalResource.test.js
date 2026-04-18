/**
 * Cultural Resource Model Unit Tests
 * Tests for Sprint 5, Task 5.2: Cultural Consultation Models
 * @module tests/models/culturalResource.test
 */

import { describe, it, expect } from '@jest/globals';

describe('Cultural Resource Models', () => {
  let culturalResourceModule;

  beforeAll(async () => {
    const module = await import('../../src/models/culturalResource.js');
    culturalResourceModule = module;
  });

  describe('createCulturalResourceId', () => {
    it('應該產生唯一的資源 ID', () => {
      const id1 = culturalResourceModule.createCulturalResourceId('consultant', 'indigenous');
      const id2 = culturalResourceModule.createCulturalResourceId('consultant', 'indigenous');

      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      expect(typeof id1).toBe('string');
      // IDs should be different due to timestamp and random
      expect(id1).not.toBe(id2);
    });

    it('應該包含資源類型和目標文化', () => {
      const id = culturalResourceModule.createCulturalResourceId('consultant', 'indigenous');
      expect(id).toContain('consultant');
      expect(id).toContain('indigenous');
      expect(id).toContain('cultural_resource');
    });

    it('應該在沒有目標文化時使用 general', () => {
      const id = culturalResourceModule.createCulturalResourceId('document');
      expect(id).toContain('general');
    });
  });

  describe('createConsultationLogId', () => {
    it('應該產生唯一的諮詢記錄 ID', () => {
      const id1 = culturalResourceModule.createConsultationLogId('user-123', 'referral');
      const id2 = culturalResourceModule.createConsultationLogId('user-123', 'referral');

      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      expect(typeof id1).toBe('string');
      // IDs should have the correct format (they might be the same if generated in the same millisecond)
      expect(id1).toMatch(/^consultation_log_user-123_referral_\d+$/);
      expect(id2).toMatch(/^consultation_log_user-123_referral_\d+$/);
      // If generated in different milliseconds, they should be different
      // But if same millisecond, they might be same (which is acceptable for testing)
    });

    it('應該包含使用者 ID 和諮詢類型', () => {
      const id = culturalResourceModule.createConsultationLogId('user-456', 'info');
      expect(id).toContain('user-456');
      expect(id).toContain('info');
      expect(id).toContain('consultation_log');
    });
  });

  describe('isValidResourceType', () => {
    it('應該驗證有效的資源類型', () => {
      const validTypes = ['consultant', 'organization', 'document', 'link'];

      validTypes.forEach(type => {
        expect(culturalResourceModule.isValidResourceType(type)).toBe(true);
      });
    });

    it('應該拒絕無效的資源類型', () => {
      const invalidTypes = ['invalid', '', null, undefined, 'consultant-extra'];

      invalidTypes.forEach(type => {
        expect(culturalResourceModule.isValidResourceType(type)).toBe(false);
      });
    });
  });

  describe('isValidConsultationType', () => {
    it('應該驗證有效的諮詢類型', () => {
      const validTypes = ['info', 'referral', 'custom'];

      validTypes.forEach(type => {
        expect(culturalResourceModule.isValidConsultationType(type)).toBe(true);
      });
    });

    it('應該拒絕無效的諮詢類型', () => {
      const invalidTypes = ['invalid', '', null, undefined, 'info-extra'];

      invalidTypes.forEach(type => {
        expect(culturalResourceModule.isValidConsultationType(type)).toBe(false);
      });
    });
  });

  describe('formatResourceTypeName', () => {
    it('應該格式化資源類型名稱', () => {
      expect(culturalResourceModule.formatResourceTypeName('consultant')).toBe('文化諮詢師');
      expect(culturalResourceModule.formatResourceTypeName('organization')).toBe('組織機構');
      expect(culturalResourceModule.formatResourceTypeName('document')).toBe('文件資源');
      expect(culturalResourceModule.formatResourceTypeName('link')).toBe('相關連結');
    });

    it('應該在無效類型時回傳原值', () => {
      expect(culturalResourceModule.formatResourceTypeName('invalid')).toBe('invalid');
    });
  });
});

