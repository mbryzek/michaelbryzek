/**
 * The scroll lock has been wrong twice: first it was set on <body>, where
 * `html { overflow-y: scroll }` meant it did nothing at all (#41), and then —
 * once it worked — it outlived the menu that set it, leaving the site
 * unscrollable after a navigation with the panel open.
 *
 * Both defects are invisible to a type check and to every other test here, and
 * neither shows up on the page that has the bug. So pin the lifecycle: locked
 * while open, released when closed, and released when a page the back-forward
 * cache kept with the panel open is shown again.
 */
import { describe, expect, it } from 'vitest';
import { captures, ruleBlockBody } from '#lib/testing/regex.ts';
import { renderWindow } from '#lib/testing/render.ts';
import { readSource } from '#lib/testing/source.ts';
import { SITE_NAME } from '#lib/site.ts';
import Shell from './Shell.astro';

const shellSource = readSource(import.meta.url, './Shell.astro');
const appCss = readSource(import.meta.url, '../../app.css');

async function renderShell(path = '/projects', scripts = false) {
  const window = await renderWindow(Shell, { path, scripts, slots: { default: '<p>content</p>' } });
  const document = window.document as unknown as Document;
  const menuButton = document.querySelector<HTMLButtonElement>('button[aria-label="Toggle menu"]')!;
  return { window, document, menuButton, rootOverflow: () => document.documentElement.style.overflow };
}

describe('Shell mobile menu scroll lock', () => {
  it('leaves the page scrollable while the menu is closed', async () => {
    const { rootOverflow } = await renderShell('/projects', true);
    expect(rootOverflow()).toBe('');
  });

  it('locks the root element — not body — while the menu is open', async () => {
    const { document, menuButton, rootOverflow } = await renderShell('/projects', true);
    menuButton.click();

    expect(rootOverflow()).toBe('hidden');
    // The <body> lock is the idiom that silently did nothing here (#41): keep it
    // untouched so a future edit cannot quietly go back to it and still pass.
    expect(document.body.style.overflow).toBe('');
    expect(menuButton.getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById('mobile-menu')?.hasAttribute('inert')).toBe(false);
  });

  it('moves focus into the panel when it opens, and back to the hamburger when it closes', async () => {
    const { document, menuButton } = await renderShell('/projects', true);
    menuButton.click();
    expect(document.activeElement?.textContent?.trim()).toBe('About');

    menuButton.click();
    expect(document.activeElement).toBe(menuButton);
  });

  it('releases the lock when the menu is closed again', async () => {
    const { document, menuButton, rootOverflow } = await renderShell('/projects', true);
    menuButton.click();
    menuButton.click();

    expect(rootOverflow()).toBe('');
    expect(document.getElementById('mobile-menu')?.hasAttribute('inert')).toBe(true);
  });

  it('closes on Escape and on the overlay', async () => {
    const { window, document, menuButton, rootOverflow } = await renderShell('/projects', true);
    menuButton.click();
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
    expect(rootOverflow()).toBe('');

    menuButton.click();
    document.querySelector<HTMLButtonElement>('button[aria-label="Close menu"]')!.click();
    expect(rootOverflow()).toBe('');
  });

  it('releases the lock when the back-forward cache shows the page again with the menu open', async () => {
    const { window, menuButton, rootOverflow } = await renderShell('/projects', true);
    menuButton.click();
    expect(rootOverflow()).toBe('hidden');

    const pageshow = new window.Event('pageshow');
    Object.defineProperty(pageshow, 'persisted', { value: true });
    window.dispatchEvent(pageshow);

    expect(rootOverflow()).toBe('');
    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
  });
});

/**
 * The panel's close control is the hamburger, and the hamburger is inside
 * `.topbar` — so the bar has to paint above the panel or there is no way to shut
 * the menu. It did not: `.topbar` is a stacking context (sticky + z-index, and
 * again via `backdrop-filter`), which scopes the button's own z-index inside the
 * bar and leaves the bar's 50 to compete with the panel's 1000. Under 641px the
 * panel is full-width and full-height, so it covered the tap-outside overlay as
 * well and the only exits left were Escape — no such key on a phone — and
 * navigating away via a link.
 *
 * Nothing else here can see this: it is pure layout, invisible to astro check
 * and to a DOM without a layout engine, and it looks like a working menu in
 * every screenshot that does not try to close one. So pin the ordering itself.
 * Formatting is safe to parse against because `prettier --check` gates CI.
 */
