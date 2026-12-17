import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    rules: {
      // La base heredada modela filas SQLite y payloads dinámicos con any.
      // TypeScript sigue en modo strict; nuevas mejoras deben endurecer tipos gradualmente.
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    files: ['next.config.js', 'postcss.config.js', 'tailwind.config.js'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    ignores: [
      'node_modules/**',
      '.next/**',
      '.test-tmp/**',
      'out/**',
      'build/**',
      'coverage/**',
      'data/**',
      'public/**',
      'next-env.d.ts',
    ],
  },
];

export default eslintConfig;
