/**
 * Test-only support for the suites that render a component: Astro's container
 * API renders it to the HTML the build would write, and the helpers here load
 * that HTML into a happy-dom window, so the assertions read the same markup the
 * static build ships.
 *
 * The suites run in vitest's node environment and build their own window here:
 * the container needs the server build of a component, which vitest's DOM
 * environments do not hand it.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { Window } from 'happy-dom';

type Component = Parameters<AstroContainer['renderToString']>[0];

export interface RenderOptions {
  props?: Record<string, unknown>;
  slots?: Record<string, string>;
  /** The path the component renders under, which `Astro.url` reports. */
  path?: string;
  /**
   * Run the page's inline scripts as a browser does on load. The site's only
   * behaviour is those scripts, so a suite that tests it asks for them.
   */
  scripts?: boolean;
  /** The component renders head tags (a title, metas, links): load them into the head. */
  head?: boolean;
}

/** The HTML `component` renders to. */
export async function render(component: Component, { props = {}, slots = {}, path = '/' }: RenderOptions = {}): Promise<string> {
  const container = await AstroContainer.create();
  return await container.renderToString(component, { props, slots, request: new Request(`http://localhost${path}`) });
}

/**
 * A window holding what `component` renders: a whole page as itself, a head
 * component (`head: true`) in the head, any other fragment in the body.
 */
export async function renderWindow(component: Component, options: RenderOptions = {}): Promise<Window> {
  const rendered = await render(component, options);
  const html = options.head === true ? `<!doctype html><html><head>${rendered}</head><body></body></html>` : rendered;
  const window = new Window({
    url: `http://localhost${options.path ?? '/'}`,
    settings: { enableJavaScriptEvaluation: options.scripts === true }
  });
  window.document.write(html);
  await window.happyDOM.waitUntilComplete();
  return window;
}

/** The document of `renderWindow`. */
export async function renderDocument(component: Component, options: RenderOptions = {}): Promise<Document> {
  return (await renderWindow(component, options)).document as unknown as Document;
}
