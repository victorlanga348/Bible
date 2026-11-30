const globalConfig = require('./stryker.config.json');

// Mutate the entire new delay helper, retaining the existing checker/operators.
// This focused report does not replace the global mutation gate.
module.exports = {
  ...globalConfig,
  mutate: ['src/shared/api/retry-after.ts'],
  incremental: false,
  vitest: { ...globalConfig.vitest, configFile: 'vitest.provider-recovery.config.ts' },
  jsonReporter: { fileName: 'reports/mutation/provider-recovery/mutation.json' },
  htmlReporter: { fileName: 'reports/mutation/provider-recovery/mutation.html' },
};
