import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import sveltePlugin from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';
import globals from 'globals';
import prettier from 'eslint-config-prettier';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// The config skeleton and the Power-of-Ten rules, read from the devops release this machine runs
// (ISS-186580). They live once, in devops `templates/eslint/eslint.base.js` and the
// `eslint.p10.js` beside it, and `dev ci template` prints that file's path in the release on
// PATH, so a rule change is one devops release and no pull request here. `dev` on PATH is required
// to lint: without it this throws rather than linting with no shared rules.
const basePath = execFileSync('dev', ['ci', 'template', 'eslint/eslint.base.js'], { encoding: 'utf8' }).trim();
const { blocks, conditionalSpreadShorthand, unusedVars } = await import(pathToFileURL(basePath).href);
const { untyped: p10Untyped } = await import(
  pathToFileURL(execFileSync('dev', ['ci', 'template', 'eslint/eslint.p10.js'], { encoding: 'utf8' }).trim()).href
);

// The root config files are linted here, by the untyped block below, not ignored.
const b = blocks(
  { js, tsPlugin, tsParser, sveltePlugin, svelteParser, globals, prettier },
  { ignores: ['ci-test-reports/**', '!*.config.js', '!*.config.ts'] }
);

/** @type {import('eslint').Linter.Config[]} */
export default [
  b.ignores,
  b.recommended,
  { ...b.ts, files: ['src/**/*.ts'] },
  { ...b.svelteTs, files: ['src/**/*.svelte.ts'] },
  b.componentTests,
  b.svelte,

  // Root config files (*.config.js / *.config.ts), deliberately not type-aware: they sit outside
  // tsconfig's include, so `project` parsing would fail on them. `p10Untyped` is every P10 rule
  // except the ones that read types.
  {
    files: ['*.js', '*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
      globals: { ...globals.node }
    },
    plugins: { '@typescript-eslint': tsPlugin },
    rules: { ...p10Untyped, ...unusedVars, 'no-restricted-syntax': conditionalSpreadShorthand }
  },
  b.tests,
  b.prettier
];
