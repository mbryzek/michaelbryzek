/**
 * The pages as the build writes them. Kept beside `src/pages` rather than in
 * it: every `.ts` file under `src/pages` is a route.
 */
import { describe, expect, it } from 'vitest';
import { SITE_NAME } from '#lib/site.ts';
import { renderDocument } from '#lib/testing/render.ts';
import NotFound from './pages/404.astro';

/**
 * The 404 page is what the host serves for every unknown path. It once rendered
 * no head of its own, so that response carried no <title> at all and the tab
 * showed the bare URL.
 */
describe('404 page head', () => {
  it('titles the page as a missing page and keeps it out of the index', async () => {
    const page = await renderDocument(NotFound, { path: '/404.html' });

    expect(page.title).toBe(`Page not found - ${SITE_NAME}`);
    expect(page.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
    expect(page.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(page.head.querySelector('meta[property="og:url"]')).toBeNull();
  });

  it('says what happened and leads home', async () => {
    const page = await renderDocument(NotFound, { path: '/404.html' });

    expect(page.querySelector('.error-status')?.textContent).toBe('404');
    expect(page.querySelector('a.btn')?.getAttribute('href')).toBe('/');
  });
});
