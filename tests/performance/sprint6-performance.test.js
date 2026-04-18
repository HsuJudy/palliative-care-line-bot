/**
 * Sprint 6 Performance Tests
 * Performance testing for gatekeeper and blockchain functionality
 * @module tests/performance/sprint6-performance.test
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { performance } from 'perf_hooks';
import { getDatabase } from '../../src/database/db.js';
import {
  registerGatekeeper,
  getGatekeeperByLineUserId,
  getGatekeeperById,
  updateGatekeeper,
} from '../../src/services/gatekeeperService.js';
import {
  createBlockchainProofFromBuffer,
  verifyRecordingIntegrityFromBuffer,
  calculateBufferHash,
} from '../../src/services/blockchainService.js';
import {
  generateSecret,
  encryptSecret,
  decryptSecret,
  verifyToken,
  parseEncryptedSecretFromStorage,
} from '../../src/services/totpService.js';
import { generateKey } from '../../src/services/encryptionService.js';
import { authenticator } from 'otplib';
import crypto from 'crypto';

describe('Performance Tests: Gatekeeper Operations', () => {
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;

  beforeEach(() => {
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      const testKey = generateKey();
      process.env.ENCRYPTION_MASTER_KEY = testKey.toString('base64');
    }
  });

  afterEach(() => {
    const db = getDatabase();
    db.prepare('DELETE FROM gatekeepers WHERE line_user_id LIKE ?').run('perf_test_%');
    
    if (originalEnv) {
      process.env.ENCRYPTION_MASTER_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_MASTER_KEY;
    }
  });

  describe('Registration Performance', () => {
    it('should register gatekeeper within acceptable time (< 1 second)', async () => {
      const start = performance.now();
      
      await registerGatekeeper(
        `perf_patient_${Date.now()}`,
        `perf_test_${Date.now()}`
      );
      
      const end = performance.now();
      const duration = end - start;
      
      expect(duration).toBeLessThan(1000); // Should complete in < 1 second
    });

    it('should handle concurrent registrations efficiently', async () => {
      const start = performance.now();
      
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(
          registerGatekeeper(
            `perf_patient_${Date.now()}_${i}`,
            `perf_test_${Date.now()}_${i}`
          )
        );
      }
      
      await Promise.all(promises);
      
      const end = performance.now();
      const duration = end - start;
      
      // 10 registrations should complete in < 5 seconds
      expect(duration).toBeLessThan(5000);
      expect(duration / 10).toBeLessThan(500); // Average < 500ms per registration
    });
  });

  describe('Lookup Performance', () => {
    let testGatekeeperId;
    let testLineUserId;

    beforeEach(async () => {
      testLineUserId = `perf_test_${Date.now()}`;
      const result = await registerGatekeeper(
        `perf_patient_${Date.now()}`,
        testLineUserId
      );
      testGatekeeperId = result.gatekeeperId;
    });

    it('should lookup gatekeeper by LINE User ID quickly (< 100ms)', () => {
      const start = performance.now();
      
      const gatekeeper = getGatekeeperByLineUserId(testLineUserId);
      
      const end = performance.now();
      const duration = end - start;
      
      expect(gatekeeper).toBeDefined();
      expect(duration).toBeLessThan(100); // Should be very fast
    });

    it('should lookup gatekeeper by ID quickly (< 100ms)', () => {
      const start = performance.now();
      
      const gatekeeper = getGatekeeperById(testGatekeeperId);
      
      const end = performance.now();
      const duration = end - start;
      
      expect(gatekeeper).toBeDefined();
      expect(duration).toBeLessThan(100);
    });

    it('should handle multiple concurrent lookups efficiently', async () => {
      const start = performance.now();
      
      const promises = [];
      for (let i = 0; i < 100; i++) {
        promises.push(
          Promise.resolve(getGatekeeperByLineUserId(testLineUserId))
        );
      }
      
      await Promise.all(promises);
      
      const end = performance.now();
      const duration = end - start;
      
      // 100 lookups should complete in < 1 second
      expect(duration).toBeLessThan(1000);
    });
  });

  describe('TOTP Operations Performance', () => {
    it('should generate TOTP secret quickly (< 10ms)', () => {
      const start = performance.now();
      const secret = generateSecret();
      const end = performance.now();
      
      expect(secret).toBeDefined();
      expect(end - start).toBeLessThan(10);
    });

    it('should encrypt TOTP secret within acceptable time (< 100ms)', async () => {
      const secret = generateSecret();
      
      const start = performance.now();
      await encryptSecret(secret);
      const end = performance.now();
      
      expect(end - start).toBeLessThan(100);
    });

    it('should decrypt TOTP secret within acceptable time (< 100ms)', async () => {
      const secret = generateSecret();
      const encrypted = await encryptSecret(secret);
      const encryptedStr = `${encrypted.encryptedData}:${encrypted.iv}:${encrypted.tag}:${encrypted.checksum}`;
      const parsed = parseEncryptedSecretFromStorage(encryptedStr);
      
      const start = performance.now();
      await decryptSecret(
        parsed.encryptedData,
        parsed.iv,
        parsed.tag,
        parsed.checksum
      );
      const end = performance.now();
      
      expect(end - start).toBeLessThan(100);
    });

    it('should verify TOTP token quickly (< 50ms)', () => {
      const secret = generateSecret();
      const token = authenticator.generate(secret);
      
      const start = performance.now();
      const isValid = verifyToken(secret, token);
      const end = performance.now();
      
      expect(isValid).toBe(true);
      expect(end - start).toBeLessThan(50);
    });

    it('should handle multiple TOTP verifications efficiently', () => {
      const secret = generateSecret();
      const token = authenticator.generate(secret);
      
      const start = performance.now();
      
      for (let i = 0; i < 100; i++) {
        verifyToken(secret, token);
      }
      
      const end = performance.now();
      const duration = end - start;
      
      // 100 verifications should complete in < 1 second
      expect(duration).toBeLessThan(1000);
      expect(duration / 100).toBeLessThan(10); // Average < 10ms per verification
    });
  });

  describe('Update Performance', () => {
    let testGatekeeperId;

    beforeEach(async () => {
      const result = await registerGatekeeper(
        `perf_patient_${Date.now()}`,
        `perf_test_${Date.now()}`
      );
      testGatekeeperId = result.gatekeeperId;
    });

    it('should update gatekeeper within acceptable time (< 500ms)', async () => {
      const start = performance.now();
      
      await updateGatekeeper(testGatekeeperId, {
        isActive: false
      });
      
      const end = performance.now();
      const duration = end - start;
      
      expect(duration).toBeLessThan(500);
    });
  });
});

describe('Performance Tests: Blockchain Operations', () => {
  beforeEach(() => {
    process.env.BLOCKCHAIN_NETWORK = 'testnet';
    delete process.env.BLOCKCHAIN_RPC_URL;
  });

  afterEach(() => {
    const db = getDatabase();
    db.prepare('DELETE FROM blockchain_proofs WHERE recording_id LIKE ?').run('perf_test_%');
  });

  describe('Hash Calculation Performance', () => {
    it('should calculate hash for small file quickly (< 50ms)', async () => {
      const buffer = Buffer.from('Small test content');
      
      const start = performance.now();
      const hash = calculateBufferHash(buffer);
      const end = performance.now();
      
      expect(hash).toBeDefined();
      expect(end - start).toBeLessThan(50);
    });

    it('should calculate hash for medium file within acceptable time (< 500ms)', async () => {
      const buffer = Buffer.alloc(1024 * 1024); // 1MB
      buffer.fill('A');
      
      const start = performance.now();
      const hash = calculateBufferHash(buffer);
      const end = performance.now();
      
      expect(hash).toBeDefined();
      expect(end - start).toBeLessThan(500);
    });

    it('should calculate hash for large file within acceptable time (< 5 seconds)', async () => {
      const buffer = Buffer.alloc(10 * 1024 * 1024); // 10MB
      buffer.fill('A');
      
      const start = performance.now();
      const hash = calculateBufferHash(buffer);
      const end = performance.now();
      
      expect(hash).toBeDefined();
      expect(end - start).toBeLessThan(5000);
    });

    it('should handle multiple hash calculations efficiently', async () => {
      const buffers = [];
      for (let i = 0; i < 10; i++) {
        buffers.push(Buffer.from(`Content ${i}`));
      }
      
      const start = performance.now();
      
      const hashes = buffers.map(buffer => calculateBufferHash(buffer));
      
      const end = performance.now();
      const duration = end - start;
      
      expect(hashes.length).toBe(10);
      expect(duration).toBeLessThan(500); // 10 hashes in < 500ms
    });
  });

  describe('Blockchain Proof Creation Performance', () => {
    it('should create blockchain proof within acceptable time (< 2 seconds)', async () => {
      const recordingId = `perf_test_${Date.now()}`;
      const buffer = Buffer.from('Test content for blockchain proof');
      
      const start = performance.now();
      
      const proof = await createBlockchainProofFromBuffer(recordingId, buffer);
      
      const end = performance.now();
      const duration = end - start;
      
      expect(proof).toBeDefined();
      expect(duration).toBeLessThan(2000); // Should complete in < 2 seconds
    });

    it('should handle concurrent proof creation efficiently', async () => {
      const start = performance.now();
      
      const promises = [];
      for (let i = 0; i < 5; i++) {
        const buffer = Buffer.from(`Content ${i}`);
        promises.push(
          createBlockchainProofFromBuffer(`perf_test_${Date.now()}_${i}`, buffer)
        );
      }
      
      await Promise.all(promises);
      
      const end = performance.now();
      const duration = end - start;
      
      // 5 proofs should complete in < 10 seconds
      expect(duration).toBeLessThan(10000);
    });
  });

  describe('Integrity Verification Performance', () => {
    let testRecordingId;
    let testFileBuffer;

    beforeEach(async () => {
      testRecordingId = `perf_test_${Date.now()}`;
      testFileBuffer = Buffer.from('Test content for verification');
      await createBlockchainProofFromBuffer(testRecordingId, testFileBuffer);
    });

    it('should verify integrity quickly (< 100ms)', () => {
      const start = performance.now();
      
      const verification = verifyRecordingIntegrityFromBuffer(testRecordingId, testFileBuffer);
      
      const end = performance.now();
      const duration = end - start;
      
      expect(verification.isValid).toBe(true);
      expect(duration).toBeLessThan(100);
    });

    it('should handle multiple verifications efficiently', () => {
      const start = performance.now();
      
      for (let i = 0; i < 100; i++) {
        verifyRecordingIntegrityFromBuffer(testRecordingId, testFileBuffer);
      }
      
      const end = performance.now();
      const duration = end - start;
      
      // 100 verifications should complete in < 1 second
      expect(duration).toBeLessThan(1000);
    });
  });
});

describe('Performance Tests: End-to-End Flows', () => {
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;

  beforeEach(() => {
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      const testKey = generateKey();
      process.env.ENCRYPTION_MASTER_KEY = testKey.toString('base64');
    }
    process.env.BLOCKCHAIN_NETWORK = 'testnet';
    delete process.env.BLOCKCHAIN_RPC_URL;
  });

  afterEach(() => {
    const db = getDatabase();
    db.prepare('DELETE FROM gatekeepers WHERE line_user_id LIKE ?').run('perf_test_%');
    db.prepare('DELETE FROM blockchain_proofs WHERE recording_id LIKE ?').run('perf_test_%');
    
    if (originalEnv) {
      process.env.ENCRYPTION_MASTER_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_MASTER_KEY;
    }
  });

  it('should complete full gatekeeper registration flow within acceptable time (< 2 seconds)', async () => {
    const start = performance.now();
    
    // 1. Register
    const result = await registerGatekeeper(
      `perf_patient_${Date.now()}`,
      `perf_test_${Date.now()}`
    );
    
    // 2. Get gatekeeper
    const gatekeeper = getGatekeeperByLineUserId(result.lineUserId);
    
    // 3. Generate TOTP secret (already done in registration)
    const secret = generateSecret();
    const encrypted = await encryptSecret(secret);
    
    // 4. Verify TOTP
    const token = authenticator.generate(secret);
    const isValid = verifyToken(secret, token);
    
    const end = performance.now();
    const duration = end - start;
    
    expect(gatekeeper).toBeDefined();
    expect(isValid).toBe(true);
    expect(duration).toBeLessThan(2000);
  });

  it('should complete full blockchain proof flow within acceptable time (< 3 seconds)', async () => {
    const recordingId = `perf_test_${Date.now()}`;
    const buffer = Buffer.from('Test content');
    
    const start = performance.now();
    
    // 1. Create proof
    const proof = await createBlockchainProofFromBuffer(recordingId, buffer);
    
    // 2. Verify integrity
    const verification = verifyRecordingIntegrityFromBuffer(recordingId, buffer);
    
    const end = performance.now();
    const duration = end - start;
    
    expect(proof).toBeDefined();
    expect(verification.isValid).toBe(true);
    expect(duration).toBeLessThan(3000);
  });

  it('should handle combined gatekeeper + blockchain flow efficiently', async () => {
    const start = performance.now();
    
    // 1. Register gatekeeper
    const gatekeeperResult = await registerGatekeeper(
      `perf_patient_${Date.now()}`,
      `perf_test_${Date.now()}`
    );
    
    // 2. Create blockchain proof
    const recordingId = `perf_test_rec_${Date.now()}`;
    const buffer = Buffer.from('Test legacy content');
    const proof = await createBlockchainProofFromBuffer(recordingId, buffer);
    
    // 3. Verify TOTP (simulate authentication)
    const secret = generateSecret();
    const token = authenticator.generate(secret);
    const isValid = verifyToken(secret, token);
    
    // 4. Verify integrity
    const verification = verifyRecordingIntegrityFromBuffer(recordingId, buffer);
    
    const end = performance.now();
    const duration = end - start;
    
    expect(gatekeeperResult).toBeDefined();
    expect(proof).toBeDefined();
    expect(isValid).toBe(true);
    expect(verification.isValid).toBe(true);
    expect(duration).toBeLessThan(5000); // Full flow in < 5 seconds
  });
});

describe('Performance Tests: Database Operations', () => {
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;

  beforeEach(() => {
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      const testKey = generateKey();
      process.env.ENCRYPTION_MASTER_KEY = testKey.toString('base64');
    }
  });

  afterEach(() => {
    if (originalEnv) {
      process.env.ENCRYPTION_MASTER_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_MASTER_KEY;
    }
  });

  it('should handle database queries efficiently', () => {
    const db = getDatabase();
    
    const start = performance.now();
    
    // Perform multiple queries
    for (let i = 0; i < 100; i++) {
      db.prepare('SELECT COUNT(*) as count FROM gatekeepers').get();
    }
    
    const end = performance.now();
    const duration = end - start;
    
    // 100 queries should complete in < 1 second
    expect(duration).toBeLessThan(1000);
  });

  it('should handle indexed queries efficiently', async () => {
    // Create test data
    const promises = [];
    for (let i = 0; i < 10; i++) {
      promises.push(
        registerGatekeeper(
          `perf_patient_${Date.now()}_${i}`,
          `perf_test_${Date.now()}_${i}`
        )
      );
    }
    await Promise.all(promises);
    
    const db = getDatabase();
    const start = performance.now();
    
    // Query using indexed column
    const gatekeepers = db.prepare(`
      SELECT * FROM gatekeepers 
      WHERE line_user_id LIKE ? 
      ORDER BY created_at DESC
    `).all('perf_test_%');
    
    const end = performance.now();
    const duration = end - start;
    
    expect(gatekeepers.length).toBeGreaterThanOrEqual(10);
    expect(duration).toBeLessThan(100); // Indexed query should be fast
  });
});

describe('Performance Tests: Memory Usage', () => {
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;

  beforeEach(() => {
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      const testKey = generateKey();
      process.env.ENCRYPTION_MASTER_KEY = testKey.toString('base64');
    }
  });

  afterEach(() => {
    if (originalEnv) {
      process.env.ENCRYPTION_MASTER_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_MASTER_KEY;
    }
  });

  it('should not leak memory during multiple operations', async () => {
    const initialMemory = process.memoryUsage().heapUsed;
    
    // Perform many operations
    for (let i = 0; i < 100; i++) {
      const secret = generateSecret();
      await encryptSecret(secret);
    }
    
    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }
    
    const finalMemory = process.memoryUsage().heapUsed;
    const memoryIncrease = finalMemory - initialMemory;
    
    // Memory increase should be reasonable (< 10MB for 100 operations)
    expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
  });

  it('should handle large file buffers efficiently', async () => {
    const largeBuffer = Buffer.alloc(50 * 1024 * 1024); // 50MB
    largeBuffer.fill('A');
    
    const start = performance.now();
    const hash = calculateBufferHash(largeBuffer);
    const end = performance.now();
    
    expect(hash).toBeDefined();
    expect(end - start).toBeLessThan(10000); // Should complete in < 10 seconds
  });
});

