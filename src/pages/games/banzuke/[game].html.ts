import { readFileSync } from 'node:fs';
import type { APIRoute, GetStaticPaths } from 'astro';
import { EVENTS } from '../../../lib/banzuke';
import { playPath } from '../../../lib/paths';

/**
 * The games of うちの番付 as somebody who has never played finds them: the same page with a storage that is empty at every
 * opening and forgets everything. So all start on the same step, and the records of the owner of the phone stay their own.
 */
export const getStaticPaths = (() => EVENTS.map((e) => ({ params: { game: e.slug } }))) satisfies GetStaticPaths;

const blank = `<script>(function () {
  var kept = {};
  var store = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(kept, k) ? kept[k] : null; },
    setItem: function (k, v) { kept[k] = String(v); },
    removeItem: function (k) { delete kept[k]; },
    clear: function () { kept = {}; },
    key: function (i) { return Object.keys(kept)[i] || null; },
    get length() { return Object.keys(kept).length; }
  };
  Object.defineProperty(window, 'localStorage', { value: store });
})();</script>`;

export const GET: APIRoute = ({ params }) => {
  const html = readFileSync(`public/play/${params.game}/index.html`, 'utf8');
  const head = `<head>\n    <base href="${playPath(import.meta.env.BASE_URL, params.game!)}" />\n    <meta name="robots" content="noindex" />\n    ${blank}`;
  return new Response(html.replace('<head>', () => head), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
};
