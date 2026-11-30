/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

// Astro's own vite config, so a test can import an `.astro` component and
// render it with the container API (`#lib/testing/render.ts`).
export default getViteConfig({
  test: { include: ['src/**/*.test.ts'] }
});
