import type { APIRoute, GetStaticPaths } from 'astro';

// /_internal_/version: the release stamp the fleet's rollout probe reads. Astro
// ignores page files whose name starts with an underscore, so the segment is a
// parameter with one value.
export const getStaticPaths: GetStaticPaths = () => [{ params: { internal: '_internal_' } }];

// The release exports PUBLIC_VERSION, PUBLIC_RELEASED_AT and PUBLIC_SOURCE_HOST
// into the build environment, stamped from ~/.devops/versions/<app>.env, with
// PUBLIC_SOURCE_HOST the git host the released commit came from
// (git.idempotent.io for a Depot release). `.env` holds empty defaults for
// every other build.
const { PUBLIC_VERSION, PUBLIC_RELEASED_AT, PUBLIC_SOURCE_HOST } = import.meta.env;

export const GET: APIRoute = () => {
  // dry-copy: sveltekit/version-endpoint-payload — every copy of this region must match; `dev repo copies` checks it (ISS-3894)
  return Response.json({
    version: PUBLIC_VERSION || null,
    released_at: PUBLIC_RELEASED_AT || null,
    source_host: PUBLIC_SOURCE_HOST || null
  });
  // dry-copy-end
};
