/**
 * Options Comparison Service Unit Tests
 * Tests for Sprint 3, Task 3.1: Neutral Mediation - Options Comparison
 * @module tests/services/optionsComparisonService.test
 */

import { describe, it, expect, beforeEach } from '@jest/globals';

describe('Options Comparison Service', () => {
  let optionsComparisonService;

  beforeAll(async () => {
    const module = await import('../../src/services/optionsComparisonService.js');
    optionsComparisonService = module;
  });

  describe('getAllMedicalOptions', () => {
    it('should return all medical options', () => {
      const options = optionsComparisonService.getAllMedicalOptions();
      
      expect(Array.isArray(options)).toBe(true);
      expect(options.length).toBeGreaterThan(0);
      
      options.forEach(option => {
        expect(option).toHaveProperty('id');
        expect(option).toHaveProperty('name');
      });
    });
  });

  describe('getMedicalOption', () => {
    it('should return option by ID', () => {
      const optionIds = ['life_sustaining', 'palliative_care', 'hospice'];
      
      optionIds.forEach(optionId => {
        const option = optionsComparisonService.getMedicalOption(optionId);
        
        expect(option).toBeDefined();
        expect(option).toHaveProperty('id', optionId);
        expect(option).toHaveProperty('name');
      });
    });

    it('should return null for non-existent option', () => {
      const option = optionsComparisonService.getMedicalOption('non-existent-option');
      
      expect(option).toBeNull();
    });
  });

  describe('generateComparisonMatrix', () => {
    it('should generate comparison matrix for all options', () => {
      const matrix = optionsComparisonService.generateComparisonMatrix();
      
      expect(matrix).toHaveProperty('dimensions');
      expect(matrix).toHaveProperty('options');
      expect(Array.isArray(matrix.dimensions)).toBe(true);
      expect(typeof matrix.options).toBe('object');
    });

    it('should generate matrix for specific options', () => {
      const optionIds = ['life_sustaining', 'palliative_care'];
      const matrix = optionsComparisonService.generateComparisonMatrix(optionIds);
      
      expect(Object.keys(matrix.options)).toHaveLength(optionIds.length);
      optionIds.forEach(id => {
        expect(matrix.options).toHaveProperty(id);
      });
    });

    it('should include all comparison dimensions', () => {
      const matrix = optionsComparisonService.generateComparisonMatrix();
      
      expect(matrix.dimensions.length).toBeGreaterThan(0);
    });
  });

  describe('compareOptions', () => {
    it('should compare specified options', () => {
      const optionIds = ['life_sustaining', 'palliative_care'];
      const result = optionsComparisonService.compareOptions(optionIds);
      
      expect(result).toHaveProperty('options');
      expect(result).toHaveProperty('comparison');
      expect(Array.isArray(result.options)).toBe(true);
      expect(result.options).toHaveLength(optionIds.length);
    });

    it('should throw error for empty option IDs', () => {
      expect(() => {
        optionsComparisonService.compareOptions([]);
      }).toThrow('未找到指定的醫療選項');
    });

    it('should filter out non-existent options', () => {
      const optionIds = ['life_sustaining', 'non-existent', 'palliative_care'];
      const result = optionsComparisonService.compareOptions(optionIds);
      
      expect(result.options.length).toBeLessThan(optionIds.length);
      expect(result.options.every(opt => opt !== null)).toBe(true);
    });
  });

  describe('getDefaultComparison', () => {
    it('should return default comparison with three main options', () => {
      const result = optionsComparisonService.getDefaultComparison();
      
      expect(result).toHaveProperty('options');
      expect(result).toHaveProperty('comparison');
      expect(result.options.length).toBe(3);
      
      const optionIds = result.options.map(opt => opt.id);
      expect(optionIds).toContain('life_sustaining');
      expect(optionIds).toContain('palliative_care');
      expect(optionIds).toContain('hospice');
    });

    it('should include comparison matrix', () => {
      const result = optionsComparisonService.getDefaultComparison();
      
      expect(result.comparison).toHaveProperty('dimensions');
      expect(result.comparison).toHaveProperty('options');
    });
  });

  describe('formatLevel', () => {
    it('should format level descriptions', () => {
      const levels = ['high', 'medium', 'low'];
      
      levels.forEach(level => {
        const formatted = optionsComparisonService.formatLevel(level);
        
        expect(typeof formatted).toBe('string');
        expect(formatted.length).toBeGreaterThan(0);
      });
    });

    it('should return level as-is for unknown levels', () => {
      const formatted = optionsComparisonService.formatLevel('unknown-level');
      
      expect(formatted).toBe('unknown-level');
    });
  });
});

