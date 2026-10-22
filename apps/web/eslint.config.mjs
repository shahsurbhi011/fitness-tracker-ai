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
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  prettier,
  {
    ignores: ['.next/**', 'next-env.d.ts'],
  },
];

export default config;
