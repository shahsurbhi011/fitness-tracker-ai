import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';
import prettier from 'eslint-config-prettier';

// eslint-config-next already bundles TypeScript and React support, so the web
// app uses it as its primary config rather than layering the shared base (which
// would double-register the @typescript-eslint plugin). Prettier is applied last
// to disable stylistic rules that conflict with formatting.
const __dirname = dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: __dirname });

const config = [
  ...compat.extends('next/core-web-vitals', 'next/typescript', 'plugin:jsx-a11y/recommended'),
  prettier,
  {
    // Determinism guard (Packet 004 §16.2): rule engines must be pure — no
    // wall-clock, no randomness. Enforced mechanically, not by convention.
    files: ['src/server/workout/engines/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'Date', message: 'Rule engines must be deterministic — no wall-clock (Date).' },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Rule engines must be deterministic — no Math.random().',
        },
        {
          object: 'Date',
          property: 'now',
          message: 'Rule engines must be deterministic — no Date.now().',
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date']",
          message: 'Rule engines must be deterministic — no new Date().',
        },
      ],
    },
  },
  {
    ignores: ['.next/**', 'next-env.d.ts'],
  },
];

export default config;
