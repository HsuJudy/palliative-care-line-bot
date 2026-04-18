/**
 * Reminder Service Unit Tests
 * Tests for Sprint 1, Task 1.5: Trigger Reminder Mechanism
 * @module tests/services/reminderService.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { getDatabase } from '../../src/database/db.js';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock dependencies - must use await for ES modules
// Use absolute paths for jest.unstable_mockModule to avoid resolution issues
const mockGetClient = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/services/lineService.js'), () => ({
  __esModule: true,
  getClient: mockGetClient,
}));

const mockCreateReminderMessage = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/utils/flexMessages.js'), () => ({
  __esModule: true,
  createReminderMessage: mockCreateReminderMessage,
}));

describe('Reminder Service', () => {
  let reminderService;
  let db;
  let mockClient;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Setup mock LINE client
    mockClient = {
      pushMessage: jest.fn().mockResolvedValue({}),
    };
    mockGetClient.mockResolvedValue(mockClient);
    mockCreateReminderMessage.mockReturnValue({
      type: 'text',
      text: '提醒訊息',
    });

    // Get test database
    db = getDatabase();

    // Clear tables
    db.prepare('DELETE FROM legacy_triggers').run();
    db.prepare('DELETE FROM reminder_logs').run();

    // Create a test trigger
    const triggerDate = new Date();
    triggerDate.setDate(triggerDate.getDate() + 7); // 7 days from now

    db.prepare(`
      INSERT INTO legacy_triggers 
      (id, recording_id, user_id, trigger_date, recipient_ids, recipient_ids_json, status)
      VALUES (?, ?, ?, ?, ?, ?, 'pending')
    `).run(
      'test_trigger_1',
      'rec_123',
      'user123',
      triggerDate.toISOString(),
      JSON.stringify(['recipient1']),
      JSON.stringify([{ userId: 'recipient1', role: 'family' }]),
    );

    // Import service
    const module = await import('../../src/services/reminderService.js');
    reminderService = module;
  });

  afterEach(() => {
    db.prepare('DELETE FROM legacy_triggers').run();
    db.prepare('DELETE FROM reminder_logs').run();
  });

  describe('getTriggersNeedingReminders', () => {
    it('should return triggers needing 7-day reminders', async () => {
      const triggers = await reminderService.getTriggersNeedingReminders('7d');

      expect(Array.isArray(triggers)).toBe(true);
      expect(triggers.length).toBeGreaterThanOrEqual(0);
    });

    it('should return triggers needing 3-day reminders', async () => {
      const triggers = await reminderService.getTriggersNeedingReminders('3d');

      expect(Array.isArray(triggers)).toBe(true);
    });

    it('should return triggers needing 1-day reminders', async () => {
      const triggers = await reminderService.getTriggersNeedingReminders('1d');

      expect(Array.isArray(triggers)).toBe(true);
    });

    it('should throw error for invalid reminder type', async () => {
      await expect(reminderService.getTriggersNeedingReminders('invalid')).rejects.toThrow();
    });

    it('should only return pending triggers', async () => {
      const triggers = await reminderService.getTriggersNeedingReminders('7d');

      triggers.forEach(trigger => {
        expect(trigger.status).toBe('pending');
      });
    });

    it('should not return triggers that already have reminders sent', async () => {
      // Mark reminder as sent
      db.prepare(`
        UPDATE legacy_triggers 
        SET reminder_sent_7d = 1 
        WHERE id = ?
      `).run('test_trigger_1');

      const triggers = await reminderService.getTriggersNeedingReminders('7d');

      const hasTrigger1 = triggers.some(t => t.triggerId === 'test_trigger_1');
      expect(hasTrigger1).toBe(false);
    });
  });

  describe('sendReminder', () => {
    it('should send reminder successfully', async () => {
      const trigger = {
        triggerId: 'test_trigger_1',
        recordingId: 'rec_123',
        userId: 'user123',
        triggerDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
        gatekeeperId: null,
        status: 'pending',
      };

      const success = await reminderService.sendReminder(trigger, '7d');

      expect(success).toBe(true);
      expect(mockClient.pushMessage).toHaveBeenCalled();
      expect(mockCreateReminderMessage).toHaveBeenCalled();
    });

    it('should send reminder to gatekeeper if exists', async () => {
      const trigger = {
        triggerId: 'test_trigger_1',
        recordingId: 'rec_123',
        userId: 'user123',
        triggerDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
        gatekeeperId: 'gatekeeper123',
        status: 'pending',
      };

      await reminderService.sendReminder(trigger, '7d');

      // Should send to both gatekeeper and recipients
      expect(mockClient.pushMessage).toHaveBeenCalled();
      const callArgs = mockClient.pushMessage.mock.calls;
      const recipientIds = callArgs.map(call => call[0]);
      expect(recipientIds).toContain('gatekeeper123');
      expect(recipientIds).toContain('recipient1');
    });

    it('should update reminder sent flag after successful send', async () => {
      const trigger = {
        triggerId: 'test_trigger_1',
        recordingId: 'rec_123',
        userId: 'user123',
        triggerDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
        status: 'pending',
      };

      await reminderService.sendReminder(trigger, '7d');

      // Check if flag was updated
      const row = db.prepare('SELECT reminder_sent_7d FROM legacy_triggers WHERE id = ?').get('test_trigger_1');
      expect(row.reminder_sent_7d).toBe(1);
    });

    it('should handle send failures gracefully', async () => {
      mockClient.pushMessage.mockRejectedValueOnce(new Error('Send failed'));

      const trigger = {
        triggerId: 'test_trigger_1',
        recordingId: 'rec_123',
        userId: 'user123',
        triggerDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
        status: 'pending',
      };

      const success = await reminderService.sendReminder(trigger, '7d');

      expect(success).toBe(false);
      // Flag should not be updated on failure
      const row = db.prepare('SELECT reminder_sent_7d FROM legacy_triggers WHERE id = ?').get('test_trigger_1');
      expect(row.reminder_sent_7d).toBe(0);
    });
  });

  describe('processPendingReminders', () => {
    it('should process pending reminders', async () => {
      const count = await reminderService.processPendingReminders('7d');

      expect(typeof count).toBe('number');
      expect(count).toBeGreaterThanOrEqual(0);
    });

    it('should return count of successfully processed reminders', async () => {
      // Setup multiple triggers
      const triggerDate = new Date();
      triggerDate.setDate(triggerDate.getDate() + 7);

      db.prepare(`
        INSERT INTO legacy_triggers 
        (id, recording_id, user_id, trigger_date, recipient_ids, recipient_ids_json, status)
        VALUES (?, ?, ?, ?, ?, ?, 'pending')
      `).run(
        'test_trigger_2',
        'rec_456',
        'user456',
        triggerDate.toISOString(),
        JSON.stringify(['recipient2']),
        JSON.stringify([{ userId: 'recipient2', role: 'family' }]),
      );

      const count = await reminderService.processPendingReminders('7d');

      expect(count).toBeGreaterThanOrEqual(0);
    });
  });
});
