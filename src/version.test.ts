import { describe, expect, it } from 'vitest';
import { GET, getStaticPaths } from './pages/[internal]/version.ts';

describe('/_internal_/version', () => {
  it('is served at /_internal_/version', async () => {
    expect(await getStaticPaths({} as never)).toEqual([{ params: { internal: '_internal_' } }]);
  });

  it('reports null for every field outside a release build', async () => {
    const res = await GET({} as never);
    expect(await res.json()).toEqual({ version: null, released_at: null, source_host: null });
  });
});
