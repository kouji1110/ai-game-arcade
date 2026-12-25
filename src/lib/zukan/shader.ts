/**
 * The specimens of マニアック図鑑, worked out for every pixel (WebGL2). No photograph and no generated image:
 * solid bodies are shapes with the measured proportions, walked along each line of sight; clouds are added up along it.
 * One picture is one program: COMMON + SPECIMENS[slug] + MAIN.
 */
export const COMMON = `#version 300 es
precision highp float;
precision highp int;
out vec4 outColor;
uniform vec2 uSize;
uniform float uTurn;  // how far it has turned, in radians
uniform float uTime;  // seconds
uniform vec2 uView;   // where we look from: sideways, up (radians)
#define PI 3.14159265
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vn(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 11.3; a *= 0.5; } return s; }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
/** Round pits, 0 or less: a bowl with a low rim. The eight nearest cells are enough. */
float pits(vec3 p, float seed) {
  vec3 q = p + seed, b = floor(q - 0.5); float d = 0.0;
  for (int i = 0; i < 8; i++) {
    vec3 c = b + vec3(i & 1, (i >> 1) & 1, i >> 2), h = hash3(c + seed);
    float r = 0.16 + 0.34 * h.x * h.y, l = length(q - c - 0.35 - 0.3 * h) / r;
    d += r * (l < 1.0 ? (l * l - 1.0) * 0.55 : 0.0) + r * 0.13 * exp(-pow((l - 1.02) * 5.0, 2.0));
  }
  return d;
}
float egg(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.0) / max(b, 1e-4); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
vec3 stars(vec3 d) {
  vec3 q = d * 95.0, i = floor(q), h = hash3(i); float s = smoothstep(0.16, 0.0, length(fract(q) - 0.2 - 0.6 * h)) * step(0.972, h.y);
  return vec3(0.9, 0.94, 1.0) * s * (0.25 + 1.2 * h.z * h.z);
}
`;
/** A solid body: map() gives the distance, look() the colour. Sunlight, its shadow, and nothing else, as in space. */
const SOLID = `
#ifndef REACH
#define REACH 1.35
#endif
#ifndef SHADE
#define SHADE 1
#endif
vec3 tint(vec3 c, vec3 ro, vec3 rd, float t);
vec3 normalAt(vec3 p, float e) { vec2 k = vec2(1, -1) * e; return normalize(k.xyy * map(p + k.xyy) + k.yyx * map(p + k.yyx) + k.yxy * map(p + k.yxy) + k.xxx * map(p + k.xxx)); }
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  float b = dot(ro, rd), q = b * b - dot(ro, ro) + REACH * REACH, t = 1e6; vec3 c = vec3(0.0); bool hit = false;
  if (q > 0.0) {
    t = max(0.0, -b - sqrt(q)); float end = -b + sqrt(q);
    for (int i = 0; i < 90; i++) { float d = map(ro + rd * t); if (d < 0.0006 * t) { hit = true; break; } t += d * 0.72; if (t > end) break; }
  }
  if (hit) {
    vec3 p = ro + rd * t, n = normalAt(p, 0.0016 * t); float l = max(0.0, dot(n, sun)), v = max(0.05, dot(n, -rd)), dark = 1.0;
#if SHADE
    if (l > 0.0) { float s = 0.02; for (int i = 0; i < 26; i++) { float d = map(p + n * 0.006 + sun * s); dark = min(dark, 14.0 * d / s + 0.2); if (d < 0.001) { dark = 0.0; break; } s += max(0.012, d); if (s > 1.2) break; } }
#endif
    // Dusty ground: as bright at the edge as in the middle, like the full moon.
    c = look(p, n) * (l * clamp(dark, 0.0, 1.0) * mix(1.0, 2.0 / (l + v), 0.35) * 0.80 + 0.004);
  } else { t = 1e6; c = stars(rd); }
  return tint(c, ro, rd, t);
}
`;
export const PLAIN = 'vec3 tint(vec3 c, vec3 ro, vec3 rd, float t) { return c; }\n';
export const MAIN = `
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uSize) / min(uSize.x, uSize.y);
  vec3 rd = normalize(vec3(uv * 0.30, -1.0)), ro = vec3(0.0, 0.0, FAR), sun = normalize(SUN);
  mat2 a = rot(uView.y), b = rot(uView.x);
  // Look from a little above, then around: the light turns with us, so the body is always half lit.
  ro.yz = a * ro.yz; rd.yz = a * rd.yz; sun.yz = a * sun.yz;
  ro.xz = b * ro.xz; rd.xz = b * rd.xz; sun.xz = b * sun.xz;
  vec3 c = shot(ro, rd, sun);
  c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14);
  outColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)) + (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 160.0, 1.0);
}`;
const FACE = '#define FAR 4.6\n#define SUN vec3(-0.75, 0.32, 0.62)\n';
/** Turned into the body's own axes: y is the axis it spins on. */
const OWN = 'vec3 own(vec3 p) { p.xz = rot(uTurn) * p.xz; return p; }\n';

