/**
 * Admin Authentication Middleware Tests
 * Tests for admin authentication security (Issue #1)
 * @module tests/middleware/adminAuth.test
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { requireAdmin } from '../../src/middleware/adminAuth.js';

describe('Admin Authentication Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      headers: {},
      body: {},
      query: {},
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
    
    // Set up test admin users
    process.env.ADMIN_USER_IDS = 'admin_user_123,admin_user_456';
  });

  describe('requireAdmin middleware', () => {
    it('should allow admin user via x-user-id header', () => {
      req.headers['x-user-id'] = 'admin_user_123';
      
      requireAdmin(req, res, next);
      
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
      expect(req.user).toEqual({ id: 'admin_user_123', isAdmin: true });
    });

    it('should allow admin user via body userId', () => {
      req.body.userId = 'admin_user_456';
      
      requireAdmin(req, res, next);
      
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
      expect(req.user).toEqual({ id: 'admin_user_456', isAdmin: true });
    });

    it('should allow admin user via query userId', () => {
      req.query.userId = 'admin_user_123';
      
      requireAdmin(req, res, next);
      
      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should deny non-admin user', () => {
      req.headers['x-user-id'] = 'regular_user_789';
      
      requireAdmin(req, res, next);
      
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: '需要管理員權限',
      });
    });

    it('should deny request without user ID', () => {
      requireAdmin(req, res, next);
      
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: '需要用戶身份驗證',
      });
    });

    it('should deny access when ADMIN_USER_IDS is not set', () => {
      delete process.env.ADMIN_USER_IDS;
      req.headers['x-user-id'] = 'admin_user_123';
      
      requireAdmin(req, res, next);
      
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: '管理員功能未配置',
      });
    });

    it('should handle empty user ID', () => {
      req.headers['x-user-id'] = '';
      
      requireAdmin(req, res, next);
      
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it('should handle whitespace in admin list', () => {
      process.env.ADMIN_USER_IDS = 'admin_user_123 , admin_user_456 ';
      req.headers['x-user-id'] = 'admin_user_123';
      
      requireAdmin(req, res, next);
      
      expect(next).toHaveBeenCalled();
    });
  });
});

