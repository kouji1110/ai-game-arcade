// @ts-check
import { defineConfig } from 'astro/config';

// Served from https://ai.degucha.com/ by the Node server in server/ (Docker on the owner's VPS).
export default defineConfig({
  site: 'https://ai.degucha.com',
  base: '/',
  trailingSlash: 'always',
  // Page changes go through <ClientRouter /> (BaseLayout). Fetch the next page when a link is
  // hovered or focused, so it opens at once; the prefetcher skips this on data-saver connections.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
