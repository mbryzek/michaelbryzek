# michaelbryzek

Personal website for Michael Bryzek, served at https://bryzek.com.

Astro with static output to `build/`, styled with Tailwind CSS 4 through `@tailwindcss/vite`, and
deployed to Cloudflare Pages by the fleet's release, which uploads `build/` as it stands. The site
ships no framework JavaScript: its only scripts are the inline theme scripts in
`src/layouts/Base.astro` and the mobile menu's in `src/lib/components/Shell.astro`.

## Project Structure

```
src/
├── layouts/
│   └── Base.astro                    # The document: head, no-flash theme script, theme toggle script
├── lib/
│   ├── components/
│   │   ├── Shell.astro               # Top bar, mobile menu, main column and footer
│   │   ├── Seo.astro                 # Title, description, canonical and Open Graph tags
│   │   ├── NoindexHead.astro         # Head for the 404 page: title and robots noindex
│   │   ├── ThemeToggle.astro         # Light/dark switch (the icon is picked by CSS)
│   │   ├── icons/                    # SVG icon components
│   │   ├── cards/                    # ProjectCard, TalkCard, LinkCard on one Card shell
│   │   ├── ui/                       # Link: every anchor, external ones open in a new tab
│   │   └── blog/                     # Blog styling components
│   ├── data/                         # Projects, talks, links and blog metadata
│   ├── posts/                        # One .astro file per blog post, and the slug-to-post map
│   ├── testing/                      # Test-only helpers (render, source reads, regexes)
│   ├── site.ts                       # Site name, origin, route path and document title
│   ├── types.ts                      # TypeScript interfaces
│   └── urls.ts                       # URL constants
├── pages/
│   ├── index.astro                   # Home/About page
│   ├── 404.astro                     # build/404.html, served for every unknown path
│   ├── [internal]/version.ts         # /_internal_/version, the release stamp
│   ├── sitemap.xml.ts                # Sitemap generated from the route and post data
│   ├── robots.txt.ts                 # robots.txt, its Sitemap line built from SITE_URL
│   ├── projects.astro
│   ├── talks.astro
│   ├── links.astro
│   └── blog/
│       ├── index.astro               # Blog index
│       └── [slug].astro              # One page per entry in blogPosts
└── app.css                           # Tokens, fonts and the site's styles
```

## Development

```bash
npm ci
npm run dev           # http://localhost:4321
npm run check         # astro check, prettier --check and vitest: the full gate
npm run test:unit     # vitest on its own
npm run format        # prettier --write
npm run build         # writes build/
npm run preview       # serves build/
./ci/build.slow.sh    # everything CI runs
```

## Pages

- **/** - Home/About page
- **/projects** - Project showcase
- **/talks** - Speaking engagements
- **/links** - External links
- **/blog** - Blog index
- **/blog/[slug]** - Individual blog posts

Every page is written as a file (`build.format: 'file'`), so `/blog` is `build/blog.html` and is
served at `/blog` with no redirect to `/blog/`.

## Adding a blog post

Add its entry to `src/lib/data/blog.ts`, write the post as an `.astro` file in `src/lib/posts/`,
and map its slug in `src/lib/posts/index.ts`. The map is a `Record` over every slug, so a post
missing from it is a type error, and the sitemap lists it on its own.

## Design

- **Theming**: CSS custom-property tokens in `app.css`. Dark is the default and lives on `:root`,
  so it holds with no `data-theme` attribute at all (JavaScript off); light opts in via
  `[data-theme='light']`. The choice is stored in `localStorage` and applied by an inline script
  in `Base.astro` before first paint, so there is no flash.
- **Typography**: Self-hosted Hanken Grotesk (UI) and JetBrains Mono (code), subset to latin and
  preloaded from `public/fonts/`
- **Styles**: the stylesheet is inlined into every page (`build.inlineStylesheets: 'always'`), and
  component styles are scoped by class (`scopedStyleStrategy: 'class'`)
- **Accessibility**: WCAG AA contrast on text tokens, visible focus rings, and
  `prefers-reduced-motion` support throughout
