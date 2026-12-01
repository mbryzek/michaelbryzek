/**
 * Every markup sweep reads tags through these, so their failure mode is the
 * sweeps' failure mode: a tag cut short drops the attributes a rule asserts on,
 * and the suite stays green with the violation in it.
 */
import { describe, expect, it } from 'vitest';
import { openTags, stripComments, tagAttribute } from './markup';

describe('stripComments', () => {
  it('removes CSS and HTML comments, and nothing else', () => {
    expect(stripComments('a /* b */ c <!-- <a href="https://x"> --> d')).toBe('a  c  d');
  });

  it('keeps a // in a URL', () => {
    expect(stripComments('<a href="https://x">')).toBe('<a href="https://x">');
  });
});

describe('openTags', () => {
  it('ends a tag at a > inside a {...} expression only once the expression closes', () => {
    const source = '<a onclick={() => go()} href="https://x">label</a>';

    expect(openTags(source, ['a'])).toEqual(['<a onclick={() => go()} href="https://x">']);
  });

  it('ignores a > or } inside a quoted value or a string in an expression', () => {
    const source = `<a title="a > b" data-x={'}>'} rel={\`\${x}>\`} href="/y">`;

    expect(openTags(source, ['a'])).toEqual([source]);
  });

  it('balances nested braces', () => {
    const source = '<button class={{ a: { b: 1 } }[k] > 0 ? "focus-ring" : ""}>';

    expect(openTags(source, ['button'])).toEqual([source]);
  });

  it('does not count a commented-out tag', () => {
    expect(openTags('<!-- <a href="https://x"> --><a href="/y">', ['a'])).toEqual(['<a href="/y">']);
  });

  it('matches the whole element name, and every name it is given', () => {
    const source = '<abbr title="x"><a\nhref="/"><button type="button"><a/>';

    expect(openTags(source, ['a', 'button'])).toEqual(['<a\nhref="/">', '<button type="button">', '<a/>']);
  });

  it('drops a tag that never closes rather than swallowing the rest of the file', () => {
    expect(openTags('<a href={x', ['a'])).toEqual([]);
  });
});

describe('tagAttribute', () => {
  it('returns each value as written, quotes and braces kept', () => {
    const source = `<Seo title="Talks" /><Seo title={SITE_NAME} /><Seo title='x' /><Seo description="d" />`;

    expect(tagAttribute(source, 'Seo', 'title')).toEqual(['"Talks"', '{SITE_NAME}', "'x'"]);
  });

  it('reads an expression value whole, past a > and a nested brace', () => {
    expect(tagAttribute('<Shell title={pick({ a: 1 }, (x) => x)} nav>', 'Shell', 'title')).toEqual(['{pick({ a: 1 }, (x) => x)}']);
  });

  it('does not read an attribute name inside another attribute value', () => {
    expect(tagAttribute('<Seo description="a title=Bryzek page" />', 'Seo', 'title')).toEqual([]);
  });

  it('skips a spread and a bare attribute', () => {
    expect(tagAttribute('<Seo {...props} nameFirst title="T" />', 'Seo', 'title')).toEqual(['"T"']);
  });

  it('reads only the named element', () => {
    expect(tagAttribute('<Shell title="a"><Seo title="b" />', 'Seo', 'title')).toEqual(['"b"']);
  });
});
