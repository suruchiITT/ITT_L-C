import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

const camelCaseNames = {
  '@typescript-eslint/naming-convention': [
    'error',
    { selector: ['variable', 'function', 'parameter'], format: ['camelCase'], leadingUnderscore: 'allow' },
    // Fixed lists such as BOOKING_STATUSES, and Mongoose models such as EventModel.
    { selector: 'variable', modifiers: ['const', 'global'], format: ['camelCase', 'UPPER_CASE', 'PascalCase'] },
    { selector: 'variable', modifiers: ['destructured'], format: null },
    { selector: 'typeLike', format: ['PascalCase'] },
  ],
};

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'uploads', '*.js', '*.mjs'] },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      ...camelCaseNames,
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'max-lines-per-function': ['warn', { max: 25, skipBlankLines: true, skipComments: true }],
      'no-console': 'error',
      eqeqeq: 'error',
    },
  },
  { files: ['tests/**'], rules: { 'max-lines-per-function': 'off', '@typescript-eslint/no-explicit-any': 'off' } },
);
