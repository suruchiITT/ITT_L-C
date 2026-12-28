/** @type {import('jest').Config} */
// The MongoDB driver uses import(), which Jest only allows with --experimental-vm-modules (see package.json).
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.ts'],
  transform: { '^.+\\.ts$': ['@swc/jest', { jsc: { parser: { syntax: 'typescript' }, target: 'es2023' }, module: { type: 'commonjs' } }] },
  setupFiles: ['<rootDir>/tests/helpers/testEnvironment.ts'],
  testTimeout: 30000,
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts', '!src/seed/**'],
  coverageThreshold: { global: { statements: 80, lines: 80, functions: 80 } },
};
