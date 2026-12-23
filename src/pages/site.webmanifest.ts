import type { APIRoute } from 'astro';
import { joinBase } from '../lib/paths';
import { SITE_NAME } from '../lib/site';

const base = import.meta.env.BASE_URL;

/**
 * For the icon on a phone's home screen. `display: browser` on purpose: as an app of its own the site would start with
 * an empty memory on an iPhone, and the visitor's records, diary and island would seem to be gone.
 */
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: SITE_NAME,
      short_name: SITE_NAME,
      lang: 'ja',
      start_url: base,
      scope: base,
      display: 'browser',
      background_color: '#ffffff',
      icons: [
        { src: joinBase(base, 'icon-192.png'), sizes: '192x192', type: 'image/png' },
        { src: joinBase(base, 'icon-512.png'), sizes: '512x512', type: 'image/png' },
        { src: joinBase(base, 'icon-mask-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
