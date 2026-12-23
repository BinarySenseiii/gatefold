import next from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

const restrict = (group, message) => ({ group, message });

const eslintConfig = [
  ...next,
  ...nextTs,
  prettier,
  {
    ignores: [
      '.next/**',
      'src/db/generated/**',
      'next-env.d.ts',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  {
    rules: {
      '@next/next/no-img-element': 'off',
      '@typescript-eslint/consistent-type-imports': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            restrict(
              ['@/modules/catalog/providers/*'],
              'Go through @/modules/catalog. Providers are an internal seam.',
            ),
            restrict(
              ['@/modules/playback/*', '!@/modules/playback/react'],
              'Go through @/modules/playback or @/modules/playback/react.',
            ),
          ],
        },
      ],
    },
  },
  { files: ['src/modules/**', 'e2e/**'], rules: { 'no-restricted-imports': 'off' } },
];

export default eslintConfig;
