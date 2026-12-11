// G20.16 (issue #487): focused async/error check for production tools/*.mjs.
// Type-aware rules only — the two defect classes the task names: forgotten
// asynchronous work and empty error handlers. No formatting, no style rules.
//
// The enforced file selection is owned by tools/validate/tools-check.mjs,
// which passes an explicit list; the ignores below only keep a manual
// `npx eslint tools` aligned with it. A file the runner enforces but the
// config ignores is skipped with a warning, not a failure — the guard suite
// asserts the config ignores nothing from the enforced selection.
//
// Product zones (app, components, controllers, contracts, core, services, web): a
// type-aware pass over their TypeScript sources with the rule groups the lint
// task names. The violations that predate the rules live in
// eslint-suppressions.json — ESLint's own bulk suppressions: `npm run lint`
// fails on a violation the file does not hold and on an entry that no longer
// occurs, so the baseline only shrinks (`npm run lint:baseline` prunes it).
// tools/validate/lint.test.mjs keeps the rules, the scripts and the CI step
// wired; its probes under tools/validate/fixtures/product/ are linted by the
// same objects as the zones (--no-ignore) and stay out of every normal run.
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

const PRODUCT_FILES = [
  ...['app', 'components', 'controllers', 'contracts', 'core', 'services', 'web']
    .map(zone => `${zone}/**/*.{ts,tsx,mts,cts}`),
  // The guard suite's probes: the zones' rules, never a normal run.
  'tools/validate/fixtures/product/**/*.ts',
  'tools/validate/fixtures/product/**/*.tsx',
];

export default tseslint.config(
  {
    // Tests run under node --test with their own conventions; fixtures carry
    // deliberate violations for the negative guards and are linted by them
    // with --no-ignore instead.
    ignores: [
      'tools/**/*.test.mjs', 'tools/**/fixtures/**', '**/*.test.*', '**/*.spec.*', '**/fixtures/**',
      'web/.next/**', 'web/content/**', 'web/test-browser/**', 'web/e2e/**',
    ],
  },
  {
    files: ['tools/**/*.mjs'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        project: 'tsconfig.tools.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      'no-empty': ['error', { allowEmptyCatch: false }],
    },
  },
  {
    // The zones span four tsconfig projects (root, services, core, web):
    // the project service takes each file's nearest one.
    files: PRODUCT_FILES,
    // All exceptions belong to the committed baseline, not inline overrides.
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' },
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { '@typescript-eslint': tseslint.plugin, 'react-hooks': reactHooks },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'no-empty': ['error', { allowEmptyCatch: false }],
    },
  },
  {
    // Layer boundary (code-review.md §4): the network is reached from
    // services/ only. Colours are tokens: a literal outside
    // components/design-tokens.ts is a finding.
    files: PRODUCT_FILES,
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'fetch() belongs in services/ — call a service function.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'globalThis', property: 'fetch', message: 'fetch() belongs in services/ — call a service function.' },
        { object: 'window', property: 'fetch', message: 'fetch() belongs in services/ — call a service function.' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
          message: 'A colour literal outside components/design-tokens.ts — use the token.',
        },
        {
          selector: 'TemplateLiteral[expressions.length=0] > TemplateElement[value.cooked=/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
          message: 'A colour literal outside components/design-tokens.ts — use the token.',
        },
      ],
    },
  },
  // The two exceptions above, each as the later object that switches its rule
  // off for the files it covers.
  {
    files: ['services/**/*.{ts,tsx,mts,cts}'],
    rules: { 'no-restricted-globals': 'off', 'no-restricted-properties': 'off' },
  },
  {
    files: ['components/design-tokens.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  }
);
