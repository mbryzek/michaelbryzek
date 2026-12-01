/**
 * How big an icon renders was decided in ten places across two mechanisms and
 * three values, and they had already drifted: `.foot .socials svg` sized the
 * footer socials at 17px, silently overriding the 18px the very same components
 * declare on themselves, so `GithubIcon` rendered a pixel smaller in the footer
 * than in a project card (ISS-4557).
 *
 * That override wins for two independent reasons — `src/app.css` is unlayered
 * while Tailwind's utilities sit in a cascade layer, and a descendant selector
 * outranks a single class anyway — which is why the fix is a mechanism rather
 * than a corrected number: exactly one rule gives an svg a size, and a container
 * that wants a different one rebinds `--icon-size` on itself.
 *
 * Nothing else here can catch a relapse. A `<container> svg { width: 20px }`
 * type checks, lints, formats and renders as a perfectly good icon in any
 * screenshot that does not put the two sizes side by side. So pin the direction
 * of the dependency, not the pixels.
 */
import { describe, expect, it } from 'vitest';
import { openTags, stripComments } from '#lib/testing/markup.ts';
import { ruleBlockBody } from '#lib/testing/regex.ts';
import { readSource, readSourceDir } from '#lib/testing/source.ts';

const appCss = readSource(import.meta.url, '../../../app.css');
const iconComponents = readSourceDir(import.meta.url, '.', '.astro');
const themeToggle = readSource(import.meta.url, '../ThemeToggle.astro');

/**
 * Every innermost `<selector> { ... }` block in `css`.
 *
 * `[^{}]*` for the body is what makes it innermost: an `@media` prelude cannot
 * match, because its contents hold a brace, so a rule nested inside one is
 * returned under its own selector and the at-rule itself is skipped.
 */
function ruleBlocks(css: string): { selector: string; body: string }[] {
  return [...stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({
    selector: (match[1] ?? '').trim().replace(/\s+/g, ' '),
    body: match[2] ?? ''
  }));
}

describe('icon glyph size has one source of truth', () => {
  it('sizes .icon from --icon-size, which is defined', () => {
    const block = ruleBlockBody(appCss, '.icon');

    expect(block).toMatch(/width:\s*var\(--icon-size\)/);
    expect(block).toMatch(/height:\s*var\(--icon-size\)/);
    expect(appCss).toMatch(/--icon-size:\s*\S+;/);
    expect(appCss).toMatch(/--icon-size-sm:\s*\S+;/);
  });

  it('sizes an svg nowhere else in the stylesheet', () => {
    // A rule that mentions svg or .icon and sets a dimension is the shape that
    // drifted. Reading it from the token is fine — spelling a number is not.
    const offenders = ruleBlocks(appCss)
      .filter(({ selector }) => /\bsvg\b|\.icon\b/.test(selector))
      .flatMap(({ selector, body }) =>
        [...body.matchAll(/\b(?:min-|max-)?(?:width|height):\s*([^;]+)/g)]
          .filter((declaration) => !/var\(--icon-size/.test(declaration[1] ?? ''))
          .map((declaration) => `${selector} { ${declaration[0]?.trim()} }`)
      );

    expect(offenders).toEqual([]);
  });

  it('leaves every icon component to the class rather than sizing itself', () => {
    expect(iconComponents.length).toBeGreaterThan(5);

    for (const [name, source] of [...iconComponents, ['ThemeToggle.astro', themeToggle] as const]) {
      const tags = openTags(source, ['svg']);
      expect(tags.length, `no svg in ${name}`).toBeGreaterThan(0);

      for (const tag of tags) {
        const classes = /class="([^"]*)"/.exec(tag)?.[1]?.split(/\s+/) ?? [];

        expect(classes, `${name}: an svg that .icon does not size`).toContain('icon');
        // The other two ways to say how big an svg is: a presentation attribute,
        // and a Tailwind sizing utility — `size-5` as much as `h-[18px]`, since a
        // utility loses to .icon here and would sit in the markup doing nothing.
        expect(tag, `${name}: an svg sized by an attribute`).not.toMatch(/\s(?:width|height)=/);
        expect(
          classes.filter((utility) => /^(?:min-|max-)?(?:size|[hw])-/.test(utility)),
          `${name}: an svg sized by a utility`
        ).toEqual([]);
      }
    }
  });

  it('keeps the card-icons tap target at or above the WCAG 2.2 SC 2.5.8 floor', () => {
    // 24px is a floor, not a style choice, and it has to hold whatever the glyph
    // becomes — so it is derived rather than stated next to a prose copy of the
    // glyph size that nothing keeps in step.
    const block = ruleBlockBody(appCss, '.card-icons button');

    expect(block).toMatch(/min-width:\s*max\(24px,\s*var\(--icon-size\)\)/);
    expect(block).toMatch(/min-height:\s*max\(24px,\s*var\(--icon-size\)\)/);
  });
});
