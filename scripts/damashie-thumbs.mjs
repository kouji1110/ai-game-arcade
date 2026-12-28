#!/usr/bin/env node
// Usage: with the site running, node scripts/damashie-thumbs.mjs [slug ...]   (OG_SITE, default http://localhost:3000)
// The still pictures of だまし絵, public/damashie/<slug>.jpg (960x720), taken from the pages themselves. The two that are things
// (`solid`) are worked out here, both ends of the knob: <slug>.jpg and <slug>-tane.jpg. Then: node scripts/pics.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { TRICKS } from '../src/lib/damashie/list.ts';
import { SOLIDS } from '../src/lib/damashie/solid.ts';
import { VERTEX } from '../src/lib/zukan/shader.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const out = new URL('../public/damashie/', import.meta.url);
mkdirSync(out, { recursive: true });
const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const knob = Number(process.argv.find((a) => a.startsWith('--knob='))?.slice(7) ?? 0);
const dir = process.env.OUT ? new URL(`file://${process.env.OUT}/`) : out;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const { slug } of TRICKS.filter((t) => t.solid && (!wanted.length || wanted.includes(t.slug)))) {
  const page = await browser.newPage();
  for (const k of [0, 1]) {
    // 1.4 is STILL_AT in src/scripts/damashie/solid.ts: the moving one begins from this picture.
    const url = await page.evaluate(([vertex, text, knob]) => {
      const [w, h] = [1920, 1440];
      const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true });
      const p = gl.createProgram();
      for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, text]]) {
        const s = gl.createShader(kind);
        gl.shaderSource(s, code);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      gl.useProgram(p);
      gl.viewport(0, 0, w, h);
      const at = (n) => gl.getUniformLocation(p, n);
      gl.uniform2f(at('uSize'), w, h);
      gl.uniform1f(at('uKnob'), knob);
      gl.uniform1f(at('uTime'), 1.4);
      gl.bindVertexArray(gl.createVertexArray());
      gl.enable(gl.SCISSOR_TEST);
      const px = new Uint8Array(4);
      for (let y = 0; y < h; y += 360) for (let x = 0; x < w; x += 320) {
        gl.scissor(x, y, 320, 360);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      }
      const c = Object.assign(document.createElement('canvas'), { width: 960, height: 720 });
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(canvas, 0, 0, 960, 720);
      return c.toDataURL('image/jpeg', 0.9);
    }, [VERTEX, SOLIDS[slug], k]);
    writeFileSync(new URL(`${slug}${k ? '-tane' : ''}.jpg`, dir), Buffer.from(url.split(',')[1], 'base64'));
  }
  await page.close();
}
await Promise.all(TRICKS.filter((t) => !t.solid).filter((t) => !wanted.length || wanted.includes(t.slug)).map(async ({ slug }) => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 1.5 });
  page.on('pageerror', (e) => console.log(slug, e.message));
  // 点は何をしている？: held at its first frame (the widest step), the one the page starts from.
  // 町のどこが変わっている？ too: held on the first of its two pictures, not on the grey between them.
  if (slug === 'ten' || slug === 'kawaru') await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await page.goto(`${site}/damashie/${slug}/`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);
  if (knob) await page.evaluate((k) => { const s = document.querySelector('[data-tane]'); s.value = k; s.dispatchEvent(new Event('input')); }, knob);
  await page.waitForTimeout(400);
  const url = await page.evaluate(() => {
    const from = document.querySelector('[data-canvas]');
    if (!document.querySelector('.is-live')) return null;
    const c = Object.assign(document.createElement('canvas'), { width: 960, height: 720 });
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(from, 0, 0, 960, 720);
    return c.toDataURL('image/jpeg', 0.88);
  });
  if (url) writeFileSync(new URL(`${slug}.jpg`, dir), Buffer.from(url.split(',')[1], 'base64'));
  else console.log(slug, 'no picture');
  await page.close();
}));
await browser.close();
