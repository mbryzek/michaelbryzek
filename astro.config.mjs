// @ts-check
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { SITE_URL } from './src/lib/site.ts';

// A static site: every page is prerendered to plain HTML in build/, the
// directory the Cloudflare Pages release uploads.
export default defineConfig({
  site: SITE_URL,
  output: 'static',
  outDir: './build',
  build: {
    // /blog is written as build/blog.html and served at /blog. `directory`
    // would write blog/index.html, which the host answers with a redirect to
    // /blog/, and every canonical and sitemap entry names the bare path.
    format: 'file',
    // The whole stylesheet is critical and small: inline it into every page
    // instead of a render-blocking <link>.
    inlineStylesheets: 'always'
  },
  trailingSlash: 'never',
  // A component's scoped rules carry a class, as Svelte's did, so each one
  // outranks an app.css rule of the same selector exactly as it did before.
  scopedStyleStrategy: 'class',
  vite: { plugins: [tailwindcss()] }
});
