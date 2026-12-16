// @ts-check
import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';
import { writeSitemap } from './scripts/lib/sitemap.mjs';

const SITE = 'https://ai.degucha.com';

// Served from https://ai.degucha.com/ by the Node server in server/ (Docker on the owner's VPS).
export default defineConfig({
  site: SITE,
  base: '/',
  trailingSlash: 'always',
  // Page changes go through <ClientRouter /> (BaseLayout). Fetch the next page when a link is
  // hovered or focused, so it opens at once; the prefetcher skips this on data-saver connections.
  integrations: [
    {
      name: 'sitemap',
      hooks: {
        'astro:build:done': ({ dir, logger }) => {
          const n = writeSitemap(fileURLToPath(dir), SITE);
          logger.info(`sitemap.xml: ${n} pages`);
        },
      },
    },
  ],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
