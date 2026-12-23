#!/usr/bin/env node
// Usage: node scripts/ichiman-thumb.mjs   (then: node scripts/og-images.mjs ichiman-nen)
// 「らくがきの、1万年後」の一覧の絵: 1つの家系の、はじめ・途中・1万年後を、1枚に並べる。
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const dir = new URL('../public/play/ichiman-nen/', import.meta.url);
const server = createServer(async (req, res) => {
  const name = req.url.slice(1);
  if (!/^[\w-]+\.js$/.test(name)) return res.setHeader('content-type', 'text/html').end('<canvas width="1280" height="800"></canvas>');
  res.setHeader('content-type', 'text/javascript').end(await readFile(new URL(name, dir)));
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const shoot = (w, h, floor, spots, letters) => page.evaluate(async ([w, h, floor, spots, letters]) => {
  const [{ SAMPLE }, { portrait }] = await Promise.all([import('/sample.js'), import('/tree.js')]);
  const canvas = document.querySelector('canvas');
  Object.assign(canvas, { width: w, height: h });
  const c = canvas.getContext('2d');
  c.fillStyle = '#8fd3c1';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#7dbb57';
  c.fillRect(0, floor, w, h);
  const line = SAMPLE[0];
  spots.forEach(([n, x, size]) => {
    portrait(c, { ...line[n], id: `t${n}` }, x, floor + 10, size, false, 2);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.font = `900 ${letters}px 'Hiragino Sans','Noto Sans JP',sans-serif`;
    c.fillText(line[n].gen === 0 ? 'はじめ' : line[n].gen === 100 ? '1万年後' : `${(line[n].gen * 100).toLocaleString('ja-JP')}年後`, x, floor + (h - floor) * 0.62);
  });
  return canvas.toDataURL('image/jpeg', 0.9);
}, [w, h, floor, spots, letters]);
const put = async (name, data) => writeFile(new URL(name, dir), Buffer.from(data.split(',')[1], 'base64'));
await put('thumbnail.jpg', await shoot(1280, 800, 610, [[0, 170, 270], [3, 465, 300], [7, 775, 310], [12, 1085, 380]], 44));
await put('band.jpg', await shoot(1200, 482, 392, [[0, 160, 250], [3, 440, 290], [7, 730, 300], [12, 1020, 350]], 36));
await browser.close();
server.close();
console.log('thumbnail.jpg');
