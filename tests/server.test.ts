import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cacheControl, createApp, hiddenPath, slashRedirect } from '../server/app.ts';

let root: string;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'arcade-server-'));
  mkdirSync(join(root, 'games', 'x'), { recursive: true });
  mkdirSync(join(root, '_astro'));
  mkdirSync(join(root, 'play', 'x'), { recursive: true });
  writeFileSync(join(root, 'index.html'), '<h1>top</h1>');
  writeFileSync(join(root, '404.html'), '<h1>not here</h1>');
  writeFileSync(join(root, 'games', 'x', 'index.html'), '<h1>game x</h1>');
  writeFileSync(join(root, '_astro', 'a.123.js'), 'console.log(1)');
  writeFileSync(join(root, 'play', 'x', 'thumb.svg'), '<svg/>');
  writeFileSync(join(root, 'play', 'x', 'index.html'), '<canvas></canvas>');
  writeFileSync(join(root, '.secret'), 'nope');
  for (const width of [480, 800]) {
    mkdirSync(join(root, '_img', String(width), 'play', 'x'), { recursive: true });
    writeFileSync(join(root, '_img', String(width), 'play', 'x', 'poster.jpg.avif'), `small ${width}`);
  }
  writeFileSync(join(root, 'play', 'x', 'poster.jpg'), 'original');
  mkdirSync(join(root, 'pressed'));
  writeFileSync(join(root, 'pressed', 'index.html'), '<p>plain</p>');
  writeFileSync(join(root, 'pressed', 'index.html.br'), 'pressed');
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

const app = () => createApp({ staticRoot: root });

describe('server', () => {
  it('names the page of a game as the one address of it for search engines', async () => {
    expect((await app().request('/play/x/')).headers.get('Link')).toBe('<https://ai.degucha.com/games/x/>; rel="canonical"');
    for (const other of ['/games/x/', '/play/x/thumb.svg', '/play/y/']) expect((await app().request(other)).headers.get('Link'), other).toBeNull();
  });

  it('answers the health check', async () => {
    const res = await app().request('/healthz');
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('ok');
  });

  it('serves pages from their folder', async () => {
    const top = await app().request('/');
    expect(top.status).toBe(200);
    expect(await top.text()).toContain('top');
    expect(top.headers.get('Cache-Control')).toBe('no-cache');

    const game = await app().request('/games/x/');
    expect(await game.text()).toContain('game x');
  });

  it('adds the trailing slash, keeping the query', async () => {
    const res = await app().request('/games/x?seed=4');
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('/games/x/?seed=4');
  });

  it('keeps hashed assets for a year and others for five minutes', async () => {
    const asset = await app().request('/_astro/a.123.js');
    expect(asset.headers.get('Cache-Control')).toContain('immutable');
    const svg = await app().request('/play/x/thumb.svg');
    expect(svg.headers.get('Cache-Control')).toBe('public, max-age=300');
    expect(svg.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('sends pictures as AVIF to browsers that take it, and the original to the others', async () => {
    const avif = { Accept: 'image/avif,image/webp,*/*' };
    const small = await app().request('/_img/480/play/x/poster.jpg.avif?v=ab', { headers: avif });
    expect(await small.text()).toBe('small 480');
    expect(small.headers.get('Content-Type')).toBe('image/avif');
    expect(small.headers.get('Cache-Control')).toContain('immutable');
    expect(small.headers.get('Vary')).toContain('Accept');
    const old = await app().request('/_img/480/play/x/poster.jpg.avif?v=ab', { headers: { Accept: 'image/webp,*/*' } });
    expect(await old.text()).toBe('original');
    expect(old.headers.get('Content-Type')).toBe('image/jpeg');
    // An <img> that asks for the original gets the largest copy; a person who opens the address gets the original.
    const shown = await app().request('/play/x/poster.jpg', { headers: { ...avif, 'Sec-Fetch-Dest': 'image' } });
    expect(await shown.text()).toBe('small 800');
    expect(shown.headers.get('Cache-Control')).toBe('public, max-age=300');
    expect(await (await app().request('/play/x/poster.jpg', { headers: avif })).text()).toBe('original');
  });

  it('sends the copy that the build pressed small', async () => {
    const br = await app().request('/pressed/', { headers: { 'Accept-Encoding': 'gzip, br' } });
    expect(br.headers.get('Content-Encoding')).toBe('br');
    expect(br.headers.get('Content-Type')).toContain('text/html');
    expect(await (await app().request('/pressed/')).text()).toBe('<p>plain</p>');
  });

  it('shows the 404 page for unknown paths', async () => {
    const res = await app().request('/nope/');
    expect(res.status).toBe(404);
    expect(await res.text()).toContain('not here');
  });

  it('never leaves the site folder or serves dotfiles', async () => {
    for (const path of ['/../package.json', '/%2e%2e/%2e%2e/etc/passwd', '/.secret', '/games/%2e%2e/%2e%2e/x']) {
      const res = await app().request(path);
      expect(res.status, path).not.toBe(200);
    }
  });

  it('refuses writes', async () => {
    const res = await app().request('/', { method: 'POST' });
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('GET, HEAD');
  });

  it('falls back to a plain 404 without a 404 page', async () => {
    const bare = mkdtempSync(join(tmpdir(), 'arcade-bare-'));
    const res = await createApp({ staticRoot: bare }).request('/missing');
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('Not Found');
    rmSync(bare, { recursive: true, force: true });
  });
});

describe('slashRedirect', () => {
  it('only redirects folders that hold a page', () => {
    expect(slashRedirect(root, '/games/x')).toBe('/games/x/');
    expect(slashRedirect(root, '/games/x/')).toBeUndefined();
    expect(slashRedirect(root, '/games/y')).toBeUndefined();
    expect(slashRedirect(root, '/play/x/thumb.svg')).toBeUndefined();
    expect(slashRedirect(root, '/games/../games/x')).toBeUndefined();
  });
});

describe('cacheControl', () => {
  it('picks the cache time by path and type', () => {
    expect(cacheControl('/_astro/x.js', 'text/javascript')).toContain('immutable');
    expect(cacheControl('/', 'text/html; charset=utf-8')).toBe('no-cache');
    expect(cacheControl('/og.png', 'image/png')).toBe('public, max-age=300');
    expect(cacheControl('/og.png', null)).toBe('public, max-age=300');
  });
});

describe('hiddenPath', () => {
  it('hides dotfiles, parent paths and broken escapes', () => {
    expect(hiddenPath('/.env')).toBe(true);
    expect(hiddenPath('/a/%2e%2e/b')).toBe(true);
    expect(hiddenPath('/a/%E0%A4%A')).toBe(true);
    expect(hiddenPath('/a%00b')).toBe(true);
    expect(hiddenPath('/games/x/')).toBe(false);
    expect(hiddenPath('/play/x/index.html')).toBe(false);
  });
});
