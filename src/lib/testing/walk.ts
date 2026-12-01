/**
 * Test-only support for the suites that sweep the repo's own sources
 * to enforce a rule no compiler can — `ui/Link.astro` owns `target`/`rel`,
 * `Seo.astro` owns the document title, one rule applies the focus ring, motion
 * reads its tokens. Those rules are invisible to the build,
 * to astro check and to every other test, so the sweep is the only thing
 * standing between them and a hand-written copy, and a walk that quietly
 * returned fewer files would turn every such suite green with the guard gone.
 *
 * One walker, so there is one thing to get right rather than one per suite.
 *
 * Every sweep over a tree lists its files here — not `import.meta.glob`, not a
 * second recursive read — so they all hand a rule the same `[path, text]` shape,
 * with paths a failure can name.
 *
 * Named for the walk rather than for what it hands back: `source.ts` beside it
 * reads a file the caller NAMES, this one walks a TREE the caller does not.
 * Two test-support modules whose names differ only by a plural are two a
 * reader tells apart by luck, and importing the wrong one type checks.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Every file under `root`, recursively, whose name ends in one of `suffixes`, as
 * repo-relative paths in sorted order.
 *
 * `root` is repo-relative too (`'src'`, `join('src', 'pages')`) — vitest runs
 * from the repo root. Paths go in and come out in the same shape, so a caller
 * cannot hand `readFileSync` an absolute path it then reports as a repo-relative
 * one, and a failure names the file the way you would open it.
 */
export function sourceFiles(root: string, suffixes: readonly string[]): string[] {
  return walk(root, suffixes).sort();
}

/** Every `.astro` file under `root`: `sourceFiles` for the component sweeps. */
export function astroSources(root: string): string[] {
  return sourceFiles(root, ['.astro']);
}

/** `sourceFiles`, each with its text, as `[path, text]`: the shape a sweep iterates. */
export function readSources(root: string, suffixes: readonly string[]): [string, string][] {
  return sourceFiles(root, suffixes).map((path) => [path, readFileSync(path, 'utf8')]);
}

function walk(dir: string, suffixes: readonly string[]): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path, suffixes);
    return entry.isFile() && suffixes.some((suffix) => entry.name.endsWith(suffix)) ? [path] : [];
  });
}