export const SPECIMENS: Record<string, string> = {
  haumea: `${FACE}#define REACH 0.62\n${OWN}
float map(vec3 p) { p = own(p); float d = egg(p, vec3(0.575, 0.254, 0.422)); return d < 0.05 ? d - 0.010 * fbm(p * 9.0) + 0.012 * pits(p * 7.0, 3.0) * 0.5 : d; }
vec3 look(vec3 p, vec3 n) { p = own(p); float spot = smoothstep(0.30, 0.12, length(p - vec3(0.40, 0.06, 0.27)) + 0.12 * fbm(p * 8.0)); return mix(vec3(0.70, 0.72, 0.75) * (0.75 + 0.4 * fbm(p * 6.0)), vec3(0.40, 0.22, 0.16), spot * 0.75); }
${SOLID}
vec3 tint(vec3 c, vec3 ro, vec3 rd, float t) {
  float s = -ro.y / rd.y; vec3 p = ro + rd * s; float r = length(p.xz);
  // The ring lies over the equator, 2287 km from the middle, 70 km wide.
  float ring = smoothstep(1.108, 1.114, r) * smoothstep(1.152, 1.146, r) * (0.55 + 0.25 * vn(vec3(r * 260.0, 0.0, 0.0)));
  return s > 0.0 && s < t ? mix(c, vec3(0.42, 0.40, 0.38), ring * 0.8) : c;
}`,
  methone: `${FACE}${OWN}
float map(vec3 p) { p = own(p); return egg(p, vec3(1.0, 0.625, 0.665)) - 0.004 * fbm(p * 2.0); }
vec3 look(vec3 p, vec3 n) { p = own(p); float patchy = smoothstep(0.52, 0.44, length(p.xy * vec2(0.62, 1.0)) + 0.02 * vn(p * 5.0)) * step(0.0, p.z); return vec3(0.62, 0.61, 0.60) * (1.0 - 0.16 * patchy) * (0.97 + 0.06 * vn(p * 40.0)); }
${PLAIN}${SOLID}`,
  hyperion: `${FACE}vec3 own(vec3 p) { p.xz = rot(uTurn) * p.xz; p.xy = rot(uTurn * 0.61 + 0.4) * p.xy; p.yz = rot(uTurn * 0.37) * p.yz; return p; }
float map(vec3 p) { p = own(p); float d = egg(p, vec3(1.0, 0.713, 0.62)); if (d > 0.16) return d - 0.06; d -= 0.10 * (fbm(p * 1.7) - 0.5); vec3 w = p + 0.05 * vec3(vn(p * 6.0), vn(p * 6.0 + 9.0), vn(p * 6.0 + 5.0)); return d - 0.30 * pits(w * 2.9, 1.0) - 0.26 * pits(w * 4.7, 7.0) - 0.26 * pits(w * 5.9, 3.0) - 0.11 * pits(w * 10.0, 2.0); }
vec3 look(vec3 p, vec3 n) { p = own(p); float deep = smoothstep(0.004, -0.050, egg(p, vec3(1.0, 0.713, 0.62)) - 0.10 * (fbm(p * 1.7) - 0.5)); return mix(vec3(0.60, 0.53, 0.45), vec3(0.17, 0.115, 0.08), deep) * (0.8 + 0.4 * vn(p * 30.0)); }
${PLAIN}#define SHADE 1\n${SOLID}`,
  iapetus: `${FACE}${OWN}
float ridge(vec3 p) { float lon = atan(p.x, p.z), broken = 0.62 + 0.6 * vn(vec3(lon * 9.0, 0.0, 2.0)); return 0.024 * exp(-pow(p.y / 0.018, 2.0)) * broken * smoothstep(2.5, 1.7, abs(lon + 0.35)); }
float map(vec3 p) { p = own(p); float d = length(p * vec3(1.0, 1.047, 1.0)) - 0.95; if (d > 0.08) return d - 0.03; return d - ridge(p) - 0.075 * pits(p * 2.1, 5.0) - 0.032 * pits(p * 5.5, 2.0) - 0.013 * pits(p * 13.0, 8.0); }
vec3 look(vec3 p, vec3 n) { p = own(p); float edge = p.z + 0.32 * abs(p.y) * abs(p.y) * -2.2 + 0.42 * (fbm(p * 3.2) - 0.5) + 0.25 * (vn(p * 15.0) - 0.5); return mix(vec3(0.66, 0.63, 0.58), vec3(0.052, 0.035, 0.025), smoothstep(-0.05, 0.07, edge)); }
${PLAIN}#define SHADE 0\n${SOLID}`,
  pan: `${FACE}${OWN}
float map(vec3 p) {
  p = own(p); float body = egg(p, vec3(0.70, 0.60, 0.64)); if (body > 0.75) return body - 0.45;
  float lon = atan(p.x, p.z), out1 = 0.93 + 0.055 * cos(lon * 2.0 + 0.6) + 0.03 * cos(lon * 5.0 + 2.0), r = length(p.xz);
  float skirt = max(r - out1, abs(p.y) - 0.014 - 0.11 * smoothstep(out1, 0.55, r)) * 0.8;
  float d = smin(body, skirt, 0.10); return d - 0.006 * fbm(p * 11.0) - 0.022 * pits(p * 4.0, 4.0) * smoothstep(0.05, 0.16, abs(p.y));
}
vec3 look(vec3 p, vec3 n) { p = own(p); return vec3(0.63, 0.59, 0.53) * (0.86 + 0.22 * fbm(p * vec3(4.0, 24.0, 4.0))); }
${PLAIN}${SOLID}`,
  churyumov: `${FACE}${OWN}
float map(vec3 p) {
  p = own(p); vec3 a = p - vec3(-0.30, -0.27, 0.0), b = p - vec3(0.44, 0.42, 0.02); a.xy = rot(0.22) * a.xy; b.xy = rot(-0.5) * b.xy;
  float d = smin(egg(a, vec3(0.78, 0.40, 0.60)), egg(b, vec3(0.49, 0.37, 0.43)), 0.17); if (d > 0.14) return d - 0.05;
  float rough = fbm(p * 3.1), step1 = floor(rough * 9.0) / 9.0; // ledges
  return d - 0.15 * (mix(rough, step1, 0.55) - 0.48) - 0.028 * (fbm(p * 14.0) - 0.5) - 0.07 * pits(p * 3.0, 6.0);
}
vec3 look(vec3 p, vec3 n) { p = own(p); return vec3(0.150, 0.138, 0.128) * (0.75 + 0.5 * fbm(p * 9.0)) * 1.5; }
${PLAIN}${SOLID}`,
  miranda: `#define FAR 4.6\n#define SUN vec3(-0.60, 0.42, 0.78)\n#define REACH 1.45\n${OWN}
// A round piece cut out of the ground, 100 km across, with the cliff at its true height: 1 is 40 km, so 20 km is 0.5.
float edge(vec2 u) { return u.y + 0.10 * sin(u.x * 2.1 + 0.6) + 0.10 * (vn(vec3(u * 2.6, 4.0)) - 0.5); }
/** Everest beside it, 8.8 km from the sea to the top. */
float everest(vec3 p) { vec3 q = p - vec3(0.52, -0.262, 0.62); float r = length(q.xz), a = atan(q.x, q.z), k = r * (1.0 + 0.20 * abs(sin(a * 1.5 + 0.4)) + 0.10 * abs(sin(a * 4.0 + r * 9.0)) * smoothstep(0.02, 0.12, r)) / 0.30; return (q.y - 0.221 * (1.0 - pow(min(k, 1.3), 0.72)) - 0.010 * (vn(q * 34.0) - 0.5)) * 0.40; }
float land(vec2 u) {
  float s = edge(u), flute = 0.040 * (vn(vec3(u.x * 6.5, 1.0, u.y * 2.0)) - 0.5) + 0.014 * (vn(vec3(u.x * 21.0, 2.0, u.y * 9.0)) - 0.5);
  float drop = smoothstep(-0.075, 0.085, s + flute), top = 1.0 - drop;
  float h = 0.25 - 0.5 * drop + 0.060 * exp(-pow((s - 0.13) / 0.075, 2.0)) * (0.6 + 0.8 * vn(vec3(u * 9.0, 3.0)));
  float r = dot(u, normalize(vec2(0.35, 1.0))); h += top * smoothstep(-0.10, -0.24, s) * 0.020 * sin(r * 46.0 + 1.5 * vn(vec3(u * 3.0, 7.0))) * smoothstep(-0.95, -0.5, -abs(u.x + 0.25));
  h += 0.030 * (fbm(vec3(u * 4.0, 5.0)) - 0.5) + 0.012 * (fbm(vec3(u * 17.0, 5.0)) - 0.5);
  vec3 g = vec3(u, 0.31); return h + (0.13 * pits(g * 2.7, 2.0) * smoothstep(0.02, 0.22, abs(s)) + 0.05 * pits(g * 7.0, 5.0) * smoothstep(0.0, 0.12, abs(s)));
}
float map(vec3 p) { p = own(p); float r = length(p.xz), d = max(r - 1.22, -(p.y + 0.62 + 0.05 * vn(p * 5.0))); if (d > 0.12) return d; float g = (p.y - land(p.xz)) * 0.24; return max(min(g, everest(p)), d); }
vec3 look(vec3 p, vec3 n) { p = own(p); float r = length(p.xz);
  if (everest(p) < 0.004 && p.y > land(p.xz) + 0.002) return vec3(0.95, 0.70, 0.04);
  if (r > 1.213 && p.y < land(p.xz) - 0.006) return mix(vec3(0.13, 0.14, 0.16), vec3(0.24, 0.26, 0.29), fbm(vec3(p.xz * 2.0, p.y * 26.0)));
  return vec3(0.52, 0.53, 0.55) * (0.72 + 0.5 * fbm(p * vec3(6.0, 2.0, 6.0))); }
${PLAIN}${SOLID}`,
  oumuamua: `${FACE}vec3 own(vec3 p) { p.xy = rot(uTurn) * p.xy; p.yz = rot(0.5 + uTurn * 0.31) * p.yz; return p; }
float map(vec3 p) { p = own(p); float d = egg(p, vec3(1.08, 0.18, 0.17)); if (d > 0.12) return d - 0.06; return d - 0.07 * (fbm(p * 5.0) - 0.5) - 0.018 * (fbm(p * 19.0) - 0.5) - 0.05 * pits(p * 5.0, 2.0); }
vec3 look(vec3 p, vec3 n) { p = own(p); return vec3(0.36, 0.205, 0.145) * (0.7 + 0.6 * fbm(p * 11.0)); }
${PLAIN}${SOLID}`,
  hd189733b: `#define FAR 4.6\n#define SUN vec3(-0.85, 0.10, 0.52)\n${OWN}
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  float b = dot(ro, rd), near = sqrt(max(0.0, dot(ro, ro) - b * b)), q = 1.0 - near * near; vec3 c = stars(rd) * step(1.0, near);
  vec3 lit = normalize(ro + rd * -b); float day = smoothstep(-0.35, 0.6, dot(lit, sun));
  if (q > 0.0) {
    vec3 p = ro + rd * (-b - sqrt(q)), n = p; p = own(p);
    float lat = p.y, blow = 0.35 * uTime * (0.3 + exp(-lat * lat * 9.0));
    vec3 w = p; w.xz = rot(blow * 0.12) * w.xz; vec3 s = w * vec3(2.2, 9.0, 2.2); s += 1.6 * vec3(fbm(w * 3.0), fbm(w * 3.0 + 4.0), fbm(w * 3.0 + 8.0));
    float band = fbm(s), thin = fbm(w * vec3(5.0, 42.0, 5.0) + band * 3.0);
    vec3 col = mix(vec3(0.010, 0.045, 0.22), vec3(0.10, 0.32, 0.85), smoothstep(0.28, 0.72, band)); col = mix(col, vec3(0.62, 0.82, 1.0), smoothstep(0.56, 0.80, thin) * 0.55);
    // Grains of glass, flying sideways
    vec3 g = w * vec3(26.0, 210.0, 26.0); float glint = step(0.988, hash(floor(g))) * pow(max(0.0, sin(uTime * 5.0 + hash(floor(g) + 3.0) * 40.0)), 8.0);
    float l = max(0.0, dot(n, sun)); c = col * (l * 2.1 + 0.004) + vec3(1.0, 0.98, 0.9) * glint * l * 1.4;
    c += vec3(0.10, 0.30, 0.95) * pow(1.0 - max(0.0, dot(n, -rd)), 3.0) * day * 1.1;
  } else c += vec3(0.10, 0.32, 1.0) * exp(-(near - 1.0) * 26.0) * day * 0.8;
  return c;
}`,
  'tres-2b': `#define FAR 4.6\n#define SUN vec3(0.55, 0.25, -0.75)\n${OWN}
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  vec3 star = normalize(sun * 9.0 - ro); vec3 c = stars(rd); float a = acos(clamp(dot(rd, normalize(ro * -1.0 + sun * 7.0)), -1.0, 1.0));
  vec3 q = rd * 60.0; float boil = fbm(q + uTime * 0.03) * 0.6 + 0.4 * vn(q * 5.0 + uTime * 0.05);
  float disc = smoothstep(0.226, 0.222, a); c = mix(c, vec3(1.9, 1.55, 1.05) * (0.75 + 0.5 * boil) * (0.55 + 0.45 * sqrt(max(0.0, 1.0 - a * a / 0.051))) * 1.5, disc);
  c += vec3(1.0, 0.62, 0.28) * exp(-max(0.0, a - 0.222) * 17.0) * 0.5 * (1.0 - disc);
  float b = dot(ro, rd), n2 = dot(ro, ro) - b * b;
  if (n2 < 0.81) { vec3 p = (ro + rd * (-b - sqrt(0.81 - n2))) / 0.9, n = p; p = own(p); float hot = fbm(p * vec3(2.5, 8.0, 2.5) + fbm(p * 4.0) * 2.0 + uTime * 0.03);
    c = vec3(0.0009) + vec3(0.20, 0.016, 0.003) * smoothstep(0.42, 0.80, hot) * (0.35 + 0.65 * max(0.0, dot(n, -rd))); }
  else c += vec3(0.9, 0.30, 0.10) * exp(-(sqrt(n2) - 0.9) * 60.0) * 0.12;
  return c;
}`,
  hexagon: `#define FAR 4.6\n#define SUN vec3(-0.62, 0.42, 0.66)\n
/** The rings, from 1.24 to 2.27 radii: how much light they send back, and how much they let through. */
vec4 rings(float r) { float f = 0.55 + 0.45 * vn(vec3(r * 70.0, 0.0, 1.0)) * vn(vec3(r * 19.0, 3.0, 1.0)) * 2.0; float a = smoothstep(1.24, 1.28, r) * 0.20 + smoothstep(1.52, 1.55, r) * 0.65; a *= 1.0 - smoothstep(1.94, 1.95, r) * (1.0 - smoothstep(2.02, 2.03, r)) * 0.9; a *= smoothstep(2.28, 2.265, r); return vec4(vec3(0.62, 0.52, 0.38) * f, a * (0.5 + 0.5 * f)); }
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  // Saturn from above its north, close enough for its edge to show only at the top.
  vec3 mid = vec3(0.0, -0.42, 0.0), z = normalize(vec3(0.0, sin(0.62), cos(0.62))), x = vec3(1.0, 0.0, 0.0), y = cross(z, x), o = ro - mid; float R = 1.58;
  float b = dot(o, rd), q = b * b - dot(o, o) + R * R; vec3 c = stars(rd);
  float tr = -dot(o, z) / dot(rd, z); vec3 hit = o + rd * tr; vec4 g = rings(length(hit) / R);
  // The planet's own shadow lies across the rings
  float along = dot(hit, sun); if (along < 0.0 && length(hit - sun * along) < R) g.rgb *= 0.03;
  if (q < 0.0) return mix(c, g.rgb, g.a);
  vec3 n = (o + rd * (-b - sqrt(q))) / R, p = vec3(dot(n, x), dot(n, y), dot(n, z)); float th = acos(clamp(p.z, -1.0, 1.0)); vec2 u = normalize(p.xy + 1e-5) * th * 1.18; u = rot(uTurn) * u;
  float r = length(u), a = atan(u.y, u.x), k = PI / 3.0, h = r * mix(1.0, cos(mod(a, k) - k * 0.5) / 0.955, smoothstep(0.08, 0.26, r) * smoothstep(0.62, 0.37, r));
  float swirl = 5.0 * exp(-r * 9.0); vec2 v = rot(swirl + uTime * 0.10 * exp(-r * 7.0)) * u; float puff = fbm(vec3(v * 15.0, uTime * 0.02));
  vec2 w = vec2(cos(a), sin(a)) * h; float wave = fbm(vec3(w * 9.0, 2.0)), fine = fbm(vec3(h * 80.0, w * 2.0)), bands = smoothstep(0.25, 0.75, vn(vec3(h * 17.0 + 0.5 * wave, 0.0, 3.0)) * 0.7 + 0.3 * vn(vec3(h * 44.0 + wave, 5.0, 1.0)));
  vec3 col = mix(vec3(0.44, 0.27, 0.11), vec3(0.80, 0.60, 0.32), bands * 0.65 + fine * 0.35);
  float inside = smoothstep(0.352, 0.330, h); col = mix(col, mix(vec3(0.10, 0.105, 0.09), vec3(0.36, 0.31, 0.19), bands * 0.35 + puff * 0.75), inside);
  col = mix(col, vec3(0.92, 0.82, 0.60), exp(-pow((h - 0.348) / 0.008, 2.0)) * (0.35 + 0.5 * wave)); col *= 1.0 - 0.45 * exp(-pow((h - 0.326) / 0.010, 2.0));
  col = mix(col, vec3(0.13, 0.08, 0.045), smoothstep(0.052, 0.012, r + 0.016 * puff)); col += 0.16 * exp(-pow((r - 0.060) / 0.012, 2.0)) * puff * 2.0;
  // Small storms, drawn out by the wind
  for (int i = 0; i < 9; i++) { float f = float(i); vec3 e = hash3(vec3(f, 2.0, 7.0)); float sr = 0.10 + 0.20 * e.x, sa = e.y * 6.28; float da = mod(a - sa + PI, 2.0 * PI) - PI; float d = length(vec2(da * sr * 0.45, r - sr)) / (0.006 + 0.007 * e.z); col = mix(col, vec3(0.70, 0.62, 0.45), exp(-d * d) * 0.45); }
  float l = max(0.0, dot(n, sun)), rim = max(0.0, dot(n, -rd)); c = col * (pow(l, 0.85) * 1.30 + 0.004) * mix(0.45, 1.0, pow(rim, 0.5)) * (0.88 + 0.25 * puff);
  // In front of the globe only where the line of sight meets the rings first
  return tr > 0.0 && tr < -b - sqrt(q) ? mix(c, g.rgb, g.a) : c;
}`,
  pulsar: `#define FAR 4.6\n#define SUN vec3(0.0, 1.0, 0.2)\n
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  vec3 c = stars(rd), axis = normalize(vec3(sin(0.72) * cos(uTurn), cos(0.72), sin(0.72) * sin(uTurn))); float b = dot(ro, rd), n2 = dot(ro, ro) - b * b, R = 0.15;
  bool hit = n2 < R * R; float end = hit ? -b - sqrt(R * R - n2) : 7.4;
  vec3 sum = vec3(0.0); float t = 2.6, s = (end - t) / 46.0; t += s * hash(vec3(gl_FragCoord.xy, 2.0));
  for (int i = 0; i < 46; i++) {
    vec3 p = ro + rd * t; float r = length(p), m = dot(p, axis), away = length(p - axis * m), w = 0.012 + abs(m) * 0.085;
    sum += vec3(0.42, 0.62, 1.0) * exp(-away * away / (w * w)) * smoothstep(R, R + 0.15, r) * (0.9 / (0.25 + r * 0.9)) * s * 5.0;
    // Lines of the magnet: a thin glow where the shells are
    float sn = away / max(r, 1e-3), L = r / max(sn * sn, 0.02), sh = abs(fract(L * 1.25) - 0.5), lon = atan(dot(p, normalize(cross(axis, vec3(0.3, 0.1, 0.9)))), dot(p, normalize(cross(axis, normalize(cross(axis, vec3(0.3, 0.1, 0.9))))))) * 4.0 / PI;
    sum += vec3(0.30, 0.26, 0.85) * smoothstep(0.075, 0.0, sh) * smoothstep(0.10, 0.0, abs(fract(lon) - 0.5)) * exp(-r * 1.0) * step(L, 2.8) * step(R, r) * s * 7.0;
    t += s;
  }
  if (hit) { vec3 n = (ro + rd * end) / R; float pole = max(abs(dot(n, axis)), 0.0); c = vec3(0.55, 0.70, 1.0) * (0.45 + 0.8 * max(0.0, dot(n, -rd))) * (0.8 + 0.3 * vn(n * 9.0)) + vec3(1.6, 1.7, 2.0) * smoothstep(0.90, 0.99, pole); }
  else sum += vec3(0.35, 0.5, 1.0) * exp(-(sqrt(n2) - R) * 13.0) * 0.6;
  return c + sum;
}`,
  boomerang: `#define FAR 4.6\n#define SUN vec3(0.0, 1.0, 0.2)\n
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  vec3 c = stars(rd), sum = vec3(0.0); float T = 1.0, t = 3.0, s = 3.2 / 44.0; t += s * hash(vec3(gl_FragCoord.xy, 2.0)); float tn = uTurn;
  for (int i = 0; i < 44; i++) {
    vec3 p = ro + rd * t; p.xz = rot(tn) * p.xz; p.xy = rot(0.42) * p.xy; float h = abs(p.y), r = length(p.xz), l = length(p);
    vec3 w = p * 3.0 + 0.9 * vec3(vn(p * 3.0), vn(p * 3.0 + 5.0), vn(p * 3.0 + 9.0)); float n = fbm(w);
    float wide = 0.10 + 0.62 * pow(h, 0.72), wall = exp(-pow((r - wide * 0.86) / (0.07 + 0.10 * h), 2.0)), fill = smoothstep(wide, wide * 0.4, r) * 0.32, fade = smoothstep(1.32, 0.35, l) * smoothstep(0.0, 0.10, h);
    float d = (wall + fill) * fade * smoothstep(0.24, 0.74, n) * 2.3;
    float lane = exp(-pow(p.y / 0.045, 2.0)) * smoothstep(0.55, 0.2, r) * (0.5 + n);
    vec3 col = mix(vec3(0.30, 0.55, 1.0), vec3(1.0, 0.80, 0.62), exp(-l * 3.2)); sum += T * col * d * s * (0.7 + 1.1 / (0.25 + l * 1.6)); T *= exp(-(d * 0.7 + lane * 9.0) * s); t += s;
  }
  float b = dot(ro, rd), n2 = dot(ro, ro) - b * b; sum += vec3(1.5, 1.25, 1.0) * exp(-n2 * 260.0) * 0.9 * T; return c * T + sum;
}`,
  nagashikaku: `#define FAR 4.6\n#define SUN vec3(0.0, 1.0, 0.2)\n
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  // Two cones, tip to tip, seen from the side: their walls make the X, and the rims of the rings in them the rungs
  vec3 c = stars(rd), sum = vec3(0.0); float T = 1.0, t = 3.2, s = 2.8 / 60.0; t += s * hash(vec3(gl_FragCoord.xy, 2.0));
  for (int i = 0; i < 60; i++) {
    vec3 p = ro + rd * t; p.xy = rot(-0.42) * p.xy; float h = abs(p.y), r = length(p.xz), l = length(p), w = h * 0.86 + 0.012;
    float n = 0.62 + 0.75 * fbm(p * 5.0), fade = exp(-l * 1.75) * smoothstep(1.35, 0.8, l), wall = exp(-pow((r - w) / (0.016 + 0.030 * h), 2.0)), rungs = 0.0;
    for (int k = 0; k < 7; k++) { float at = 0.13 + 0.030 * float(k) + 0.0165 * float(k * k); rungs += exp(-pow((h - at) / 0.0085, 2.0)) * smoothstep(w * 1.04, w * 0.94, r) * (0.25 + 0.75 * smoothstep(0.3 * w, w, r)); }
    float d = (wall * 5.0 + rungs * 6.5 + 0.09 * smoothstep(w, w * 0.6, r)) * n * fade;
    float disc = exp(-pow(p.y / 0.030, 2.0)) * smoothstep(0.30, 0.16, r);
    vec3 col = mix(vec3(1.0, 0.16, 0.07), vec3(1.0, 0.62, 0.34), exp(-l * 6.0)); sum += T * col * d * s * (1.0 + 0.30 / (0.05 + l * l)) * 1.6; T *= exp(-disc * 26.0 * s); t += s;
  }
  float b = dot(ro, rd), n2 = dot(ro, ro) - b * b; sum += vec3(1.0, 0.42, 0.22) * exp(-sqrt(n2) * 9.0) * 0.55 * T; return c * T + sum;
}`,
  uzumaki: `#define FAR 4.6\n#define SUN vec3(0.0, 1.0, 0.2)\n
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  // One arm that winds outwards evenly, 4.5 turns; above and below the plane it closes to thin shells
  vec3 c = stars(rd) * 0.8, sum = vec3(0.0); float T = 1.0, t = 3.35, s = 2.5 / 64.0; t += s * hash(vec3(gl_FragCoord.xy, 2.0));
  for (int i = 0; i < 64; i++) {
    vec3 p = ro + rd * t; p.yz = rot(0.38) * p.yz; float l = length(p), a = atan(p.y, p.x) + uTurn, turn = l * 4.1 - a / (2.0 * PI), f = fract(turn), up = p.z / max(l, 0.01);
    float n = 0.55 + 0.9 * fbm(p * 7.0), arm = smoothstep(0.35, 0.86, f) * smoothstep(1.0, 0.92, f), flat_ = exp(-up * up * 26.0);
    float d = (arm * 1.7 * flat_ + 0.035) * n * smoothstep(1.22, 0.55, l) * smoothstep(0.05, 0.2, l) / (0.45 + l * 0.9);
    // Lit from outside, by the stars of our galaxy: one side is a little brighter
    float lit = 0.75 + 0.35 * dot(normalize(p.xy + 1e-4), vec2(0.6, 0.8));
    sum += T * mix(vec3(0.42, 0.60, 0.80), vec3(0.85, 0.80, 0.70), smoothstep(0.7, 0.1, l)) * d * lit * s * 3.3; T *= exp(-(d * 0.8 + 5.0 * smoothstep(0.17, 0.05, l)) * s); t += s;
  }
  return c * T + sum;
}`,
  hoag: `#define FAR 4.6\n#define SUN vec3(0.0, 1.0, 0.2)\n
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  vec3 c = stars(rd) * 0.5; vec3 n = normalize(vec3(0.20, 0.35, 0.92)); float t = -dot(ro, n) / dot(rd, n); vec3 p = ro + rd * t, x = normalize(cross(vec3(0, 1, 0), n)), y = cross(n, x); vec2 u = rot(uTurn) * vec2(dot(p, x), dot(p, y));
  float r = length(u) / 1.16, a = atan(u.y, u.x), wind = a + 3.4 * log(max(r, 0.05));
  // Yellow old stars in the middle, a gap, then the ring of young blue ones (75,000 to 120,000 light years across)
  c += vec3(1.0, 0.72, 0.36) * (1.5 * exp(-r * r * 160.0) + 0.55 * exp(-r * 13.0)) * 1.3;
  float band = smoothstep(0.55, 0.69, r) * smoothstep(1.09, 0.80, r), arms = fbm(vec3(cos(wind) * 3.0, sin(wind) * 3.0, r * 7.0)), knots = fbm(vec3(u * 17.0, 3.0));
  c += vec3(0.30, 0.48, 1.0) * band * (0.25 + 1.5 * smoothstep(0.34, 0.72, arms)) * (0.35 + 1.0 * knots) * 0.95; c += vec3(0.55, 0.62, 1.0) * exp(-pow((r - 0.76) / 0.12, 2.0)) * 0.14;
  for (int k = 0; k < 3; k++) { vec3 q = vec3(u * (70.0 + 45.0 * float(k)), float(k)); vec3 h = hash3(floor(q)); float g = smoothstep(0.34, 0.0, length(fract(q.xy) - 0.2 - 0.6 * h.xy)); c += mix(vec3(0.6, 0.75, 1.0), vec3(1.0, 0.7, 0.75), step(0.9, h.x)) * g * step(1.0 - band * 0.34 * (0.3 + arms), h.z) * 0.9; }
  return c;
}`,
  sgrb2: `#define FAR 4.6\n#define SUN vec3(0.0, 1.0, 0.2)\n
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  vec3 c = stars(rd) * 1.2, sum = vec3(0.0); float T = 1.0, t = 3.1, s = 3.0 / 48.0; t += s * hash(vec3(gl_FragCoord.xy, 2.0));
  vec3 L[3] = vec3[3](vec3(0.10, 0.30, 0.10), vec3(-0.12, -0.12, 0.25), vec3(0.32, -0.36, -0.05));
  for (int i = 0; i < 48; i++) {
    vec3 p = ro + rd * t; p.xz = rot(uTurn) * p.xz; vec3 w = p * 1.7 + 1.1 * vec3(vn(p * 1.9), vn(p * 1.9 + 5.0), vn(p * 1.9 + 9.0)); float n = fbm(w) * 0.72 + fbm(p * 6.0) * 0.30;
    float d = max(0.0, n - 0.37 - 0.32 * smoothstep(0.25, 1.2, length(p * vec3(1.0, 0.86, 1.0)))) * 9.0;
    if (d > 0.0) { vec3 g = vec3(0.012, 0.010, 0.016); for (int k = 0; k < 3; k++) { float r = length(p - L[k]); g += (k == 1 ? vec3(1.0, 0.24, 0.32) : vec3(1.0, 0.42, 0.36)) * 0.055 / (0.018 + r * r) * exp(-r * 2.4); } g += vec3(0.30, 0.12, 0.20) * smoothstep(0.55, 0.0, d * 0.2) * 0.35;
      sum += T * g * d * s; T *= exp(-d * s * 2.0); if (T < 0.01) break; }
    t += s;
  }
  return c * T + sum;
}`,
  bootes: `#define FAR 4.6\n#define SUN vec3(0.0, 1.0, 0.2)\n
/** Whole-number noise: the plain hash runs in lines on a grid like this one. */
const mat3 ASKEW = mat3(0.48, 0.60, 0.64, -0.80, 0.60, 0.0375, -0.36, -0.53, 0.768);
vec3 dice(vec3 id, int k) { uvec3 v = uvec3(ivec3(id) + 512 + k * 97) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return vec3(v & 65535u) / 65535.0; }
/** Threads: where two foams of thin walls cross. */
float web(vec3 p) { vec3 q = p + 0.35 * vec3(vn(p * 2.0), vn(p * 2.0 + 7.0), vn(p * 2.0 + 13.0)); float a = abs(vn(q * 2.1 + 3.0) - 0.5), b = abs(vn(q * 2.1 + 21.0) - 0.5); return exp(-(a * a + b * b) * 170.0) + 0.22 * exp(-min(a, b) * 26.0); }
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  // A slice through the middle, or the near galaxies would hide the hole. Every point is a galaxy; here and there one stands inside.
  vec3 c = vec3(0.003, 0.004, 0.009);
  for (int i = 0; i < 13; i++) {
    float t = 4.12 + float(i) * 0.076; vec3 p = ro + rd * t; p.xz = rot(uTurn) * p.xz; p = ASKEW * p; vec3 id = floor(p * 13.0); float l0 = length((id + 0.5) / 13.0), w = l0 > 0.80 ? web((id + 0.5) / 13.0) + 0.75 * exp(-pow((l0 - 1.02) / 0.10, 2.0)) * smoothstep(0.35, 0.8, vn(id * 0.21)) : 0.0;
    for (int k = 0; k < 3; k++) { vec3 h = dice(id, k), g = dice(id, k + 9), at = (id + 0.24 + 0.52 * h) / 13.0; float l = length(at * vec3(1.0, 1.10, 1.0)); float many = l > 0.76 + 0.34 * vn(at * 2.6 + 9.0) ? w * 0.85 + 0.010 : 0.0035;
      if (g.x < many) { vec3 a = at * ASKEW; a.xz = rot(-uTurn) * a.xz; float m = dot(a - ro, rd), d = length(a - ro - rd * m), z = 0.0035 + 0.0062 * g.y * g.y * g.y; c += mix(vec3(1.0, 0.74, 0.46), vec3(0.58, 0.74, 1.0), g.z) * (exp(-d * d / (z * z)) * (0.5 + 0.9 * h.x) + 0.06 * exp(-d * d / (z * z * 4.0))) * 0.75; } }
  }
  return c;
}`,
};
export const fragment = (slug: string) => `${COMMON}${SPECIMENS[slug]}${MAIN}`;
export const VERTEX = '#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }';
