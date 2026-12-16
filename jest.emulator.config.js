/** Tests that run against the Firebase emulators: `npm run test:emulator`. */
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/emulator/**/*.test.ts'],
  transform: { '^.+\\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'] }] },
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
