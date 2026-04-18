/**
 * Gatekeeper Routes Comprehensive Tests
 * Tests for Sprint 6: Gatekeeper Registration and Management API endpoints
 * 
 * @module tests/routes/gatekeeper.test
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { getDatabase } from '../../src/database/db.js';
import { generateKey } from '../../src/services/encryptionService.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import gatekeeperRouter from '../../src/routes/gatekeeper.js';
import crypto from 'crypto';

describe('Gatekeeper Routes', () => {
  let app;
  const testLineUserId = `test_line_${Date.now()}`;
  const testPatientId = `test_patient_${Date.now()}`;
  let testGatekeeperId;
  const originalEnv = process.env.ENCRYPTION_MASTER_KEY;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use('/api/gatekeeper', gatekeeperRouter);
    app.use(errorHandler);
  });

  beforeEach(() => {
    // Set up test encryption key
    if (!process.env.ENCRYPTION_MASTER_KEY) {
      const testKey = generateKey();
      process.env.ENCRYPTION_MASTER_KEY = testKey.toString('base64');
    }

    // Clean up test data
    const db = getDatabase();
    db.prepare('DELETE FROM gatekeeper_auth_logs WHERE gatekeeper_id IN (SELECT id FROM gatekeepers WHERE line_user_id LIKE ?)').run('test_%');
    db.prepare('DELETE FROM gatekeepers WHERE line_user_id LIKE ?').run('test_%');
  });

  afterEach(() => {
    // Clean up test data
    const db = getDatabase();
    db.prepare('DELETE FROM gatekeeper_auth_logs WHERE gatekeeper_id IN (SELECT id FROM gatekeepers WHERE line_user_id LIKE ?)').run('test_%');
    db.prepare('DELETE FROM gatekeepers WHERE line_user_id LIKE ?').run('test_%');

    // Restore original env
    if (originalEnv) {
      process.env.ENCRYPTION_MASTER_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_MASTER_KEY;
    }
  });

  describe('POST /api/gatekeeper/register', () => {
    it('should register a new gatekeeper', async () => {
      const response = await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: testLineUserId
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeDefined();
      expect(response.body.data.gatekeeperId).toBeDefined();
      expect(response.body.data.lineUserId).toBe(testLineUserId);
      expect(response.body.data.totpSetupUrl).toBeDefined();

      testGatekeeperId = response.body.data.gatekeeperId;
    });

    it('should register gatekeeper with phone number', async () => {
      const response = await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: `${testLineUserId}_phone`,
          phoneNumber: '+886912345678'
        });

      expect(response.status).toBe(200);
      expect(response.body.data.gatekeeperId).toBeDefined();
    });

    it('should return 400 for missing patientId', async () => {
      const response = await request(app)
        .post('/api/gatekeeper/register')
        .send({
          lineUserId: testLineUserId
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it('should return 400 for missing lineUserId', async () => {
      const response = await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it('should return 409 for duplicate registration', async () => {
      // Register first time
      await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: testLineUserId
        });

      // Try to register again
      const response = await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: testLineUserId
        });

      expect(response.status).toBe(409);
      expect(response.body.status).toBe('error');
    });
  });

  describe('GET /api/gatekeeper/:gatekeeperId', () => {
    beforeEach(async () => {
      // Register a gatekeeper first
      const registerResponse = await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: testLineUserId
        });
      testGatekeeperId = registerResponse.body.data.gatekeeperId;
    });

    it('should return gatekeeper information', async () => {
      const response = await request(app)
        .get(`/api/gatekeeper/${testGatekeeperId}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeDefined();
      expect(response.body.data.id).toBe(testGatekeeperId);
      expect(response.body.data.lineUserId).toBe(testLineUserId);
      expect(response.body.data.patientId).toBe(testPatientId);
      expect(response.body.data.isActive).toBe(true);
    });

    it('should return 404 for non-existent gatekeeper', async () => {
      const response = await request(app)
        .get('/api/gatekeeper/99999');

      expect(response.status).toBe(404);
      expect(response.body.status).toBe('error');
    });

    it('should return 400 for invalid gatekeeper ID', async () => {
      const response = await request(app)
        .get('/api/gatekeeper/invalid');

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });
  });

  describe('GET /api/gatekeeper/by-line-user/:lineUserId', () => {
    beforeEach(async () => {
      // Register a gatekeeper first
      const registerResponse = await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: testLineUserId
        });
      testGatekeeperId = registerResponse.body.data.gatekeeperId;
    });

    it('should return gatekeeper by LINE User ID', async () => {
      const response = await request(app)
        .get(`/api/gatekeeper/by-line-user/${testLineUserId}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeDefined();
      expect(response.body.data.id).toBe(testGatekeeperId);
      expect(response.body.data.lineUserId).toBe(testLineUserId);
    });

    it('should return 404 for non-existent gatekeeper', async () => {
      const response = await request(app)
        .get('/api/gatekeeper/by-line-user/non_existent_user');

      expect(response.status).toBe(404);
      expect(response.body.status).toBe('error');
    });
  });

  describe('GET /api/gatekeeper/patient/:patientId', () => {
    beforeEach(async () => {
      // Register multiple gatekeepers for same patient
      await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: `${testLineUserId}_1`
        });
      await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: `${testLineUserId}_2`
        });
    });

    it('should list gatekeepers for a patient', async () => {
      const response = await request(app)
        .get(`/api/gatekeeper/patient/${testPatientId}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeDefined();
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThanOrEqual(2);
    });

    it('should return empty array for patient with no gatekeepers', async () => {
      const response = await request(app)
        .get('/api/gatekeeper/patient/non_existent_patient');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(0);
    });
  });

  describe('PUT /api/gatekeeper/:gatekeeperId', () => {
    beforeEach(async () => {
      // Register a gatekeeper first
      const registerResponse = await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: testLineUserId
        });
      testGatekeeperId = registerResponse.body.data.gatekeeperId;
    });

    it('should update gatekeeper patient ID', async () => {
      const newPatientId = `new_patient_${Date.now()}`;
      const response = await request(app)
        .put(`/api/gatekeeper/${testGatekeeperId}`)
        .send({
          patientId: newPatientId
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.patientId).toBe(newPatientId);
    });

    it('should update gatekeeper phone number', async () => {
      const response = await request(app)
        .put(`/api/gatekeeper/${testGatekeeperId}`)
        .send({
          phoneNumber: '+886987654321'
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
    });

    it('should update gatekeeper active status', async () => {
      const response = await request(app)
        .put(`/api/gatekeeper/${testGatekeeperId}`)
        .send({
          isActive: false
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.isActive).toBe(false);
    });

    it('should return 400 for no update fields', async () => {
      const response = await request(app)
        .put(`/api/gatekeeper/${testGatekeeperId}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it('should return 404 for non-existent gatekeeper', async () => {
      const response = await request(app)
        .put('/api/gatekeeper/99999')
        .send({
          isActive: false
        });

      expect(response.status).toBe(404);
      expect(response.body.status).toBe('error');
    });
  });

  describe('POST /api/gatekeeper/:gatekeeperId/deactivate', () => {
    beforeEach(async () => {
      // Register a gatekeeper first
      const registerResponse = await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: testLineUserId
        });
      testGatekeeperId = registerResponse.body.data.gatekeeperId;
    });

    it('should deactivate gatekeeper', async () => {
      const response = await request(app)
        .post(`/api/gatekeeper/${testGatekeeperId}/deactivate`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.isActive).toBe(false);
    });

    it('should return 404 for non-existent gatekeeper', async () => {
      const response = await request(app)
        .post('/api/gatekeeper/99999/deactivate');

      expect(response.status).toBe(404);
      expect(response.body.status).toBe('error');
    });
  });

  describe('POST /api/gatekeeper/:gatekeeperId/activate', () => {
    beforeEach(async () => {
      // Register and deactivate a gatekeeper first
      const registerResponse = await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: testLineUserId
        });
      testGatekeeperId = registerResponse.body.data.gatekeeperId;
      
      await request(app)
        .post(`/api/gatekeeper/${testGatekeeperId}/deactivate`);
    });

    it('should activate gatekeeper', async () => {
      const response = await request(app)
        .post(`/api/gatekeeper/${testGatekeeperId}/activate`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.isActive).toBe(true);
    });

    it('should return 404 for non-existent gatekeeper', async () => {
      const response = await request(app)
        .post('/api/gatekeeper/99999/activate');

      expect(response.status).toBe(404);
      expect(response.body.status).toBe('error');
    });
  });

  describe('Integration: Full Gatekeeper CRUD Flow', () => {
    it('should complete full CRUD operations', async () => {
      // 1. Register
      const registerResponse = await request(app)
        .post('/api/gatekeeper/register')
        .send({
          patientId: testPatientId,
          lineUserId: testLineUserId
        });
      expect(registerResponse.status).toBe(200);
      const gatekeeperId = registerResponse.body.data.gatekeeperId;

      // 2. Get by ID
      const getResponse = await request(app)
        .get(`/api/gatekeeper/${gatekeeperId}`);
      expect(getResponse.status).toBe(200);
      expect(getResponse.body.data.id).toBe(gatekeeperId);

      // 3. Get by LINE User ID
      const getByLineResponse = await request(app)
        .get(`/api/gatekeeper/by-line-user/${testLineUserId}`);
      expect(getByLineResponse.status).toBe(200);
      expect(getByLineResponse.body.data.id).toBe(gatekeeperId);

      // 4. Update
      const updateResponse = await request(app)
        .put(`/api/gatekeeper/${gatekeeperId}`)
        .send({
          isActive: false
        });
      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.data.isActive).toBe(false);

      // 5. Activate
      const activateResponse = await request(app)
        .post(`/api/gatekeeper/${gatekeeperId}/activate`);
      expect(activateResponse.status).toBe(200);
      expect(activateResponse.body.data.isActive).toBe(true);
    });
  });
});
