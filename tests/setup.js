/**
 * Jest Test Setup
 * Global test configuration and utilities
 */

import { jest } from '@jest/globals';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdir, rm } from 'fs/promises';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables for tests
dotenv.config({ path: join(__dirname, '..', '.env.test') });

// Set test environment variables
process.env.NODE_ENV = 'test';

// Set OpenAI API key for tests (needed before modules are loaded)
// This ensures services that initialize clients at module level can access it
if (!process.env.OPENAI_API_KEY) {
  process.env.OPENAI_API_KEY = 'test-api-key';
}
// Set OpenAI API key for tests (needed before service modules load)
process.env.OPENAI_API_KEY = process.env.OPENAI_API_KEY || 'test-api-key';

// Test database path
const TEST_DB_DIR = join(__dirname, '..', 'database', 'test');
const TEST_DB_PATH = join(TEST_DB_DIR, 'test.db');

// Global test utilities
global.testDbPath = TEST_DB_PATH;
global.testDbDir = TEST_DB_DIR;

// Setup before all tests
beforeAll(async () => {
  // Create test database directory
  if (!existsSync(TEST_DB_DIR)) {
    await mkdir(TEST_DB_DIR, { recursive: true });
  }
});

// Cleanup after all tests
afterAll(async () => {
  // Clean up test database if needed
  // Note: Keep test database for debugging, but can be cleaned in CI/CD
});

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Increase timeout for integration tests
jest.setTimeout(30000); // 30 seconds

