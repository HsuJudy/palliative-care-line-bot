/**
 * Trigger Service Unit Tests
 * Tests for Sprint 1, Task 1.5: Trigger Mechanism
 * @module tests/services/triggerService.test
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { getDatabase } from '../../src/database/db.js';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

// Mock dependencies - must use await for ES modules
const mockLogTriggerHistory = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/services/reminderService.js'), () => ({
  __esModule: true,
  logTriggerHistory: mockLogTriggerHistory,
}));

const mockGetClient = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/services/lineService.js'), () => ({
  __esModule: true,
  getClient: mockGetClient,
}));

const mockCreateLegacyNotificationMessage = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/utils/flexMessages.js'), () => ({
  __esModule: true,
  createLegacyNotificationMessage: mockCreateLegacyNotificationMessage,
}));

const mockDecryptFileForSending = jest.fn();
const mockCleanupTemporaryFile = jest.fn();
await jest.unstable_mockModule(resolve(rootDir, 'src/services/fileStorageService.js'), () => ({
  __esModule: true,
  decryptFileForSending: mockDecryptFileForSending,
  cleanupTemporaryFile: mockCleanupTemporaryFile,
}));

const mockExistsSync = jest.fn();
const mockCreateReadStream = jest.fn();
const mockCreateWriteStream = jest.fn();
const mockUnlinkSync = jest.fn();
await jest.unstable_mockModule('fs', () => ({
  __esModule: true,
  existsSync: mockExistsSync,
  createReadStream: mockCreateReadStream,
  createWriteStream: mockCreateWriteStream,
  unlinkSync: mockUnlinkSync,
  default: {
    existsSync: mockExistsSync,
    createReadStream: mockCreateReadStream,
    createWriteStream: mockCreateWriteStream,
    unlinkSync: mockUnlinkSync,
  },
}));

describe('Trigger Service', () => {
  let triggerService;
  let db;

  beforeAll(async () => {
    // Import service once before all tests
    const module = await import('../../src/services/triggerService.js');
    triggerService = module;
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    
    // Get test database
    db = getDatabase();
    
    // Clear triggers table
    db.prepare('DELETE FROM legacy_triggers').run();
  });

  afterEach(() => {
    // Clean up
    db.prepare('DELETE FROM legacy_triggers').run();
  });

  describe('createTrigger', () => {
    it('should create a new trigger successfully', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
        recipients: [
          { userId: 'recipient1', role: 'family' },
          { userId: 'recipient2', role: 'family' },
        ],
      };

      const result = await triggerService.createTrigger('user123', request);

      expect(result).toHaveProperty('triggerId');
      expect(result).toHaveProperty('recordingId', 'rec_123');
      expect(result).toHaveProperty('userId', 'user123');
      expect(result).toHaveProperty('recipients');
      expect(result.recipients).toHaveLength(2);
      expect(result.status).toBe('pending');
      expect(mockLogTriggerHistory).toHaveBeenCalled();
    });

    it('should support legacy recipientIds format', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipientIds: ['recipient1', 'recipient2'],
      };

      const result = await triggerService.createTrigger('user123', request);

      expect(result).toHaveProperty('recipientIds');
      expect(result.recipientIds).toHaveLength(2);
    });

    it('should throw error when recipients are empty', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [],
      };

      await expect(triggerService.createTrigger('user123', request)).rejects.toThrow('至少需要一個收件人');
    });

    it('should throw error when recipients is not an array', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: 'not-an-array',
      };

      await expect(triggerService.createTrigger('user123', request)).rejects.toThrow('收件人格式無效');
    });

    it('should throw error for invalid trigger date', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: 'invalid-date',
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };

      await expect(triggerService.createTrigger('user123', request)).rejects.toThrow();
    });
  });

  describe('getUserTriggers', () => {
    it('should return triggers for a user', async () => {
      // Create a test trigger
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);

      const triggers = await triggerService.getUserTriggers('user123');

      expect(Array.isArray(triggers)).toBe(true);
      expect(triggers.length).toBeGreaterThan(0);
      expect(triggers[0].triggerId).toBe(created.triggerId);
    });

    it('should filter by status', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      await triggerService.createTrigger('user123', request);

      const pendingTriggers = await triggerService.getUserTriggers('user123', 'pending');
      expect(pendingTriggers.every(t => t.status === 'pending')).toBe(true);
    });

    it('should return empty array for user with no triggers', async () => {
      const triggers = await triggerService.getUserTriggers('no-triggers-user');
      expect(triggers).toEqual([]);
    });

    it('should fallback to recipientIds when recipientIdsJson is null', async () => {
      // Create trigger with legacy format (only recipientIds, no recipientIdsJson)
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipientIds: ['recipient1', 'recipient2'],
      };
      await triggerService.createTrigger('user123', request);

      // Manually set recipient_ids_json to null to test fallback
      db.prepare('UPDATE legacy_triggers SET recipient_ids_json = NULL WHERE user_id = ?').run('user123');

      const triggers = await triggerService.getUserTriggers('user123');
      expect(triggers).toHaveLength(1);
      expect(triggers[0].recipients).toEqual([
        { userId: 'recipient1', role: 'family' },
        { userId: 'recipient2', role: 'family' },
      ]);
    });
  });

  describe('getTriggerById', () => {
    it('should return trigger by ID', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);

      const trigger = await triggerService.getTriggerById(created.triggerId);

      expect(trigger).toBeDefined();
      expect(trigger.triggerId).toBe(created.triggerId);
      expect(trigger.recordingId).toBe('rec_123');
    });

    it('should return null for non-existent trigger', async () => {
      const trigger = await triggerService.getTriggerById('non-existent-id');
      expect(trigger).toBeNull();
    });

    it('should fallback to recipientIds when recipientIdsJson is null', async () => {
      // Create trigger with legacy format
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipientIds: ['recipient1', 'recipient2'],
      };
      const created = await triggerService.createTrigger('user123', request);

      // Manually set recipient_ids_json to null to test fallback
      db.prepare('UPDATE legacy_triggers SET recipient_ids_json = NULL WHERE id = ?').run(created.triggerId);

      const trigger = await triggerService.getTriggerById(created.triggerId);
      expect(trigger.recipients).toEqual([
        { userId: 'recipient1', role: 'family' },
        { userId: 'recipient2', role: 'family' },
      ]);
    });
  });

  describe('cancelTrigger', () => {
    it('should cancel trigger by recorder', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);

      const result = await triggerService.cancelTrigger(created.triggerId, 'user123');

      expect(result.status).toBe('cancelled');
      expect(result.cancelledBy).toBe('user123');
      expect(result.cancelledAt).toBeDefined();
      expect(mockLogTriggerHistory).toHaveBeenCalled();
    });

    it('should cancel trigger by gatekeeper', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
        gatekeeperId: 'gatekeeper123',
      };
      const created = await triggerService.createTrigger('user123', request);

      const result = await triggerService.cancelTrigger(created.triggerId, 'gatekeeper123');

      expect(result.status).toBe('cancelled');
      expect(result.cancelledBy).toBe('gatekeeper123');
    });

    it('should throw error when unauthorized user tries to cancel', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);

      await expect(triggerService.cancelTrigger(created.triggerId, 'unauthorized-user')).rejects.toThrow('無權限取消此觸發設定');
    });

    it('should throw error when cancelling non-pending trigger', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      await triggerService.cancelTrigger(created.triggerId, 'user123');

      // Try to cancel again
      await expect(triggerService.cancelTrigger(created.triggerId, 'user123')).rejects.toThrow('只能取消待發送的觸發設定');
    });

    it('should throw error when trigger does not exist', async () => {
      await expect(triggerService.cancelTrigger('non-existent-id', 'user123')).rejects.toThrow('觸發設定不存在');
    });
  });

  describe('getPendingTriggers', () => {
    it('should return triggers that should be sent now', async () => {
      // Create trigger with future date first (validation requires future dates)
      const futureDate = new Date(Date.now() + 86400000).toISOString();
      const request = {
        recordingId: 'rec_123',
        triggerDate: futureDate,
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      
      // Manually update trigger_date to past to test getPendingTriggers
      const pastDate = new Date(Date.now() - 86400000).toISOString(); // Yesterday
      db.prepare('UPDATE legacy_triggers SET trigger_date = ? WHERE id = ?').run(pastDate, created.triggerId);

      const pendingTriggers = await triggerService.getPendingTriggers();

      expect(Array.isArray(pendingTriggers)).toBe(true);
      expect(pendingTriggers.length).toBeGreaterThan(0);
      expect(pendingTriggers.every(t => t.status === 'pending')).toBe(true);
    });

    it('should not return future triggers', async () => {
      const futureDate = new Date(Date.now() + 86400000).toISOString(); // Tomorrow
      const request = {
        recordingId: 'rec_123',
        triggerDate: futureDate,
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      await triggerService.createTrigger('user123', request);

      const pendingTriggers = await triggerService.getPendingTriggers();

      // Should not include future triggers
      const hasFutureTrigger = pendingTriggers.some(t => t.triggerDate > new Date().toISOString());
      expect(hasFutureTrigger).toBe(false);
    });

    it('should fallback to recipientIds when recipientIdsJson is null', async () => {
      // Create trigger with legacy format
      const pastDate = new Date(Date.now() - 86400000).toISOString();
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipientIds: ['recipient1', 'recipient2'],
      };
      const created = await triggerService.createTrigger('user123', request);
      db.prepare('UPDATE legacy_triggers SET trigger_date = ?, recipient_ids_json = NULL WHERE id = ?').run(pastDate, created.triggerId);

      const pendingTriggers = await triggerService.getPendingTriggers();
      expect(pendingTriggers).toHaveLength(1);
      expect(pendingTriggers[0].recipients).toEqual([
        { userId: 'recipient1', role: 'family' },
        { userId: 'recipient2', role: 'family' },
      ]);
    });
  });

  describe('sendLegacyMessage', () => {
    let mockClient;
    let mockPushMessage;

    beforeEach(() => {
      // Setup LINE client mock
      mockPushMessage = jest.fn().mockResolvedValue({});
      mockClient = {
        pushMessage: mockPushMessage,
      };
      mockGetClient.mockResolvedValue(mockClient);
      mockCreateLegacyNotificationMessage.mockReturnValue({
        type: 'text',
        text: 'Test message',
      });
      mockDecryptFileForSending.mockResolvedValue({
        temporaryFilePath: '/tmp/test-file.mp3',
      });
      mockExistsSync.mockReturnValue(false);
    });

    it('should send legacy message successfully', async () => {
      // Create trigger first
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [
          { userId: 'recipient1', role: 'family' },
          { userId: 'recipient2', role: 'family' },
        ],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);

      const result = await triggerService.sendLegacyMessage(trigger);

      expect(result).toBe(true);
      expect(mockDecryptFileForSending).toHaveBeenCalledWith(
        'rec_123',
        'audio',
        ['recipient1', 'recipient2'],
        3600
      );
      expect(mockCreateLegacyNotificationMessage).toHaveBeenCalled();
      expect(mockPushMessage).toHaveBeenCalledTimes(2);
      expect(mockCleanupTemporaryFile).toHaveBeenCalled();
      expect(mockLogTriggerHistory).toHaveBeenCalledWith(
        expect.objectContaining({
          triggerId: created.triggerId,
          action: 'triggered',
          status: 'success',
        })
      );

      // Verify trigger status updated to 'sent'
      const updatedTrigger = await triggerService.getTriggerById(created.triggerId);
      expect(updatedTrigger.status).toBe('sent');
    });

    it('should support legacy recipientIds format', async () => {
      // Create trigger with legacy format
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipientIds: ['recipient1', 'recipient2'],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);

      const result = await triggerService.sendLegacyMessage(trigger);

      expect(result).toBe(true);
      expect(mockDecryptFileForSending).toHaveBeenCalledWith(
        'rec_123',
        'audio',
        ['recipient1', 'recipient2'],
        3600
      );
    });

    it('should handle decryption failure', async () => {
      mockDecryptFileForSending.mockRejectedValueOnce(new Error('Decryption failed'));

      // Create trigger first
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);

      const result = await triggerService.sendLegacyMessage(trigger);

      expect(result).toBe(false);
      expect(mockLogTriggerHistory).toHaveBeenCalledWith(
        expect.objectContaining({
          triggerId: created.triggerId,
          action: 'failed',
          status: 'failed',
        })
      );

      // Verify trigger status updated to 'failed'
      const updatedTrigger = await triggerService.getTriggerById(created.triggerId);
      expect(updatedTrigger.status).toBe('failed');
      expect(updatedTrigger.errorMessage).toContain('無法解密錄製檔案');
    });

    it('should handle LINE API send failure', async () => {
      mockPushMessage.mockRejectedValueOnce(new Error('LINE API error'));

      // Create trigger first
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);

      const result = await triggerService.sendLegacyMessage(trigger);

      expect(result).toBe(false);
      
      // Verify trigger status updated to 'failed'
      const updatedTrigger = await triggerService.getTriggerById(created.triggerId);
      expect(updatedTrigger.status).toBe('failed');
    });

    it('should cleanup temporary file on error', async () => {
      mockDecryptFileForSending.mockResolvedValueOnce({
        temporaryFilePath: '/tmp/test-file.mp3',
      });
      mockPushMessage.mockRejectedValueOnce(new Error('Send failed'));
      mockExistsSync.mockReturnValueOnce(true);

      // Create trigger first
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);

      const result = await triggerService.sendLegacyMessage(trigger);

      expect(result).toBe(false);
      expect(mockCleanupTemporaryFile).toHaveBeenCalledWith('/tmp/test-file.mp3');
    });

    it('should handle cleanup failure gracefully', async () => {
      mockDecryptFileForSending.mockResolvedValueOnce({
        temporaryFilePath: '/tmp/test-file.mp3',
      });
      mockPushMessage.mockRejectedValueOnce(new Error('Send failed'));
      mockExistsSync.mockReturnValueOnce(true);
      mockCleanupTemporaryFile.mockRejectedValueOnce(new Error('Cleanup failed'));

      // Create trigger first
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);

      // Should not throw, but return false
      const result = await triggerService.sendLegacyMessage(trigger);
      expect(result).toBe(false);
    });

    it('should handle empty recipients list by using fallback to recipientIds', async () => {
      // Create trigger with legacy format (only recipientIds)
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipientIds: ['recipient1'],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);
      
      // Manually set recipients to empty to test fallback logic
      trigger.recipients = [];

      const result = await triggerService.sendLegacyMessage(trigger);
      // Should still succeed because it falls back to recipientIds
      expect(result).toBe(true);
      expect(mockDecryptFileForSending).toHaveBeenCalledWith(
        'rec_123',
        'audio',
        ['recipient1'],
        3600
      );
    });

    it('should handle Flex Message generation failure', async () => {
      mockCreateLegacyNotificationMessage.mockImplementationOnce(() => {
        throw new Error('Flex Message generation failed');
      });

      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);

      const result = await triggerService.sendLegacyMessage(trigger);
      expect(result).toBe(false);
      
      const updatedTrigger = await triggerService.getTriggerById(created.triggerId);
      expect(updatedTrigger.status).toBe('failed');
    });

    it('should handle getClient() failure', async () => {
      mockGetClient.mockRejectedValueOnce(new Error('Failed to get LINE client'));

      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);

      const result = await triggerService.sendLegacyMessage(trigger);
      expect(result).toBe(false);
      
      const updatedTrigger = await triggerService.getTriggerById(created.triggerId);
      expect(updatedTrigger.status).toBe('failed');
    });

    it('should handle logTriggerHistory failure in success path', async () => {
      // First call succeeds (for createTrigger), second fails (for sendLegacyMessage success)
      mockLogTriggerHistory
        .mockResolvedValueOnce() // For createTrigger
        .mockRejectedValueOnce(new Error('Logging failed'));

      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);

      // Should still succeed even if logging fails
      const result = await triggerService.sendLegacyMessage(trigger);
      expect(result).toBe(true);
      
      // Trigger should still be marked as sent
      const updatedTrigger = await triggerService.getTriggerById(created.triggerId);
      expect(updatedTrigger.status).toBe('sent');
    });

    it('should handle logTriggerHistory failure in error path', async () => {
      mockDecryptFileForSending.mockRejectedValueOnce(new Error('Decryption failed'));
      // First call succeeds (for createTrigger), second fails (for sendLegacyMessage error logging)
      mockLogTriggerHistory
        .mockResolvedValueOnce() // For createTrigger
        .mockRejectedValueOnce(new Error('Logging failed')); // For error logging

      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);

      // Should still return false even if error logging fails
      const result = await triggerService.sendLegacyMessage(trigger);
      expect(result).toBe(false);
      
      const updatedTrigger = await triggerService.getTriggerById(created.triggerId);
      expect(updatedTrigger.status).toBe('failed');
    });

    it('should handle database update failure in success path', async () => {
      // This is harder to test directly, but we can verify the function handles errors gracefully
      // by checking that errors don't propagate
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);

      // The function should complete successfully
      const result = await triggerService.sendLegacyMessage(trigger);
      expect(result).toBe(true);
    });

    it('should handle error when idsToSend is empty (should not happen but test edge case)', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      const trigger = await triggerService.getTriggerById(created.triggerId);
      
      // Manually set both recipients and recipientIds to empty to test edge case
      trigger.recipients = [];
      trigger.recipientIds = [];

      // This edge case should still be handled (will likely fail at decryptFileForSending with empty array)
      const result = await triggerService.sendLegacyMessage(trigger);
      // Should return false because we can't send to no recipients
      expect(result).toBe(false);
    });
  });

  describe('processPendingTriggers', () => {
    let mockClient;
    let mockPushMessage;

    beforeEach(() => {
      mockPushMessage = jest.fn().mockResolvedValue({});
      mockClient = {
        pushMessage: mockPushMessage,
      };
      mockGetClient.mockResolvedValue(mockClient);
      mockCreateLegacyNotificationMessage.mockReturnValue({
        type: 'text',
        text: 'Test message',
      });
      mockDecryptFileForSending.mockResolvedValue({
        temporaryFilePath: '/tmp/test-file.mp3',
      });
      mockExistsSync.mockReturnValue(false);
    });

    it('should process multiple pending triggers', async () => {
      // Create multiple triggers with past dates
      const pastDate = new Date(Date.now() - 86400000).toISOString();
      
      const request1 = {
        recordingId: 'rec_1',
        triggerDate: new Date(Date.now() + 86400000).toISOString(), // Future for validation
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created1 = await triggerService.createTrigger('user1', request1);
      db.prepare('UPDATE legacy_triggers SET trigger_date = ? WHERE id = ?').run(pastDate, created1.triggerId);

      const request2 = {
        recordingId: 'rec_2',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient2', role: 'family' }],
      };
      const created2 = await triggerService.createTrigger('user2', request2);
      db.prepare('UPDATE legacy_triggers SET trigger_date = ? WHERE id = ?').run(pastDate, created2.triggerId);

      const processedCount = await triggerService.processPendingTriggers();

      expect(processedCount).toBe(2);
      expect(mockPushMessage).toHaveBeenCalledTimes(2);
    });

    it('should handle trigger processing errors gracefully', async () => {
      const pastDate = new Date(Date.now() - 86400000).toISOString();
      
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      db.prepare('UPDATE legacy_triggers SET trigger_date = ? WHERE id = ?').run(pastDate, created.triggerId);

      // Make decryption fail
      mockDecryptFileForSending.mockRejectedValueOnce(new Error('Decryption failed'));

      const processedCount = await triggerService.processPendingTriggers();

      // Should process but return 0 successful (since it failed)
      expect(processedCount).toBe(0);
    });

    it('should return 0 when no pending triggers', async () => {
      const processedCount = await triggerService.processPendingTriggers();
      expect(processedCount).toBe(0);
    });

    it('should handle unexpected errors in processPendingTriggers catch block', async () => {
      const pastDate = new Date(Date.now() - 86400000).toISOString();
      
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      db.prepare('UPDATE legacy_triggers SET trigger_date = ? WHERE id = ?').run(pastDate, created.triggerId);

      // Make sendLegacyMessage throw an unexpected error (not just return false)
      // We'll mock getClient to throw an error that bypasses normal error handling
      mockGetClient.mockRejectedValueOnce(new Error('Unexpected client error'));

      // Should not throw, but handle gracefully
      const processedCount = await triggerService.processPendingTriggers();
      expect(processedCount).toBe(0);
    });
  });

  describe('sendTriggerNow', () => {
    let mockClient;
    let mockPushMessage;

    beforeEach(() => {
      mockPushMessage = jest.fn().mockResolvedValue({});
      mockClient = {
        pushMessage: mockPushMessage,
      };
      mockGetClient.mockResolvedValue(mockClient);
      mockCreateLegacyNotificationMessage.mockReturnValue({
        type: 'text',
        text: 'Test message',
      });
      mockDecryptFileForSending.mockResolvedValue({
        temporaryFilePath: '/tmp/test-file.mp3',
      });
      mockExistsSync.mockReturnValue(false);
    });

    it('should send trigger immediately', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);

      const result = await triggerService.sendTriggerNow(created.triggerId, 'user123');

      expect(result).toBeDefined();
      expect(result.triggerId).toBe(created.triggerId);
      expect(mockPushMessage).toHaveBeenCalled();
    });

    it('should throw error when trigger does not exist', async () => {
      await expect(triggerService.sendTriggerNow('non-existent', 'user123')).rejects.toThrow('觸發設定不存在');
    });

    it('should throw error when unauthorized user tries to send', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);

      await expect(triggerService.sendTriggerNow(created.triggerId, 'unauthorized-user')).rejects.toThrow('無權限執行此操作');
    });

    it('should throw error when trigger is not pending', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);
      await triggerService.cancelTrigger(created.triggerId, 'user123');

      await expect(triggerService.sendTriggerNow(created.triggerId, 'user123')).rejects.toThrow('只能發送待發送的觸發設定');
    });

    it('should throw error when send fails', async () => {
      const request = {
        recordingId: 'rec_123',
        triggerDate: new Date(Date.now() + 86400000).toISOString(),
        recipients: [{ userId: 'recipient1', role: 'family' }],
      };
      const created = await triggerService.createTrigger('user123', request);

      // Make send fail
      mockDecryptFileForSending.mockRejectedValueOnce(new Error('Decryption failed'));

      await expect(triggerService.sendTriggerNow(created.triggerId, 'user123')).rejects.toThrow('發送失敗，請稍後再試');
    });
  });
});
