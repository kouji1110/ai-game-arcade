#!/usr/bin/env node
// Usage: node scripts/zukan-thumbs.mjs [slug ...] [--size=960] [--missing]     then: node scripts/pics.mjs
// The finished pictures of マニアック図鑑, from the same sums as the live ones. They are the main thing: a visitor's device works
// a specimen out only when asked to (src/scripts/live-gl.ts). About ten seconds a picture on a computer without a GPU.
//   public/zukan/<slug>.jpg           第1巻
//   public/zukan/umi/<slug>.jpg       第2巻, and <slug>-dark.jpg with the lamp off
//   public/zukan/mikuro/<slug>.webp   第3巻, see-through, for pages that change colour; -act: its button pressed; -paint: with the
//                                     false colours; <slug>.jpg on its own ground, for shared links
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { SPECIMENS, VERTEX, fragment } from '../src/lib/zukan/shader.ts';
import { UMI, umiFragment } from '../src/lib/zukan/umi-shader.ts';
import { MIKURO, mikuroFragment } from '../src/lib/zukan/mikuro-shader.ts';
import { MICRO, isBeyond } from '../src/lib/zukan/mikuro.ts';
import { poseOf } from '../src/lib/zukan/pose.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = new URL('../public/zukan/', import.meta.url);
for (const vol of ['umi/', 'mikuro/']) mkdirSync(new URL(vol, out), { recursive: true });
const args = process.argv.slice(2);
const wanted = args.filter((a) => !a.startsWith('--'));
const N = Number(args.find((a) => a.startsWith('--size='))?.slice(7) ?? 960);

/** Every picture: where it goes, its sums, how it stands, and the state of its lamp and knob. */
const jobs = [
  ...Object.keys(SPECIMENS).map((slug) => ({ slug, file: `${slug}.jpg`, text: () => fragment(slug), pose: poseOf('uchuu', slug), lamp: 1, knob: 1 })),
  ...Object.keys(UMI).flatMap((slug) => ['', '-dark'].map((k) => ({ slug, file: `umi/${slug}${k}.jpg`, text: () => umiFragment(slug), pose: poseOf('umi', slug), lamp: k ? 0 : 1, knob: 1 }))),
  ...MICRO.flatMap((m) => {
    const grey = isBeyond(m);
    return ['', ...(m.act ? ['-act'] : []), ...(grey ? ['-paint'] : []), ...(m.act && grey ? ['-act-paint'] : [])].map((k) => ({
      slug: m.slug, file: `mikuro/${m.slug}${k}.webp`, ground: k ? undefined : grey ? '#101010' : '#ecf0f1', text: () => mikuroFragment(m.slug), pose: poseOf('mikuro', m.slug), lamp: k.includes('paint') ? 0 : 1, knob: k.includes('act') ? 1 : 0,
    }));
  }),
].filter((j) => (!wanted.length || wanted.includes(j.slug)) && !(args.includes('--missing') && existsSync(new URL(j.file, out))));

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
for (const j of jobs) {
  const from = Date.now();
  const made = await page.evaluate(([vertex, text, { turn, up, time }, lamp, knob, N, ground, clear]) => {
    // Twice as large as needed, in tiles so that no single draw takes long, then brought down.
    const S = N * 2;
    const canvas = Object.assign(document.createElement('canvas'), { width: S, height: S });
    const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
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
    gl.viewport(0, 0, S, S);
    gl.enable(gl.SCISSOR_TEST);
    const at = (n) => gl.getUniformLocation(p, n);
    gl.uniform2f(at('uSize'), S, S);
    gl.uniform1f(at('uTurn'), turn);
    gl.uniform1f(at('uTime'), time);
    gl.uniform2f(at('uView'), 0, up);
    gl.uniform1f(at('uLamp'), lamp);
    gl.uniform1f(at('uKnob'), knob);
    gl.bindVertexArray(gl.createVertexArray());
    const px = new Uint8Array(4);
    const sheet = () => Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', { willReadFrequently: true });
    const shot = (back) => {
      if (back !== undefined) gl.uniform3f(at('uBack'), back, back, back);
      for (let y = 0; y < S; y += S / 6) for (let x = 0; x < S; x += S / 6) {
        gl.scissor(x, y, S / 6, S / 6);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      }
      const c = sheet();
      c.imageSmoothingQuality = 'high';
      c.drawImage(canvas, 0, 0, N, N);
      return c;
    };
    const done = (list) => {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return list;
    };
    if (!clear) return done([shot().canvas.toDataURL('image/jpeg', 0.9)]);
    // On black and on white: the difference is how much shows through at every point.
    const [black, white] = [0, 1].map((v) => shot(v).getImageData(0, 0, N, N));
    const c = sheet();
    const mix = c.createImageData(N, N);
    for (let i = 0; i < mix.data.length; i += 4) {
      const through = Math.min(...[0, 1, 2].map((k) => (white.data[i + k] - black.data[i + k]) / 255));
      const a = through > 0.985 ? 0 : Math.max(0, Math.min(1, 1 - through));
      for (let k = 0; k < 3; k++) mix.data[i + k] = a ? (white.data[i + k] - 255 * (1 - a)) / a : 0;
      mix.data[i + 3] = a * 255;
    }
    c.putImageData(mix, 0, 0);
    const list = [c.canvas.toDataURL('image/webp', 0.92)];
    if (ground) {
      const on = sheet();
      on.fillStyle = ground;
      on.fillRect(0, 0, N, N);
      on.drawImage(c.canvas, 0, 0);
      list.push(on.canvas.toDataURL('image/jpeg', 0.9));
    }
    return done(list);
  }, [VERTEX, j.text(), j.pose, j.lamp, j.knob, N, j.ground, j.file.endsWith('.webp')]);
  made.forEach((url, k) => writeFileSync(new URL(k ? j.file.replace('.webp', '.jpg') : j.file, out), Buffer.from(url.split(',')[1], 'base64')));
  console.log(j.file, `${((Date.now() - from) / 1000).toFixed(1)}s`);
}
await browser.close();
