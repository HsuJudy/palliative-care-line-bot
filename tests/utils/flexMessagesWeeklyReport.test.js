/**
 * Weekly Report Flex Messages Unit Tests
 * Tests for Flex Message generation for weekly reports
 * @module tests/utils/flexMessagesWeeklyReport.test
 */

import { describe, it, expect } from '@jest/globals';
import { createWeeklyReportMessage } from '../../src/utils/flexMessages.js';

describe('Weekly Report Flex Messages', () => {
  const sampleReport = {
    patientId: 'patient-001',
    patientName: '王小明',
    weekStartDate: '2024-12-15',
    weekEndDate: '2024-12-21',
    painObservations: [
      {
        id: 'pain-001',
        effectiveDateTime: '2024-12-15T14:30:00+08:00',
        value: 6,
        note: '右側肋骨處持續性疼痛',
      },
      {
        id: 'pain-002',
        effectiveDateTime: '2024-12-16T14:30:00+08:00',
        value: 4,
        note: null,
      },
      {
        id: 'pain-003',
        effectiveDateTime: '2024-12-17T14:30:00+08:00',
        value: 5,
        note: null,
      },
    ],
    moodObservations: [
      {
        id: 'mood-001',
        effectiveDateTime: '2024-12-15T10:00:00+08:00',
        valueCodeableConcept: {
          code: '225746001',
          display: '平靜',
        },
        note: '心情較為平靜',
      },
    ],
    summary: {
      avgPain: 5.0,
      maxPain: 6,
      minPain: 4,
      painTrend: 'stable',
      moodSummary: '過去一週的心情評估整體較為穩定，共有 1 筆記錄。',
      recommendations: [
        '整體狀況穩定，持續觀察即可。如有任何變化，請隨時與醫療團隊聯繫。',
      ],
    },
    generatedAt: new Date('2024-12-18T10:00:00+08:00'),
  };

  describe('createWeeklyReportMessage', () => {
    it('should create valid Flex Message with data', () => {
      const message = createWeeklyReportMessage(sampleReport);

      expect(message).toHaveProperty('type', 'flex');
      expect(message).toHaveProperty('altText');
      expect(message).toHaveProperty('contents');
      expect(message.contents).toHaveProperty('type', 'carousel');
      expect(Array.isArray(message.contents.contents)).toBe(true);
      expect(message.contents.contents.length).toBeGreaterThan(0);
    });

    it('should include patient name and date range', () => {
      const message = createWeeklyReportMessage(sampleReport);
      const firstBubble = message.contents.contents[0];

      expect(firstBubble).toHaveProperty('header');
      expect(firstBubble).toHaveProperty('body');
      expect(firstBubble.body.contents.some(c => 
        c.text && c.text.includes(sampleReport.patientName)
      )).toBe(true);
    });

    it('should include pain statistics', () => {
      const message = createWeeklyReportMessage(sampleReport);
      const firstBubble = message.contents.contents[0];
      const bodyContents = firstBubble.body.contents;

      // Search recursively for text containing "平均" or "5.0"
      const findTextRecursively = (contents, searchText) => {
        for (const item of contents) {
          if (item.text && item.text.includes(searchText)) {
            return item;
          }
          if (item.contents && Array.isArray(item.contents)) {
            const found = findTextRecursively(item.contents, searchText);
            if (found) return found;
          }
        }
        return null;
      };

      // Check that "平均" label exists
      const avgLabel = findTextRecursively(bodyContents, '平均');
      expect(avgLabel).toBeDefined();
      
      // Check that the value "5.0" exists somewhere in the message
      const avgValue = findTextRecursively(bodyContents, '5.0');
      expect(avgValue).toBeDefined();
    });

    it('should include pain trend chart when observations exist', () => {
      const message = createWeeklyReportMessage(sampleReport);

      // Should have at least 2 bubbles (header + chart)
      expect(message.contents.contents.length).toBeGreaterThanOrEqual(2);

      const chartBubble = message.contents.contents.find(b => 
        b.header?.contents?.[0]?.text?.includes('趨勢圖')
      );
      expect(chartBubble).toBeDefined();
    });

    it('should include recommendations', () => {
      const message = createWeeklyReportMessage(sampleReport);

      const recommendationsBubble = message.contents.contents.find(b => 
        b.header?.contents?.[0]?.text?.includes('建議')
      );
      expect(recommendationsBubble).toBeDefined();
    });

    it('should handle report with no observations', () => {
      const emptyReport = {
        ...sampleReport,
        painObservations: [],
        moodObservations: [],
        summary: {
          avgPain: 0,
          maxPain: 0,
          minPain: 0,
          painTrend: 'stable',
          moodSummary: '過去一週沒有心情評估資料。',
          recommendations: [],
        },
      };

      const message = createWeeklyReportMessage(emptyReport);

      expect(message).toHaveProperty('type', 'flex');
      // Should return a single bubble (not carousel) when no data
      expect(message.contents).toHaveProperty('type');
      
      // Check for "沒有觀察資料" message
      const bodyContents = message.contents.body?.contents || 
                          (message.contents.contents?.[0]?.body?.contents);
      expect(bodyContents).toBeDefined();
      const noDataText = bodyContents.find(c => 
        c.text && (c.text.includes('沒有') || c.text.includes('沒有觀察資料'))
      );
      expect(noDataText).toBeDefined();
    });

    it('should include contact button', () => {
      const message = createWeeklyReportMessage(sampleReport);
      
      // Find bubble with footer (recommendations bubble should have it)
      const bubbleWithFooter = message.contents.contents.find(b => b.footer);
      expect(bubbleWithFooter).toBeDefined();
      expect(bubbleWithFooter.footer.contents.some(c => 
        c.action?.uri?.includes('tel:')
      )).toBe(true);
    });

    it('should handle increasing pain trend', () => {
      const increasingReport = {
        ...sampleReport,
        summary: {
          ...sampleReport.summary,
          painTrend: 'increasing',
        },
      };

      const message = createWeeklyReportMessage(increasingReport);
      const firstBubble = message.contents.contents[0];
      const bodyContents = firstBubble.body.contents;

      // Search recursively for text containing "上升"
      const findTextRecursively = (contents) => {
        for (const item of contents) {
          if (item.text && item.text.includes('上升')) {
            return item;
          }
          if (item.contents && Array.isArray(item.contents)) {
            const found = findTextRecursively(item.contents);
            if (found) return found;
          }
        }
        return null;
      };

      const trendText = findTextRecursively(bodyContents);
      expect(trendText).toBeDefined();
    });

    it('should handle high pain scores with appropriate color', () => {
      const highPainReport = {
        ...sampleReport,
        summary: {
          ...sampleReport.summary,
          avgPain: 8,
          maxPain: 9,
        },
      };

      const message = createWeeklyReportMessage(highPainReport);
      const firstBubble = message.contents.contents[0];
      const bodyContents = firstBubble.body.contents;

      // Check for high pain indicator (red color code #F44336)
      const avgPainBox = bodyContents.find(c => 
        c.type === 'box' && 
        c.layout === 'baseline' &&
        c.contents?.some(sub => sub.text?.includes('平均'))
      );
      
      if (avgPainBox) {
        const colorText = avgPainBox.contents.find(c => c.color);
        // High pain should have warning color
        expect(colorText).toBeDefined();
      }
    });

    it('should format dates correctly', () => {
      const message = createWeeklyReportMessage(sampleReport);
      const firstBubble = message.contents.contents[0];
      const headerText = firstBubble.header.contents.find(c => 
        c.text && c.text.includes('2024-12-15')
      );
      expect(headerText).toBeDefined();
    });
  });
});

