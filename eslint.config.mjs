import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import google from 'eslint-config-google';
import globals from 'globals';

export default tseslint.config(
    {
      ignores: [
        'node_modules/**',
        'dist/**',
        'coverage/**',
      ],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
      files: ['**/*.ts'],
      languageOptions: {
        globals: {
          ...globals.node,
        },
      },
      rules: {
        ...google.rules,

        'require-jsdoc': 'off',
        'valid-jsdoc': 'off',
        'no-undef': 'off',
        'new-cap': 'off',

        'no-unused-vars': 'off',
        '@typescript-eslint/no-unused-vars': [
          'error',
          {
            argsIgnorePattern: '^_',
          },
        ],
      },
    },

    {
      files: ['**/*.cjs'],
      languageOptions: {
        globals: {
          ...globals.node,
          ...globals.commonjs,
        },
      },
      rules: {
        '@typescript-eslint/no-require-imports': 'off',
      },
    },
  
);