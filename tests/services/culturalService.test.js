/**
 * Cultural Service Unit Tests
 * Tests for Sprint 5, Task 5.2: Cultural Consultation Integration
 * @module tests/services/culturalService.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { getDatabase } from '../../src/database/db.js';
import { readFileSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock encryption service
const mockEncryptData = jest.fn().mockResolvedValue({
  encryptedData: Buffer.from('encrypted'),
  iv: Buffer.from('iv'),
  tag: Buffer.from('tag'),
});

const mockDecryptData = jest.fn().mockResolvedValue(Buffer.from('{"test":"data"}'));

const mockGetEncryptionKey = jest.fn().mockResolvedValue(Buffer.from('test-key'));

await jest.unstable_mockModule(resolve(rootDir, 'src/services/encryptionService.js'), () => ({
  __esModule: true,
  encryptData: mockEncryptData,
  decryptData: mockDecryptData,
}));

await jest.unstable_mockModule(resolve(rootDir, 'src/services/keyManagementService.js'), () => ({
  __esModule: true,
  getEncryptionKey: mockGetEncryptionKey,
}));

describe('Cultural Service', () => {
  let culturalService;
  let db;

  beforeEach(async () => {
    jest.clearAllMocks();
    
    // Get test database
    db = getDatabase();
    
    // Initialize cultural tables if not exists
    try {
      const migrationPath = join(__dirname, '..', '..', 'src', 'database', 'migrations', 'create_cultural_tables.sql');
      const migrationSQL = readFileSync(migrationPath, 'utf8');
      db.exec(migrationSQL);
    } catch (error) {
      // Tables might already exist, ignore
      console.log('Migration might have already run:', error.message);
    }
    
    // Clear tables
    db.prepare('DELETE FROM cultural_consultation_logs').run();
    db.prepare('DELETE FROM cultural_resources').run();
    db.prepare('DELETE FROM cultural_profiles').run();
    
    // Import service
    const module = await import('../../src/services/culturalService.js');
    culturalService = module;
  });

  afterEach(() => {
    // Clean up
    db.prepare('DELETE FROM cultural_consultation_logs').run();
    db.prepare('DELETE FROM cultural_resources').run();
    db.prepare('DELETE FROM cultural_profiles').run();
  });

  describe('getCulturalProfile', () => {
    it('應該回傳使用者的文化檔案', async () => {
      // Create test profile
      const testProfile = {
        culturalBackground: 'indigenous',
        ethnicity: 'ami',
        languages: ['zh-TW', 'nan'],
        religiousBelief: 'christianity',
        culturalPreferences: {
          decisionMaking: 'family',
          rituals: ['傳統儀式'],
        },
      };

      await culturalService.upsertCulturalProfile('test-user-123', testProfile);

      const profile = culturalService.getCulturalProfile('test-user-123');

      expect(profile).toBeDefined();
      expect(profile.userId).toBe('test-user-123');
      expect(profile.culturalBackground).toBe('indigenous');
      expect(profile.ethnicity).toBe('ami');
      expect(Array.isArray(profile.languages)).toBe(true);
    });

    it('應該在找不到檔案時回傳 null', () => {
      const profile = culturalService.getCulturalProfile('non-existent-user');
      expect(profile).toBeNull();
    });
  });

  describe('upsertCulturalProfile', () => {
    it('應該建立新的文化檔案', async () => {
      const profileData = {
        culturalBackground: 'indigenous',
        ethnicity: 'ami',
        languages: ['zh-TW'],
        religiousBelief: 'christianity',
        culturalPreferences: {
          decisionMaking: 'family',
        },
      };

      const result = await culturalService.upsertCulturalProfile('new-user-123', profileData);

      expect(result).toBeDefined();
      expect(result.userId).toBe('new-user-123');
      expect(result.culturalBackground).toBe('indigenous');
      expect(result.id).toBeDefined();
    });

    it('應該更新現有的文化檔案', async () => {
      const initialProfile = {
        culturalBackground: 'indigenous',
        languages: ['zh-TW'],
      };

      await culturalService.upsertCulturalProfile('update-user-123', initialProfile);

      const updatedProfile = {
        culturalBackground: 'new-immigrant',
        languages: ['zh-TW', 'vietnamese'],
      };

      const result = await culturalService.upsertCulturalProfile('update-user-123', updatedProfile);

      expect(result.culturalBackground).toBe('new-immigrant');
      expect(result.languages).toContain('vietnamese');
    });

    it('應該拒絕無效的文化背景', () => {
      const invalidProfile = {
        culturalBackground: 'invalid-background',
        languages: ['zh-TW'],
      };

      expect(() => {
        culturalService.upsertCulturalProfile('test-user', invalidProfile);
      }).toThrow('儲存文化檔案時發生錯誤');
    });

    it('應該支援所有有效的文化背景', async () => {
      const backgrounds = ['indigenous', 'new-immigrant', 'han-chinese'];

      for (const background of backgrounds) {
        const profile = {
          culturalBackground: background,
          languages: ['zh-TW'],
        };

        const result = await culturalService.upsertCulturalProfile(`user-${background}`, profile);
        expect(result.culturalBackground).toBe(background);
      }
    });

    it('應該儲存文化偏好設定', async () => {
      const profileData = {
        culturalBackground: 'indigenous',
        languages: ['zh-TW'],
        culturalPreferences: {
          decisionMaking: 'family',
          familyStructure: 'extended',
          rituals: ['傳統儀式', '喪葬儀式'],
        },
      };

      const result = await culturalService.upsertCulturalProfile('pref-user-123', profileData);

      expect(result.culturalPreferences).toBeDefined();
      expect(result.culturalPreferences.decisionMaking).toBe('family');
      expect(Array.isArray(result.culturalPreferences.rituals)).toBe(true);
    });
  });

  describe('getCulturalResources', () => {
    beforeEach(() => {
      // Create test resources
      const resource1 = {
        resourceType: 'consultant',
        targetCulture: 'indigenous',
        title: '原住民文化諮詢師',
        description: '專業原住民文化諮詢服務',
        contactInfo: { phone: '0912345678' },
        language: 'zh-TW',
      };

      const resource2 = {
        resourceType: 'organization',
        targetCulture: 'new-immigrant',
        title: '新住民服務中心',
        description: '新住民相關服務',
        language: 'zh-TW',
      };

      culturalService.createCulturalResource(resource1);
      culturalService.createCulturalResource(resource2);
    });

    it('應該回傳所有文化資源', () => {
      const resources = culturalService.getCulturalResources();

      expect(Array.isArray(resources)).toBe(true);
      expect(resources.length).toBeGreaterThanOrEqual(2);
    });

    it('應該可以依目標文化篩選資源', () => {
      const resources = culturalService.getCulturalResources({ targetCulture: 'indigenous' });

      expect(resources.length).toBeGreaterThan(0);
      resources.forEach(resource => {
        expect(resource.targetCulture).toBe('indigenous');
      });
    });

    it('應該可以依資源類型篩選', () => {
      const resources = culturalService.getCulturalResources({ resourceType: 'consultant' });

      expect(resources.length).toBeGreaterThan(0);
      resources.forEach(resource => {
        expect(resource.resourceType).toBe('consultant');
      });
    });

    it('應該可以依語言篩選資源', () => {
      const resources = culturalService.getCulturalResources({ language: 'zh-TW' });

      expect(resources.length).toBeGreaterThan(0);
      resources.forEach(resource => {
        expect(resource.language).toBe('zh-TW');
      });
    });

    it('應該拒絕無效的資源類型', () => {
      expect(() => {
        culturalService.getCulturalResources({ resourceType: 'invalid-type' });
      }).toThrow('取得文化資源時發生錯誤');
    });
  });

  describe('getCulturalResourceById', () => {
    it('應該回傳指定的文化資源', () => {
      const resourceData = {
        resourceType: 'document',
        targetCulture: 'indigenous',
        title: '原住民文化指南',
        description: '詳細的文化指南',
      };

      const created = culturalService.createCulturalResource(resourceData);
      const retrieved = culturalService.getCulturalResourceById(created.id);

      expect(retrieved).toBeDefined();
      expect(retrieved.id).toBe(created.id);
      expect(retrieved.title).toBe('原住民文化指南');
    });

    it('應該在找不到資源時回傳 null', () => {
      const resource = culturalService.getCulturalResourceById('non-existent-id');
      expect(resource).toBeNull();
    });
  });

  describe('createCulturalResource', () => {
    it('應該建立新的文化資源', () => {
      const resourceData = {
        resourceType: 'consultant',
        targetCulture: 'indigenous',
        title: '測試諮詢師',
        description: '測試描述',
        contactInfo: { phone: '0912345678' },
        resourceUrl: 'https://example.com',
        language: 'zh-TW',
      };

      const result = culturalService.createCulturalResource(resourceData);

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.title).toBe('測試諮詢師');
      expect(result.resourceType).toBe('consultant');
    });

    it('應該拒絕無效的資源類型', () => {
      const invalidResource = {
        resourceType: 'invalid-type',
        title: '測試',
      };

      expect(() => {
        culturalService.createCulturalResource(invalidResource);
      }).toThrow('建立文化資源時發生錯誤');
    });

    it('應該支援所有有效的資源類型', () => {
      const resourceTypes = ['consultant', 'organization', 'document', 'link'];

      resourceTypes.forEach(type => {
        const resource = {
          resourceType: type,
          title: `測試${type}`,
        };

        const result = culturalService.createCulturalResource(resource);
        expect(result.resourceType).toBe(type);
      });
    });
  });

  describe('createConsultationLog', () => {
    it('應該建立諮詢記錄', () => {
      const logData = {
        consultationType: 'referral',
        resourceId: null,
        notes: '測試諮詢記錄',
      };

      const result = culturalService.createConsultationLog('test-user-123', logData);

      expect(result).toBeDefined();
      expect(result.userId).toBe('test-user-123');
      expect(result.consultationType).toBe('referral');
      expect(result.id).toBeDefined();
    });

    it('應該支援所有有效的諮詢類型', () => {
      const types = ['info', 'referral', 'custom'];

      types.forEach(type => {
        const log = {
          consultationType: type,
          notes: `測試${type}`,
        };

        const result = culturalService.createConsultationLog(`user-${type}`, log);
        expect(result.consultationType).toBe(type);
      });
    });

    it('應該拒絕無效的諮詢類型', () => {
      const invalidLog = {
        consultationType: 'invalid-type',
      };

      expect(() => {
        culturalService.createConsultationLog('test-user', invalidLog);
      }).toThrow('建立諮詢記錄時發生錯誤');
    });
  });

  describe('getCulturalSuggestions', () => {
    it('應該在使用者沒有檔案時提供預設建議', () => {
      const result = culturalService.getCulturalSuggestions('no-profile-user', 'palliative-care');

      expect(result).toBeDefined();
      expect(result.suggestions).toBeDefined();
      expect(result.culturalNotes).toBeDefined();
      expect(result.culturalNotes).toContain('建議先建立文化檔案以獲得客製化建議');
    });

    it('應該根據原住民文化背景提供建議', async () => {
      await culturalService.upsertCulturalProfile('indigenous-user', {
        culturalBackground: 'indigenous',
        languages: ['zh-TW'],
      });

      const result = culturalService.getCulturalSuggestions('indigenous-user', 'palliative-care');

      expect(result.suggestions.length).toBeGreaterThan(0);
      expect(result.culturalNotes.length).toBeGreaterThan(0);
      expect(result.culturalNotes.some(note => note.includes('原住民'))).toBe(true);
    });

    it('應該根據新住民文化背景提供建議', async () => {
      await culturalService.upsertCulturalProfile('immigrant-user', {
        culturalBackground: 'new-immigrant',
        languages: ['vietnamese'],
      });

      const result = culturalService.getCulturalSuggestions('immigrant-user', 'palliative-care');

      expect(result.suggestions.length).toBeGreaterThan(0);
      expect(result.culturalNotes.some(note => note.includes('新住民'))).toBe(true);
    });

    it('應該根據情境提供不同的建議', async () => {
      await culturalService.upsertCulturalProfile('context-user', {
        culturalBackground: 'indigenous',
        languages: ['zh-TW'],
        religiousBelief: 'christianity',
        culturalPreferences: {
          rituals: ['傳統儀式'],
        },
      });

      const contexts = ['palliative-care', 'end-of-life', 'bereavement'];

      contexts.forEach(context => {
        const result = culturalService.getCulturalSuggestions('context-user', context);
        expect(result.suggestions.length).toBeGreaterThan(0);
      });
    });

    it('應該在喪葬情境中提供儀式建議', async () => {
      await culturalService.upsertCulturalProfile('ritual-user', {
        culturalBackground: 'indigenous',
        languages: ['zh-TW'],
        culturalPreferences: {
          rituals: ['傳統喪葬儀式', '祭祖儀式'],
        },
      });

      const result = culturalService.getCulturalSuggestions('ritual-user', 'bereavement');

      expect(result.culturalNotes.some(note => 
        note.includes('傳統喪葬儀式') || note.includes('祭祖儀式')
      )).toBe(true);
    });
  });

  describe('checkCulturalSensitivity', () => {
    it('應該在使用者沒有檔案時回傳適當', () => {
      const result = culturalService.checkCulturalSensitivity('no-profile-user', '一般建議');

      expect(result.isAppropriate).toBe(true);
      expect(result.warnings).toEqual([]);
      expect(result.needsConsultant).toBe(false);
    });

    it('應該偵測原住民家族決策模式的衝突', async () => {
      await culturalService.upsertCulturalProfile('family-user', {
        culturalBackground: 'indigenous',
        languages: ['zh-TW'],
        culturalPreferences: {
          decisionMaking: 'family',
        },
      });

      const result = culturalService.checkCulturalSensitivity(
        'family-user',
        '建議進行個人決策'
      );

      expect(result.isAppropriate).toBe(false);
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings.some(w => w.includes('家族決策'))).toBe(true);
      expect(result.needsConsultant).toBe(true);
    });

    it('應該偵測新住民語言支援需求', async () => {
      await culturalService.upsertCulturalProfile('lang-user', {
        culturalBackground: 'new-immigrant',
        languages: ['vietnamese'], // No zh-TW
      });

      const result = culturalService.checkCulturalSensitivity(
        'lang-user',
        '一般醫療建議'
      );

      expect(result.warnings.some(w => w.includes('多語系'))).toBe(true);
    });

    it('應該在建議適當時回傳適當', async () => {
      await culturalService.upsertCulturalProfile('appropriate-user', {
        culturalBackground: 'indigenous',
        languages: ['zh-TW'],
        culturalPreferences: {
          decisionMaking: 'individual',
        },
      });

      const result = culturalService.checkCulturalSensitivity(
        'appropriate-user',
        '一般建議'
      );

      expect(result.isAppropriate).toBe(true);
      expect(result.warnings).toEqual([]);
    });
  });
});

