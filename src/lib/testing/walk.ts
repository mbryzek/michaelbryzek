/**
 * Test-only support for the suites that sweep the repo's own `.astro` sources
 * to enforce a rule no compiler can — `ui/Link.astro` owns `target`/`rel`,
 * `Seo.astro` owns the document title. Those rules are invisible to the build,
 * to astro check and to every other test, so the sweep is the only thing
 * standing between them and a hand-written copy, and a walk that quietly
 * returned fewer files would turn both suites green with the guard gone.
 *
 * One walker, so there is one thing to get right rather than one per suite.
 *
 * Named for the walk rather than for what it hands back: `source.ts` beside it
 * reads a file the caller NAMES, this one walks a TREE the caller does not.
 * Two test-support modules whose names differ only by a plural are two a
 * reader tells apart by luck, and importing the wrong one type checks.
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Every `.astro` file under `root`, recursively, as repo-relative paths in
 * sorted order.
 *
 * `root` is repo-relative too (`'src'`, `join('src', 'pages')`) — vitest runs
 * from the repo root. Paths go in and come out in the same shape, so a caller
 * cannot hand `readFileSync` an absolute path it then reports as a repo-relative
 * one, and a failure names the file the way you would open it.
 */
export function astroSources(root: string): string[] {
  return walk(root).sort();
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path);
    return entry.isFile() && entry.name.endsWith('.astro') ? [path] : [];
  });
}
