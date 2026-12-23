#!/usr/bin/env node
// Usage: npm run build && npm start, then: OG_SITE=http://localhost:3000 node scripts/nenga-pictures.mjs
// The pictures of 「歩いてとどく年賀状」, drawn by the tool's own road and its own sheep: the 16:10 picture
// (public/tools/thumbs/aruku-nenga.jpg) and the link card that everybody sees who is sent one
// (public/og/pages/tools-aruku-nenga.png). Run `node scripts/pics.mjs` afterwards.
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = process.env.OG_SITE ?? 'http://localhost:3000';
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${site}/tools/aruku-nenga/`, { waitUntil: 'networkidle' });
const draw = (o) =>
  page.evaluate(async (o) => {
    const from = (name) => import(new URL(`/play/rakugaki-aruku/${name}.js`, location.href).href);
    const [road, walk, { HERD }, { buildRig }, { creature }] = await Promise.all(['nenga-road', 'nenga-walk', 'nenga-herd', 'rig', 'draw'].map(from));
    const canvas = Object.assign(document.createElement('canvas'), { width: o.w, height: o.h });
    canvas.style.cssText = 'position:fixed;inset:0;z-index:99';
    const c = canvas.getContext('2d');
    road.paintRoad(c, { at: 1070, w: o.w, h: o.h, scale: o.scale, low: o.low, light: road.NEW_YEAR, sun: { x: o.sun[0], y: o.sun[1], r: o.sun[2], color: '#e0432b' }, marks: false, prints: [560, 610, 700, 790, 845, 940, 1010, 1110, 1180] });
    for (const [id, x, frames, color] of o.who) {
      const s = HERD.find((q) => q.id === id);
      const rig = buildRig(s.strokes);
      const w = walk.createWalker(rig, s.genes);
      for (let i = 0; i < frames; i++) w.step();
      c.save();
      c.translate(o.w / 2 + x * o.scale, o.low);
      c.scale(o.scale, o.scale);
      c.translate(-w.sim.center(), 0);
      creature(c, rig, w.sim);
      road.parcel(c, rig, w.sim, color);
      c.restore();
    }
    if (o.title) {
      const css = getComputedStyle(document.documentElement);
      const font = css.getPropertyValue('--display');
      await document.fonts.load(`800 100px ${font}`, o.title);
      c.fillStyle = '#1d1b22';
      c.textBaseline = 'alphabetic';
      c.font = `800 104px ${font}`;
      c.fillText(o.title, 60, o.h - 76);
    }
    document.body.append(canvas);
  }, o);
const shot = async (path, o) => {
  await page.setViewportSize({ width: o.w, height: o.h });
  await draw(o);
  await page.screenshot({ path: new URL(`../public/${path}`, import.meta.url).pathname, ...(path.endsWith('.jpg') && { type: 'jpeg', quality: 86 }) });
  console.log(path);
};
await shot('tools/thumbs/aruku-nenga.jpg', { w: 640, h: 400, scale: 0.98, low: 330, sun: [0.7, 0.72, 0.28], who: [['naga', 10, 196, '#24489e']] });
await shot('og/pages/tools-aruku-nenga.png', { w: 1200, h: 630, scale: 1.12, low: 424, sun: [0.76, 0.62, 0.24], who: [['maru', -360, 180, '#1d7a5a'], ['naga', 60, 196, '#24489e'], ['moko', 400, 170, '#e0432b']], title: '歩いてとどく年賀状' });
await browser.close();
