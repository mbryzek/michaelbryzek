/**
 * These helpers are what the suites asserting on a source file's own text stand
 * on, and their failure mode is silence: a folder read that lists the wrong files
 * leaves a sweep green with nothing swept. Each is pinned against the file resolved
 * relative to this test, never against the directory vitest was started from.
 */
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readSource, readSourceDir } from './source';

describe('readSource', () => {
  it('resolves against the caller, whatever directory vitest started in', () => {
    const cwd = process.cwd();
    process.chdir('/');
    try {
      expect(readSource(import.meta.url, './source.ts')).toContain('export function readSource(');
    } finally {
      process.chdir(cwd);
    }
  });
});

describe('readSourceDir', () => {
  it('reads one level, named by file, sorted', () => {
    const names = readSourceDir(import.meta.url, '.', '.test.ts').map(([name]) => name);

    expect(names).toContain('source.test.ts');
    expect(names).toEqual([...names].sort());
  });

  it('does not recurse', () => {
    const names = readSourceDir(import.meta.url, '../..', '.astro').map(([name]) => name);

    expect(names).not.toContain(join('lib', 'components', 'ui', 'Link.astro'));
  });
});
