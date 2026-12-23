#!/usr/bin/env node
// Usage: node scripts/zukan-thumbs.mjs [slug ...]   (about 30 seconds)
// The still pictures of マニアック図鑑, public/zukan/<slug>.jpg and public/zukan/umi/<slug>.jpg (640x640), from the same sums as the live ones.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { SPECIMENS, VERTEX, fragment } from '../src/lib/zukan/shader.ts';
import { UMI, umiFragment } from '../src/lib/zukan/umi-shader.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = new URL('../public/zukan/', import.meta.url);
mkdirSync(new URL('umi/', out), { recursive: true });
const wanted = process.argv.slice(2);
/** Where each looks its best. */
const TURN = { iapetus: 1.35, miranda: 0.25, hyperion: 0.9, oumuamua: 0.5, chouchinankou: 0.3, demenigisu: 0.5, scalyfoot: 0.3 };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
for (const slug of wanted.length ? wanted : [...Object.keys(SPECIMENS), ...Object.keys(UMI)]) {
  const sea = slug in UMI;
  const url = await page.evaluate(([vertex, text, turn, up]) => {
    const S = 1280;
    const canvas = Object.assign(document.createElement('canvas'), { width: S, height: S });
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
    gl.viewport(0, 0, S, S);
    const at = (n) => gl.getUniformLocation(p, n);
    gl.uniform2f(at('uSize'), S, S);
    gl.uniform1f(at('uTurn'), turn);
    gl.uniform1f(at('uTime'), 3);
    gl.uniform2f(at('uView'), 0, up);
    gl.uniform1f(at('uLamp'), 1);
    gl.uniform1f(at('uKnob'), 1);
    gl.bindVertexArray(gl.createVertexArray());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const small = Object.assign(document.createElement('canvas'), { width: 640, height: 640 });
    const c = small.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(canvas, 0, 0, 640, 640);
    return small.toDataURL('image/jpeg', 0.88);
  }, [VERTEX, sea ? umiFragment(slug) : fragment(slug), TURN[slug] ?? 0.5, sea ? -0.32 : slug === 'hexagon' ? 0 : slug === 'miranda' ? -0.42 : 0.25]);
  writeFileSync(new URL(`${sea ? 'umi/' : ''}${slug}.jpg`, out), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
