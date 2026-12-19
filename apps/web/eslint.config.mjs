import next from '@job1838/config/eslint/next';

export default [
  { ignores: ['.next/**', 'next-env.d.ts', 'node_modules/**'] },
  ...next,
];