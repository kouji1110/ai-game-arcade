/* 朝の窓ぎわの、水のはいったコップとレモン。長さは cm。机にゆれる明るいもようも、光を追った結果。 */
export const scene = `
uniform float uLevel, uDrops;
uniform vec4 uLemon[2];
uniform vec4 uAxis[2];
const vec3 WIN = vec3(-52.0, 40.0, -20.0);
const vec2 WSIZE = vec2(21.0, 17.0);
const float RO = 3.55, RI = 3.27, TOP = 10.4, FLOOR = 1.05;
struct Hit { float t; vec3 p; vec3 n; int m; vec3 q; int id; };

vec3 pane(vec3 p) {
  vec2 u = vec2(p.z - WIN.z, p.y - WIN.y);
  if (min(abs(u.x), abs(u.y)) < 1.1) return vec3(0.1);
  return mix(vec3(17.0, 15.0, 12.0), vec3(24.0, 24.0, 24.0), smoothstep(-WSIZE.x, WSIZE.x, u.y));
}
vec3 room(vec3 d) { return mix(vec3(0.30, 0.27, 0.24), vec3(0.62, 0.62, 0.62), smoothstep(-0.2, 0.9, d.y)) * (0.8 + 0.5 * smoothstep(0.5, -0.9, d.x)); }
/** いる所の、光の曲がりやすさ。 */
float medium(vec3 p) {
  float r = length(p.xz);
  if (p.y < 0.02 || p.y > TOP || r > RO) return 1.0;
  if (r < RI && p.y > FLOOR) return p.y < uLevel ? 1.333 : 1.0;
  return 1.5;
}
void tube(vec3 ro, vec3 rd, float r, float lo, float hi, inout Hit h, int id) {
  float A = dot(rd.xz, rd.xz), B = dot(ro.xz, rd.xz), C = dot(ro.xz, ro.xz) - r * r, D = B * B - A * C;
  if (D < 0.0) return;
  D = sqrt(D);
  for (int k = 0; k < 2; k++) {
    float t = (-B + (k == 0 ? -D : D)) / A;
    if (t < 1e-3 || t > h.t) continue;
    vec3 p = ro + rd * t;
    if (p.y < lo || p.y > hi) continue;
    h = Hit(t, p, vec3(p.x, 0.0, p.z) / r, 5, p, id); return;
  }
}
void disc(vec3 ro, vec3 rd, float y, float r0, float r1, inout Hit h, int id) {
  float t = (y - ro.y) / rd.y; if (t < 1e-3 || t > h.t) return;
  vec3 p = ro + rd * t; float d = length(p.xz);
  if (d < r0 || d > r1) return;
  h = Hit(t, p, vec3(0, 1, 0), 5, p, id);
}
mat3 turn(vec4 ax) { vec3 y = normalize(ax.xyz), a, b; basis(y, a, b); float c = cos(ax.w), s = sin(ax.w); return mat3(a * c + b * s, y, b * c - a * s); }
Hit shootRay(vec3 ro, vec3 rd) {
  Hit h; h.t = 1e6; h.m = 0;
  // コップのまわりを通る線だけ、くわしく
  float A = dot(rd.xz, rd.xz), B = dot(ro.xz, rd.xz), C = dot(ro.xz, ro.xz) - RO * RO * 1.01;
  if (B * B - A * C > 0.0 || C < 0.0) {
    tube(ro, rd, RO, 0.02, TOP, h, 0); tube(ro, rd, RI, FLOOR, TOP, h, 1);
    disc(ro, rd, 0.02, 0.0, RO, h, 2); disc(ro, rd, FLOOR, 0.0, RI, h, 3); disc(ro, rd, uLevel, 0.0, RI, h, 4); disc(ro, rd, TOP, RI, RO, h, 5);
  }
  for (int i = 0; i < 2; i++) {
    // レモン: 両はしがとがった、まるい形を、進みながらさがす
    vec4 f = uLemon[i]; vec3 oc = ro - f.xyz; float b = dot(oc, rd), q = b * b - dot(oc, oc) + f.w * f.w * 2.1;
    if (q < 0.0) continue;
    mat3 M = turn(uAxis[i]); vec3 o = oc * M, d = rd * M; float t = max(1e-3, -b - sqrt(q)), end = -b + sqrt(q);
    for (int k = 0; k < 40; k++) {
      vec3 p = (o + d * t) / f.w; float y = abs(p.y);
      float r = 0.985 * sqrt(max(0.0, 1.0 - pow(min(y, 1.13) / 1.13, 2.0))) * (1.0 - 0.10 * smoothstep(0.65, 1.05, y));
      float tip = smoothstep(0.24, 0.0, length(p.xz)) * 0.20;
      float s = (length(p.xz * vec2(1.0) ) - r) * 0.55; s = min(s, length(vec3(p.x, (y - 1.10) * 0.8, p.z)) - 0.19);
      if (s < 0.0009) {
        if (t < h.t && t > 2e-3) {
          vec3 e = vec3(0.01, 0.0, 0.0), n;
          vec3 g = vec3(p.x, 0.0, p.z) / max(0.05, length(p.xz));
          float y2 = min(y, 1.12), slope = 0.985 * (y2 / 1.277) / max(0.12, sqrt(max(0.0, 1.0 - y2 * y2 / 1.277)));
          n = normalize(g + vec3(0.0, sign(p.y) * slope, 0.0));
          if (length(vec3(p.x, (y - 1.10) * 0.8, p.z)) < 0.2) n = normalize(vec3(p.x, (y - 1.10) * sign(p.y), p.z));
          h = Hit(t, ro + rd * t, normalize(M * n), 1, p, i);
        }
        break;
      }
      t += max(0.004, s) * f.w; if (t > end) break;
    }
  }
  float t = -ro.y / rd.y;
  if (t > 1e-3 && t < h.t) { vec3 p = ro + rd * t; if (p.z > -44.0) h = Hit(t, p, vec3(0, 1, 0), 3, p, 0); }
  t = (-120.0 - ro.z) / rd.z;
  if (t > 1e-3 && t < h.t) { vec3 p = ro + rd * t; h = Hit(t, p, vec3(0, 0, 1), 4, p, 0); }
  t = (WIN.x - ro.x) / rd.x;
  if (t > 1e-3 && t < h.t) { vec3 p = ro + rd * t; if (abs(p.y - WIN.y) < WSIZE.x && abs(p.z - WIN.z) < WSIZE.y) h = Hit(t, p, vec3(1, 0, 0), 9, p, 0); }
  return h;
}
float pores(vec3 u) {
  vec3 g = u * 15.0, i = floor(g); float best = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 c = i + vec3(x, y, z), d = c + 0.15 + 0.7 * hash33(c + 3.1) - g; best = min(best, dot(d, d)); }
  return sqrt(best);
}
float zest(vec3 u, float id) { return -0.022 * smoothstep(0.5, 0.05, pores(u + id)) + 0.10 * vnoise(u * 2.6 + id) + 0.02 * vnoise(u * 9.0 + id); }
/** コップの外の、水のつぶ。返すのは、面のかたむき。 */
vec2 drops(vec2 s) {
  vec2 sum = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    float size = k == 0 ? 0.62 : 0.30; vec2 g = s / size, i = floor(g);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      vec2 c = i + vec2(x, y); vec3 r = hash33(vec3(c, uSeed + float(k) * 9.0));
      if (r.z < 0.80 - 0.10 * float(k)) continue;
      float rad = 0.16 + 0.30 * r.z * r.x; vec2 d = g - c - 0.5 - (r.xy - 0.5) * 0.55; d.y *= 0.86; float l = length(d) / rad;
      if (l < 1.0) sum = d / rad * 0.85 / sqrt(max(0.12, 1.0 - l * l * 0.86));
    }
  }
  return sum;
}
vec3 radiance(vec3 ro, vec3 rd) {
  vec3 sum = vec3(0.0), w = vec3(1.0); bool direct = true; int hard = 0;
  for (int b = 0; b < 16; b++) {
    Hit h = shootRay(ro, rd);
    if (h.t > 9e5) { sum += w * room(rd); break; }
    if (h.m == 9) { if (direct) sum += w * pane(h.p); break; }
    if (h.m == 5) {
      float a = medium(h.p - rd * 2e-3), c = medium(h.p + rd * 2e-3);
      w *= exp(-h.t * (a > 1.45 ? vec3(0.035, 0.010, 0.018) : a > 1.2 ? vec3(0.006, 0.002, 0.001) : vec3(0.0)));
      vec3 n = h.n;
      if (h.id == 5) { float s = (length(h.p.xz) - RI) / (RO - RI) * 2.0 - 1.0; n = normalize(vec3(h.p.x, 0.0, h.p.z) / length(h.p.xz) * s * 1.3 + vec3(0, 1, 0)); }
      if (h.id == 4) { // 水のふちは、ガラスにそって少し上がる
        float e = smoothstep(RI - 0.32, RI, length(h.p.xz)); vec2 rip = vec2(vnoise(h.p * 0.9), vnoise(h.p * 0.9 + 7.0)) - 0.5;
        n = normalize(vec3(-h.p.xz / RI * e * 1.6 + rip * 0.022, 1.0).xzy);
      }
      if (h.id < 2) n = normalize(n + 0.010 * (vec3(vnoise(h.p * 0.8), vnoise(h.p * 0.8 + 3.0), vnoise(h.p * 0.8 + 6.0)) - 0.5));
      if (h.id == 0 && uDrops > 0.5 && h.p.y < uLevel + 0.4 && h.p.y > 0.7) {
        vec2 s = drops(vec2(atan(h.p.z, h.p.x) * RO, h.p.y)); vec3 side = vec3(-h.n.z, 0.0, h.n.x);
        n = normalize(h.n + side * s.x + vec3(0, 1, 0) * s.y);
      }
      if (abs(a - c) < 1e-3) { ro = h.p + rd * 2e-3; continue; }
      if (dot(n, rd) > 0.0) n = -n;
      float eta = a / c, ci = dot(-rd, n), k = 1.0 - eta * eta * (1.0 - ci * ci);
      float f0 = pow((a - c) / (a + c), 2.0), F = k < 0.0 ? 1.0 : fresnel(a > c ? sqrt(k) : ci, f0);
      if (rnd() < F) { rd = reflect(rd, n); ro = h.p - normalize(h.n) * sign(dot(h.n, -rd)) * 2e-3; }
      else { rd = normalize(eta * rd + (eta * ci - sqrt(max(0.0, k))) * n); ro = h.p + rd * 2e-3; }
      direct = true; // ガラスごしの窓は、じかに照らす計算に入っていないので、数えてよい
      continue;
    }
    if (++hard > 5) break;
    vec3 n = h.n, col; float rough = 0.4, f0 = 0.04;
    if (h.m == 1) {
      float id = float(h.id) * 3.0 + uSeed * 0.31; vec3 u = normalize(h.q);
      vec3 a, c; basis(u, a, c); float e = 0.012, z = zest(u, id); mat3 M = turn(uAxis[h.id]);
      vec3 g = a * (zest(normalize(u + a * e), id) - z) / e + c * (zest(normalize(u + c * e), id) - z) / e;
      n = normalize(M * normalize(h.n * M - g * 0.8));
      col = mix(vec3(0.80, 0.56, 0.035), vec3(0.87, 0.68, 0.075), vnoise(u * 2.0 + id));
      col = mix(col, vec3(0.45, 0.50, 0.08), 0.5 * smoothstep(0.86, 1.0, abs(u.y)));
      if (abs(h.q.y) > 1.24) col = vec3(0.30, 0.22, 0.10);
      rough = 0.28;
    } else if (h.m == 3) {
      // 生成りの麻布: たて糸とよこ糸
      vec2 s = h.p.xz * 9.0 + 0.5 * (vec2(vnoise(h.p * 0.7), vnoise(h.p * 0.7 + 4.0)) - 0.5); vec2 i = floor(s), f = fract(s) - 0.5;
      float over = mod(i.x + i.y, 2.0); vec2 t = over > 0.5 ? f : f.yx;
      float slub = vnoise(vec3((over > 0.5 ? i.x : i.y) * 0.71, (over > 0.5 ? h.p.z : h.p.x) * 0.9, over * 9.0));
      vec3 tilt = over > 0.5 ? vec3(-t.x * 1.5, 1.0, -t.y * 0.5) : vec3(-t.y * 0.5, 1.0, -t.x * 1.5);
      float fold = vnoise(vec3(h.p.x * 0.09, 0.0, h.p.z * 0.06) + uSeed);
      vec2 fg = vec2(vnoise(vec3(h.p.x * 0.09 + 0.02, 0.0, h.p.z * 0.06) + uSeed) - fold, vnoise(vec3(h.p.x * 0.09, 0.0, h.p.z * 0.06 + 0.02) + uSeed) - fold) * 4.2;
      n = normalize(normalize(tilt) * vec3(0.55, 1.0, 0.55) - vec3(fg.x, 0.0, fg.y));
      col = mix(vec3(0.60, 0.555, 0.47), vec3(0.76, 0.725, 0.65), slub) * (1.0 - 0.42 * smoothstep(0.28, 0.5, abs(t.x)));
      f0 = 0.0;
    } else { col = vec3(0.60, 0.61, 0.60) * (0.92 + 0.16 * fbm(h.p * 0.04)); f0 = 0.0; }
    if (dot(n, rd) > -0.02) n = normalize(h.n + n * 0.1);
    if (f0 > 0.0) {
      vec3 hv = halfDir(n, rough * rough); float F = fresnel(max(0.0, dot(-rd, hv)), f0) * 0.9, pick = clamp(F, 0.12, 0.9);
      if (rnd() < pick) { vec3 r = reflect(rd, hv); if (dot(r, h.n) <= 0.0) break; w *= F / pick; ro = h.p + h.n * 3e-3; rd = r; direct = true; continue; }
      w *= (1.0 - F) / (1.0 - pick);
    }
    w *= col; ro = h.p + h.n * 3e-3;
    vec2 u = rnd2() * 2.0 - 1.0; vec3 l = vec3(WIN.x + 0.1, WIN.y + u.x * WSIZE.x, WIN.z + u.y * WSIZE.y), d = l - ro;
    float dd = dot(d, d), len = sqrt(dd); d /= len; float c = dot(d, n);
    if (c > 0.0 && dot(d, h.n) > 0.0 && shootRay(ro, d).t > len - 0.3) sum += w * pane(l) * c * max(0.0, -d.x) * (4.0 * WSIZE.x * WSIZE.y) / (PI * dd);
    rd = cosDir(n); if (dot(rd, h.n) <= 0.0) break; direct = false;
    if (hard > 2) { float k = max(w.r, max(w.g, w.b)); if (rnd() > k) break; w /= k; }
  }
  return sum;
}`;
