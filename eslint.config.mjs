import eslint from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const noCommentsRule = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Proíbe comentários: o código deve se explicar sozinho' },
    messages: { noComments: 'Comentários não são permitidos. Renomeie ou extraia uma função.' },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          context.report({ loc: comment.loc, messageId: 'noComments' });
        }
      },
    };
  },
};

const cleanCodePlugin = { rules: { 'no-comments': noCommentsRule } };

export default defineConfig(
  globalIgnores(['dist/', 'coverage/', 'node_modules/', '.github/modernize/']),
  eslint.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { 'clean-code': cleanCodePlugin },
    rules: {
      'clean-code/no-comments': 'error',
      'no-console': 'error',
      eqeqeq: ['error', 'always'],
      'prefer-const': 'error',
      'no-else-return': ['error', { allowElseIf: false }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/server.ts', 'scripts/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    files: ['**/*.mjs', '**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
    rules: { 'clean-code/no-comments': 'off' },
  },
  eslintConfigPrettier,
);
