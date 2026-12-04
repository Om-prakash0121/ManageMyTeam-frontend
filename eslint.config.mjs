/** @type {import('eslint').Linter.FlatConfig[]} */
const config = [
  {
    ignores: [
      '**/.next/**',
      '**/.next-dev/**',
      '**/node_modules/**',
      'next-env.d.ts',
    ],
  },
];

export default config;
