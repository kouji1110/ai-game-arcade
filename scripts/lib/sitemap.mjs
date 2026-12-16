// Builds /sitemap.xml from the built pages in dist/ (run by the integration in astro.config.mjs).
// Every dist/**/index.html becomes a URL, except pages marked noindex (sealed mystery handouts)
// and the game/artwork files themselves under /play/ and /art/ (their detail pages are listed).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SKIP_PREFIXES = ['play/', 'art/'];

/** Page paths ("" for the top, "games/daiya/") of index.html files under dir. */
export function listPages(dir) {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'index.html') {
        const rel = relative(dir, d).split(sep).join('/');
        const path = rel ? `${rel}/` : '';
        if (SKIP_PREFIXES.some((s) => path.startsWith(s))) continue;
        if (/<meta name="robots" content="noindex"/.test(readFileSync(p, 'utf8'))) continue;
        out.push(path);
      }
    }
  };
  walk(dir);
  return out.sort();
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The sitemap XML for site (e.g. "https://ai.degucha.com") and page paths. */
export function sitemapXml(site, paths) {
  const base = site.replace(/\/$/, '');
  const urls = paths.map((p) => `  <url><loc>${esc(`${base}/${p}`)}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** Writes dir/sitemap.xml; returns the number of URLs. */
export function writeSitemap(dir, site) {
  const paths = listPages(dir);
  writeFileSync(join(dir, 'sitemap.xml'), sitemapXml(site, paths));
  return paths.length;
}
