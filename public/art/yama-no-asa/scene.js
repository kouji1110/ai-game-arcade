/* 山の朝。長さは m。山の形は、起伏を重ねた地形。雪は、立てる所にだけ積もる。空の色は「沖の朝」と同じ計算。 */
export const scene = `
uniform vec3 uLight; // 太陽の向き
uniform vec2 uCloud; // 雲の量、場所
uniform vec3 uLand; // 地形の場所（2つ）、頂上の左右
uniform vec3 uMood; // もや、雪の少なさ、湖のさざ波
const float RE = 6360e3, RA = 6420e3;
const vec3 AIR = vec3(5.8e-6, 13.5e-6, 33.1e-6);
const float DUST = 6.0e-6;
const vec3 SUN = vec3(20.0);

float shell(vec3 o, vec3 d, float r) { float b = dot(o, d), c = dot(o, o) - r * r, q = b * b - c; return q < 0.0 ? -1.0 : -b + sqrt(q); }
vec2 depthTo(vec3 p, vec3 d) {
  float far = shell(p, d, RA), s = far / 5.0; vec2 sum = vec2(0.0);
  for (int i = 0; i < 5; i++) { float h = length(p + d * (float(i) + 0.5) * s) - RE; if (h < -200.0) return vec2(1e9); sum += exp(-h / vec2(8000.0, 1200.0)) * s; }
  return sum;
}
const vec3 OZONE = vec3(1.3e-6, 3.76e-6, 0.17e-6); // 上のほうの空気が、黄と緑を少し食べる。夕方の空が青いわけ
vec3 dimmed(vec2 d) { return exp(-((AIR + OZONE) * d.x + DUST * 1.1 * d.y)); }
/** 太陽の光が、その高さまで来たときの色。 */
vec3 sunAt(float h) { vec2 d = depthTo(vec3(0.0, RE + h, 0.0), uLight); return SUN * dimmed(d); }
vec3 airlight(vec3 rd, float limit, out vec3 through) {
  vec3 o = vec3(0.0, RE + 3.0, 0.0);
  float far = min(shell(o, rd, RA), limit), s = far / 10.0;
  float c = dot(rd, uLight), g = 0.77;
  float pr = 3.0 / (16.0 * PI) * (1.0 + c * c), pm = 3.0 / (8.0 * PI) * ((1.0 - g * g) * (1.0 + c * c)) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * c, 1.5));
  vec2 sum = vec2(0.0); vec3 R = vec3(0.0), M = vec3(0.0);
  float j = rnd();
  for (int i = 0; i < 10; i++) {
    vec3 p = o + rd * (float(i) + j) * s;
    float h = length(p) - RE;
    vec2 k = exp(-h / vec2(8000.0, 1200.0)) * s; sum += k;
    vec2 l = depthTo(p, uLight);
    if (l.x > 1e8) continue;
    vec3 t = exp(-((AIR + OZONE) * (sum.x + l.x) + DUST * 1.1 * (sum.y + l.y)));
    R += t * k.x; M += t * k.y;
  }
  through = dimmed(sum);
  return SUN * (R * AIR * pr + M * DUST * pm);
}
/** 雲の濃さ。下は平ら、上はもくもく。 */
float cloud(vec3 p, bool fine) {
  float h = (p.y - 4600.0) / 1500.0;
  if (h < 0.0 || h > 1.0) return 0.0;
  vec3 q = p / 2100.0 + vec3(uCloud.y, 0.0, uCloud.y * 0.7);
  float big = vnoise(q * 0.55 + 3.0) * 0.55 + vnoise(q * 1.3) * 0.45;
  float shape = smoothstep(0.0, 0.10, h) * (1.0 - smoothstep(0.35, 1.0, h));
  float d = big * shape - (1.0 - uCloud.x) * 0.80;
  if (d <= -0.12) return 0.0;
  float n = vnoise(q * 5.0) * 0.55 + vnoise(q * 11.0) * 0.28;
  if (fine) n += vnoise(q * 25.0) * 0.17 + vnoise(q * 57.0) * 0.08;
  return max(0.0, d + (n - 0.5) * 0.34) * 1.7;
}
vec4 clouds(vec3 rd, out float dist) {
  dist = 1e9;
  if (rd.y < 0.045) return vec4(0.0, 0.0, 0.0, 1.0);
  float a = 4600.0 / rd.y, b = 6100.0 / rd.y;
  if (a > 90000.0) return vec4(0.0, 0.0, 0.0, 1.0);
  b = min(b, a + 16000.0);
  float s = (b - a) / 34.0, t = a + s * rnd(), T = 1.0; vec3 sum = vec3(0.0);
  float c = dot(rd, uLight), g = 0.62;
  float phase = mix((1.0 - g * g) / (4.0 * PI * pow(1.0 + g * g - 2.0 * g * c, 1.5)), 1.0 / (4.0 * PI), 0.45);
  vec3 sun = sunAt(5300.0), dome = vec3(0.15, 0.22, 0.36) * (0.45 + 2.2 * uLight.y) + sun * 0.010;
  for (int i = 0; i < 34; i++) {
    vec3 p = rd * t; float d = cloud(p, true);
    if (d > 0.002) {
      dist = min(dist, t);
      // 雲の中を、太陽のほうへ少し進んで、どれだけ光が残るか
      float dark = 0.0, q = 70.0;
      for (int k = 0; k < 5; k++) { vec3 e = p + uLight * q * (0.6 + 0.8 * rnd()); dark += cloud(e, false) * q; q *= 1.9; }
      dark *= 0.014;
      float lit = exp(-dark) + 0.32 * exp(-dark * 0.24) + 0.10 * exp(-dark * 0.06);
      float take = 1.0 - exp(-d * s * 0.016);
      float h = clamp((p.y - 4600.0) / 1500.0, 0.0, 1.0);
      sum += T * take * (sun * lit * phase * 3.6 + dome * mix(0.45, 1.2, h));
      T *= 1.0 - take;
      if (T < 0.01) break;
    }
    t += s;
  }
  float fade = smoothstep(90000.0, 45000.0, a);
  return vec4(sum * fade, mix(1.0, T, fade));
}
vec3 sky(vec3 rd, bool disk) {
  vec3 thr; vec3 c = airlight(rd, 1e9, thr);
  if (disk) { float s = dot(rd, uLight); c += thr * SUN * 26.0 * smoothstep(0.999962, 0.999974, s); }
  float dist; vec4 k = clouds(rd, dist);
  if (k.a < 0.999) {
    // 遠い雲ほど、空気の色にとける
    vec3 t2; vec3 haze = airlight(rd, dist, t2);
    c = c * k.a + (k.rgb * t2 + haze * 0.85) * (1.0 - k.a);
  }
  return c;
}

/** なめらかな起伏と、そのかたむき。 */
vec3 hill(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  float a = hash3(vec3(i, 1.7)), b = hash3(vec3(i + vec2(1, 0), 1.7)), c = hash3(vec3(i + vec2(0, 1), 1.7)), d = hash3(vec3(i + vec2(1, 1), 1.7));
  return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y, du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx));
}
const vec3 SKY = vec3(2.0, 2.4, 2.95); // 空の光は、何度もちらばってから届く。1回ぶんの計算に、その分を足す。何度もちらばるのは、おもに青い光
const mat2 TURN = mat2(0.8, -0.6, 0.6, 0.8);
/** けずられた山: かたむいた所ほど、細かい起伏がつかない。だから尾根はするどく、谷はなめらかになる。 */
float rough(vec2 p, int many) {
  float a = 0.0, b = 1.0; vec2 d = vec2(0.0);
  for (int i = 0; i < many; i++) { vec3 n = hill(p); d += n.yz; a += b * n.x / (1.0 + dot(d, d)); b *= 0.5; p = TURN * p * 2.0; }
  return a;
}
/** 尾根: 起伏の「まん中の高さ」の線を、とがった山にする。線の上だけに、つぎの細かい尾根がのる。 */
float crest(vec2 p, int many) {
  float a = 0.0, b = 0.52, w = 1.0;
  for (int i = 0; i < many; i++) { float n = 1.0 - abs(2.0 * hill(p).x - 1.0); n *= n; a += b * n * w; w = clamp(n * 1.9, 0.0, 1.0); b *= 0.48; p = TURN * p * 2.03; }
  return a;
}
const float SHORE = -1150.0; // 向こう岸
float ground(vec2 p, int many) {
  vec2 q = p - vec2(uLand.z, -8600.0); q.x *= 0.74;
  float far = sqrt(dot(q, q) + 90000.0) - 300.0;
  vec2 bend = 260.0 * vec2(hill(p / 1300.0 + uLand.yx).x, hill(p / 1300.0 + uLand.xy + 9.0).x);
  float c = crest((p + bend) / 3100.0 + uLand.xy, many - 2), r = rough(p / 620.0 + uLand.yx, many - 4);
  float peak = 3150.0 * exp(-pow(far / 3700.0, 1.25)) + 420.0;
  float h = peak * (0.30 + 0.92 * c) + 150.0 * (r - 0.4) * smoothstep(100.0, 900.0, peak * c) + 40.0 * r;
  // 岸から向こうへ、だんだん高く
  float in1 = smoothstep(0.0, 1.0, (SHORE + 260.0 * (c - 0.5) - p.y) / 3300.0);
  return -7.0 + h * in1 + 12.0 * smoothstep(SHORE + 60.0, SHORE - 60.0, p.y + 340.0 * (c - 0.4));
}
/** 岸の森。1本ずつ、とがった木。w は、その木の番号。 */
float wood(vec2 p, out float w) {
  vec2 i = floor(p / 7.0); float top = 0.0; w = 0.0;
  for (int k = 0; k < 9; k++) { vec2 c = i + vec2(k % 3 - 1, k / 3 - 1); vec3 h = hash33(vec3(c, 5.0)); float tall = 7.0 + 13.0 * h.z * h.z + 4.0 * h.x; float r = length(p - (c + 0.15 + 0.7 * h.xy) * 7.0); float e = tall - r * 4.6; if (e > top) { top = e; w = h.x + h.y; } }
  return top;
}
float forest(vec2 p, float g) { return smoothstep(300.0, 200.0, g + 420.0 * (fbm(vec3(p / 700.0, 3.0)) - 0.5)) * smoothstep(-4.0, 1.5, g) * smoothstep(0.33, 0.45, fbm(vec3(p.x / 260.0, p.y / 700.0, 8.0)) + 0.30 * smoothstep(110.0, 10.0, g)); }
float land(vec2 p, float t, int many) {
  float g = ground(p, many); if (g > 700.0 || t > 7000.0) return g;
  float w, f = forest(p, g); return f > 0.02 ? g + wood(p, w) * f : g;
}
/** 山のかげ: 太陽のほうへ進んで、山にぶつからないか。うしろの見えない山なみも、下のほうをかげにする。 */
float lit(vec3 p) {
  float behind = 620.0 + 260.0 * vnoise(vec3((p.xz + uLight.xz * 5000.0) / 1500.0, 2.0)) - uLight.y / length(uLight.xz) * 7000.0;
  float s = smoothstep(behind - 60.0, behind + 90.0, p.y); if (s <= 0.0) return 0.0;
  float t = 30.0 + 40.0 * rnd();
  for (int i = 0; i < 40; i++) { vec3 q = p + uLight * t; float gap = q.y - ground(q.xz, 7); if (gap < 0.0) return 0.0; if (q.y > 3900.0) break; t += max(35.0, gap * 0.55); }
  return s;
}
float hitLand(vec3 ro, vec3 rd, float far) {
  float t = max(1.0, (SHORE + 260.0 - ro.z) / min(-0.05, rd.z)), last = t;
  for (int i = 0; i < 190; i++) {
    vec3 p = ro + rd * t; float gap = p.y - land(p.xz, t, t < 5000.0 ? 9 : 8);
    if (gap < 0.0005 * t) { float a = last, b = t; for (int k = 0; k < 5; k++) { float m = (a + b) * 0.5; vec3 q = ro + rd * m; if (q.y < land(q.xz, m, 9)) b = m; else a = m; } return b; }
    last = t; t += max(0.0007 * t, gap * (gap < 40.0 ? 0.22 : 0.42)); if (t > far || (p.y > 3800.0 && rd.y > 0.0)) break;
  }
  return -1.0;
}
vec3 paint(vec3 p, vec3 rd, float t) {
  float g = ground(p.xz, 11), e = max(0.6, t * 0.0011), w, f = g < 700.0 && t < 7000.0 ? forest(p.xz, g) : 0.0;
  vec2 d = vec2(e, 0.0);
  vec3 n = normalize(vec3(ground(p.xz - d.xy, 12) - ground(p.xz + d.xy, 12), 2.0 * e, ground(p.xz - d.yx, 12) - ground(p.xz + d.yx, 12)));
  vec3 color; bool tree = f > 0.02 && p.y - g > 0.8;
  // 雪: 立てるかたむきの所に。急な所は岩。岩には、横の筋
  float hold = n.y + 0.20 * (fbm(vec3(p.xz / 150.0, p.y / 60.0)) - 0.5), line = mix(0.46, 0.63, uMood.y) - 0.10 * smoothstep(900.0, 2600.0, p.y);
  float snow = smoothstep(line - 0.03, line + 0.07, hold) * smoothstep(-6.0, 3.0, g);
  vec3 rock = mix(vec3(0.070, 0.066, 0.066), vec3(0.17, 0.155, 0.145), fbm(vec3(p.x / 90.0, p.y / 9.0, p.z / 90.0)));
  color = mix(rock, vec3(0.86, 0.89, 0.93), snow);
  if (tree) {
    float up = wood(p.xz, w), e2 = 0.5; vec2 k = vec2(e2, 0.0); float ww;
    vec3 tn = normalize(vec3(wood(p.xz - k.xy, ww) - wood(p.xz + k.xy, ww), 2.4, wood(p.xz - k.yx, ww) - wood(p.xz + k.yx, ww))); n = normalize(mix(n, tn, 0.75) + (hash33(floor(p * 1.7)) - 0.5) * 0.5);
    float dust = smoothstep(0.35, 0.75, vnoise(p * 0.9) * 0.6 + 0.45 * n.y + 0.25 * fract(w * 7.0)); color = mix(vec3(0.012, 0.018, 0.014) * (0.7 + 0.8 * fract(w * 3.7)), vec3(0.62, 0.66, 0.70), dust * 0.30);
  }
  if (g < 0.0 && !tree) color = vec3(0.05, 0.05, 0.05);
  vec3 sun = sunAt(max(0.0, p.y)), thr, c = vec3(0.0);
  float l = dot(n, uLight); if (l > 0.0) c += sun * l * lit(p + n * 3.0);
  // 空からの光。1回ごとに、ちがう向きの空を見る
  vec3 s = cosDir(n); if (s.y < 0.0) c += sun * 0.05 * color * smoothstep(300.0, 1200.0, p.y); else c += airlight(s, 1e9, thr) * PI * SKY * mix(0.45, 1.0, n.y) * (tree ? 0.55 : 1.0);
  return color / PI * c;
}
/** 谷にたまった、もや。 */
float mist(vec3 p) { float n = vnoise(vec3(p.x / 260.0, p.y / 30.0, p.z / 260.0) + uCloud.y) * 0.65 + vnoise(vec3(p.x / 90.0, p.y / 14.0, p.z / 90.0)) * 0.35; return uMood.x * 0.0042 * exp(-max(0.0, p.y - 4.0) / (16.0 + 46.0 * n)) * smoothstep(0.30, 0.70, n) * smoothstep(-140.0, -900.0, p.z) * smoothstep(-4600.0, -2600.0, p.z); }
vec3 veil(vec3 c, vec3 ro, vec3 rd, float t) {
  float end = min(t, 5200.0), s = end / 14.0, u = s * rnd(), T = 1.0; vec3 thr, up = airlight(vec3(0.0, 1.0, 0.0), 1e9, thr) * 1.6 + airlight(normalize(vec3(rd.x, 0.15, rd.z)), 1e9, thr) * 0.8;
  for (int i = 0; i < 14; i++) { vec3 p = ro + rd * u; if (p.y > 300.0) break; T *= exp(-mist(p) * s); u += s; }
  return mix(up * SKY * 0.26, c, T);
}
vec3 world(vec3 ro, vec3 rd) {
  float t = hitLand(ro, rd, 16000.0); if (t < 0.0) return veil(sky(rd, true) * vec3(1.02, 1.10, 1.34), ro, rd, 1e5); // 何度もちらばった青の分
  vec3 p = ro + rd * t, c = paint(p, rd, t), thr, haze = airlight(normalize(vec3(rd.x, max(0.02, rd.y), rd.z)), t, thr);
  return veil(c * thr + haze, ro, rd, t);
}
/** 手前の岸の石。上に雪がのっている。 */
float stones(vec3 p, out float id) {
  // となりのとなりの石は見ていないので、1歩は1mまで
  float d = 1.0; id = 0.0; vec2 i = floor(p.xz / 1.7);
  for (int k = 0; k < 9; k++) { vec2 c = i + vec2(k % 3 - 1, k / 3 - 1); vec3 h = hash33(vec3(c, 9.0) + uLand.xyx); vec2 at = (c + 0.2 + 0.6 * h.xy) * 1.7; float near = smoothstep(-13.0, -5.5, at.y + 0.33 * abs(at.x + 2.0) + 3.0 * (h.x - 0.5)); if (h.z > 0.50 * near || at.y > -4.4) continue; float s = 0.12 + 0.56 * h.x * h.x; vec3 q = (p - vec3(at.x, s * (0.22 + 0.26 * h.y) - 0.04, at.y)) / vec3(1.10, 0.86 + 0.3 * h.y, 0.95); float e = length(q) - s; if (e < d) { d = e; id = h.x * 7.0 + h.y; } }
  if (d < 0.3) d += 0.10 * (vnoise(p * 3.1 + id) - 0.5) + 0.035 * (vnoise(p * 9.0) - 0.5);
  return d * 0.55;
}
float hitStone(vec3 ro, vec3 rd, float from, out float id) { float t = from; id = 0.0; for (int i = 0; i < 90; i++) { vec3 p = ro + rd * t; if (p.y > 1.0 && rd.y > 0.0) return -1.0; float d = stones(p, id); if (d < 0.0012 * t) return t; t += max(d, 0.004); if (t > 32.0) break; } return -1.0; }
vec3 stonePaint(vec3 p, vec3 rd, float id) {
  float k; vec2 e = vec2(0.006, 0.0); float o = stones(p, k); vec3 n = normalize(vec3(stones(p + e.xyy, k) - o, stones(p + e.yxy, k) - o, stones(p + e.yyx, k) - o));
  float snow = smoothstep(0.30, 0.52, n.y + 0.42 * (vnoise(p * 4.0) - 0.5)) * smoothstep(0.09, 0.16, p.y + 0.10 * (vnoise(p * 3.0 + 5.0) - 0.5)), wet = smoothstep(0.13, 0.03, p.y);
  vec3 color = mix(mix(vec3(0.050, 0.048, 0.047), vec3(0.15, 0.14, 0.13), fbm(p * 8.0 + id)) * (1.0 - 0.6 * wet), vec3(0.86, 0.89, 0.93), snow), thr;
  vec3 s = cosDir(n), c = s.y > 0.0 ? airlight(s, 1e9, thr) * PI * SKY : vec3(0.0); vec3 out1 = color / PI * c * mix(0.4, 1.0, n.y * 0.5 + 0.5);
  if (wet > 0.0) { vec3 r = reflect(rd, n); if (r.y > 0.0) out1 += airlight(r, 1e9, thr) * fresnel(max(0.0, dot(-rd, n)), 0.03) * wet; }
  return out1;
}
vec3 radiance(vec3 ro, vec3 rd) {
  float id, s = rd.y < 0.02 ? hitStone(ro, rd, 1.5, id) : -1.0;
  vec3 c;
  float t = rd.y < -0.0004 ? -ro.y / rd.y : 1e9;
  if (s > 0.0 && s < t) c = stonePaint(ro + rd * s, rd, id);
  else if (t < 1e8 && (ro + rd * t).z > SHORE + 210.0) {
    // 湖。ほとんど鏡。風の通り道だけ、さざ波が立つ
    vec3 p = ro + rd * t; float gust = smoothstep(0.42, 0.72, vnoise(vec3(p.x / 90.0, 1.0, p.z / 34.0) + uCloud.y)) * uMood.z, a = (0.0035 + 0.020 * gust);
    vec2 g = vec2(0.0); float k = 1.1; for (int i = 0; i < 5; i++) { float q = hash1(float(i) + 3.0) * 6.28; vec2 d = vec2(cos(q), sin(q)); g += d * cos(dot(p.xz, d) * k + float(i) * 2.1 + 2.0 * vnoise(vec3(p.xz * 0.23, float(i)))) * 0.5; k *= 1.9; }
    vec2 r = rnd2(); float m = sqrt(-2.0 * log(max(1e-6, r.x))) * a * 0.8; vec3 n = normalize(vec3(g.x * a + m * cos(6.283 * r.y), 1.0, g.y * a + m * sin(6.283 * r.y)));
    vec3 d = reflect(rd, n); d.y = abs(d.y) + 0.0005; d = normalize(d); float F = fresnel(max(0.0, dot(-rd, n)), 0.02), id2, near = hitStone(p, d, 0.004, id2);
    c = (near > 0.0 ? stonePaint(p + d * near, d, id2) : world(p, d)) * F;
    // 底の石が、近くではすけて見える
    vec3 b = refract(rd, vec3(0.0, 1.0, 0.0), 0.75), thr, up = airlight(vec3(0.0, 1.0, 0.0), 1e9, thr); float deep = 0.35 + 0.16 * max(0.0, -p.z - 4.0), way = deep / -b.y; vec3 q = p + b * way;
    float peb = vnoise(vec3(q.xz * 5.0, 2.0)) * 0.6 + vnoise(vec3(q.xz * 13.0, 4.0)) * 0.4; vec3 bed = mix(vec3(0.030, 0.034, 0.030), vec3(0.17, 0.16, 0.13), peb * peb) * up * 1.6;
    c += (1.0 - F) * (bed * exp(-way * vec3(0.60, 0.22, 0.20) * 1.5) + up * vec3(0.004, 0.016, 0.020)); c = veil(c, ro, rd, t);
  } else c = world(ro, rd);
  return mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 0.94);
}`;
