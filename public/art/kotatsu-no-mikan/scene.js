/* みかんと鉢と机。長さは cm。光は、左の窓から。 */
export const scene = `
uniform vec4 uFruit[11];
uniform vec4 uAxis[11];
uniform vec2 uSun;
const float FLAT = 0.84;
const vec3 WIN = vec3(-88.0, 44.0, 14.0); // 窓のまん中。x に垂直な長方形
const vec2 WSIZE = vec2(34.0, 40.0); // 高さと奥行きの半分
struct Hit { float t; vec3 p; vec3 n; int m; vec3 q; int id; };

/** 窓の明るさ。さんの所は暗い。上ほど空、下は外の庭。 */
vec3 pane(vec3 p) {
  vec2 u = vec2(p.z - WIN.z, p.y - WIN.y);
  float bar = min(abs(u.x), abs(u.y - 6.0));
  if (bar < 1.7) return vec3(0.05);
  float k = smoothstep(-WSIZE.x, WSIZE.x, u.y);
  vec3 sky = mix(vec3(5.2, 5.6, 5.4), vec3(9.0, 9.8, 11.0), k);
  return sky * mix(0.75, 1.25, uSun.x) * mix(vec3(1.12, 1.0, 0.82), vec3(1.0), uSun.y);
}
/** 部屋の、うす暗い所。 */
vec3 room(vec3 d) { return mix(vec3(0.16, 0.12, 0.09), vec3(0.34, 0.31, 0.28), smoothstep(-0.3, 0.9, d.y)) * (0.8 + 0.4 * smoothstep(0.6, -0.8, d.x)); }

float ball(vec3 ro, vec3 rd, vec3 c, float r, out float far) {
  vec3 o = ro - c;
  float b = dot(o, rd), k = dot(o, o) - r * r, d = b * b - k;
  if (d < 0.0) { far = -1.0; return -1.0; }
  d = sqrt(d); far = -b + d;
  return -b - d;
}
mat3 turn(vec4 ax) {
  vec3 y = normalize(ax.xyz), a, b; basis(y, a, b);
  float c = cos(ax.w), s = sin(ax.w);
  return mat3(a * c + b * s, y, b * c - a * s);
}
const vec3 BC = vec3(0.0, 17.55, 0.0);
const float BR = 17.0, RIM = 5.9;
void bowlHit(vec3 ro, vec3 rd, inout Hit h) {
  for (int k = 0; k < 2; k++) {
    float r = k == 0 ? BR : BR - 0.45, far;
    float near = ball(ro, rd, BC, r, far);
    for (int e = 0; e < 2; e++) {
      float t = e == 0 ? near : far;
      if (t < 1e-3 || t > h.t) continue;
      vec3 p = ro + rd * t;
      if (p.y > RIM) continue;
      h = Hit(t, p, (p - BC) / r * (k == 0 ? 1.0 : -1.0), 2, p, 0);
    }
  }
  // ふち
  float t = (RIM - ro.y) / rd.y;
  if (t > 1e-3 && t < h.t) {
    vec3 p = ro + rd * t;
    float d = length(p.xz), a = sqrt(BR * BR - (BC.y - RIM) * (BC.y - RIM)), b = sqrt((BR - 0.45) * (BR - 0.45) - (BC.y - RIM) * (BC.y - RIM));
    if (d < a && d > b) { float s = (d - b) / (a - b) * 2.0 - 1.0; h = Hit(t, p, normalize(vec3(p.x / d * s, 0.75, p.z / d * s)), 2, p, 1); }
  }
  // 高台
  float A = dot(rd.xz, rd.xz), B = dot(ro.xz, rd.xz), C = dot(ro.xz, ro.xz) - 4.6 * 4.6, D = B * B - A * C;
  if (D > 0.0) { float s = (-B - sqrt(D)) / A; vec3 p = ro + rd * s; if (s > 1e-3 && s < h.t && p.y > 0.0 && p.y < 1.4) h = Hit(s, p, vec3(p.x, 0.0, p.z) / 4.6, 2, p, 2); }
}
Hit shootRay(vec3 ro, vec3 rd) {
  Hit h; h.t = 1e6; h.m = 0;
  for (int i = 0; i < 11; i++) {
    vec4 f = uFruit[i];
    float far;
    if (ball(ro, rd, f.xyz, f.w * 1.02, far) < 0.0 && far < 0.0) continue;
    mat3 M = turn(uAxis[i]);
    vec3 o = (ro - f.xyz) * M, d = rd * M;
    o.y /= FLAT; d.y /= FLAT;
    float a = dot(d, d), b = dot(o, d), c = dot(o, o) - f.w * f.w, q = b * b - a * c;
    if (q < 0.0) continue;
    float t = (-b - sqrt(q)) / a;
    if (t < 1e-3 || t > h.t) continue;
    vec3 u = (o + d * t) / f.w;
    h = Hit(t, ro + rd * t, normalize(M * (u * vec3(1.0, 1.0 / FLAT, 1.0))), 1, u, i);
  }
  float far;
  if (ball(ro, rd, BC, BR + 0.1, far) > 0.0 || far > 0.0) bowlHit(ro, rd, h);
  float t = -ro.y / rd.y;
  if (t > 1e-3 && t < h.t) { vec3 p = ro + rd * t; if (p.z > -46.0) h = Hit(t, p, vec3(0, 1, 0), 3, p, 0); }
  t = (-190.0 - ro.z) / rd.z;
  if (t > 1e-3 && t < h.t) { vec3 p = ro + rd * t; h = Hit(t, p, vec3(0, 0, 1), 4, p, 0); }
  t = (WIN.x - ro.x) / rd.x;
  if (t > 1e-3 && t < h.t) { vec3 p = ro + rd * t; if (abs(p.y - WIN.y) < WSIZE.x && abs(p.z - WIN.z) < WSIZE.y) h = Hit(t, p, vec3(1, 0, 0), 9, p, 0); }
  return h;
}
bool blocked(vec3 ro, vec3 rd, float far) { Hit h = shootRay(ro, rd); return h.t < far - 0.05; }

/** 皮のつぶつぶ: いちばん近い点までの近さ。 */
float pores(vec3 u) {
  vec3 g = u * 23.0, i = floor(g);
  float best = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 c = i + vec3(x, y, z);
    vec3 d = c + 0.15 + 0.7 * hash33(c + 3.1) - g;
    best = min(best, dot(d, d));
  }
  return sqrt(best);
}
/** 皮の高さ: つぶのくぼみ、ふさのうねり、へたのまわりのしわ。 */
float peel(vec3 u, float id) {
  float a = atan(u.z, u.x), top = length(u.xz);
  float dip = u.y > 0.0 ? smoothstep(0.42, 0.0, top) : smoothstep(0.2, 0.0, top) * 0.5;
  float wrinkle = u.y > 0.0 ? smoothstep(0.75, 0.12, top) * smoothstep(0.05, 0.16, top) * (0.5 + 0.5 * sin(a * 11.0 + 5.0 * vnoise(u * 3.0 + id))) : 0.0;
  return -0.017 * smoothstep(0.5, 0.05, pores(u + id)) * (0.5 + vnoise(u * 4.0 + id * 5.0)) - 0.11 * dip + 0.035 * wrinkle + 0.09 * vnoise(u * 2.2 + id * 7.0) + 0.018 * vnoise(u * 9.0 + id);
}
float star(vec3 u, float id) { float a = atan(u.z, u.x) + id; return u.y > 0.0 ? length(u.xz) / (0.15 + 0.055 * cos(a * 5.0)) : 9.0; }

struct Mat { vec3 col; float f0; float rough; vec3 n; };
Mat skin(Hit h) {
  Mat m; m.n = h.n; m.f0 = 0.04;
  if (h.m == 1) {
    float id = float(h.id) + uSeed * 0.37;
    vec3 u = normalize(h.q);
    mat3 M = turn(uAxis[h.id]);
    float e = 0.009, c = peel(u, id);
    vec3 a, b, nl = normalize(h.n * M); basis(u, a, b);
    vec3 g = a * (peel(normalize(u + a * e), id) - c) / e + b * (peel(normalize(u + b * e), id) - c) / e;
    m.n = normalize(M * normalize(nl - g * 0.85));
    float tone = vnoise(u * 1.7 + id * 3.0), spot = smoothstep(0.4, 0.05, pores(u + id));
    m.col = mix(vec3(0.80, 0.235, 0.012), vec3(0.88, 0.36, 0.028), tone);
    m.col = mix(m.col, vec3(0.70, 0.43, 0.06), 0.35 * smoothstep(0.55, 0.15, length(u.xz)) * step(0.0, u.y) * hash1(id));
    m.col *= 1.0 - 0.10 * spot;
    float scar = smoothstep(0.76, 0.80, vnoise(u * 6.0 + id * 11.0)) * step(0.5, hash1(id + 2.0));
    m.col = mix(m.col, vec3(0.42, 0.25, 0.12), scar * 0.28);
    m.rough = 0.27 + 0.12 * tone;
    m.f0 = 0.045;
    float s = star(u, id);
    if (s < 1.0) {
      m.col = mix(vec3(0.13, 0.17, 0.05), vec3(0.30, 0.31, 0.13), smoothstep(0.25, 1.0, s) * vnoise(u * 40.0));
      if (s < 0.3) m.col = vec3(0.34, 0.28, 0.17);
      m.rough = 0.7;
      m.n = normalize(m.n + 0.35 * (hash33(floor(u * 60.0)) - 0.5));
    }
  } else if (h.m == 2) {
    // 灰いろの釉薬。鉄の点と、ふちのうすい茶
    float f = fbm(h.p * 0.5 + 9.0), k = vnoise(h.p * 7.0);
    m.col = mix(vec3(0.58, 0.56, 0.50), vec3(0.70, 0.68, 0.62), f);
    m.col = mix(m.col, vec3(0.16, 0.10, 0.06), smoothstep(0.80, 0.88, k) * 0.75);
    m.col = mix(m.col, vec3(0.36, 0.22, 0.12), smoothstep(RIM - 0.35, RIM, h.p.y) * 0.75);
    if (h.id == 2) m.col = vec3(0.42, 0.32, 0.24);
    m.rough = h.id == 2 ? 0.7 : 0.13 + 0.12 * f;
    m.f0 = 0.05;
    vec3 w = vec3(vnoise(h.p * 0.9), vnoise(h.p * 0.9 + 5.0), vnoise(h.p * 0.9 + 9.0)) - 0.5;
    m.n = normalize(h.n + w * 0.05);
  } else if (h.m == 3) {
    // 木の天板: 板を1枚ずつ、年輪をななめに切ったもよう
    float board = floor((h.p.z + 4.0) / 13.5);
    vec3 q = vec3(h.p.x * 0.035 + hash1(board) * 40.0, 0.0, h.p.z);
    float warp = fbm(vec3(q.x * 1.2, board * 9.0, h.p.z * 0.12)) * 9.0;
    float ring = sin((h.p.z * 0.9 + warp + hash1(board + 4.0) * 9.0) * 2.1);
    float line = vnoise(vec3(h.p.x * 0.35 + board * 31.0, 1.0, h.p.z * 17.0));
    float pore = smoothstep(0.72, 0.86, vnoise(vec3(h.p.x * 0.9 + board * 7.0, 3.0, h.p.z * 26.0)));
    m.col = mix(vec3(0.185, 0.082, 0.034), vec3(0.345, 0.175, 0.078), 0.5 + 0.32 * ring + 0.4 * (line - 0.5));
    m.col *= mix(0.86, 1.12, hash1(board + 9.0)) * (1.0 - 0.45 * pore);
    float seam = abs(fract((h.p.z + 4.0) / 13.5) - 0.5) * 13.5;
    m.col *= 1.0 - 0.75 * smoothstep(6.68, 6.75, seam);
    m.rough = 0.24 + 0.16 * line + 0.1 * fbm(h.p * 0.3) + 0.15 * pore;
    m.f0 = 0.042;
    m.n = normalize(vec3((vnoise(h.p * 0.25) - 0.5) * 0.012, 1.0, (line - 0.5) * 0.05 + ring * 0.004));
  } else {
    m.col = vec3(0.50, 0.45, 0.38) * (0.9 + 0.2 * fbm(h.p * 0.05));
    // 壁ぎわの、低い棚
    if (h.p.y < 18.0) m.col = vec3(0.16, 0.09, 0.05);
    m.rough = 1.0; m.f0 = 0.0;
  }
  return m;
}
vec3 radiance(vec3 ro, vec3 rd) {
  vec3 sum = vec3(0.0), w = vec3(1.0);
  bool direct = true; // まだ、窓をじかに見てよい
  for (int b = 0; b < 6; b++) {
    Hit h = shootRay(ro, rd);
    if (h.t > 9e5) { sum += w * room(rd); break; }
    if (h.m == 9) { if (direct) sum += w * pane(h.p); break; }
    Mat m = skin(h);
    if (dot(m.n, rd) > -0.02) m.n = normalize(h.n * 1.0 + m.n * 0.15);
    vec3 hv = m.f0 > 0.0 ? halfDir(m.n, m.rough * m.rough) : m.n;
    float F = m.f0 > 0.0 ? fresnel(max(0.0, dot(-rd, hv)), m.f0) * (1.0 - 0.5 * m.rough) : 0.0;
    float pick = clamp(F, 0.12, 0.9);
    if (m.f0 > 0.0 && rnd() < pick) {
      vec3 r = reflect(rd, hv);
      if (dot(r, h.n) <= 0.0) break;
      w *= F / pick;
      ro = h.p + h.n * 2e-3; rd = r; direct = true;
      continue;
    }
    w *= m.col * (m.f0 > 0.0 ? (1.0 - F) / (1.0 - pick) : 1.0);
    ro = h.p + h.n * 2e-3;
    // 窓の1点をえらんで、そこから光がとどくか
    vec2 u = rnd2() * 2.0 - 1.0;
    vec3 l = vec3(WIN.x + 0.1, WIN.y + u.x * WSIZE.x, WIN.z + u.y * WSIZE.y), d = l - ro;
    float dd = dot(d, d), len = sqrt(dd); d /= len;
    float c = dot(d, m.n);
    if (c > 0.0 && dot(d, h.n) > 0.0 && !blocked(ro, d, len)) sum += w * pane(l) * c * max(0.0, -d.x) * (4.0 * WSIZE.x * WSIZE.y) / (PI * dd);
    rd = cosDir(m.n);
    if (dot(rd, h.n) <= 0.0) break;
    direct = false;
    if (b > 2) { float k = max(w.r, max(w.g, w.b)); if (rnd() > k) break; w /= k; }
  }
  return sum;
}`;
