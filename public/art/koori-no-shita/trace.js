/*
 * 光を1本ずつ追って、写真のような絵を現像する土台（WebGL2）。
 * 目から出した線を、物に当たるたびにはねかえらせ、窓や明かりに着くまで追う。1回ではざらざらなので、
 * 何百回も重ねる。写真も画像生成も使わない。このファイルは、public/art/ の「光を追った絵」で同じもの
 * （tests/artworks.test.ts が確かめる）。
 */
const HEAD = `#version 300 es
precision highp float;
precision highp int;
out vec4 outColor;
uniform vec2 uSize;
uniform int uFrame;
uniform sampler2D uPast;
uniform float uSeed;
#define PI 3.14159265359
uint state;
uint pcg() { state = state * 747796405u + 2891336453u; uint w = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u; return (w >> 22u) ^ w; }
float rnd() { return float(pcg()) / 4294967296.0; }
vec2 rnd2() { return vec2(rnd(), rnd()); }
float hash1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 hash33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.17; a *= 0.5; } return s; }
void basis(vec3 n, out vec3 a, out vec3 b) { float s = n.z >= 0.0 ? 1.0 : -1.0; float k = -1.0 / (s + n.z); float m = n.x * n.y * k; a = vec3(1.0 + s * n.x * n.x * k, s * m, -s * n.x); b = vec3(m, s + n.y * n.y * k, -n.y); }
vec3 cosDir(vec3 n) { vec2 u = rnd2(); float r = sqrt(u.x), f = 2.0 * PI * u.y; vec3 a, b; basis(n, a, b); return normalize(a * (r * cos(f)) + b * (r * sin(f)) + n * sqrt(max(0.0, 1.0 - u.x))); }
/** ざらつき a の面の、細かい面の向き（GGX）。 */
vec3 halfDir(vec3 n, float a) { vec2 u = rnd2(); float c = sqrt((1.0 - u.x) / (1.0 + (a * a - 1.0) * u.x)); float s = sqrt(max(0.0, 1.0 - c * c)), f = 2.0 * PI * u.y; vec3 t, b; basis(n, t, b); return normalize(t * (s * cos(f)) + b * (s * sin(f)) + n * c); }
float fresnel(float c, float f0) { float m = clamp(1.0 - c, 0.0, 1.0); float m2 = m * m; return f0 + (1.0 - f0) * m2 * m2 * m; }
`;
const TAIL = `
uniform vec3 uEye, uRight, uUp, uFore;
uniform float uTan, uLens, uFocus;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  state = uint(at.x) * 1973u + uint(at.y) * 9277u + uint(uFrame) * 26699u + 1u;
  pcg(); pcg();
  // 画素の中を、毎回少しずらす。レンズの上も、毎回ちがう所を通す（ぼけ）
  vec2 j = rnd2() + rnd2() - 0.5;
  vec2 uv = ((vec2(at) + j) * 2.0 - uSize) / uSize.y;
  vec3 dir = normalize(uFore + (uv.x * uRight + uv.y * uUp) * uTan);
  float r = sqrt(rnd()) * uLens, f = rnd() * 2.0 * PI;
  vec3 off = (uRight * cos(f) + uUp * sin(f)) * r;
  vec3 aim = uEye + dir * (uFocus / dot(dir, uFore));
  vec3 eye = uEye + off;
  vec3 c = radiance(eye, normalize(aim - eye));
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  float top = max(c.r, max(c.g, c.b));
  if (top > CLAMP) c *= CLAMP / top; // まれに飛ぶ、強すぎる1点をおさえる
  vec4 past = uFrame == 0 ? vec4(0.0) : texelFetch(uPast, at, 0);
  outColor = past + vec4(c, 1.0);
}`;
/** フィルムの色: 明るい所はなだらかに白へ。四すみを少し暗く、細かい粒子を少し。 */
const SHOW = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uPast;
uniform vec2 uSize;
uniform float uGain, uWarm;
vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec4 s = texelFetch(uPast, ivec2(gl_FragCoord.xy), 0);
  vec3 c = s.rgb / max(1.0, s.a) * uGain;
  c *= vec3(1.0 + uWarm, 1.0, 1.0 - uWarm);
  vec2 v = gl_FragCoord.xy / uSize - 0.5;
  c *= 1.0 - dot(v, v) * 0.55;
  c = pow(film(c * 0.8), vec3(1.0 / 2.2));
  c += (grain(gl_FragCoord.xy) + grain(gl_FragCoord.xy + 7.7) - 1.0) * 0.014;
  outColor = vec4(c, 1.0);
}`;

export const seed = (() => {
  const n = Number(new URLSearchParams(location.search).get('seed'));
  return Number.isInteger(n) && n >= 1 && n <= 9999 ? n : 1 + Math.floor(Math.random() * 9999);
})();
export function random(s) {
  let a = (s * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sub = (a, b) => a.map((v, i) => v - b[i]);
const unit = (a) => {
  const l = Math.hypot(...a);
  return a.map((v) => v / l);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * scene（GLSL。radiance(ro, rd) を持つ）を現像する。
 * ink: 看板の字などを描いた canvas（GLSL では uniform sampler2D uInk）
 * camera: { eye, look, fov（たての画角、度）, lens（レンズの半径）, focus（ピントの距離。なければ look まで） }
 */
/* 見る人の端末では動かさない（iPhone が固まった。2026-12-23）。絵を作るときだけ、?draw=1 を付けて開く。できた絵は prints/ に置く。 */
export function develop({ canvas, scene, camera, uniforms = {}, ink, samples = 700, gain = 1, warm = 0, clamp = 12, width = 960, height = 720 }) {
  const label = document.getElementById('now');
  const fail = () => {
    // できあがった1枚を見せる
    const img = new Image();
    img.onload = () => {
      Object.assign(canvas, { width: img.width, height: img.height });
      (canvas.getContext('2d') ?? { drawImage() {} }).drawImage(img, 0, 0);
    };
    img.src = 'thumbnail.jpg';
    label?.remove();
  };
  const query = new URLSearchParams(location.search);
  if (!query.has('draw')) return fail();
  const scale = Number(query.get('scale')) || 1; // 作るとき、小さく試すため
  Object.assign(canvas, { width: Math.round(width * scale), height: Math.round(height * scale) });
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return fail();
  const compile = (type, text) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = (text) => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }'));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, text));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };
  let trace;
  let show;
  try {
    trace = program(`${HEAD}\n#define CLAMP ${clamp.toFixed(1)}\n${scene}\n${TAIL}`);
    show = program(SHOW);
  } catch (e) {
    console.error(e);
    return fail();
  }
  const [w, h] = [canvas.width, canvas.height];
  const layer = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f };
  };
  let [past, next] = [layer(), layer()];
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return fail();
  gl.bindVertexArray(gl.createVertexArray());
  gl.viewport(0, 0, w, h);
  const fore = unit(sub(camera.look, camera.eye));
  const right = unit(cross(fore, camera.up ?? [0, 1, 0]));
  const up = cross(right, fore);
  gl.useProgram(trace);
  const at = (p, name) => gl.getUniformLocation(p, name);
  const put = (name, v) => {
    const u = at(trace, name);
    if (u === null) return;
    if (typeof v === 'number') gl.uniform1f(u, v);
    else if (v.size === 1) gl.uniform1fv(u, v.data);
    else if (v.size === 3) gl.uniform3fv(u, v.data);
    else if (v.size === 4) gl.uniform4fv(u, v.data);
    else if (v.length === 3) gl.uniform3fv(u, v);
    else if (v.length === 4) gl.uniform4fv(u, v);
    else gl.uniform2fv(u, v);
  };
  Object.entries({ uSize: [w, h], uSeed: seed, uEye: camera.eye, uRight: right, uUp: up, uFore: fore, uTan: Math.tan((camera.fov * Math.PI) / 360), uLens: camera.lens ?? 0, uFocus: camera.focus ?? Math.hypot(...sub(camera.look, camera.eye)), ...uniforms }).forEach(([k, v]) => put(k, v));
  gl.uniform1i(at(trace, 'uPast'), 0);
  if (ink) {
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(at(trace, 'uInk'), 1);
    gl.activeTexture(gl.TEXTURE0);
  }
  const uFrame = at(trace, 'uFrame');
  gl.useProgram(show);
  gl.uniform1i(at(show, 'uPast'), 0);
  gl.uniform2f(at(show, 'uSize'), w, h);
  gl.uniform1f(at(show, 'uGain'), gain);
  gl.uniform1f(at(show, 'uWarm'), warm);
  gl.activeTexture(gl.TEXTURE0);

  // 画面が固まらないように、1枚を横長の帯に分けて計算する。帯の太さは、かかった時間で決める
  let n = 0;
  let y = 0;
  let rows = Math.max(8, Math.round(h / 12));
  const total = Number(query.get('n')) || samples;
  const paint = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.SCISSOR_TEST);
    gl.useProgram(show);
    gl.bindTexture(gl.TEXTURE_2D, past.t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const mark = new Uint8Array(4);
  const tick = () => {
    if (gl.isContextLost()) return;
    const t0 = performance.now();
    gl.useProgram(trace);
    gl.uniform1i(uFrame, n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, next.f);
    gl.bindTexture(gl.TEXTURE_2D, past.t);
    gl.enable(gl.SCISSOR_TEST);
    let whole = 0;
    while (performance.now() - t0 < 12 && whole < 3) {
      const band = Math.min(rows, h - y);
      gl.scissor(0, y, w, band);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      y += band;
      if (y < h) {
        gl.flush();
        continue;
      }
      y = 0;
      n++;
      whole++;
      [past, next] = [next, past];
      if (n >= total) break;
      gl.uniform1i(uFrame, n);
      gl.bindFramebuffer(gl.FRAMEBUFFER, next.f);
      gl.bindTexture(gl.TEXTURE_2D, past.t);
    }
    if (whole) {
      paint();
      // 描き終わるのを待って、本当にかかった時間をはかる
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, mark);
    }
    const ms = performance.now() - t0;
    if (whole) rows = Math.max(6, Math.min(h, Math.round(rows * Math.max(0.5, Math.min(1.6, 26 / Math.max(4, ms))))));
    if (label && whole) label.textContent = n >= total ? `光を、${total}回かさねました` : `現像中… ${n} / ${total}`;
    canvas.dataset.n = String(n);
    if (n < total) requestAnimationFrame(tick);
    else label?.classList.add('is-done');
  };
  requestAnimationFrame(tick);
}