describe('mobile menu layering', () => {
  /** The `z-index` declared in the first `<selector> { ... }` block found. */
  function zIndexOf(css: string, selector: string): number {
    const declared = captures(ruleBlockBody(css, selector), /z-index:\s*(\d+)/g)[0];
    expect(declared, `no z-index in ${selector}`).toBeDefined();
    return Number(declared);
  }

  it('paints the top bar above the panel, and the panel above its overlay', () => {
    const topbar = zIndexOf(appCss, '.topbar');
    const panel = zIndexOf(shellSource, '.mobile-menu');
    const overlay = zIndexOf(shellSource, '.mobile-menu-overlay');

    expect(topbar).toBeGreaterThan(panel);
    expect(panel).toBeGreaterThan(overlay);
  });

  it('does not put a z-index on the hamburger, which cannot escape the bar', () => {
    // A z-index here is not merely redundant, it is misleading: it reads as
    // "this button is above the panel" while the bar's own value is what decides.
    expect(ruleBlockBody(shellSource, '.mobile-menu-button')).not.toMatch(/z-index/);
  });
});

/**
 * The site is three full-bleed bands — top bar, <main>, footer — each wrapping a
 * centered column of the same width and gutter. That width was spelled inline as
 * `max-w-[1080px]` in all three, so `--page-max` sat in the token block with no
 * reader at all: editing it changed nothing, which is the worst kind of wrong,
 * because the token looks like the control and is not (ISS-2932).
 *
 * Nothing else catches a relapse. Re-inlining the number type checks, lints and
 * renders identically — it is only wrong the day somebody edits the token and
 * believes it took. So pin the direction of the dependency, not the pixels.
 */
describe('page width has one source of truth', () => {
  it('routes every band through .page-shell rather than an inline width', () => {
    expect(shellSource.match(/class="page-shell\b/g)).toHaveLength(3);
    expect(shellSource).not.toMatch(/max-w-\[/);
  });

  it('reads that width from --page-max, which is defined', () => {
    expect(ruleBlockBody(appCss, '.page-shell')).toMatch(/max-width:\s*var\(--page-max\)/);
    expect(appCss).toMatch(/--page-max:\s*\S+;/);
  });
});

/**
 * The header brand, the footer and the home heading are the site's name in the
 * page itself, so they read `SITE_NAME` exactly as Seo.astro does for the tab
 * title. A literal renders identically today and stops being the name the day
 * the token changes, so pin the source as well as the output (ISS-15752).
 */
describe('the site name has one source of truth', () => {
  const homeSource = readSource(import.meta.url, '../../pages/index.astro');

  it('renders SITE_NAME in the header brand and the footer', async () => {
    const { document } = await renderShell();

    expect(document.querySelector('header .brand')?.textContent).toContain(SITE_NAME);
    expect(document.querySelector('footer')?.textContent).toContain(SITE_NAME);
  });

  it('spells the site name nowhere in Shell.astro', () => {
    expect(shellSource).not.toContain(SITE_NAME);
  });

  it('gives the home <Shell> its title from SITE_NAME', () => {
    const titles = (homeSource.match(/<Shell\b[^>]*>/gs) ?? []).flatMap((tag) => captures(tag, /\btitle=("[^"]*"|\{[^}]*\})/g));

    expect(titles).toEqual(['{SITE_NAME}']);
  });
});

/**
 * A blog post is under /blog, so the nav says so: Blog is current while one is
 * read. Only an exact match is the page itself; the home link, which every path
 * starts with, is current on the home page alone.
 */
describe('nav marks the current section', () => {
  /** `aria-current` of each desktop nav link, keyed by its label. */
  async function navCurrent(pathname: string): Promise<Record<string, string | null>> {
    const { document } = await renderShell(pathname);
    return Object.fromEntries(
      [...document.querySelectorAll<HTMLAnchorElement>('nav.topnav a')].map((a) => [a.textContent.trim(), a.getAttribute('aria-current')])
    );
  }

  it('marks the exact page as the page', async () => {
    expect(await navCurrent('/blog')).toEqual({ About: null, Blog: 'page', Projects: null, Talks: null, Links: null });
  });

  it('marks the page the build writes as a file the same way', async () => {
    expect((await navCurrent('/blog.html'))['Blog']).toBe('page');
    expect((await navCurrent('/index.html'))['About']).toBe('page');
  });

  it('marks the section of a page inside it', async () => {
    expect(await navCurrent('/blog/motivation-behind-true-acumen')).toEqual({
      About: null,
      Blog: 'true',
      Projects: null,
      Talks: null,
      Links: null
    });
  });

  it('marks About on the home page only', async () => {
    expect((await navCurrent('/'))['About']).toBe('page');
    expect((await navCurrent('/talks'))['About']).toBeNull();
  });

  it('does not treat a shared prefix as the section', async () => {
    expect((await navCurrent('/blogroll'))['Blog']).toBeNull();
  });

  it('styles every current link, not only the exact page', () => {
    expect(appCss).toContain('.topnav a[aria-current] {');
    expect(shellSource).toContain('.mobile-link[aria-current] {');
  });
});
