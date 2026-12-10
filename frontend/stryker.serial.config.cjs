const globalConfig = require('./stryker.config.json');

// Keep the complete global scope and checks. On Windows, avoid a sandbox
// junction to the project's dependencies and keep the evidence for review.
module.exports = {
  ...globalConfig,
  concurrency: 1,
  symlinkNodeModules: false,
  cleanTempDir: false,
  incremental: true,
  incrementalFile: 'reports/mutation/global/incremental-serial.json',
  ignorePatterns: [...(globalConfig.ignorePatterns ?? []), '.env', '.env.*'],
};
