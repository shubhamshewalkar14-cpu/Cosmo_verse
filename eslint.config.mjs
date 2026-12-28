import js from '@eslint/js';
import ts from 'typescript-eslint';
import globals from 'globals';
import { defineConfig } from 'eslint/config';

export default defineConfig(
  { ignores: ['dist/**', 'public/**', '.baseline/**', 'coverage/**', 'playwright-report/**', 'test-results/**',
    'backend/.venv/**', '**/.pytest_cache/**', '**/__pycache__/**', '**/.mypy_cache/**',
    '**/.ruff_cache/**', 'recordings/**', '.vite/**', '**/.env*', '**/cosmoverse.db*'] },
  {
    files: ['**/*.{ts,tsx,mts}'],
    extends: [js.configs.recommended, ts.configs.recommended],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^React$' }],
    },
  },
  {
    files: ['**/*.{js,mjs}'],
    extends: [js.configs.recommended],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
);
