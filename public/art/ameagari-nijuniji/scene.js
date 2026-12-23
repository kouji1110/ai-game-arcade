/* 雨あがりの細い通り。長さは m。明かりは、店の窓・看板・街灯・自動販売機だけ。 */
export const scene = `
uniform vec4 uSign[14]; // x, y, z, たての半分
uniform vec4 uTone[14]; // 色, よこの半分
uniform vec2 uWet;
uniform sampler2D uInk;
struct Hit { float t; vec3 p; vec3 n; int m; int id; vec2 uv; };

bool box(vec3 ro, vec3 rd, vec3 c, vec3 s, float best, out float t, out vec3 n) {
  vec3 m = 1.0 / rd, k = abs(m) * s, a = -m * (ro - c) - k, b = -m * (ro - c) + k;
  float x = max(max(a.x, a.y), a.z), y = min(min(b.x, b.y), b.z);
  if (x > y || y < 0.0 || x < 1e-3 || x > best) return false;
  t = x; n = -sign(rd) * step(a.yzx, a.xyz) * step(a.zxy, a.xyz);
  return true;
}
/** 水たまりの深さ。0 より大きい所は、水面が平ら。 */
float pool(vec2 p) {
  float a = fbm(vec3(p * 0.55 + uWet.y, 1.0)), b = fbm(vec3(p * vec2(1.7, 0.9) + uWet.y * 2.0, 4.0));
  float rut = exp(-pow(abs(abs(p.x) - 0.85) / 0.34, 2.0)) * 0.10; // わだち
  return a * 0.7 + b * 0.3 + rut - (0.62 - uWet.x * 0.16);
}
Hit shootRay(vec3 ro, vec3 rd) {
  Hit h; h.t = 1e6; h.m = 0; float t; vec3 n;
  // 地面
  t = -ro.y / rd.y;
  if (t > 1e-3 && t < h.t) { vec3 p = ro + rd * t; h = Hit(t, p, vec3(0, 1, 0), abs(p.x) > 2.05 ? 2 : 1, 0, p.xz); }
  // 左右の家なみ
  for (int s = 0; s < 2; s++) {
    float X = s == 0 ? -2.95 : 2.95;
    t = (X - ro.x) / rd.x;
    if (t > 1e-3 && t < h.t) { vec3 p = ro + rd * t; float house = floor(p.z / 5.2 + (s == 0 ? 0.0 : 0.43)); if (p.y < 5.2 + 2.6 * hash1(house + float(s) * 17.0 + uSeed)) h = Hit(t, p, vec3(s == 0 ? 1 : -1, 0, 0), 3, s, vec2(p.z, p.y)); }
  }
  // 歩道のふち
  for (int s = 0; s < 2; s++) if (box(ro, rd, vec3(s == 0 ? -2.12 : 2.12, 0.05, -30.0), vec3(0.075, 0.06, 40.0), h.t, t, n)) h = Hit(t, ro + rd * t, n, 4, s, vec2(0));
  // 看板
  for (int i = 0; i < 14; i++) {
    vec3 s = vec3(uTone[i].w, uSign[i].w, 0.07);
    if (box(ro, rd, uSign[i].xyz, s, h.t, t, n)) { vec3 p = ro + rd * t; h = Hit(t, p, n, 5, i, (p.xy - uSign[i].xy) / s.xy); }
  }
  // 街灯と電柱、電線
  for (int i = 0; i < 4; i++) {
    float z = -4.0 - float(i) * 9.0, X = i % 2 == 0 ? 2.32 : -2.32;
    float A = dot(rd.xz, rd.xz), B = dot(ro.xz - vec2(X, z), rd.xz), C = dot(ro.xz - vec2(X, z), ro.xz - vec2(X, z)) - 0.0110, D = B * B - A * C;
    if (D > 0.0) { t = (-B - sqrt(D)) / A; vec3 p = ro + rd * t; if (t > 1e-3 && t < h.t && p.y < 7.6) h = Hit(t, p, vec3(p.x - X, 0, p.z - z) / 0.105, 6, i, vec2(0)); }
    vec3 L = vec3(X - sign(X) * 0.55, 5.1, z);
    if (box(ro, rd, L, vec3(0.30, 0.045, 0.09), h.t, t, n)) h = Hit(t, ro + rd * t, n, 7, i, vec2(0));
  }
  // 自動販売機
  vec3 V = vec3(uWet.x > 0.55 ? -2.52 : 2.52, 0.98, -3.6 - uWet.x * 3.0);
  if (box(ro, rd, V, vec3(0.38, 0.92, 0.5), h.t, t, n)) { vec3 p = ro + rd * t; h = Hit(t, p, n, 8, 0, abs(n.x) > 0.5 ? vec2(p.z - V.z, p.y - V.y) : vec2(p.x - V.x, p.y - V.y)); }
  // 通りのつきあたり
  t = (-52.0 - ro.z) / rd.z;
  if (t > 1e-3 && t < h.t) { vec3 p = ro + rd * t; if (p.y < 9.0) h = Hit(t, p, vec3(0, 0, 1), 9, 0, p.xy); }
  return h;
}
vec3 glow(Hit h) {
  if (h.m == 5) {
    vec4 c = uTone[h.id];
    vec2 u = h.uv;
    if (abs(h.n.z) < 0.5) return c.rgb * 0.10;
    float edge = smoothstep(1.0, 0.90, max(abs(u.x), abs(u.y)));
    // 字は、4×4 に区切った1枚の紙から、その看板の分を読む
    vec2 cell = vec2(float(h.id % 4), float(h.id / 4)), g = (u * 0.94 * 0.5 + 0.5); g.y = 1.0 - g.y;
    float ink = textureLod(uInk, (cell + g) / 4.0, 0.0).r;
    bool pale = hash1(float(h.id) + uSeed) > 0.5;
    vec3 back = pale ? mix(c.rgb, vec3(6.5), 0.62) * 0.55 : c.rgb * 0.16, front = pale ? c.rgb * 0.10 : mix(c.rgb, vec3(8.0), 0.35);
    return mix(back, front, ink) * edge;
  }
  if (h.m == 7) return h.n.y < -0.5 ? vec3(26.0, 20.0, 12.5) : vec3(0.02);
  if (h.m == 8) {
    vec2 u = h.uv;
    if (abs(h.n.x) < 0.5) return vec3(0.0);
    if (u.y > -0.12 && u.y < 0.82 && abs(u.x) < 0.43) {
      vec2 g = vec2((u.x + 0.43) / 0.123, (u.y + 0.12) / 0.235), f = fract(g) - 0.5, id = floor(g);
      float can = smoothstep(0.32, 0.27, abs(f.x)) * step(-0.38, f.y) * step(f.y, 0.24);
      vec3 col = 0.25 + 0.75 * vec3(hash1(id.x * 3.0 + id.y * 11.0), hash1(id.x * 5.0 + id.y * 7.0 + 1.0), hash1(id.x + id.y * 13.0 + 2.0));
      return mix(vec3(3.4, 3.7, 4.0) * (0.7 + 0.3 * step(0.06, f.y + 0.5)), col * col * 2.2, can);
    }
    return vec3(0.0);
  }
  if (h.m == 3) {
    // 家の窓と、店の入口。明かりがついている所だけ
    float s = float(h.id), house = floor(h.uv.x / 5.2 + (h.id == 0 ? 0.0 : 0.43));
    float key = house * 7.3 + s * 31.0 + uSeed;
    vec2 w = vec2(fract(h.uv.x / 5.2 + (h.id == 0 ? 0.0 : 0.43)) * 5.2, h.uv.y);
    vec3 warm = mix(vec3(3.0, 1.6, 0.62), vec3(1.7, 1.75, 1.6), step(0.75, hash1(key)));
    if (w.y > 0.12 && w.y < 2.25 && w.x > 1.0 && w.x < 3.6 && hash1(key + 1.0) > 0.36) {
      float bar = min(abs(fract((w.x - 1.0) / 0.87) - 0.5) * 0.87, 9.0);
      if (0.435 - bar < 0.03 || abs(w.y - 1.75) < 0.025) return vec3(0.0);
      float shelf = step(0.12, abs(fract(w.y * 2.6) - 0.5)) * 0.35 + 0.65;
      float shade = (0.25 + 0.9 * vnoise(vec3(w * vec2(4.2, 2.4), key))) * shelf;
      float people = smoothstep(0.28, 0.22, length((w - vec2(1.5 + 1.6 * hash1(key + 4.0), 1.38)) * vec2(1.0, 0.9))) + step(abs(w.x - 1.5 - 1.6 * hash1(key + 4.0)), 0.26) * step(w.y, 1.15);
      return warm * shade * mix(0.35, 1.0, smoothstep(0.1, 1.9, w.y)) * (1.0 - 0.8 * min(1.0, people)) * 1.15;
    }
    vec2 g = vec2(w.x / 1.7, (w.y - 3.0) / 1.55), f = fract(g), id = floor(g);
    if (w.y > 3.0 && w.y < 6.0 && f.x > 0.24 && f.x < 0.78 && f.y > 0.2 && f.y < 0.78 && hash1(key + id.x * 3.0 + id.y * 5.0) > 0.68) return warm * 0.42 * (0.55 + 0.45 * step(0.5, fract(f.x * 9.0)));
  }
  if (h.m == 9) { vec2 g = floor(h.uv * vec2(1.1, 1.0)), f = fract(h.uv * vec2(1.1, 1.0)); if (h.uv.y > 0.6 && f.x > 0.3 && f.x < 0.75 && f.y > 0.25 && f.y < 0.7 && hash1(g.x * 3.7 + g.y * 9.1 + uSeed) > 0.6) return vec3(2.4, 1.5, 0.75); }
  return vec3(0.0);
}
vec3 night(vec3 d) { return mix(vec3(0.030, 0.022, 0.030), vec3(0.006, 0.009, 0.020), smoothstep(0.0, 0.6, d.y)); }
/** じかに照らしてくる明かり。18こぜんぶの効きめを見つもって、よく効くものほど多くえらび、影は1回だけ調べる。 */
vec3 lamp(vec3 p, vec3 n, vec3 g) {
  float all = 0.0, mine = 0.0; vec3 got = vec3(0.0), to = vec3(0.0); float away = 0.0;
  for (int i = 0; i < 18; i++) {
    vec3 c, e, s;
    if (i < 14) { c = uSign[i].xyz + vec3(0, 0, 0.08); s = vec3(uTone[i].w, uSign[i].w, 0.0); e = mix(uTone[i].rgb, vec3(4.0), 0.25) * 0.30; }
    else { int k = i - 14; float X = k % 2 == 0 ? 2.32 : -2.32; c = vec3(X - sign(X) * 0.55, 5.05, -4.0 - float(k) * 9.0); s = vec3(0.30, 0.0, 0.09); e = vec3(26.0, 20.0, 12.5); }
    vec2 u = rnd2() * 2.0 - 1.0;
    vec3 d = c + (i < 14 ? vec3(u * s.xy, 0.0) : vec3(u.x * s.x, 0.0, u.y * s.z)) - p;
    float dd = dot(d, d), len = sqrt(dd); d /= len;
    float a = dot(d, n), b = i < 14 ? max(0.0, -d.z) : max(0.0, d.y);
    if (a <= 0.0 || b <= 0.0 || dot(d, g) <= 0.0) continue;
    vec3 v = e * a * b * 4.0 * s.x * (i < 14 ? s.y : s.z) / (PI * max(dd, 0.05));
    float k = dot(v, vec3(0.35, 0.5, 0.15)); all += k;
    if (rnd() * all < k) { got = v; mine = k; to = d; away = len; }
  }
  if (mine <= 0.0 || shootRay(p, to).t < away - 0.12) return vec3(0.0);
  return got * all / mine;
}
vec3 radiance(vec3 ro, vec3 rd) {
  vec3 sum = vec3(0.0), w = vec3(1.0); bool direct = true; float fog = 0.0;
  for (int b = 0; b < 5; b++) {
    Hit h = shootRay(ro, rd);
    if (h.t > 9e5) { sum += w * night(rd); break; }
    // 雨あがりの、うすいもや
    float clear = exp(-h.t * 0.014);
    sum += w * (1.0 - clear) * vec3(0.085, 0.060, 0.050);
    w *= clear;
    vec3 e = glow(h);
    if (direct || h.m == 3 || h.m == 8 || h.m == 9) sum += w * e;
    if (h.m == 7 || (h.m == 5 && abs(h.n.z) > 0.5)) break;
    vec3 n = h.n, col = vec3(0.12); float rough = 0.6, f0 = 0.04;
    if (h.m == 1) {
      // ぬれたアスファルト。水たまりは、かすかに波うつ
      float d = pool(h.p.xz), wet = smoothstep(-0.13, 0.0, d);
      vec3 q = h.p * 95.0;
      vec3 stone = vec3(vnoise(q), 0.0, vnoise(q + 31.0)) - vec3(0.5, 0.0, 0.5);
      float lump = vnoise(h.p * 31.0);
      n = normalize(vec3(0, 1, 0) + stone * mix(0.75, 0.0, smoothstep(-0.05, 0.02, d)) * vec3(1, 0, 1));
      if (d > 0.0) { vec2 r = vec2(vnoise(vec3(h.p.xz * 5.0, 2.0)), vnoise(vec3(h.p.xz * 5.0, 8.0))) - 0.5; n = normalize(vec3(r.x * 0.016, 1.0, r.y * 0.016)); }
      col = mix(vec3(0.052, 0.050, 0.050), vec3(0.020), wet) * (0.55 + 0.9 * lump);
      // 白線
      float line = smoothstep(0.075, 0.06, abs(abs(h.p.x) - 1.78)) * smoothstep(0.35, 0.55, vnoise(h.p * vec3(26.0, 1.0, 26.0)) + 0.25);
      col = mix(col, vec3(0.34), line * 0.8);
      rough = d > 0.0 ? 0.015 : mix(0.34, 0.16, wet);
      f0 = mix(0.035, 0.022, wet);
    } else if (h.m == 2) {
      vec2 g = h.p.xz / 0.3, f = abs(fract(g) - 0.5);
      col = vec3(0.115, 0.108, 0.10) * (0.7 + 0.5 * hash3(vec3(floor(g), 1.0))) * (1.0 - 0.6 * smoothstep(0.465, 0.485, max(f.x, f.y)));
      n = normalize(n + 0.10 * (hash33(floor(h.p * 160.0)) - 0.5)); rough = 0.24;
    } else if (h.m == 3) {
      float house = floor(h.uv.x / 5.2 + (h.id == 0 ? 0.0 : 0.43)), k = hash1(house * 3.0 + float(h.id) * 9.0 + uSeed);
      col = mix(vec3(0.21, 0.185, 0.16), vec3(0.10, 0.115, 0.13), k) * (0.65 + 0.6 * fbm(vec3(h.uv * vec2(1.6, 0.7), house)));
      if (k > 0.5) col *= 0.75 + 0.25 * smoothstep(0.02, 0.05, abs(fract(h.uv.y / 0.21) - 0.5));
      if (max(e.r, e.g) > 0.0 || (h.uv.y > 0.12 && h.uv.y < 2.25)) { rough = 0.05; f0 = 0.05; } else rough = 0.55;
    } else if (h.m == 4) { col = vec3(0.17); rough = 0.3; n = normalize(n + 0.12 * (hash33(floor(h.p * 90.0)) - 0.5)); }
    else if (h.m == 6) { col = vec3(0.13, 0.125, 0.12); rough = 0.5; }
    else if (h.m == 8) { col = vec3(0.50, 0.51, 0.52); rough = 0.16; }
    else if (h.m == 9) col = vec3(0.05);
    if (dot(n, rd) > -0.01) n = h.n;
    vec3 hv = halfDir(n, rough * rough);
    float F = fresnel(max(0.0, dot(-rd, hv)), f0), pick = clamp(F * 1.6, 0.25, 0.92);
    if (rnd() < pick) {
      vec3 r = reflect(rd, hv);
      if (dot(r, h.n) <= 0.0) break;
      w *= F / pick; ro = h.p + h.n * 2e-3; rd = r; direct = true;
      continue;
    }
    w *= col * (1.0 - F) / (1.0 - pick);
    ro = h.p + h.n * 2e-3;
    sum += w * lamp(ro, n, h.n);
    rd = cosDir(n); if (dot(rd, h.n) <= 0.0) break;
    direct = false;
  }
  return sum;
}`;
