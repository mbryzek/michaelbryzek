/**
 * The layout's two theme scripts: one in the head that applies the stored
 * theme before first paint, and one at the end of the body that makes every
 * theme toggle switch and remember it. Pin what each does to the live document.
 */
import { describe, expect, it } from 'vitest';
import { renderWindow } from '#lib/testing/render.ts';
import Base from './Base.astro';

const TOGGLES = '<button class="theme-toggle" type="button">a</button><button class="theme-toggle" type="button">b</button>';

describe('the no-flash theme script', () => {
  it('applies dark when nothing is stored', async () => {
    const window = await renderWindow(Base, { scripts: true });
    expect(window.document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it.each([
    ['light', 'light'],
    ['dark', 'dark'],
    ['purple', 'dark']
  ])('applies %s from storage as %s', async (stored, expected) => {
    const window = await renderWindow(Base, { scripts: true });
    window.localStorage.setItem('theme', stored);
    window.eval((window.document.head.querySelector('script') as unknown as HTMLScriptElement).textContent);
    expect(window.document.documentElement.getAttribute('data-theme')).toBe(expected);
  });
});

describe('the theme toggle script', () => {
  it('switches dark to light and back, from any toggle, and remembers the choice', async () => {
    const window = await renderWindow(Base, { slots: { default: TOGGLES }, scripts: true });
    const document = window.document as unknown as Document;
    const [first, second] = [...document.querySelectorAll<HTMLButtonElement>('.theme-toggle')];

    first!.click();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(window.localStorage.getItem('theme')).toBe('light');

    second!.click();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(window.localStorage.getItem('theme')).toBe('dark');
  });

  it('treats a document with no data-theme attribute as dark, as the palette does', async () => {
    const window = await renderWindow(Base, { slots: { default: TOGGLES }, scripts: true });
    const document = window.document as unknown as Document;
    document.documentElement.removeAttribute('data-theme');

    document.querySelector<HTMLButtonElement>('.theme-toggle')!.click();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
