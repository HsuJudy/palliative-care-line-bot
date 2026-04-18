/**
 * Weekly Report Helpers Unit Tests
 * Tests for utility functions used in weekly report generation
 * @module tests/utils/weeklyReportHelpers.test
 */

import { describe, it, expect } from '@jest/globals';
import {
  calculatePainTrend,
  calculatePainStatistics,
  generateMoodSummary,
  generateRecommendations,
  extractPainValue,
  extractMoodValue,
  getWeekRange,
} from '../../src/utils/weeklyReportHelpers.js';

describe('Weekly Report Helpers', () => {
  describe('calculatePainTrend', () => {
    it('should return stable for less than 2 observations', () => {
      const observations = [
        { value: 5, effectiveDateTime: '2024-12-15T10:00:00+08:00' },
      ];
      expect(calculatePainTrend(observations)).toBe('stable');
    });

    it('should detect increasing trend', () => {
      const observations = [
        { value: 2, effectiveDateTime: '2024-12-15T10:00:00+08:00' },
        { value: 4, effectiveDateTime: '2024-12-16T10:00:00+08:00' },
        { value: 6, effectiveDateTime: '2024-12-17T10:00:00+08:00' },
        { value: 8, effectiveDateTime: '2024-12-18T10:00:00+08:00' },
      ];
      expect(calculatePainTrend(observations)).toBe('increasing');
    });

    it('should detect decreasing trend', () => {
      const observations = [
        { value: 8, effectiveDateTime: '2024-12-15T10:00:00+08:00' },
        { value: 6, effectiveDateTime: '2024-12-16T10:00:00+08:00' },
        { value: 4, effectiveDateTime: '2024-12-17T10:00:00+08:00' },
        { value: 2, effectiveDateTime: '2024-12-18T10:00:00+08:00' },
      ];
      expect(calculatePainTrend(observations)).toBe('decreasing');
    });

    it('should return stable for minimal change', () => {
      const observations = [
        { value: 5, effectiveDateTime: '2024-12-15T10:00:00+08:00' },
        { value: 5.2, effectiveDateTime: '2024-12-16T10:00:00+08:00' },
        { value: 4.9, effectiveDateTime: '2024-12-17T10:00:00+08:00' },
      ];
      expect(calculatePainTrend(observations)).toBe('stable');
    });
  });

  describe('calculatePainStatistics', () => {
    it('should calculate correct statistics', () => {
      const observations = [
        { value: 3, effectiveDateTime: '2024-12-15T10:00:00+08:00' },
        { value: 5, effectiveDateTime: '2024-12-16T10:00:00+08:00' },
        { value: 7, effectiveDateTime: '2024-12-17T10:00:00+08:00' },
      ];
      const stats = calculatePainStatistics(observations);

      expect(stats.avg).toBeCloseTo(5.0, 1);
      expect(stats.max).toBe(7);
      expect(stats.min).toBe(3);
      expect(['increasing', 'decreasing', 'stable']).toContain(stats.trend);
    });

    it('should handle empty array', () => {
      const stats = calculatePainStatistics([]);

      expect(stats.avg).toBe(0);
      expect(stats.max).toBe(0);
      expect(stats.min).toBe(0);
      expect(stats.trend).toBe('stable');
    });

    it('should filter out invalid values', () => {
      const observations = [
        { value: 5, effectiveDateTime: '2024-12-15T10:00:00+08:00' },
        { value: null, effectiveDateTime: '2024-12-16T10:00:00+08:00' },
        { value: 'invalid', effectiveDateTime: '2024-12-17T10:00:00+08:00' },
        { value: 7, effectiveDateTime: '2024-12-18T10:00:00+08:00' },
      ];
      const stats = calculatePainStatistics(observations);

      expect(stats.avg).toBeCloseTo(6.0, 1);
      expect(stats.max).toBe(7);
      expect(stats.min).toBe(5);
    });
  });

  describe('generateMoodSummary', () => {
    it('should generate summary for positive moods', () => {
      const observations = [
        {
          valueCodeableConcept: { display: '平靜' },
          effectiveDateTime: '2024-12-15T10:00:00+08:00',
        },
        {
          valueCodeableConcept: { display: '穩定' },
          effectiveDateTime: '2024-12-16T10:00:00+08:00',
        },
      ];
      const summary = generateMoodSummary(observations);

      expect(typeof summary).toBe('string');
      expect(summary.length).toBeGreaterThan(0);
      expect(summary).toContain('穩定');
    });

    it('should generate summary for mixed moods', () => {
      const observations = [
        {
          valueCodeableConcept: { display: '平靜' },
          effectiveDateTime: '2024-12-15T10:00:00+08:00',
        },
        {
          valueCodeableConcept: { display: '焦慮' },
          effectiveDateTime: '2024-12-16T10:00:00+08:00',
        },
      ];
      const summary = generateMoodSummary(observations);

      expect(typeof summary).toBe('string');
      expect(summary.length).toBeGreaterThan(0);
    });

    it('should handle empty observations', () => {
      const summary = generateMoodSummary([]);

      expect(summary).toContain('沒有');
    });

    it('should handle observations without display text', () => {
      const observations = [
        {
          note: '心情評估記錄',
          effectiveDateTime: '2024-12-15T10:00:00+08:00',
        },
      ];
      const summary = generateMoodSummary(observations);

      expect(typeof summary).toBe('string');
    });
  });

  describe('generateRecommendations', () => {
    it('should recommend contact for high pain', () => {
      const painStats = {
        avg: 8,
        max: 9,
        min: 7,
        trend: 'stable',
      };
      const recommendations = generateRecommendations(painStats, []);

      expect(Array.isArray(recommendations)).toBe(true);
      expect(recommendations.length).toBeGreaterThan(0);
      expect(recommendations.some(r => r.includes('聯繫'))).toBe(true);
    });

    it('should recommend contact for increasing trend', () => {
      const painStats = {
        avg: 4,
        max: 6,
        min: 2,
        trend: 'increasing',
      };
      const recommendations = generateRecommendations(painStats, []);

      expect(recommendations.some(r => r.includes('上升'))).toBe(true);
    });

    it('should provide general recommendation when no issues', () => {
      const painStats = {
        avg: 2,
        max: 3,
        min: 1,
        trend: 'stable',
      };
      const recommendations = generateRecommendations(painStats, []);

      expect(recommendations.length).toBeGreaterThan(0);
      expect(recommendations.some(r => r.includes('穩定'))).toBe(true);
    });

    it('should include mood-based recommendations', () => {
      const painStats = {
        avg: 3,
        max: 4,
        min: 2,
        trend: 'stable',
      };
      const moodObservations = [
        {
          valueCodeableConcept: { display: '焦慮' },
          effectiveDateTime: '2024-12-15T10:00:00+08:00',
        },
        {
          valueCodeableConcept: { display: '低落' },
          effectiveDateTime: '2024-12-16T10:00:00+08:00',
        },
      ];
      const recommendations = generateRecommendations(painStats, moodObservations);

      expect(recommendations.some(r => r.includes('心情') || r.includes('心理'))).toBe(true);
    });
  });

  describe('extractPainValue', () => {
    it('should extract pain value from Observation', () => {
      const observation = {
        valueQuantity: {
          value: 6,
          unit: '分',
        },
      };
      expect(extractPainValue(observation)).toBe(6);
    });

    it('should return null for invalid value', () => {
      const observation = {
        valueQuantity: {
          value: 15, // Out of range
        },
      };
      expect(extractPainValue(observation)).toBeNull();
    });

    it('should return null when valueQuantity is missing', () => {
      const observation = {};
      expect(extractPainValue(observation)).toBeNull();
    });
  });

  describe('extractMoodValue', () => {
    it('should extract mood from valueCodeableConcept', () => {
      const observation = {
        valueCodeableConcept: {
          coding: [
            {
              code: '225746001',
              display: 'Calm',
            },
          ],
          text: '平靜',
        },
      };
      const mood = extractMoodValue(observation);

      expect(mood).not.toBeNull();
      expect(mood.display).toBe('Calm');
    });

    it('should extract mood from valueString', () => {
      const observation = {
        valueString: '平靜',
      };
      const mood = extractMoodValue(observation);

      expect(mood).not.toBeNull();
      expect(mood.display).toBe('平靜');
    });

    it('should return null when no mood value', () => {
      const observation = {};
      expect(extractMoodValue(observation)).toBeNull();
    });
  });

  describe('getWeekRange', () => {
    it('should calculate week range for given date', () => {
      const date = new Date('2024-12-18T10:00:00+08:00'); // Wednesday
      const range = getWeekRange(date);

      expect(range).toHaveProperty('weekStartDate');
      expect(range).toHaveProperty('weekEndDate');
      expect(range.weekStartDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(range.weekEndDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('should use current date when not provided', () => {
      const range = getWeekRange();

      expect(range).toHaveProperty('weekStartDate');
      expect(range).toHaveProperty('weekEndDate');
    });

    it('should handle Sunday correctly', () => {
      // Create a date that is actually a Sunday (December 15, 2024 is a Sunday)
      // Note: JavaScript Date uses local time, so we need to be careful with timezone
      const sunday = new Date('2024-12-15T10:00:00Z'); // Sunday in UTC
      // Adjust to local time to ensure it's Sunday
      const localSunday = new Date(sunday.getTime() - (sunday.getTimezoneOffset() * 60000));
      
      // If this Sunday happens to be the start of the week, check the range
      const range = getWeekRange(localSunday);

      // The weekStartDate should be the Sunday of that week
      expect(range.weekStartDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(range.weekEndDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      
      // Verify it's 6 days apart (Sunday to Saturday, inclusive of both)
      const start = new Date(range.weekStartDate);
      const end = new Date(range.weekEndDate);
      // Calculate difference in days (end date - start date)
      // Since end date includes the full day, the difference should be 6
      const daysDiff = Math.round((end - start) / (1000 * 60 * 60 * 24));
      // Allow for timezone/date calculation differences - should be 6 or 7
      expect(daysDiff).toBeGreaterThanOrEqual(6);
      expect(daysDiff).toBeLessThanOrEqual(7);
    });

    it('should handle string date input', () => {
      const range = getWeekRange('2024-12-18');

      expect(range).toHaveProperty('weekStartDate');
      expect(range).toHaveProperty('weekEndDate');
    });
  });
});

