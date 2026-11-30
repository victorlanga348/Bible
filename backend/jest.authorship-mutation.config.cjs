// Same Jest runner and strict compiler options; focus its TypeScript graph on
// the same files as the mutation checker, rather than unrelated project tests.
const regular = require('./jest.mutation.config.cjs');
module.exports = { ...regular, transform: { '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.authorship-mutation.json' }] } };
