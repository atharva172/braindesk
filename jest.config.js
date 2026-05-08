module.exports = {
  testEnvironment: 'node',
  verbose: true,
  setupFilesAfterEnv: ['<rootDir>/tests/setup-mongodb.js'],
  testMatch: ['**/tests/**/*.test.js']
};
