/**
 * The walker is the foundation of two sweeps that guard rules no compiler can
 * see, and its failure mode is silence: a walk that stops recursing, or that
 * hands back a path `readFileSync` cannot open, leaves both suites green with
 * nothing swept. Each suite carries a canary against that, and this pins the
 * shared half once so the canaries are not the only thing standing there.
 */
import { readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { astroSources, readSources, sourceFiles } from './walk';

describe('astroSources', () => {
  const files = astroSources('src');

  it('recurses past the root, rather than listing one level', () => {
    // Four directories deep, so a walk that stopped at `src` would miss it.
    expect(files).toContain(join('src', 'lib', 'components', 'ui', 'Link.astro'));
  });

  it('returns repo-relative paths a caller can read as it got them', () => {
    for (const path of files) {
      expect(isAbsolute(path), `${path} is absolute`).toBe(false);
      expect(() => readFileSync(path, 'utf8')).not.toThrow();
    }
  });

  it('returns only .astro files', () => {
    for (const path of files) {
      expect(path.endsWith('.astro'), `${path} is not a .astro file`).toBe(true);
    }
  });

  it('sweeps only under the root it was given', () => {
    const pages = astroSources(join('src', 'pages'));

    expect(pages.length).toBeGreaterThan(0);
    expect(pages.length).toBeLessThan(files.length);
    for (const path of pages) {
      expect(files).toContain(path);
    }
  });

  it('is sorted, so a failing sweep names files in a stable order', () => {
    expect(files).toStrictEqual([...files].sort());
  });
});

describe('sourceFiles', () => {
  const files = sourceFiles('src', ['.css', '.astro']);

  it('takes every suffix it is given, and nothing else', () => {
    expect(files).toContain(join('src', 'app.css'));
    expect(files).toContain(join('src', 'lib', 'components', 'ui', 'Link.astro'));
    expect(files.every((path) => path.endsWith('.css') || path.endsWith('.astro'))).toBe(true);
  });

  it('lists the .astro files astroSources does', () => {
    expect(files.filter((path) => path.endsWith('.astro'))).toEqual(astroSources('src'));
  });
});

describe('readSources', () => {
  it('pairs each listed path with its text, in the same order', () => {
    const entries = readSources('src', ['.css']);

    expect(entries.map(([path]) => path)).toEqual(sourceFiles('src', ['.css']));
    expect(Object.fromEntries(entries)[join('src', 'app.css')]).toBe(readFileSync(join('src', 'app.css'), 'utf8'));
  });
});
