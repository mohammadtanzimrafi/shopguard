import { readdirSync } from 'node:fs';
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import playwright from 'eslint-plugin-playwright';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const targets = readdirSync(new URL('./targets', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

// ---- Architecture boundaries (see docs/adr/002 and the architecture spec) -------------------------
const NO_EXPECT = ['@playwright/test', '@shopguard/core'].map((name) => ({
  name,
  importNames: ['expect'],
  message: 'Pages and components hold locators and actions; assertions belong in tests.',
}));

const boundaries = (patterns, { noExpect = false } = {}) => ({
  'no-restricted-imports': ['error', { patterns, ...(noExpect && { paths: NO_EXPECT }) }],
});

const coreBoundary = [
  {
    group: ['**/targets/**', '**/suites/**', '@shopguard/*', '!@shopguard/core'],
    message: 'packages/core knows no app: it must not import targets, suites, tools or the dashboard.',
  },
];

const genericSuiteBoundary = [
  {
    group: ['**/targets/**', '**/packages/**', '@shopguard/*', '!@shopguard/core'],
    message: 'Generic suites import only @shopguard/core and reach the app through the target registry.',
  },
];

const packBoundary = (id) => [
  {
    group: ['**/suites/**', '**/packages/**', '@shopguard/*', '!@shopguard/core'],
    message: 'A target pack imports only @shopguard/core.',
  },
  ...targets
    .filter((other) => other !== id)
    .map((other) => ({ group: [`**/${other}/**`], message: 'No target pack imports another.' })),
];

const pageFiles = (id) => [`targets/${id}/pages/**/*.ts`, `targets/${id}/components/**/*.ts`];

export default defineConfig(
  globalIgnores([
    '**/node_modules/',
    'playwright-report/',
    'blob-report/',
    'test-results/',
    'allure-results/',
    'allure-report/',
    'reports/',
    '.auth/',
    'packages/dashboard/dist/',
    'packages/tools/templates/',
  ]),
  js.configs.recommended,
  tseslint.configs.strict,
  {
    languageOptions: { globals: globals.node },
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-empty-pattern': 'off', // Playwright fixtures use `async ({}, use) => ...`
      eqeqeq: ['error', 'always'],
    },
  },

  { files: ['packages/core/**/*.ts'], rules: boundaries(coreBoundary) },
  { files: ['packages/core/src/ui/**/*.ts'], rules: boundaries(coreBoundary, { noExpect: true }) },
  { files: ['suites/**/*.ts'], rules: boundaries(genericSuiteBoundary) },
  ...targets.map((id) => ({ files: [`targets/${id}/**/*.ts`], rules: boundaries(packBoundary(id)) })),
  ...targets.map((id) => ({ files: pageFiles(id), rules: boundaries(packBoundary(id), { noExpect: true }) })),

  // ---- Test quality: no hard waits, no focused tests, skips only with a condition and reason -----------
  {
    files: ['targets/*/tests/**/*.ts', 'suites/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/no-skipped-test': ['error', { allowConditional: true }],
      'playwright/no-conditional-in-test': 'error',
      'playwright/no-conditional-expect': 'error',
      'playwright/expect-expect': ['error', { assertFunctionNames: ['expectApiError', 'expectSchema'] }],
      'playwright/valid-title': 'off', // titles are built from page names in generic suites
    },
  },
  {
    files: ['targets/*/pages/**/*.ts', 'targets/*/components/**/*.ts', 'packages/core/src/ui/**/*.ts'],
    plugins: { playwright },
    rules: {
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-element-handle': 'error',
      'playwright/no-eval': 'error',
      'playwright/no-force-option': 'error',
    },
  },

  // ---- Plain JavaScript runtimes ------------------------------------------------------------------
  {
    files: ['perf/k6/**/*.js', 'targets/*/perf/**/*.js'],
    languageOptions: {
      globals: { __ENV: 'readonly', __VU: 'readonly', __ITER: 'readonly', open: 'readonly', console: 'readonly' },
    },
  },
  { files: ['packages/dashboard/src/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['**/*.cjs'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },

  prettier,
);
