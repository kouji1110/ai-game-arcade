/*
 * 冬の池の氷と、その下の鯉。長さは cm、氷の面が y = 0。
 * 目 → （枝・雪・氷の面） → 氷の中（ひび・あわ） → 水の中（鯉・底）の順に、光を逆にたどる。
 */
export const scene = `
uniform vec3 uSun, uSunCol, uSky;
uniform vec4 uKoi[3];    // 鼻先の x, y, z と、向き
uniform vec4 uBend[3];   // 体の曲がり 2つ, ずれ, 長さ
uniform vec4 uCoat[3];   // 色の種類, もようの番号, ひれの開き, 尾のかたむき
uniform vec4 uTwigA[150]; // 枝の1ふし: はじまりと太さ
uniform vec4 uTwigB[150];
uniform vec4 uFlower[90]; // うつった枝にだけ咲く花
uniform vec4 uTwigBox;
uniform vec2 uWood;      // どこまでが枝で、どこまでが雪か。そのあとは、つぼみ
uniform vec4 uCrack[6];  // 通る点 x, z、向き、強さ
uniform vec3 uGlow;      // 日のさす所 x, z と、広さ
uniform vec4 uOpen;      // 氷の見える所: まん中 x, z と、半径
uniform vec4 uLeaf[4];   // 氷にとじこめられた枯れ葉: x, z, 向き, 長さ
uniform vec4 uSnow;      // 雪もようの場所 x, z、多さ、番号
const float ICE = 5.0, NI = 1.31, NW = 1.333;
struct Hit { float t; vec3 p; vec3 n; int m; vec3 q; int id; };
float nz(vec2 p) { return vnoise(vec3(p, 3.7)); }
float fb(vec2 p) { return 0.5 * nz(p) + 0.25 * nz(p * 2.03 + 7.1) + 0.125 * nz(p * 4.1 + 3.3); }

// ---- 氷の面
/** 氷のでこぼこ（cm）。ゆるいうねりが、下の光をあつめたり散らしたりする。 */
float wave(vec2 p) { return 0.42 * nz(p * 0.085 + 5.0) + 0.085 * nz(p * 0.31 + 9.0) + 0.0035 * nz(p * 0.95 + 2.0); }
/** 雪のあつさ（cm）。0 以下は、氷が見えている。 */
float snow(vec2 p) {
  vec2 q = p + uSnow.xy;
  float far = length((p - uOpen.xy) / uOpen.zw) - 1.0; // 風がはいた、氷の見える所
  float drift = 0.62 * clamp(far, -0.9, 0.8) + (fb(q * 0.034) - 0.44) * 1.25 + 0.30 * (fb(q * vec2(0.17, 0.11)) - 0.44) - uSnow.z - 0.42 * exp(-dot(p - uGlow.xy, p - uGlow.xy) / 760.0);
  return drift * 9.0;
}
float snowTop(vec2 p) { float s = snow(p); return s < -1.2 ? -1.0 : 1.5 * (1.0 - exp(-max(0.0, s) * 0.9)) + 0.16 * nz(p * 0.9) * step(0.0, s) + (s < 0.0 ? s : 0.0); }
/** 近くで見た、雪のざらつき。 */
float grit(vec2 p) { return snowTop(p) + 0.13 * nz(p * 1.5) + 0.055 * nz(p * 4.7 + 3.0) + 0.030 * nz(p * 12.0); }
/** 粉雪のふち: まるい粒が、だんだんまばらになる。返すのは、白さ。 */
float dust(vec2 p) {
  float s = snow(p); if (s > 1.2) return 1.0; if (s < -4.5) return 0.0;
  float clump = 0.9 * nz(p * 1.1) + 0.5 * nz(p * 2.9 + 4.0) - 0.7, sum = 0.0;
  for (int k = 0; k < 3; k++) {
    float size = k == 0 ? 0.23 : k == 1 ? 0.13 : 0.07; vec2 g = p / size + float(k) * 7.3, i = floor(g);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      vec3 r = hash33(vec3(i + vec2(x, y), float(k) + 2.0)); vec2 d = i + vec2(x, y) + r.xy - g;
      float here = s * 0.70 + clump * 0.85 + 0.52 - 0.16 * float(2 - k); if (r.z > here) continue;
      float rad = 0.30 + 0.50 * fract(r.z * 17.0); sum = max(sum, smoothstep(rad, rad * 0.45, length(d * vec2(1.0, 0.8 + 0.5 * r.x))) * (0.45 + 0.55 * fract(r.z * 31.0)));
    }
  }
  return max(sum, smoothstep(-0.35, 0.55, s + clump * 0.9));
}

// ---- 鯉
float wide(float s) { return 0.300 * pow(s, 0.6) * pow(1.0 - s, 1.3) + 0.017 * smoothstep(0.6, 1.0, s); }
float tall(float s) { return wide(s) * mix(0.74, 1.16, smoothstep(0.02, 0.34, s)) + 0.024 * smoothstep(0.55, 1.0, s); }
float spine(float s, vec4 b) { return b.x * (s - 0.22) * (s - 0.22) + b.y * sin(5.6 * s + b.z) * (0.16 + 0.84 * s * s); }
float body(vec3 p, int i) {
  vec4 b = uBend[i]; float L = b.w, s = clamp(p.x / L, 0.0015, 1.02), z = p.z - L * spine(s, b);
  s = min(s, 0.999);
  float close = 1.0 - 0.72 * smoothstep(0.94, 1.0, s), w = L * wide(s) * close, h = L * tall(s) * close, d = (length(vec2(z / w, p.y / h)) - 1.0) * min(w, h);
  d = max(d, abs(p.x - clamp(p.x, 0.0, L)));
  // 目: 顔の横の、小さなふくらみ
  float e = 0.088; vec3 c = vec3(e * L, 0.46 * L * tall(e), L * (spine(e, b)) + sign(z) * L * wide(e) * 0.80);
  float g = length(p - c) - 0.0125 * L, k = clamp(0.5 + 0.5 * (g - d) / 0.35, 0.0, 1.0);
  return mix(g, d, k) - 0.35 * k * (1.0 - k);
}
vec3 toKoi(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
vec3 fromKoi(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z); }
/** ひれ1枚の、こさ。r は根もとからの遠さ、f は 0..1 の開き。 */
float rays(float f, float many, float r) {
  f += 0.016 * sin(f * 23.0 + 1.0) + 0.006 * sin(f * 71.0 + r * 2.0); float v = abs(fract(f * many) - 0.5) * 2.0, u = abs(fract(f * many * 2.0 + 0.25) - 0.5) * 2.0;
  float thick = 0.65 + 0.7 * hash1(floor(f * many) + many);
  return mix(0.26, 0.80, mix(pow(v, 5.0) * thick, pow(u, 4.0) * 0.8 * thick, smoothstep(0.35, 0.75, r))) + 0.10 * (nz(vec2(f * 60.0, r * 5.0)) - 0.5);
}
void koi(vec3 ro, vec3 rd, inout Hit h, bool quick) {
  for (int i = 0; i < 3; i++) {
    float L = uBend[i].w; if (L < 1.0) continue;
    vec3 o = toKoi(ro - uKoi[i].xyz, uKoi[i].w), d = toKoi(rd, uKoi[i].w);
    vec3 c = vec3(L * 0.60, 0.0, L * spine(0.6, uBend[i]) * 0.5), oc = o - c;
    float b = dot(oc, d), q = b * b - dot(oc, oc) + L * L * 0.46; if (q < 0.0) continue;
    q = sqrt(q); if (-b + q < 0.0) continue;
    // 体
    float s1 = spine(0.12, uBend[i]), tilt = (spine(1.0, uBend[i]) - s1) / 0.88; // 体の曲がりにあわせて、かこみを傾ける
    vec3 inv = vec3(1.0, 3.7, 3.2) / (L * 0.64), e0 = vec3(o.x - L * 0.5, o.y, o.z - L * (s1 - 0.12 * tilt) - tilt * o.x) * inv, e1 = vec3(d.x, d.y, d.z - tilt * d.x) * inv;
    float A = dot(e1, e1), B = dot(e0, e1), D = B * B - A * (dot(e0, e0) - 1.0);
    if (D > 0.0) {
      D = sqrt(D); float t = max(1e-2, (-B - D) / A), end = min(h.t, (-B + D) / A);
      for (int k = 0; k < 46 && t < end; k++) {
        float s = body(o + d * t, i);
        if (s < 0.025) { h.t = t; h.m = 1; h.id = i; h.q = o + d * t; break; }
        t += max(0.03, s * 0.62);
      }
    }
    // 背びれと尾びれ: 背骨にそった、うすい1枚
    { float lean = uCoat[i].w, t = -b; vec3 p; float gap = 9.0, s = 0.0;
      for (int k = 0; k < 5; k++) {
        p = o + d * t; s = p.x / L; float le = mix(0.35, 2.1, smoothstep(0.80, 1.12, s)) * lean, up = p.y - L * 0.03 * smoothstep(0.90, 0.76, s);
        gap = p.z - L * spine(s, uBend[i]) - le * up - 0.35 * sin(p.x * 0.9 + up * 0.3) * smoothstep(0.95, 1.2, s);
        float slope = (spine(s + 0.01, uBend[i]) - spine(s - 0.01, uBend[i])) / 0.02;
        float den = d.z - slope * d.x - le * d.y; den = sign(den) * max(0.12, abs(den));
        t -= clamp(gap / den, -9.0, 9.0);
      }
      if (abs(gap) < 0.25 && t > (quick ? 0.6 : 0.01) && t < h.t) {
        float a = 0.0, y = p.y / L;
        if (s > 0.36 && s < 0.74) { // 背びれ
          float x = (s - 0.36) / 0.36, top = tall(clamp(s, 0.01, 0.99)), hi = 0.082 * smoothstep(0.0, 0.16, x) * (1.0 - 0.62 * smoothstep(0.1, 1.0, x)), v = (y - top * 0.86) / hi;
          if (v > 0.0 && v < 1.0 + 0.05 * sin(x * 90.0)) a = rays(x + v * 0.12, 17.0, v * 0.7) * smoothstep(1.0, 0.93, x);
        } else if (s > 0.90) { // 尾びれ
          float x = (s - 0.90) / 0.35, v = abs(y - 0.004), wd = 0.037 + 0.098 * smoothstep(0.12, 0.90, x) , cut = 1.0 - 0.42 * exp(-pow(v / 0.055, 2.0)) - 0.10 * v / 0.13;
          if (v < wd && x < cut + 0.02 * sin(v * 300.0)) a = mix(1.0, rays((v + 0.012) / (wd + 0.012), 13.0, x) * 0.9, smoothstep(0.16, 0.55, x));
        }
        if (quick) a = min(a, 0.38); // かげは、すじにせず、うすく
        if (a > 0.0) { if (rnd() < a) { h.t = t; h.m = 2; h.id = i; h.q = p; float sl = (spine(s + 0.01, uBend[i]) - spine(s - 0.01, uBend[i])) / 0.02; h.n = normalize(vec3(-sl, -lean * (s > 0.9 ? 2.1 : 0.35), 1.0)); } }
      }
    }
    // 口のわきの、ひげ
    if (!quick) for (int k = 0; k < 2; k++) {
      float side = k == 0 ? 1.0 : -1.0; vec3 A = vec3(0.026 * L, -0.25 * L * tall(0.026), L * spine(0.026, uBend[i]) + side * 0.70 * L * wide(0.026)), ba = vec3(-0.012, -0.012, 0.034 * side) * L, oa = o - A;
      float bb = dot(ba, ba), bd = dot(ba, d), bo = dot(ba, oa), od = dot(oa, d), u = clamp((bo - bd * od) / (bb - bd * bd), 0.0, 1.0); vec3 c = A + ba * u + vec3(-0.022 * L * u * u, 0.0, 0.0); float t = dot(c - o, d);
      if (t > 1e-2 && t < h.t && length(o + d * t - c) < mix(0.105, 0.03, u)) { h.t = t; h.m = 2; h.id = i; h.q = vec3(0.02 * L, 0.0, 9.0); h.n = vec3(0, 1, 0); }
    }
    // 胸びれと腹びれ: 根もとからひろがる、おうぎ
    for (int k = 0; k < 4; k++) {
      float side = k % 2 == 0 ? 1.0 : -1.0, s0 = k < 2 ? 0.245 : 0.53, R = L * (k < 2 ? 0.205 : 0.115);
      vec3 root = vec3(s0 * L, -L * tall(s0) * 0.42, L * spine(s0, uBend[i]) + side * L * wide(s0) * 0.72);
      float slope = (spine(s0 + 0.02, uBend[i]) - spine(s0 - 0.02, uBend[i])) / 0.04, dip = (k < 2 ? 0.16 : 0.45) + 0.12 * side * uBend[i].y * 10.0;
      vec3 n = normalize(vec3(-0.10, 1.0, side * dip)); float dn = dot(d, n); if (abs(dn) < 0.03) continue;
      float t = dot(root - o, n) / dn; vec3 p = o + d * t;
      float r = length(p - root) / R; t = dot(root - n * r * r * 1.3 - o, n) / dn; p = o + d * t; r = length(p - root) / R;
      if (t < (quick ? 0.6 : 0.01) || t > h.t || r > 1.05) continue;
      vec3 v = p - root; float ang = atan(v.x - slope * v.z, side * v.z); // 0 が真横、正がうしろ
      float open = uCoat[i].z * (k < 2 ? 1.0 : 0.7), from = (k < 2 ? 0.12 : 0.55) + (1.0 - open) * 0.55, f = (ang - from) / (1.10 * open + 0.25);
      if (f < 0.0 || f > 1.0) continue;
      float e1 = smoothstep(0.22, 0.0, f), e2 = smoothstep(0.62, 1.0, f), edge = 1.0 - 0.36 * f - 0.09 * e1 * e1 - 0.26 * e2 * e2 + 0.055 * (nz(vec2(f * 9.0, float(k) + uCoat[i].y)) - 0.5) + 0.028 * (nz(vec2(f * 46.0, float(k) + uCoat[i].y)) - 0.5);
      if (r > edge) continue;
      float a = f < 0.03 ? 0.85 : rays(f, 19.0, r) * (1.0 - 0.55 * smoothstep(0.50, 1.0, r / edge)); a = mix(1.0, a, smoothstep(0.02, 0.45, r)); if (quick) a = min(a, 0.45);
      if (rnd() < a) { h.t = t; h.m = 2; h.id = i; h.q = vec3(p.x, r, 9.0); h.n = n; }
    }
  }
}
Hit under(vec3 ro, vec3 rd, bool quick) {
  Hit h; h.t = 1e6; h.m = 0;
  koi(ro, rd, h, quick);
  if (h.m == 1) {
    vec2 e = vec2(1.0, -1.0) * 0.06; int i = h.id;
    h.n = normalize(e.xyy * body(h.q + e.xyy, i) + e.yyx * body(h.q + e.yyx, i) + e.yxy * body(h.q + e.yxy, i) + e.xxx * body(h.q + e.xxx, i));
  }
  if (h.m > 0) { h.n = fromKoi(h.n, uKoi[h.id].w); if (dot(h.n, rd) > 0.0) h.n = -h.n; }
  float t = (-62.0 - ro.y) / rd.y;
  if (t > 1e-2 && t < h.t) { h.t = t; h.m = 3; h.n = vec3(0, 1, 0); h.q = ro + rd * t; }
  h.p = ro + rd * h.t;
  return h;
}

// ---- 氷の上
bool twig(vec3 ro, vec3 rd, inout Hit h, int upTo) {
  vec3 oc = ro - uTwigBox.xyz; float b = dot(oc, rd), q = b * b - dot(oc, oc) + uTwigBox.w * uTwigBox.w; if (q < 0.0 || -b + sqrt(q) < 0.0) return false;
  bool got = false;
  for (int i = 0; i < upTo; i++) {
    vec4 A = uTwigA[i], B = uTwigB[i]; if (A.w <= 0.0) break;
    // 太さがだんだん変わる、はしのまるい棒
    vec3 ba = B.xyz - A.xyz, o = ro - A.xyz, e = ro - B.xyz; float rr = A.w - B.w, m0 = dot(ba, ba), m1 = dot(ba, o), m2 = dot(ba, rd), m3 = dot(rd, o), m5 = dot(o, o), m6 = dot(e, rd), m7 = dot(e, e);
    float d2 = m0 - rr * rr, k2 = d2 - m2 * m2, k1 = d2 * m3 - m1 * m2 + m2 * rr * A.w, k0 = d2 * m5 - m1 * m1 + m1 * rr * A.w * 2.0 - m0 * A.w * A.w, D = k1 * k1 - k0 * k2;
    if (D < 0.0) continue;
    float t = (-sqrt(D) - k1) / k2, y = m1 - A.w * rr + t * m2; vec3 n;
    if (y > 0.0 && y < d2) n = normalize(d2 * (o + t * rd) - ba * y);
    else {
      float h1 = m3 * m3 - m5 + A.w * A.w, h2 = m6 * m6 - m7 + B.w * B.w; if (max(h1, h2) < 0.0) continue; t = 1e6;
      if (h1 > 0.0) { t = -m3 - sqrt(h1); n = (o + t * rd) / A.w; }
      if (h2 > 0.0) { float u = -m6 - sqrt(h2); if (u < t) { t = u; n = (e + t * rd) / B.w; } }
    }
    if (t < 1e-2 || t > h.t) continue;
    h.t = t; h.m = 4; h.id = i; h.p = ro + rd * t; h.n = n; h.q = vec3(clamp(dot(h.p - A.xyz, ba) / m0, 0.0, 1.0), A.w, 0.0); got = true;
  }
  return got;
}
float gPetal;
/** うつった枝の花。5まいの花びらの、あさい皿。 */
bool flower(vec3 ro, vec3 rd, inout Hit h) {
  vec3 oc = ro - uTwigBox.xyz; float b = dot(oc, rd), q = b * b - dot(oc, oc) + uTwigBox.w * uTwigBox.w; if (q < 0.0 || -b + sqrt(q) < 0.0) return false;
  bool got = false;
  for (int i = 0; i < 90; i++) {
    vec4 F = uFlower[i]; if (F.w <= 0.0) continue;
    vec3 o = ro - F.xyz; float bb = dot(o, rd), cc = dot(o, o) - F.w * F.w; if (bb * bb < cc) continue;
    vec3 n = normalize(hash33(F.xyz * 3.1) - 0.5 + vec3(0.0, -0.25, 0.2)), a, c; basis(n, a, c);
    float dn = dot(rd, n), t = -dot(o, n) / dn; vec3 p = o + rd * t; float r = length(p) / F.w;
    t = -dot(o - n * (r * r * 0.35 * F.w), n) / dn; if (t < 1e-2 || t > h.t) continue; p = o + rd * t;
    float x = dot(p, a), y = dot(p, c), an = atan(y, x) + 0.9; r = length(vec2(x, y)) / F.w;
    float k = 6.28318 / 5.0, id = floor(an / k), f = an - (id + 0.5) * k; vec2 u = vec2(cos(f), sin(f)) * r;
    float e = length((u - vec2(0.53, 0.0)) * vec2(1.0, 1.06)) / (0.43 + 0.05 * hash1(id + float(i) * 7.0)); if (e > 1.0) continue;
    h.t = t; h.m = 5; h.id = i; h.p = ro + rd * t; h.n = dn > 0.0 ? -n : n; h.q = vec3(r, abs(f), e); gPetal = hash1(id * 3.0 + float(i)); got = true;
  }
  return got;
}
/** 空と、池のまわりの木立ち。 */
vec3 sky(vec3 d) {
  float e = d.y, az = atan(d.x, -d.z);
  vec3 c = mix(uSky * vec3(1.25, 1.12, 0.98), uSky * vec3(0.72, 0.88, 1.10), smoothstep(0.1, 0.9, e));
  float line = 0.66 + 0.24 * (vnoise(vec3(az * 3.0, 1.0, 1.0)) - 0.5) + 0.16 * vnoise(vec3(az * 19.0, e * 6.0, 2.0));
  vec3 wood = vec3(0.020, 0.026, 0.020) * (0.4 + 1.6 * vnoise(vec3(az * 14.0, e * 9.0, 5.0)));
  return mix(wood, c, smoothstep(line - 0.03, line + 0.05, e));
}
vec3 fromSun() { vec3 a, b; basis(uSun, a, b); vec2 u = rnd2(); float r = 0.0075 * sqrt(u.x); return normalize(uSun + r * (a * cos(6.2832 * u.y) + b * sin(6.2832 * u.y))); }
vec2 turned(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, -s * p.x + c * p.y); }
/** 1本ずつ太さのちがう、ゆがんだ線のかげ。 */
float streak(vec2 u, float gap, float wide_, float k) {
  float v = u.y + uSnow.w * 3.1 + 7.0 * (nz(vec2(u.x * 0.028, k)) - 0.5) + 2.2 * (nz(vec2(u.x * 0.10, k + 5.0)) - 0.5), i = floor(v / gap);
  float f = v - (i + 0.5 + 0.5 * (hash1(i + k) - 0.5)) * gap, w = wide_ * (0.35 + hash1(i * 3.1 + k));
  return smoothstep(w, w * 0.45, abs(f)) * step(0.30, hash1(i * 7.7 + k));
}
/** 葉のない木のあいだをぬけてくる日。幹と枝のかげが、線になって落ちる。 */
float dapple(vec2 p) {
  vec2 q = p + 9.0 * (vec2(nz(p * 0.05 + 1.0), nz(p * 0.05 + 21.0)) - 0.5) + 2.0 * (vec2(nz(p * 0.23 + 31.0), nz(p * 0.23 + 41.0)) - 0.5);
  float near = exp(-dot(p - uGlow.xy, p - uGlow.xy) / (uGlow.z * uGlow.z));
  float open = smoothstep(0.30, 0.37, fb(q * 0.016 + uSnow.w) + 0.25 * near);
  float trunk = streak(turned(q, 0.42), 36.0, 3.6, 1.0), bough = streak(turned(q, -0.35), 19.0, 1.5, 2.0), twigs = streak(turned(q, 1.05), 9.0, 0.6, 3.0);
  return open * (1.0 - 0.90 * trunk * (1.0 - 0.75 * near)) * (1.0 - 0.72 * bough * (1.0 - 0.55 * near)) * (1.0 - 0.45 * twigs * (1.0 - 0.5 * near));
}
float sunOn(vec3 p, vec3 s) { Hit h; h.t = 1e6; if (twig(p, s, h, 150)) return 0.0; vec2 q = p.xz - s.xz / s.y * p.y; return dapple(q); }
/** 水や氷の中の点へ、面の上からとどく光。 */
vec3 through(vec3 p, vec3 up, float n) {
  vec2 e = p.xz + up.xz / up.y * (-p.y) + (rnd2() + rnd2() - 1.0) * 0.022 * -p.y; float s = dust(e);
  // 氷のでこぼこが、レンズになって光をあつめる
  float k = -p.y * (1.0 - 1.0 / n), g = 0.8, w0 = wave(e);
  float xx = (wave(e + vec2(g, 0)) + wave(e - vec2(g, 0)) - 2.0 * w0) / (g * g), yy = (wave(e + vec2(0, g)) + wave(e - vec2(0, g)) - 2.0 * w0) / (g * g);
  float focus = clamp(1.0 / max(0.12, abs((1.0 + k * xx) * (1.0 + k * yy))), 0.25, 4.0);
  return vec3(focus * (1.0 - s) + 0.10 * s);
}
const vec3 ABS = vec3(0.0135, 0.0070, 0.0105);
const vec3 MURK = vec3(0.012, 0.023, 0.018);
vec3 gScale; // いま見ている所の、うろこ: 中心からの遠さ、1まいごとの数、うろこのある所か
vec3 coat(Hit h) {
  int i = h.id; vec4 c = uCoat[i], b = uBend[i]; float L = b.w; vec3 p = h.q;
  bool fin = h.m == 2; float s = clamp(p.x / L, 0.0, 1.25), sc = min(s, 0.99);
  float z = p.z - L * spine(sc, b), w = L * wide(max(sc, 0.002)), hh = L * tall(max(sc, 0.002)), a = fin ? 0.5 : atan(z / w, p.y / hh);
  vec3 white = vec3(0.80, 0.77, 0.71), red = mix(vec3(0.58, 0.060, 0.012), vec3(0.78, 0.135, 0.020), vnoise(vec3(s * 13.0, a * 2.0, c.y + 3.0))), black = vec3(0.026, 0.028, 0.033) * (0.7 + 0.9 * vnoise(vec3(s * 9.0, a * 2.0, c.y + 1.0))), gold = vec3(0.60, 0.36, 0.10);
  // うろこ: 前の1まいが、うしろの1まいの上に重なる。いちばん上の1まいを取る
  float edge = 1.0, tone = 0.5, size = 0.0195 * L, on = fin ? 0.0 : smoothstep(0.195, 0.24, s + 0.02 * cos(a)) * smoothstep(1.0, 0.9, s); vec2 at = vec2(s, a);
  if (on > 0.0) {
    vec2 u = vec2(p.x / (size * 0.62), a * (w + hh) * 0.5 / size + 0.10 * (vnoise(vec3(s * 30.0, a * 9.0, 1.0)) - 0.5));
    for (int k = 0; k < 3; k++) {
      float r = floor(u.x) - 2.0 + float(k), y = u.y + mod(r, 2.0) * 0.5, x = u.x - r, d = length(vec2(x * 0.42, (fract(y) - 0.5) * 1.18));
      if (d < 0.80) { edge = d / 0.80; tone = hash3(vec3(r, floor(y), 4.0 + sign(a))); at = mix(at, vec2((r + 1.0) * size * 0.62 / L, (floor(y) + 0.5 - mod(r, 2.0) * 0.5) * size * 2.0 / (w + hh)), 0.62 * on); break; }
    }
  }
  gScale = vec3(edge, tone, on);
  at += 0.045 * (vec2(vnoise(vec3(at.x * 13.0, at.y * 2.2, 5.0)), 2.4 * vnoise(vec3(at.x * 13.0, at.y * 2.2, 15.0))) - vec2(0.5, 1.2)); // まっすぐなふちを、くずす
  float m = vnoise(vec3(at.x * 5.6, at.y * 0.8 + 4.0, c.y)) + 0.10 * vnoise(vec3(at.x * 17.0, at.y * 3.0, c.y)) - 0.17 * smoothstep(0.8, 1.7, abs(a)) - 0.12 * smoothstep(0.06, 0.0, s) - 0.25 * smoothstep(0.86, 0.95, s);
  float hi = smoothstep(0.476, 0.502, m + 0.012 * (tone - 0.5) * on);
  vec2 ink = at + vec2(0.13, 0.62) * (vec2(vnoise(vec3(at.x * 8.0 + 3.0, at.y * 1.6 + at.x * 7.0, 25.0)), vnoise(vec3(at.x * 8.0 - at.y, at.y * 1.6, 35.0))) - 0.5);
  float su = smoothstep(0.645, 0.69, vnoise(vec3(ink.x * 6.0 + 20.0, ink.y * 1.1, c.y + 9.0)) + 0.12 * vnoise(vec3(at.x * 25.0, at.y * 5.0, c.y)) - 0.20 * smoothstep(0.7, 1.3, abs(a)) + 0.02 * (tone - 0.5) * on);
  vec3 col = white;
  if (c.x < 0.5) col = mix(white, red, hi);
  else if (c.x < 1.5) col = mix(mix(white, red, hi), black, su * step(0.16, s));
  else if (c.x < 2.5) col = gold;
  else col = mix(vec3(0.045, 0.047, 0.040), vec3(0.085, 0.080, 0.062), smoothstep(0.6, 1.6, abs(a)));
  if (fin && p.z > 8.5 && s < 0.03) return vec3(0.42, 0.36, 0.30);
  if (fin && s > 0.88) { float k = smoothstep(1.06, 0.93, s); vec3 tip = c.x > 2.5 ? col : c.x > 1.5 ? mix(gold, white, 0.4) : mix(white, col, 0.10); return mix(tip, col, k); }
  if (fin) return c.x > 2.5 ? col : c.x > 1.5 ? mix(gold, white, 0.3) : mix(white, col, 0.4 * step(0.5, 9.0 - p.z)) * vec3(1.06, 1.03, 1.0);
  if (on > 0.0) {
    float net = smoothstep(0.70, 1.0, edge), dark = c.x > 2.5 || (c.x > 0.5 && c.x < 1.5 && su > 0.5) ? -0.9 : mix(0.17, 0.40, step(0.1, col.r - col.g)) * mix(1.0, 0.45, smoothstep(0.7, 1.5, abs(a))) * (0.5 + nz(vec2(s * 9.0, a * 2.0)));
    col *= 1.0 - on * dark * net; col *= 1.0 + on * (0.10 * smoothstep(0.7, 0.0, edge) + 0.22 * (tone - 0.5));
  } else {
    // えらぶたのふち
    float g = abs(s - (0.196 - 0.02 * cos(a * 1.2))); col *= 1.0 - 0.45 * smoothstep(0.006, 0.0, g) * smoothstep(0.55, 1.0, abs(a));
    // はなの穴
    float nx = length(vec2((s - 0.040) * L, (abs(z) - w * 0.42))); col *= 1.0 - 0.7 * smoothstep(0.010 * L, 0.004 * L, nx) * step(0.0, p.y);
  }
  col *= 0.90 + 0.20 * vnoise(vec3(s * 11.0, a * 2.2, c.y + 5.0));
  col = mix(col, col * vec3(1.0, 0.90, 0.86), smoothstep(0.24, 0.10, s) * (0.3 + 0.7 * vnoise(vec3(s * 30.0, a * 3.0, 2.0)))); // 頭は皮がうすく、少し赤い
  // 目
  vec3 ec = vec3(0.088 * L, 0.46 * L * tall(0.088), sign(z) * L * wide(0.088) * 0.80); float ed = length(vec3(p.x, p.y, z) - ec) / (0.0125 * L);
  if (ed < 1.25) { float up = abs(z) - abs(ec.z); vec3 v = normalize(vec3(p.x, p.y, abs(z)) - vec3(ec.xy, abs(ec.z))); float q = dot(v, normalize(vec3(-0.15, 0.30, 1.0))); col = q > 0.72 ? vec3(0.006) : q > 0.5 ? vec3(0.42, 0.33, 0.16) : col * 0.8; }
  return col;
}
vec3 water(vec3 ro, vec3 rd) {
  vec3 sum = vec3(0.0), w = vec3(1.0), sun = refract(-uSun, vec3(0, 1, 0), 1.0 / NW); sun = -sun;
  for (int b = 0; b < 3; b++) {
    Hit h = under(ro, rd, false);
    if (h.t > 9e5) { sum += w * MURK; break; }
    vec3 clear = exp(-h.t * (ABS + 0.014)); sum += w * MURK * (1.0 - clear) * (0.5 + 0.5 * dapple(ro.xz)); w *= clear;
    vec3 n = h.n, col; float thin = 0.0, glint = 0.0;
    if (h.m == 3) { float f = fb(h.p.xz * 0.11 + 3.0); col = mix(vec3(0.035, 0.030, 0.020), vec3(0.10, 0.085, 0.055), smoothstep(0.35, 0.65, f)) * (0.6 + 0.8 * nz(h.p.xz * 0.8)); }
    else {
      col = coat(h); if (h.m == 2) thin = 0.45;
      else {
        // うろこは、うしろのふちが少し持ちあがっている。1まいずつ、つやがちがう
        float an = uKoi[h.id].w; vec3 back = vec3(cos(an), 0.0, sin(an)), side = normalize(cross(back, n));
        n = normalize(n + gScale.z * (back * (0.26 * (gScale.x - 0.55) + 0.10 * (gScale.y - 0.5)) + side * 0.20 * (fract(gScale.y * 13.0) - 0.5)) + 0.05 * (vec3(vnoise(h.q * 1.3), vnoise(h.q * 1.3 + 7.0), vnoise(h.q * 1.3 + 13.0)) - 0.5));
        glint = 0.30 + 0.70 * gScale.z * gScale.y;
      }
    }
    vec3 from = rd; ro = h.p + h.n * 0.05;
    // 日ざし
    float c = dot(sun, n); vec3 at = h.p + sun * 0.12;
    if (c > 0.0 || thin > 0.0) {
      Hit s = under(at, sun, true); vec3 way = exp(h.p.y / sun.y * (ABS + 0.004));
      if (s.m == 0) sum += w * (col + glint * vec3(0.26, 0.25, 0.22) * pow(max(0.0, dot(n, normalize(sun - from))), 26.0)) * uSunCol * (h.m == 2 ? 0.42 + 0.45 * abs(c) : max(0.0, c) + 0.04) / PI * through(h.p, sun, NW) * dapple(h.p.xz + sun.xz / sun.y * (-h.p.y)) * way;
    }
    // 空の光: 水の中からは、上のまるい窓のぶんだけ見える
    rd = cosDir(n); if (dot(rd, h.n) < 0.0 && thin == 0.0) rd = reflect(rd, h.n); if (thin > 0.0 && rnd() < 0.4) rd.y = abs(rd.y);
    if (rd.y > 0.66) { Hit s = under(ro, rd, true); if (s.m == 0) { vec2 e = ro.xz + rd.xz / rd.y * (-ro.y); sum += w * col * uSky * exp(ro.y / rd.y * (ABS + 0.004)) * mix(1.0, 0.22, dust(e)); break; } }
    w *= col;
    if (b == 1) { sum += w * MURK * 2.0; break; }
  }
  return sum;
}
/** 雪や霜に当たった点の色。 */
vec3 white(vec3 p, vec3 n, vec3 col, float deep) {
  vec3 s = fromSun(); float c = dot(n, s); vec3 sum = vec3(0.0);
  float wrap = max(0.0, (c + deep) / (1.0 + deep));
  if (wrap > 0.0) {
    float v = sunOn(p, s);
    if (v > 0.0) { for (int k = 1; k <= 9; k++) { vec3 q = p + s * (0.10 + 0.28 * float(k * k) * 0.14); if (q.y > 2.0) break; if (snowTop(q.xz) > q.y) { v *= 0.12; break; } } }
    sum += uSunCol * wrap * v / PI;
  }
  vec3 d = cosDir(n); float o = 1.0; for (int k = 1; k <= 4; k++) { vec3 q = p + d * (0.35 * float(k)); if (snowTop(q.xz) > q.y) { o = 0.55; break; } }
  sum += uSky * vec3(0.92, 1.0, 1.10) * o;
  return col * sum;
}
/** 氷の中を通る。ひびと、あわの白さを got に足し、通りぬけた光の残りを返す。0 なら、そこで止まった。 */
float inIce(inout vec3 ro, vec3 rd, vec3 frost, out vec3 got) {
  float span = ICE / -rd.y, pass = 1.0; vec3 a = ro, b = ro + rd * span; got = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    vec4 K = uCrack[i]; if (K.w <= 0.0) continue;
    vec2 dir = vec2(cos(K.z), sin(K.z)), nr = vec2(-dir.y, dir.x);
    float slant = (hash1(float(i) + uSnow.w) - 0.5) * 2.4;
    vec2 qa = a.xz - K.xy, qb = b.xz - K.xy; float la = dot(qa, dir), lb = dot(qb, dir);
    float wa = 5.0 * (nz(vec2(la * 0.045, float(i) * 9.0)) - 0.5) + 1.6 * (nz(vec2(la * 0.21, float(i) * 9.0 + 4.0)) - 0.5), wb = 5.0 * (nz(vec2(lb * 0.045, float(i) * 9.0)) - 0.5) + 1.6 * (nz(vec2(lb * 0.21, float(i) * 9.0 + 4.0)) - 0.5);
    float fa = dot(qa, nr) + wa - slant * a.y, fb = dot(qb, nr) + wb - slant * b.y;
    float hair = nz(vec2(la * 0.9, float(i) * 3.0 + 8.0));
    if (abs(fa) < 0.16 * hair * hair * hair + 0.014) { float al = (0.25 + 0.6 * K.w) * (0.25 + 0.95 * nz(vec2(la * 0.35, float(i) + 20.0))); got += pass * al * frost * 0.95; pass *= 1.0 - al; }
    if (fa * fb < 0.0) {
      float x = fa / (fa - fb); vec3 p = mix(a, b, x); float along = dot(p.xz - K.xy, dir), dep = -p.y / ICE;
      // 下へいくほど、まばらに。たてのすじと、貝がらのような輪がまじる
      float reach = 0.04 + 1.5 * pow(nz(vec2(along * 0.13, float(i) * 5.0 + 1.0)), 2.2) + 0.22 * (nz(vec2(along * 1.9, float(i))) - 0.5);
      float bow = length(vec2(fract(along * 0.09 + 0.3 * nz(vec2(along * 0.2, 2.0))) - 0.5, dep * 0.55)), shell = smoothstep(0.55, 0.95, 0.5 + 0.5 * sin(bow * (45.0 + 50.0 * nz(vec2(along * 0.11, 6.0))) + 5.0 * nz(vec2(along, dep * 4.0))));
      float comb = nz(vec2(along * 3.4 + dep * 2.0, dep * 0.8 + float(i)));
      float al = K.w * smoothstep(reach, reach * 0.55, dep) * (0.05 + 0.50 * comb * comb * comb + 0.22 * shell * nz(vec2(along * 0.5, 7.0)) + 0.30 * smoothstep(reach * 0.75, reach, dep) * comb) * smoothstep(0.22, 0.50, nz(vec2(along * 0.17 + 3.0, float(i) + 0.5)));
      got += pass * al * frost * exp(p.y * vec3(0.10, 0.03, 0.03)); pass *= 1.0 - al;
    }
  }
  // 枯れ葉と、松葉
  for (int i = 0; i < 4; i++) {
    vec4 K = uLeaf[i]; if (K.w <= 0.0) continue; float dep = 0.12 + 0.9 * hash1(float(i) + uSnow.w);
    vec3 p = a + rd * (dep / -rd.y); vec2 v = p.xz - K.xy, u = vec2(cos(K.z) * v.x + sin(K.z) * v.y, -sin(K.z) * v.x + cos(K.z) * v.y) / K.w; u.y += 0.10 * u.x * u.x - 0.02;
    float x = u.x + 0.5, half_ = 0.20 * pow(clamp(x * 1.02, 0.0, 1.0), 0.55) * pow(clamp(1.0 - x, 0.0, 1.0), 0.75) * 1.75, tooth = 0.010 * abs(fract(x * 15.0) - 0.5) * 2.0 + 0.05 * smoothstep(0.62, 0.85, nz(vec2(x * 7.0, sign(u.y) + K.x))); bool stem = x > -0.22 && x < 0.02 && abs(u.y) < 0.010;
    if (!(stem || (x > 0.0 && x < 1.0 && abs(u.y) < half_ - tooth))) continue;
    float rib = smoothstep(0.012, 0.004, abs(u.y)), vein = smoothstep(0.80, 1.0, abs(fract((x - abs(u.y) * 0.75) * 9.0) - 0.5) * 2.0);
    vec3 col = mix(vec3(0.115, 0.052, 0.022), vec3(0.26, 0.135, 0.055), nz(u * 5.0 + K.yx)) * (0.75 + 0.5 * nz(u * 40.0)) * (1.0 + 0.5 * rib + 0.22 * vein);
    got = white(vec3(p.x, 0.02, p.z), normalize(vec3(0.5 * (nz(u * 6.0) - 0.5), 1.0, 0.5 * (nz(u * 6.0 + 9.0) - 0.5))), stem ? vec3(0.10, 0.05, 0.03) : col, 0.2) * 0.85; return 0.0;
  }
  { vec3 p = a + rd * (0.5 / -rd.y); vec2 g = p.xz / 5.5, id = floor(g); vec3 r = hash33(vec3(id, uSnow.w + 2.0));
    if (r.x < 0.55 * smoothstep(0.42, 0.75, nz(id * 0.31 + uSnow.w))) { vec2 v = (fract(g) - 0.5) * 5.5 - (r.yz - 0.5) * 2.0; float an = r.y * 6.28 + r.z * 9.0; v = vec2(cos(an) * v.x + sin(an) * v.y, -sin(an) * v.x + cos(an) * v.y); v.y += v.x * v.x * 0.05 * (r.z - 0.5);
      if (abs(v.x) < 0.5 + 1.2 * r.z && min(abs(v.y), abs(v.y - v.x * 0.10)) < 0.045) { got = white(vec3(p.x, 0.02, p.z), vec3(0, 1, 0), vec3(0.115, 0.068, 0.036) * (0.6 + 0.8 * r.y), 0.2) * 0.8; return 0.0; } } }
  // あわ: 下から上がってきて、氷がのびるたびに1まいずつ閉じこめられた
  float size = 2.6; vec2 lo = min(a.xz, b.xz), hi = max(a.xz, b.xz); ivec2 c0 = ivec2(floor((lo - 0.9) / size)), c1 = ivec2(floor((hi + 0.9) / size));
  Hit h; h.t = span;
  bool bub = false;
  for (int x = c0.x; x <= min(c1.x, c0.x + 3); x++) for (int y = c0.y; y <= min(c1.y, c0.y + 3); y++) {
    vec2 id = vec2(x, y); vec3 r = hash33(vec3(id, uSnow.w)); float crowd = nz(id * 0.16 + uSnow.w) ; if (r.z > smoothstep(0.52, 0.80, crowd) * 0.75 + 0.015) continue;
    for (int k = 0; k < 4; k++) {
      vec3 g = hash33(vec3(id * 1.7, float(k) + 3.0)); if (g.z < 0.25) continue;
      vec3 c = vec3((id.x + 0.3 + 0.4 * r.x) * size + (g.x - 0.5) * 0.25, -0.5 - 1.15 * float(k) - 1.0 * g.y, (id.y + 0.3 + 0.4 * r.y) * size + (g.y - 0.5) * 0.25);
      float R = (0.12 + 0.75 * r.y * r.y * g.x), fl = 3.0; vec3 o = (ro - c) * vec3(1, fl, 1), d = rd * vec3(1, fl, 1);
      float A = dot(d, d), B = dot(o, d), D = B * B - A * (dot(o, o) - R * R); if (D < 0.0) continue; float t = (-B - sqrt(D)) / A; if (t < 0.0 || t > h.t) continue;
      h.t = t; vec3 q = o + d * t; h.n = normalize(q * vec3(1, fl, 1)); h.q = q / R; bub = true;
    }
  }
  if (bub) {
    vec3 p = ro + rd * h.t, r = reflect(rd, h.n); float c = dot(-rd, h.n), rim = length(h.q.xz);
    // ふちは、氷とあわのさかいで光がぜんぶはねかえる
    if (c < 0.66) { got += pass * (r.y > 0.66 ? sky(normalize(vec3(r.x * 1.31, r.y, r.z * 1.31))) + 0.35 * frost : 0.04 * uSky); return 0.0; }
    float milk = (0.18 + 0.60 * smoothstep(0.60, 1.0, rim)) * (0.7 + 0.5 * h.n.y); got += pass * milk * frost; pass *= 1.0 - milk;
  }
  ro = b; return pass;
}
vec3 radiance(vec3 ro, vec3 rd) {
  Hit h; h.t = 1e6; h.m = 0; twig(ro, rd, h, 150);
  // 雪の山を、上から少しずつおりて見つける
  float t0 = (1.75 - ro.y) / rd.y, t1 = -ro.y / rd.y, t = t0; bool onSnow = false;
  if (t0 < h.t) {
    float dt = (t1 - t0) / 12.0; t = t0 + dt * rnd();
    for (int k = 0; k < 12; k++) { vec3 p = ro + rd * t; if (snowTop(p.xz) > p.y) { onSnow = true; float a = t - dt, b = t; for (int j = 0; j < 5; j++) { float m = 0.5 * (a + b); vec3 q = ro + rd * m; if (snowTop(q.xz) > q.y) b = m; else a = m; } t = b; break; } t += dt; if (t > t1) break; }
  }
  if (onSnow && t < h.t) {
    vec3 p = ro + rd * t; float e = 0.09, c = grit(p.xz);
    vec3 n = normalize(vec3(c - grit(p.xz + vec2(e, 0)), e, c - grit(p.xz + vec2(0, e))));
    return white(p + n * 0.02, n, vec3(0.80, 0.815, 0.83), 0.22);
  }
  if (h.t < t1) {
    // 枝。上がわには、雪がのっている
    vec3 p = h.p, n = h.n; float cap = n.y + 0.55 * (nz(p.xz * 0.9) - 0.5) + 0.25 * (vnoise(p * 5.0) - 0.5);
    float bark = vnoise(vec3(p.x * 1.2, p.y * 9.0, p.z * 9.0));
    vec3 col = mix(vec3(0.060, 0.045, 0.036), vec3(0.17, 0.135, 0.11), bark);
    if (float(h.id) < uWood.y && (cap > 0.66 - 0.25 * smoothstep(0.2, 0.7, h.q.y) || (float(h.id) >= uWood.x && float(h.id) < uWood.y))) return white(p + n * 0.05, normalize(n + 0.55 * (vec3(vnoise(p * 1.7), vnoise(p * 1.7 + 5.0), vnoise(p * 1.7 + 9.0)) - 0.5) + 0.5 * (vec3(vnoise(p * 6.0), vnoise(p * 6.0 + 5.0), vnoise(p * 6.0 + 9.0)) - 0.5)), vec3(0.88, 0.90, 0.92), 0.3);
    if (float(h.id) >= uWood.y) col = mix(vec3(0.20, 0.055, 0.040), vec3(0.36, 0.13, 0.10), h.q.x);
    vec3 s = fromSun(); float c = max(0.0, dot(n, s)), v = c > 0.0 ? sunOn(p + n * 0.03, s) : 0.0;
    vec3 d = cosDir(normalize(n + 0.4 * (vnoise(p * 7.0) - 0.5)));
    return col * (uSunCol * c * v / PI + (d.y > 0.0 ? uSky : uSky * 0.55));
  }
  // 氷の面
  vec3 p = ro + rd * t1; float cover = dust(p.xz);
  if (rnd() < cover) return white(p + vec3(0, 0.02, 0), normalize(vec3(nz(p.xz * 3.0) - 0.5, 1.4, nz(p.xz * 3.0 + 9.0) - 0.5)), vec3(0.86, 0.885, 0.91), 0.3);
  float g = 0.25; vec3 n = normalize(vec3(wave(p.xz - vec2(g, 0)) - wave(p.xz + vec2(g, 0)), 2.0 * g, wave(p.xz - vec2(0, g)) - wave(p.xz + vec2(0, g))));
  float F = fresnel(dot(-rd, n), 0.018);
  vec3 sum, frost = vec3(0.72, 0.78, 0.80) * (uSunCol * uSun.y * 0.8 * (dust(p.xz + 0.3) < 0.5 ? dapple(p.xz) : 0.2) / PI + uSky);
  {
    vec3 m = halfDir(n, 0.0022), r = reflect(rd, m); r.y = abs(r.y);
    Hit k; k.t = 1e6; k.m = 0; twig(p, r, k, int(uWood.x)); flower(p, r, k); vec3 c;
    if (k.m == 5) {
      float a = abs(dot(k.n, uSun)), x = k.q.x; c = mix(vec3(0.86, 0.42, 0.50), vec3(0.93, 0.86, 0.90), smoothstep(0.08, 0.55, x)) * (1.0 - 0.18 * smoothstep(0.75, 1.0, k.q.z)) * (0.86 + 0.20 * gPetal) * (0.78 + 0.22 * smoothstep(0.1, 0.6, x)) * (0.93 + 0.14 * vnoise(vec3(k.q.y * 34.0, x * 2.0, gPetal * 50.0)));
      if (x < 0.50 && k.q.y < 0.10 + 0.05 * step(0.4, x)) c = x > 0.40 ? vec3(0.92, 0.66, 0.16) : vec3(0.95, 0.88, 0.80);
      if (x < 0.13) c = vec3(0.45, 0.42, 0.10);
      Hit q; q.t = 1e6; q.m = 0; float lit = flower(k.p + uSun * 0.12, uSun, q) ? 0.62 : 1.0; // ほかの花びらのかげ。うすいので、少しすける
      c *= mix(uSunCol, vec3(8.6, 7.8, 7.6), 0.6) * (0.55 + 0.45 * a) * lit * vec3(1.32, 1.20, 1.24) / PI + uSky;
    } else if (k.m == 4) c = vec3(0.34, 0.265, 0.21) * (uSunCol * max(0.0, dot(k.n, uSun)) / PI + uSky * 0.7);
    else c = sky(r) * 0.4;
    // 本物の氷にうつる景色は、もっとうすい。花に気づけるように、ここだけ強くしている
    sum = c * min(F * 9.0, 0.8);
  }
  // 白くくもった所
  float haze = smoothstep(0.50, 0.78, fb(p.xz * 0.05 + 40.0) + 0.25 * fb(p.xz * 0.6)) * 0.0525 + 0.004, left = (1.0 - F) * (1.0 - haze);
  sum += (1.0 - F) * haze * frost;
  vec3 d = refract(rd, n, 1.0 / NI), got, at = p; float pass = inIce(at, d, frost, got); sum += left * got;
  if (pass <= 0.0) return sum;
  d = normalize(refract(d, normalize(vec3(nz(at.xz * 0.2) - 0.5, 14.0, nz(at.xz * 0.2 + 5.0) - 0.5)), NI / NW));
  return sum + water(at, d) * left * pass * vec3(0.93, 0.98, 0.985);
}`;
