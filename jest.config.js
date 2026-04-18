export default {
  testEnvironment: 'node',
  transform: {},
  // Remove moduleNameMapper that strips .js extension
  // ES modules require .js extension, and jest.unstable_mockModule needs the actual file path
  // The mapper was causing resolution failures when mocking modules
  // Since package.json has "type": "module", .js files are already treated as ES modules
  moduleNameMapper: {},
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/**/*.test.js',
    '!src/**/__tests__/**',
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
  coverageReporters: ['text', 'lcov', 'html'],
};

