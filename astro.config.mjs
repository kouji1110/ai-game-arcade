// @ts-check
import { defineConfig } from 'astro/config';

// Served from https://kouji1110.github.io/ai-game-arcade/ (GitHub Pages project site).
export default defineConfig({
  site: 'https://kouji1110.github.io',
  base: '/ai-game-arcade',
  trailingSlash: 'always',
  // Page changes go through <ClientRouter /> (BaseLayout). Fetch the next page when a link is
  // hovered or focused, so it opens at once; the prefetcher skips this on data-saver connections.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
