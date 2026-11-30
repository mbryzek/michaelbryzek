/**
 * Three things are pinned here, and only the last one is about this component.
 *
 * `target="_blank"` without `rel="noopener"` hands the opened document a live
 * `window.opener` handle on this one, and a rooted path opened in a new tab
 * strands the visitor in a second tab of the same site (#32, which was that
 * bug). Neither is visible to the build, astro check or any other test — a
 * hand-written anchor that gets one half wrong renders and passes. So the sweep
 * below fails the suite the moment a copy of those attributes reappears
 * anywhere outside this file.
 *
 * The site's focus ring is the same shape of rule one property over: every
 * interactive element shows it, and an anchor that misses it degrades to the
 * browser's own outline — which looks fine to anyone using a mouse and is
 * nobody's decision. This component applies it to every anchor it emits, so
 * `focusRing.test.ts` can sweep the hand-written ones and skip the rest.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderDocument } from '#lib/testing/render.ts';
import { astroSources } from '#lib/testing/walk.ts';
import Link from './Link.astro';

const SRC = 'src';
const OWNER = join('lib', 'components', 'ui', 'Link.astro');

/** Every `<a ...>` open tag in `source`, attributes included. */
function anchorTags(source: string): string[] {
  return source.match(/<a\b[^>]*>/gs) ?? [];
}

async function renderLink(props: { href: string; class?: string; ariaLabel?: string }): Promise<HTMLAnchorElement> {
  const document = await renderDocument(Link, { props, slots: { default: '<span>label</span>' } });
  return document.querySelector('a')!;
}

describe('Link', () => {
  it('opens an off-origin href in a new tab without leaking the opener', async () => {
    const anchor = await renderLink({ href: 'https://rallyd.net' });

    expect(anchor.getAttribute('target')).toBe('_blank');
    expect(anchor.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('leaves a path on this site in the same tab', async () => {
    const anchor = await renderLink({ href: '/blog/managing-state-in-elm-single-page-apps' });

    expect(anchor.hasAttribute('target')).toBe(false);
    expect(anchor.hasAttribute('rel')).toBe(false);
  });

  it('leaves a mailto: href in the same tab', async () => {
    const anchor = await renderLink({ href: 'mailto:mbryzek@gmail.com' });

    expect(anchor.hasAttribute('target')).toBe(false);
  });

  it('passes class through, because the card CSS keys on it', async () => {
    const anchor = await renderLink({ href: 'https://rallyd.net', class: 'project' });

    // The call site's class is kept AND the ring is added — they are
    // concatenated, not chosen between, or passing `class` would silently opt
    // that anchor out of the site's focus indicator.
    expect(anchor.getAttribute('class')).toBe('project focus-ring');
  });

  it('rings every anchor, so no call site decides whether this one shows focus', async () => {
    const anchor = await renderLink({ href: 'https://rallyd.net' });

    expect(anchor.getAttribute('class')).toBe('focus-ring');
  });

  it('passes ariaLabel through as aria-label for icon-only links', async () => {
    const anchor = await renderLink({ href: 'https://github.com/mbryzek', ariaLabel: 'GitHub' });

    expect(anchor.getAttribute('aria-label')).toBe('GitHub');
  });

  it('emits no aria-label when the call site passes none', async () => {
    const anchor = await renderLink({ href: 'https://rallyd.net' });

    expect(anchor.hasAttribute('aria-label')).toBe(false);
  });

  it('wraps its content with no whitespace of its own', async () => {
    // Inline text runs straight into a link ("building Playbook, helping"), so
    // a space inside the anchor would render as a stray gap before the comma.
    const anchor = await renderLink({ href: 'https://rallyd.net' });

    expect(anchor.innerHTML).toBe('<span>label</span>');
  });
});

describe('this component owns the new-tab decision', () => {
  const files = astroSources(SRC).filter((path) => !path.endsWith(OWNER));

  it('finds the components to sweep', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it.each(files)('%s hand-writes no target/rel on an anchor', (path) => {
    const source = readFileSync(path, 'utf8');

    for (const tag of anchorTags(source)) {
      expect(tag, `${path} hand-writes target on an <a>`).not.toMatch(/\btarget\s*=/);
      expect(tag, `${path} hand-writes rel on an <a>`).not.toMatch(/\brel\s*=/);
    }
  });

  it.each(files)('%s points no raw anchor off this origin', (path) => {
    const source = readFileSync(path, 'utf8');

    for (const tag of anchorTags(source)) {
      // The failure this catches is an off-origin <a> with no rel at all, which
      // the target/rel sweep above cannot see.
      expect(tag, `${path} links off-origin from a raw <a> — use ui/Link.astro`).not.toMatch(/href\s*=\s*["']https?:/);
    }
  });
});
