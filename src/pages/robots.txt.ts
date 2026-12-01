import { absoluteUrl } from '#lib/site.ts';

// Served from code rather than public/ so the Sitemap line names the origin
// `SITE_URL` holds and the route src/pages/sitemap.xml.ts is served at.
export function GET(): Response {
  const body = `User-agent: *
Allow: /

Sitemap: ${absoluteUrl('/sitemap.xml')}
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain' } });
}
