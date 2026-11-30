/**
 * `SITE_NAME` used to govern `og:site_name` and nothing else: every `<title>`
 * on the site spelled the same name out again as a literal, in every caller, so
 * the one token that looked like the control over the site's name was not one.
 * The separator was the same trap a level down — five callers happened to agree
 * on `' - '` and nothing enforced it, which makes a sixth written with an en
 * dash correct-looking on the page and invisible in review.
 *
 * So pin both halves: this component composes the document title from
 * `SITE_NAME`, and no page hands it a title that spells the name out again.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE_NAME } from '#lib/site.ts';
import { captures } from '#lib/testing/regex.ts';
import { renderDocument } from '#lib/testing/render.ts';
import { astroSources } from '#lib/testing/walk.ts';
import Seo from './Seo.astro';

const PAGES = join('src', 'pages');

/**
 * The `title` attribute of every `<Seo ...>` tag in `source`. Only that
 * attribute — a `description` names the site in ordinary prose, which is not
 * this rule.
 */
const seoTitles = (source: string): string[] =>
  (source.match(/<Seo\b[^>]*>/gs) ?? []).flatMap((tag) => captures(tag, /\btitle=("[^"]*"|\{[^}]*\})/g));

let document: Document;

async function renderSeo(props: { title: string; description: string; nameFirst?: boolean }, path = '/projects') {
  document = await renderDocument(Seo, { props, path, head: true });
}

const metaContent = (selector: string) => document.head.querySelector(selector)?.getAttribute('content');
const canonical = () => document.head.querySelector('link[rel="canonical"]')?.getAttribute('href');

describe('Seo title composition', () => {
  it('appends the site name to the page title', async () => {
    await renderSeo({ title: 'Projects', description: 'd' });

    expect(document.title).toBe(`Projects - ${SITE_NAME}`);
  });

  it('leads with the site name when the page asks for it', async () => {
    await renderSeo({ title: 'Developer & Entrepreneur', description: 'd', nameFirst: true });

    expect(document.title).toBe(`${SITE_NAME} - Developer & Entrepreneur`);
  });

  it('gives og:title and twitter:title the same composed title as the tab', async () => {
    await renderSeo({ title: 'Talks', description: 'd' });

    expect(metaContent('meta[property="og:title"]')).toBe(document.title);
    expect(metaContent('meta[name="twitter:title"]')).toBe(document.title);
  });

  it('names the site once, from the same token, in og:site_name', async () => {
    await renderSeo({ title: 'Links', description: 'd' });

    expect(metaContent('meta[property="og:site_name"]')).toBe(SITE_NAME);
  });
});

describe('Seo indexing', () => {
  it('declares the route it is rendered on as canonical', async () => {
    await renderSeo({ title: 'Projects', description: 'd' });

    expect(canonical()).toBe('https://bryzek.com/projects');
    expect(metaContent('meta[property="og:url"]')).toBe('https://bryzek.com/projects');
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it('names the address a page is served at, not the file the build writes it to', async () => {
    // `build.format: 'file'` renders /projects as projects.html and the home
    // page as index.html; the host serves them at /projects and /.
    await renderSeo({ title: 'Projects', description: 'd' }, '/projects.html');
    expect(canonical()).toBe('https://bryzek.com/projects');

    await renderSeo({ title: 'Home', description: 'd' }, '/index.html');
    expect(canonical()).toBe('https://bryzek.com/');
  });
});

describe('this component owns the site name in the title', () => {
  const files = astroSources(PAGES);

  it('finds the pages to sweep', () => {
    expect(files.filter((path) => seoTitles(readFileSync(path, 'utf8')).length > 0).length).toBeGreaterThan(4);
  });

  it.each(files)('%s passes Seo a title that does not spell the site name out', (path) => {
    for (const title of seoTitles(readFileSync(path, 'utf8'))) {
      expect(title, `${path} repeats the site name in a <Seo> title — Seo.astro appends it`).not.toContain(SITE_NAME);
    }
  });

  it.each(files)('%s writes no <title> of its own', (path) => {
    expect(readFileSync(path, 'utf8'), `${path} sets a document title outside Seo.astro`).not.toMatch(/<title\b/);
  });
});
