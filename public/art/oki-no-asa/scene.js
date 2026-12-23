/* 沖の朝。長さは m。空の色は、太陽の光が空気の粒で散らばるようすを、そのまま計算する。 */
export const scene = `
uniform vec3 uLight; // 太陽の向き
uniform vec3 uSea; // 波の大きさ、時刻、風の向き
uniform vec2 uCloud; // 雲の量、場所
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
  float h = (p.y - 1300.0) / 1500.0;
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
  if (rd.y < 0.012) return vec4(0.0, 0.0, 0.0, 1.0);
  float a = 1300.0 / rd.y, b = 2800.0 / rd.y;
  if (a > 60000.0) return vec4(0.0, 0.0, 0.0, 1.0);
  b = min(b, a + 16000.0);
  float s = (b - a) / 34.0, t = a + s * rnd(), T = 1.0; vec3 sum = vec3(0.0);
  float c = dot(rd, uLight), g = 0.62;
  float phase = mix((1.0 - g * g) / (4.0 * PI * pow(1.0 + g * g - 2.0 * g * c, 1.5)), 1.0 / (4.0 * PI), 0.45);
  vec3 sun = sunAt(2200.0), dome = vec3(0.15, 0.22, 0.36) * (0.45 + 2.2 * uLight.y) + sun * 0.010;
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
      float h = clamp((p.y - 1300.0) / 1500.0, 0.0, 1.0);
      sum += T * take * (sun * lit * phase * 3.6 + dome * mix(0.45, 1.2, h));
      T *= 1.0 - take;
      if (T < 0.01) break;
    }
    t += s;
  }
  float fade = smoothstep(60000.0, 26000.0, a);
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
/** 波の高さと、かたむき。向きの少しずつちがう波を重ねる。とがった山と、まるい谷。 */
vec3 wave(vec2 p, int many) {
  float amp = 0.42 * uSea.x, k = 0.16, h = 0.0; vec2 g = vec2(0.0), q = p;
  for (int i = 0; i < many; i++) {
    float a = uSea.z + (hash1(float(i) * 3.3) - 0.5) * 2.5; vec2 d = vec2(cos(a), sin(a));
    float w = sqrt(9.8 * k), x = dot(q, d) * k + uSea.y * w + float(i) * 1.7;
    float s = exp(sin(x) - 1.0), ds = s * cos(x);
    h += amp * s; g += d * amp * ds * k;
    q -= d * ds * amp * 0.9; // 前の波にのって、次の波がゆがむ
    amp *= 0.80; k *= 1.27;
  }
  return vec3(h, g);
}
vec3 view(vec3 ro, vec3 rd) {
  if (rd.y > -0.0015) return sky(rd, true);
  // 海面をさがす
  float top = 2.1 * uSea.x, t = max(0.0, (ro.y - top) / -rd.y), step1 = 0.0, last = t;
  for (int i = 0; i < 90; i++) {
    vec3 p = ro + rd * t; float gap = p.y - wave(p.xz, 11).x;
    if (gap < 0.0015 * t) break;
    last = t; t += max(0.02, gap * 0.62) + t * 0.0009;
    if (t > 9000.0) break;
  }
  vec3 p = ro + rd * t;
  vec3 w = wave(p.xz, t < 60.0 ? 26 : t < 400.0 ? 20 : 14);
  // こまかい波は、遠くではざらつきとして
  float far = clamp(t / 700.0, 0.0, 1.0), rough = mix(0.018, 0.115, sqrt(far)) * (0.6 + 0.5 * uSea.x);
  vec2 rip = vec2(vnoise(vec3(p.xz * 7.0, uSea.y)), vnoise(vec3(p.xz * 7.0 + 40.0, uSea.y))) - 0.5;
  vec2 u = rnd2(); float r = rough * sqrt(-2.0 * log(max(1e-6, u.x))), f = 2.0 * PI * u.y;
  vec3 n = normalize(vec3(-w.y - rip.x * 0.11 * (1.0 - far) + r * cos(f), 1.0, -w.z - rip.y * 0.11 * (1.0 - far) + r * sin(f)));
  if (dot(n, rd) > -0.004) n = normalize(n - rd * (dot(n, rd) + 0.004));
  vec3 d = reflect(rd, n); d.y = abs(d.y) + 0.002; d = normalize(d);
  float F = fresnel(max(0.0, dot(-rd, n)), 0.02);
  vec3 sun = sunAt(5.0);
  vec3 c = sky(d, false) * F;
  // 太陽のきらめき: 面の向きの広がりの中に、太陽を映す向きがどれだけあるか
  vec3 hv = normalize(uLight - rd); float a2 = pow(max(rough, 0.03) * 1.25, 2.0);
  vec3 bn = normalize(vec3(-w.y, 1.0, -w.z)); float ch = max(0.001, dot(hv, bn)), tan2 = (1.0 - ch * ch) / (ch * ch);
  float D = exp(-tan2 / a2) / (PI * a2 * ch * ch * ch * ch);
  c += sun * D * fresnel(max(0.0, dot(-rd, hv)), 0.02) * 0.25 / max(0.08, dot(bn, -rd)) * smoothstep(-0.01, 0.03, uLight.y) * 0.55;
  // 水の中から来る光: 深い青緑。波のうすい所は、うしろの光がすけて緑に
  vec3 thr; vec3 up = airlight(vec3(0.0, 1.0, 0.0), 1e9, thr);
  float crest = clamp((p.y - 0.55 * uSea.x) / (1.3 * uSea.x), 0.0, 1.0);
  vec3 deep = (up * 0.9 + sun * max(0.0, uLight.y) * 0.05) * vec3(0.010, 0.040, 0.058) * PI;
  deep += sun * vec3(0.012, 0.060, 0.050) * crest * crest * pow(max(0.0, dot(rd, uLight)), 3.0) * 0.9;
  c += deep * (1.0 - F);
  // 白波は、とがった所にだけ、少し
  float foam = smoothstep(1.32, 1.62, p.y / uSea.x + 0.35 * vnoise(vec3(p.xz * 3.0, 1.0))) * smoothstep(0.45, 0.75, fbm(vec3(p.xz * 5.0, 2.0)));
  c = mix(c, (up * 2.0 + sun * max(0.03, uLight.y) * 0.32) * 0.8, foam * 0.6);
  // 遠くは、空気にかすむ
  vec3 t2; vec3 haze = airlight(normalize(vec3(rd.x, 0.004, rd.z)), t, t2);
  return c * t2 + haze;
}
/** フィルムのように、強い色はとなりの色にも少しにじむ。 */
vec3 radiance(vec3 ro, vec3 rd) { vec3 c = view(ro, rd); return mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 0.88) * vec3(0.97, 1.0, 1.06); }`;
