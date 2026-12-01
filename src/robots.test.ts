import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { absoluteUrl } from '#lib/site.ts';
import { GET } from './pages/robots.txt.ts';

describe('robots.txt', () => {
  it('names the sitemap at its absolute url', async () => {
    const body = await GET().text();

    expect(body).toContain(`Sitemap: ${absoluteUrl('/sitemap.xml')}\n`);
  });

  it('names a sitemap the site serves', () => {
    expect(existsSync(new URL('./pages/sitemap.xml.ts', import.meta.url))).toBe(true);
  });
});
