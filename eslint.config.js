import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const missingSomewhere = (name) => ({ name, message: 'Not on every platform the library runs on.' });

export default defineConfig(
  { ignores: ['dist', '.claude'] },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...[
          'AbortSignal',
          'DOMException',
          'URL',
          'URLSearchParams',
          'XMLHttpRequest',
          'document',
          'indexedDB',
          'localStorage',
          'location',
          'navigator',
          'process',
          'sessionStorage',
          'window',
        ].map(missingSomewhere),
      ],
      'no-restricted-imports': ['error', { patterns: [{ group: ['node:*'], message: 'Only Node has these.' }] }],
    },
  },
  {
    files: ['test/**/*.ts'],
    // node:test returns a promise from test() that it tracks itself.
    rules: { '@typescript-eslint/no-floating-promises': 'off' },
  },
);
