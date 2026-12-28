import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

const camelCaseNames = {
  '@typescript-eslint/naming-convention': [
    'error',
    // Components are functions, so PascalCase is allowed for them too.
    { selector: ['variable', 'function'], format: ['camelCase', 'PascalCase'], leadingUnderscore: 'allow' },
    { selector: 'parameter', format: ['camelCase', 'PascalCase'], leadingUnderscore: 'allow' },
    { selector: 'variable', modifiers: ['destructured'], format: null },
    { selector: 'typeLike', format: ['PascalCase'] },
  ],
};

export default tseslint.config(
  { ignores: ['dist', 'coverage', '*.mjs'] },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      ...camelCaseNames,
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Markup takes more lines than logic, so components get a higher limit than the server code.
      'max-lines-per-function': ['warn', { max: 45, skipBlankLines: true, skipComments: true }],
      'no-console': 'error',
      eqeqeq: 'error',
    },
  },
  { files: ['src/**/*.test.tsx', 'src/**/*.test.ts'], rules: { 'max-lines-per-function': 'off' } },
);
