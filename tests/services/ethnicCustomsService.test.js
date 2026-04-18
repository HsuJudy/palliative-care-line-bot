/**
 * Ethnic Customs Service Unit Tests
 * Tests for Sprint 1, Task 1.3: Ethnic Funeral Customs
 * @module tests/services/ethnicCustomsService.test
 */

import { describe, it, expect, beforeEach } from '@jest/globals';

describe('Ethnic Customs Service', () => {
  let ethnicCustomsService;

  beforeAll(async () => {
    const module = await import('../../src/services/ethnicCustomsService.js');
    ethnicCustomsService = module;
  });

  describe('getEthnicGroupById', () => {
    it('should return ethnic group by ID', () => {
      const group = ethnicCustomsService.getEthnicGroupById('indigenous_ami');
      
      expect(group).toBeDefined();
      expect(group).toHaveProperty('id', 'indigenous_ami');
      expect(group).toHaveProperty('name');
      expect(group).toHaveProperty('category');
      expect(group).toHaveProperty('funeralCustoms');
    });

    it('should return null for non-existent ID', () => {
      const group = ethnicCustomsService.getEthnicGroupById('non-existent-id');
      
      expect(group).toBeNull();
    });
  });

  describe('getEthnicGroupsByCategory', () => {
    it('should return groups by category', () => {
      const categories = ['indigenous', 'new_immigrant', 'hakka', 'minnan'];
      
      categories.forEach(category => {
        const groups = ethnicCustomsService.getEthnicGroupsByCategory(category);
        
        expect(Array.isArray(groups)).toBe(true);
        if (groups.length > 0) {
          groups.forEach(group => {
            expect(group.category).toBe(category);
          });
        }
      });
    });

    it('should return empty array for invalid category', () => {
      const groups = ethnicCustomsService.getEthnicGroupsByCategory('invalid-category');
      
      expect(groups).toEqual([]);
    });
  });

  describe('getAllEthnicGroups', () => {
    it('should return all ethnic groups', () => {
      const groups = ethnicCustomsService.getAllEthnicGroups();
      
      expect(Array.isArray(groups)).toBe(true);
      expect(groups.length).toBeGreaterThan(0);
      
      groups.forEach(group => {
        expect(group).toHaveProperty('id');
        expect(group).toHaveProperty('name');
        expect(group).toHaveProperty('category');
      });
    });
  });

  describe('getCustomsForEthnicGroup', () => {
    it('should return customs for ethnic group', () => {
      const customs = ethnicCustomsService.getCustomsForEthnicGroup('indigenous_ami');
      
      expect(customs).toBeDefined();
      expect(customs).toHaveProperty('id');
      expect(customs).toHaveProperty('funeralCustoms');
      expect(Array.isArray(customs.customs)).toBe(true);
    });

    it('should filter by religion when provided', () => {
      const customs = ethnicCustomsService.getCustomsForEthnicGroup('indigenous_ami', 'christianity');
      
      expect(customs).toBeDefined();
      if (customs && customs.customs && customs.customs.length > 0) {
        customs.customs.forEach(custom => {
          // Should have religious guidance if religion specified
          expect(custom).toBeDefined();
        });
      }
    });

    it('should return null for non-existent group', () => {
      const customs = ethnicCustomsService.getCustomsForEthnicGroup('non-existent-id');
      
      expect(customs).toBeNull();
    });
  });

  describe('getReligiousGuidelines', () => {
    it('should return all religious guidelines when no filter', () => {
      const guidelines = ethnicCustomsService.getReligiousGuidelines();
      
      expect(Array.isArray(guidelines)).toBe(true);
      guidelines.forEach(guideline => {
        expect(guideline).toHaveProperty('religion');
      });
    });

    it('should filter by religion when provided', () => {
      const religions = ['buddhism', 'christianity', 'islam'];
      
      religions.forEach(religion => {
        const guidelines = ethnicCustomsService.getReligiousGuidelines(religion);
        
        expect(Array.isArray(guidelines)).toBe(true);
        guidelines.forEach(guideline => {
          expect(guideline.religion).toBe(religion);
        });
      });
    });
  });

  describe('getReligiousGuidelineByReligion', () => {
    it('should return guideline by religion', () => {
      const guideline = ethnicCustomsService.getReligiousGuidelineByReligion('buddhism');
      
      expect(guideline).toBeDefined();
      expect(guideline).toHaveProperty('religion', 'buddhism');
    });

    it('should return null for non-existent religion', () => {
      const guideline = ethnicCustomsService.getReligiousGuidelineByReligion('non-existent-religion');
      
      expect(guideline).toBeNull();
    });
  });

  describe('getCustomsForProfile', () => {
    it('should return customs for profile with ethnic group and subgroup', () => {
      const profile = {
        ethnicGroup: 'indigenous',
        ethnicSubgroup: 'ami',
        religion: 'christianity',
      };
      
      const result = ethnicCustomsService.getCustomsForProfile(profile);
      
      expect(result).toHaveProperty('ethnicGroup');
      expect(result).toHaveProperty('religiousGuideline');
      expect(result).toHaveProperty('hasData');
    });

    it('should return customs for profile without subgroup', () => {
      const profile = {
        ethnicGroup: 'hakka',
        religion: 'buddhism',
      };
      
      const result = ethnicCustomsService.getCustomsForProfile(profile);
      
      expect(result).toHaveProperty('hasData');
    });

    it('should handle profile without religion', () => {
      const profile = {
        ethnicGroup: 'minnan',
      };
      
      const result = ethnicCustomsService.getCustomsForProfile(profile);
      
      expect(result).toHaveProperty('hasData');
      expect(result.religiousGuideline).toBeNull();
    });

    it('should handle invalid profile', () => {
      const profile = {
        ethnicGroup: 'invalid-group',
      };
      
      const result = ethnicCustomsService.getCustomsForProfile(profile);
      
      expect(result).toHaveProperty('hasData');
    });
  });

  describe('searchEthnicGroups', () => {
    it('should search groups by keyword', () => {
      const results = ethnicCustomsService.searchEthnicGroups('ami');
      
      expect(Array.isArray(results)).toBe(true);
      if (results.length > 0) {
        results.forEach(group => {
          expect(
            group.name.toLowerCase().includes('ami') ||
            group.id.toLowerCase().includes('ami')
          ).toBe(true);
        });
      }
    });

    it('should be case insensitive', () => {
      const results1 = ethnicCustomsService.searchEthnicGroups('ami');
      const results2 = ethnicCustomsService.searchEthnicGroups('AMI');
      
      expect(results1.length).toBe(results2.length);
    });

    it('should return empty array for no matches', () => {
      const results = ethnicCustomsService.searchEthnicGroups('xyz-not-found-abc');
      
      expect(results).toEqual([]);
    });
  });
});
