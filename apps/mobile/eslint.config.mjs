import expoConfig from 'eslint-config-expo/flat.js';
import prettier from 'eslint-config-prettier';

export default [
  ...expoConfig,
  prettier,
  {
    ignores: ['dist/**', '.expo/**'],
  },
];
