/**
 * Test-only support for the sweeps that enforce a rule over the repo's own
 * markup: `ui/Link.astro` owns `target`/`rel`, `Seo.astro` owns the document
 * title, `.focus-ring` rings every hand-written control, `.icon` sizes every
 * svg. Each of those pulls open tags and attributes out of source text, and a
 * per-suite regex had drifted twice over: one suite stripped comments and the
 * rest did not, so commented-out markup counted in some sweeps and not others,
 * and every copy ended a tag at its first `>` — including the `>` of an arrow
 * function inside a `{...}` attribute, which cut the tag short and dropped the
 * attributes after it from the sweep.
 *
 * So both decisions live here, once:
 *
 * - Comments do not count. `/* *\/` and `<!-- -->` are removed before any tag is
 *   read, so a commented-out `<a href="https:...">` is neither a violation nor a
 *   canary hit, in every sweep alike.
 * - A tag ends at the first `>` outside a quoted attribute value and outside a
 *   `{...}` expression, at any nesting depth. Inside an expression, a JS string
 *   or template literal is opaque, so a `}` or `>` in one ends nothing.
 */

/** `source` with every `/* *\/` and `<!-- -->` comment removed. */
export function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
}

/**
 * Every open tag of an element in `names` (`['a', 'button']`, `['Seo']`) in
 * `source`, attributes included, in order. Comments are stripped first.
 */
export function openTags(source: string, names: readonly string[]): string[] {
  const text = stripComments(source);
  const start = new RegExp(`<(?:${names.map(literal).join('|')})(?=[\\s/>])`, 'g');
  return [...text.matchAll(start)].flatMap((match) => {
    const end = tagEnd(text, match.index);
    return end === -1 ? [] : [text.slice(match.index, end + 1)];
  });
}

/**
 * The value of `attribute` on every `<name ...>` open tag in `source`, spelled
 * as written: `"..."`, `'...'`, `{...}` or bare, quotes and braces kept, so a
 * caller can tell a literal from an expression. A tag without the attribute
 * adds nothing.
 */
export function tagAttribute(source: string, name: string, attribute: string): string[] {
  return openTags(source, [name]).flatMap((tag) => attributes(tag).flatMap(([key, value]) => (key === attribute ? [value] : [])));
}

/**
 * Every `name=value` attribute of one open tag, in order. A bare boolean
 * attribute and a `{...spread}` carry no value and are skipped; a `title=`
 * inside another attribute's value is that value's text, not an attribute.
 */
function attributes(tag: string): [string, string][] {
  const found: [string, string][] = [];
  let i = /^<[^\s/>]+/.exec(tag)?.[0].length ?? tag.length;
  while (i < tag.length) {
    const ch = tag[i]!;
    if (/[\s/>]/.test(ch)) {
      i++;
    } else if (ch === '{') {
      const end = expressionEnd(tag, i);
      i = end === -1 ? tag.length : end + 1;
    } else {
      const key = /^[^\s=/>]*/.exec(tag.slice(i))![0];
      i += Math.max(key.length, 1);
      if (key === '') continue;
      const equals = /^\s*=\s*/.exec(tag.slice(i));
      if (equals === null) continue;
      const start = i + equals[0].length;
      const end = valueEndIn(tag, start);
      if (end === -1) break;
      found.push([key, tag.slice(start, end + 1)]);
      i = end + 1;
    }
  }
  return found;
}

function literal(name: string): string {
  return name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The index of the `>` that closes the tag opening at `start`, or -1. */
function tagEnd(text: string, start: number): number {
  for (let i = start + 1; i < text.length; i++) {
    const ch = text[i];
    if (ch === '>') return i;
    if (ch === '"' || ch === "'" || ch === '{') {
      const end = valueEndIn(text, i);
      if (end === -1) return -1;
      i = end;
    }
  }
  return -1;
}

/**
 * The index of the last character of the attribute value starting at `start`:
 * its closing quote, its balancing `}`, or the character before the whitespace
 * or `>` that ends an unquoted one. -1 when it never closes.
 */
function valueEndIn(text: string, start: number): number {
  const open = text[start];
  if (open === '"' || open === "'") return text.indexOf(open, start + 1);
  if (open === '{') return expressionEnd(text, start);
  let i = start;
  while (i < text.length && !/[\s>]/.test(text[i]!)) i++;
  return i - 1;
}

/** The index of the `}` balancing the `{` at `start`, strings opaque, or -1. */
function expressionEnd(text: string, start: number): number {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      const close = text.indexOf(ch, i + 1);
      if (close === -1) return -1;
      i = close;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}' && --depth === 0) {
      return i;
    }
  }
  return -1;
}
