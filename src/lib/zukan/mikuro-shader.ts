/**
 * The specimens of 第3巻「ミクロ」. Down to the bacteria they lie on the lamp of a microscope, light from below and above;
 * from the first virus on there is no light at all, only how strongly electrons come back: edges bright, no colour.
 * `span` in mikuro.ts says how much is across each picture, so every one can be shown at its true size against the others.
 */
import { COMMON } from './shader.ts';
export { VERTEX } from './shader.ts';

const TOOLS = `
uniform float uLamp;  // beyond the light: 1 as it is (grey), 0 painted afterwards
uniform float uKnob;  // what the button of this specimen does, 0 to 1
uniform vec3 uBack;   // the page behind it
#define T uTime
#define FAR 4.6
vec3 RD;              // where this pixel looks
float limb(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 q = p - a, l = b - a; float h = clamp(dot(q, l) / dot(l, l), 0.0, 1.0); return length(q - l * h) - mix(ra, rb, h); }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float bend5(float x) { return x * x * (3.0 - 2.0 * x); }
/** The nearest of n points spread evenly over a ball, for a direction d. */
vec3 spread(vec3 d, float n, out float id) {
  const float G = 0.61803398875; float phi = atan(d.y, d.x), k = max(2.0, floor(log(n * PI * 2.2360680 * (1.0 - d.z * d.z) + 1e-5) / log(2.61803398875)));
  float F0 = pow(1.61803398875, k) / 2.2360680; vec2 F = vec2(floor(F0 + 0.5), floor(F0 * 1.61803398875 + 0.5)), a = -2.0 * F / n, b = 2.0 * PI * (fract((F + 1.0) * G) - G);
  mat2 m = mat2(a.y, -a.x, -b.y, b.x) / (a.y * b.x - a.x * b.y); vec2 c = floor(m * vec2(phi, d.z - (1.0 - 1.0 / n))); float best = 9.0; vec3 at = d; id = 0.0;
  for (int s = 0; s < 4; s++) { float z = 1.0 - (2.0 * dot(F, c + vec2(s & 1, s >> 1)) + 1.0) / n; z = clamp(z, -1.0, 1.0) * 2.0 - z; float i = floor(n * 0.5 - z * n * 0.5 + 0.0001); z = 1.0 - (2.0 * i + 1.0) / n; float f = 2.0 * PI * fract(i * G), r = sqrt(max(0.0, 1.0 - z * z)); vec3 q = vec3(cos(f) * r, sin(f) * r, z), e = q - d; float l = dot(e, e); if (l < best) { best = l; at = q; id = i; } }
  return at;
}
float cells(vec3 p) { vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z), r = g + 0.15 + 0.7 * hash3(i + g) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
float grains(vec3 p) { vec3 i = floor(p), f = fract(p); float a = 9.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z), r = g + 0.15 + 0.7 * hash3(i + g) - f; a = min(a, dot(r, r)); } return sqrt(a); }
`;
const OWN = 'vec3 own(vec3 p) { p.xz = rot(uTurn) * p.xz; return p; }\n';

/** Walks to the surface of map(). */
const WALK = `
vec3 normalAt(vec3 p, float e) { vec2 k = vec2(1, -1) * e; return normalize(k.xyy * map(p + k.xyy) + k.yyx * map(p + k.yyx) + k.yxy * map(p + k.yxy) + k.xxx * map(p + k.xxx)); }
float walk(vec3 ro, vec3 rd) {
  float b = dot(ro, rd), q = b * b - dot(ro, ro) + REACH * REACH; if (q < 0.0) return -1.0;
  float t = max(0.0, -b - sqrt(q)), end = -b + sqrt(q);
  for (int i = 0; i < 130; i++) { float d = map(ro + rd * t); if (d < 0.00055 * t) return t; t += d * STEP; if (t > end) return -1.0; }
  return -1.0;
}
float corner(vec3 p, vec3 n) { float o = 0.0, w = 1.0; for (int i = 1; i <= 4; i++) { float h = 0.035 * float(i) * float(i) * 0.55 + 0.01; o += w * max(0.0, h - map(p + n * h)) / h; w *= 0.62; } return clamp(1.0 - o * 0.42, 0.0, 1.0); }
`;
/** On the lamp: light from all round, a little more from above; thin parts let it through, the outline is darker. */
const LAMP = `
vec4 shot(vec3 ro, vec3 rd, vec3 sun) {
  RD = rd; float t = walk(ro, rd); if (t < 0.0) return vec4(0.0);
  vec3 p = ro + rd * t, n = normalAt(p, 0.0010 * t); vec4 m = look(p, n);
  float v = max(0.0, dot(n, -rd)), ao = corner(p, n), key = clamp(dot(n, sun) * 0.62 + 0.38, 0.0, 1.0), s = 0.03, dark = 1.0;
  for (int i = 0; i < 14; i++) { float d = map(p + n * 0.012 + sun * s); dark = min(dark, 7.0 * d / s + 0.25); s += clamp(d, 0.02, 0.16); if (dark < 0.05 || s > 1.1) break; } dark = clamp(dark, 0.0, 1.0);
  float thin = clamp(1.0 + map(p + normalize(rd - n * 0.6) * THICK) / THICK, 0.0, 1.0);
  vec3 c = m.rgb * (mix(vec3(0.36, 0.40, 0.47), vec3(0.80, 0.82, 0.84), n.y * 0.5 + 0.5) * 0.50 * mix(0.12, 1.0, ao * ao) + key * key * mix(0.22, 1.0, dark) * 0.66 * vec3(1.0, 0.975, 0.92));
  c += m.rgb * m.rgb * thin * 0.42 * mix(0.4, 1.0, ao); c *= mix(0.34, 1.0, smoothstep(0.0, 0.50, v));
  vec3 h = normalize(sun - rd); c += vec3(1.0) * (pow(max(0.0, dot(n, h)), 60.0) * 0.55 + pow(max(0.0, dot(n, h)), 9.0) * 0.07) * m.w * dark;
  return vec4(c, fade(p));
}
`;
/** By electrons: what stands on edge shines, hollows stay dark, and there is no colour. paint() is what people add afterwards. */
const BEAM = `
vec4 shot(vec3 ro, vec3 rd, vec3 sun) {
  RD = rd; float t = walk(ro, rd); if (t < 0.0) return vec4(0.0);
  vec3 p = ro + rd * t, n = normalAt(p, 0.0010 * t); vec4 m = look(p, n);
  float v = max(0.0, dot(n, -rd)), ao = corner(p, n), side = dot(n, sun) * 0.5 + 0.5;
  float g = (0.055 + 0.34 * side * side + 0.60 * pow(1.0 - v, 2.2)) * mix(0.10, 1.0, ao * ao) * m.w;
  vec3 c = vec3(g); vec3 h = normalize(sun - rd); vec3 k = m.rgb * (0.10 + 0.95 * side * side + 0.25 * pow(1.0 - v, 3.0)) * mix(0.16, 1.0, ao * ao) + pow(max(0.0, dot(n, h)), 40.0) * 0.18 * ao;
  return vec4(mix(k, c, uLamp), fade(p));
}
`;
const WHOLE = 'float fade(vec3 p) { return 1.0; }\n';
const END = (beam: boolean) => `
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uSize) / min(uSize.x, uSize.y);
  vec3 rd = normalize(vec3(uv * 0.30, -1.0)), ro = vec3(0.0, 0.0, FAR), sun = normalize(vec3(-0.62, 0.66, 0.52));
  mat2 a = rot(uView.y), b = rot(uView.x);
  ro.yz = a * ro.yz; rd.yz = a * rd.yz; sun.yz = a * sun.yz; ro.xz = b * ro.xz; rd.xz = b * rd.xz; sun.xz = b * sun.xz;
  vec4 s = shot(ro, rd, sun); vec3 c = max(s.rgb, 0.0); vec2 e = smoothstep(vec2(1.0), vec2(0.90), abs(uv)); s.a *= e.x * e.y;
  c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  outColor = vec4(mix(uBack, c, s.a) + (hash(vec3(gl_FragCoord.xy, 1.0 + fract(uTime))) - 0.5) / ${beam ? '34.0' : '170.0'} * ${beam ? 'mix(0.4, 1.0, s.a)' : '1.0'}, 1.0);
}`;
const lamp = (step: number, thick: number, text: string, reach = 1.44) => `#define STEP ${step.toFixed(2)}\n#define THICK ${thick.toFixed(3)}\n#define REACH ${reach.toFixed(2)}\n${TOOLS}${text}${WALK}${LAMP}${END(false)}`;
const beam = (step: number, text: string, reach = 1.44) => `#define STEP ${step.toFixed(2)}\n#define REACH ${reach.toFixed(2)}\n${TOOLS}${text}${WALK}${BEAM}${END(true)}`;
/** Its own way of light: gives shot() itself. */
const clear = (step: number, text: string, reach = 1.44) => `#define STEP ${step.toFixed(2)}\n#define REACH ${reach.toFixed(2)}\n${TOOLS}${text}${END(false)}`;

export const MIKURO: Record<string, string> = {
  shio: clear(0.6, `${OWN}
/** A cube that grew faster at its edges than in the middle of its faces: square steps go down like a stadium. Water (the knob) takes the corners first. */
float brick(vec3 p, float r, float seed) {
  float k = uKnob; r *= 1.0 - 0.20 * k; vec3 q = abs(p); float o = r * mix(0.045, 0.62, k); vec3 e = q - r + o; float d = length(max(e, 0.0)) + min(max(e.x, max(e.y, e.z)), 0.0) - o;
  vec3 s = step(q.yzx, q) * step(q.zxy, q); float m = s.x > 0.5 ? max(q.y, q.z) : s.y > 0.5 ? max(q.x, q.z) : max(q.x, q.y), side = dot(s, sign(p)) + dot(s, vec3(3.0, 7.0, 11.0)), h = hash(vec3(side, seed, 2.0));
  float x = max(0.0, (r * (0.50 + 0.32 * h) - m) / r) * 5.0; d += r * 0.034 * (floor(x) + smoothstep(0.55, 1.0, fract(x))) * step(0.30, h) * (1.0 - k);
  return d + 0.0035 * r * vn(p * 4.0 / r + seed) + 0.03 * r * smoothstep(0.35, 0.0, length(q - r * vec3(0.98, 0.95, 0.9)) / r) * (0.4 + 0.6 * h);
}
float map(vec3 p) {
  p = own(p); vec3 a = p - vec3(-0.10, 0.10, 0.0); a.xy = rot(0.10) * a.xy; a.yz = rot(-0.12) * a.yz; float d = brick(a, 0.62, 1.0);
  vec3 b = p - vec3(0.80, -0.55, 0.38); b.xz = rot(0.7) * b.xz; b.xy = rot(0.5) * b.xy; d = min(d, brick(b, 0.22, 4.0)); vec3 c = p - vec3(0.52, -0.62, 0.86); c.xz = rot(0.3) * c.xz; c.yz = rot(0.4) * c.yz; return min(d, brick(c, 0.12, 6.0));
}
${WALK}
vec3 CAM, SUNNY;
/** What a ray that leaves the crystal sees: the lamp behind, dark room at the sides, a window above. */
vec3 room(vec3 d) { float f = dot(d, CAM), w = smoothstep(0.80, 0.90, dot(d, SUNNY)); vec3 c = mix(vec3(0.05, 0.08, 0.12), vec3(0.80, 0.86, 0.90), smoothstep(0.0, 0.92, f)); c = mix(c, vec3(0.20, 0.29, 0.38), smoothstep(0.35, 0.0, abs(f - 0.34)) * 0.85); return c + vec3(1.5) * w; }
vec4 shot(vec3 ro, vec3 rd, vec3 sun) {
  CAM = normalize(-ro); SUNNY = sun; float t = walk(ro, rd); if (t < 0.0) return vec4(0.0);
  vec3 p = ro + rd * t, n = normalAt(p, 0.0012 * t); float v = max(0.0, dot(n, -rd)), F = 0.046 + 0.954 * pow(1.0 - v, 5.0); vec3 c = room(reflect(rd, n)) * F, d = refract(rd, n, 1.0 / 1.544); float keep = 1.0 - F, way = 0.0; p -= n * 0.012;
  for (int k = 0; k < 6; k++) {
    float s = 0.0; for (int i = 0; i < 60; i++) { float h = -map(p + d * s); if (h < 0.0009) break; s += max(h * 0.8, 0.0012); if (s > 3.0) break; } p += d * s; way += s; n = normalAt(p, 0.005);
    vec3 o = refract(d, -n, 1.544); if (dot(o, o) > 0.01) { float f2 = 0.046 + 0.954 * pow(1.0 - abs(dot(o, n)), 5.0); c += keep * (1.0 - f2) * room(o) * exp(-way * vec3(0.16, 0.08, 0.05)); keep *= f2; if (keep < 0.03) break; }
    d = reflect(d, n); p -= n * 0.010;
  }
  return vec4(c, 1.0);
}`),

  kumamushi: lamp(0.6, 0.16, `vec3 own(vec3 p) { p.xz = rot(uTurn + 0.45) * p.xz; return p; }
float dry() { return bend5(uKnob); }
float pace(int i, float side) { return T * 1.7 + float(i) * 1.9 + side * 1.57; }
/** Where leg i starts and ends (x is to the side). */
void leg(int i, float side, out vec3 a, out vec3 b) { float f = float(i), w = sin(pace(i, side)) * (1.0 - dry()), up = max(0.0, cos(pace(i, side))) * (1.0 - dry()); float z = 0.50 - 0.40 * f; a = vec3(0.22, -0.16, z); b = vec3(0.47 + 0.03 * up, -0.47 + 0.08 * up, z + 0.10 * w + 0.04); if (i == 3) { a = vec3(0.13, -0.14, -0.74); b = vec3(0.24, -0.42 + 0.03 * w, -0.98); } b = mix(b, a + (b - a) * 0.12, dry()); float zz = mix(1.0, 0.64, dry()); a.z *= zz; b.z *= zz; }
float trunk(vec3 p) {
  float k = dry(); p.z /= mix(1.0, 0.66, k); float up = 0.035 * sin(p.z * 2.4 + 0.5); p.y -= up; float d = egg(p - vec3(0.0, 0.02, -0.10), vec3(0.385, 0.365, 0.86) * mix(1.0, 0.96, k)); d = smin(d, egg(p - vec3(0.0, -0.01, 0.70), vec3(0.245, 0.230, 0.30)), 0.22);
  float seg = p.z * 2.5 + 0.15, g = pow(0.5 + 0.5 * cos(seg * 2.0 * PI), 7.0); d += g * mix(0.022, 0.070, k) * smoothstep(-1.0, -0.6, p.z) * smoothstep(0.92, 0.6, p.z); d += 0.0042 * sin(p.z * 74.0 + 2.4 * vn(p * 7.0)) * (0.4 + k); return d + mix(0.016, 0.055, k) * (vn(p * vec3(6.0, 6.0, 13.0)) - 0.5);
}
float body(vec3 p) {
  float k = dry(), d = trunk(p); vec3 m = p - vec3(0.0, -0.045, 0.985 - 0.62 * k); float r = length(m.xy); d = smin(d, max(r - 0.098 - 0.03 * smoothstep(0.02, -0.1, m.z), abs(m.z + 0.05) - 0.085), 0.045); d = smax(d, -max(r - 0.058, -m.z - 0.03) - k, 0.02); d = smin(d, length(vec2(r - 0.078, m.z - 0.035)) - 0.016, 0.012);
  float side = sign(p.x); vec3 q = vec3(abs(p.x), p.yz);
  for (int i = 0; i < 4; i++) { vec3 a, b; leg(i, side, a, b); vec3 c = mix(a, b, 0.55) + vec3(0.03, 0.02, 0.0); float w = 1.0 - 0.42 * k, l = min(limb(q, a, c, 0.150 * w, 0.112 * w), limb(q, c, b, 0.112 * w, 0.074 * w)); d = smin(d, l + 0.004 * sin(dot(q, normalize(b - a)) * 80.0), 0.075); }
  return d;
}
float claws(vec3 p) {
  float d = 1e3, side = sign(p.x); vec3 q = vec3(abs(p.x), p.yz); for (int i = 0; i < 4; i++) { vec3 a, b; leg(i, side, a, b); if (length(q - b) > 0.26) { d = min(d, length(q - b) - 0.18); continue; } vec3 u = normalize(b - a), s = normalize(cross(u, vec3(0.0, 0.25, 1.0)));
    for (int j = 0; j < 4; j++) { float f = float(j) - 1.5; vec3 s2 = normalize(cross(u, s)), e = b + u * 0.055 + s2 * f * 0.030, m = e + u * 0.062 + s2 * f * 0.026, x = m + u * 0.018 - s * 0.055 + s2 * f * 0.012; d = min(d, min(limb(q, e, m, 0.0125, 0.009), limb(q, m, x, 0.009, 0.0025))); } } return mix(d, 1.0, step(0.5, dry()));
}
float map(vec3 p) { p = own(p); return min(body(p), claws(p)); }
float fade(vec3 p) { return 1.0; }
vec4 look(vec3 p, vec3 n) {
  vec3 q = own(p), d = own(p + RD) - q; if (claws(q) < body(q)) return vec4(vec3(0.50, 0.30, 0.13), 0.8);
  // The skin is thin: the green meal in the stomach and the grains that swim in the body show through
  float gut = 1e3; for (int i = 1; i < 7; i++) { vec3 s = q + d * float(i) * 0.085; gut = min(gut, length(vec2(s.x, s.y - 0.03)) - 0.15 - 0.05 * sin(s.z * 9.0) + smoothstep(0.35, 0.62, abs(s.z + 0.12)) * 0.4); }
  float dots = smoothstep(0.40, 0.15, grains(q * 15.0)) * 0.35 + smoothstep(0.45, 0.2, grains(q * 31.0)) * 0.2; vec3 c = mix(vec3(0.96, 0.80, 0.60), vec3(0.88, 0.66, 0.44), vn(q * 5.0)); c = mix(c, vec3(0.42, 0.40, 0.17), smoothstep(0.10, -0.08, gut) * 0.80); c = mix(c, c * vec3(0.80, 0.68, 0.55), dots);
  c = mix(c, vec3(0.80, 0.50, 0.25), dry() * 0.75); vec3 e = vec3(abs(q.x), q.yz) - vec3(0.200, 0.110, 0.80); if (length(e) < 0.050 && dry() < 0.3) c = vec3(0.03, 0.015, 0.01); return vec4(c, 0.9 - 0.6 * dry()); }
`),

  kaodani: lamp(0.55, 0.07, `vec3 own(vec3 p) { p.xy = rot(-0.36) * p.xy; p.xz = rot(uTurn - 0.75) * p.xz; return p; }
#define HAIR 0.232
/** A hair at the same scale: thin plates, each edge ragged, one over the next. */
float hair(vec3 p, out float s) { float a = atan(p.x, p.z), y = p.y * 14.0 + 1.5 * vn(vec3(sin(a) * 2.3, cos(a) * 2.3, 1.0)) + 0.55 * vn(vec3(sin(a) * 7.0, cos(a) * 7.0, 4.0)); s = fract(y); return length(p.xz) - HAIR - 0.0075 * (1.0 - s) - 0.0015 * vn(p * vec3(40.0, 6.0, 40.0)); }
/** Its middle line, from the head (h 0) to the end of the tail (h 1). */
vec3 line(float h, float ph) { return vec3(0.030 * sin(h * 5.0 + T * 0.9 + ph) * h, 0.80 - 1.62 * h, HAIR + 0.075 + 0.020 * sin(h * 4.0 + ph) + 0.030 * h); }
float mite(vec3 p, float ph) {
  float h = clamp((0.80 - p.y) / 1.62, 0.0, 1.0); vec3 c = line(h, ph), q = p - c; q.y = p.y - (0.80 - 1.62 * h); float r = h < 0.30 ? 0.090 + 0.022 * sin(h / 0.30 * PI * 0.8) : mix(0.098, 0.040, pow((h - 0.30) / 0.70, 1.2)); r += 0.0018 * sin(h * 330.0) * smoothstep(0.30, 0.34, h); r -= 0.010 * exp(-pow((h - 0.31) * 60.0, 2.0)); float d = length(q * vec3(1.0, 1.0, 1.12)) - r;
  vec3 s = vec3(abs(p.x - c.x), p.y, p.z - c.z); d = smin(d, egg(s - vec3(0.0, 0.875, -0.010), vec3(0.058, 0.055, 0.045)), 0.03); d = smin(d, limb(s, vec3(0.026, 0.89, 0.0), vec3(0.034, 0.945, -0.012), 0.022, 0.012), 0.012);
  float side = p.x > c.x ? 1.0 : 0.0; for (int i = 0; i < 4; i++) { float f = float(i), w = 0.030 * sin(T * 2.2 + f * 2.1 + side * 3.14); vec3 a = vec3(0.065, 0.735 - 0.105 * f, 0.0), b = vec3(0.140, a.y + 0.012 + w * 0.6, -0.018), e = vec3(0.178, a.y + 0.030 + w, -0.058); d = smin(d, limb(s, a, b, 0.036, 0.030), 0.018); d = smin(d, limb(s, b, e, 0.028, 0.018), 0.010); d = min(d, min(limb(s, e, e + vec3(0.016, 0.026, -0.010), 0.007, 0.002), limb(s, e, e + vec3(0.028, 0.004, -0.010), 0.007, 0.002))); }
  return d;
}
vec3 other(vec3 p) { p.xz = rot(2.3) * p.xz; p.y = -(p.y + 0.42); return p; }
float map(vec3 p) { p = own(p); float s, d = hair(p, s) * 0.9; d = min(d, mite(p, 0.0)); return min(d, mite(other(p), 2.0)); }
float fade(vec3 p) { return smoothstep(1.42, 1.02, abs(own(p).y)); }
vec4 look(vec3 p, vec3 n) { vec3 q = own(p); float s, h = hair(q, s); if (h < min(mite(q, 0.0), mite(other(q), 2.0))) return vec4(mix(vec3(0.115, 0.062, 0.040), vec3(0.32, 0.185, 0.115), smoothstep(0.80, 1.0, s) * 0.7 + 0.35 * vn(q * vec3(9.0, 30.0, 9.0))), 1.0);
  float l = clamp((0.80 - q.y) / 1.62, 0.0, 1.0); vec3 c = mix(vec3(0.98, 0.84, 0.66), vec3(0.96, 0.78, 0.60), vn(q * 14.0)); c = mix(c, vec3(0.80, 0.52, 0.32), smoothstep(0.36, 0.05, l) * 0.55); return vec4(c * (0.90 + 0.14 * sin(l * 330.0) * smoothstep(0.30, 0.34, l)), 0.9); }
`),

  rinpun: clear(0.6, `vec3 own(vec3 p) { p.xy = rot(0.13) * p.xy; p.xz = rot(0.95 * sin(uTurn) + 0.05) * p.xz; return p; }
/** Half its width at height y: narrow at the root, then as wide as it gets. */
float wide(float y) { return mix(0.085, 0.43, smoothstep(-0.98, 0.20, y)) - 0.035 * smoothstep(0.55, 1.15, y); }
/** The far end has a few blunt teeth. */
float top(float x) { return 1.16 - 0.55 * pow(abs(x) / 0.43, 4.0) - 0.085 * pow(abs(sin(x * 11.6)), 0.7); }
/** Cupped like a spoon, and bent back a little at the end. */
float bend(vec3 p) { return 0.42 * p.x * p.x + 0.055 * p.y * p.y - 0.05; }
float ridge(vec3 p) { return pow(0.5 + 0.5 * cos(p.x / wide(p.y) * 12.0 * PI), 2.0); }
float blade(vec3 p) {
  float d2 = smax(smax(abs(p.x) - wide(p.y), p.y - top(p.x), 0.06), -0.90 - p.y, 0.16);
  float z = p.z + bend(p), rib = ridge(p) * 0.022 + 0.004 * step(0.0, z) * pow(0.5 + 0.5 * cos(p.y * 150.0 + 7.0 * vn(vec3(p.x * 30.0, p.y * 6.0, 4.0))), 4.0);
  return smax(d2, abs(z - rib * 0.5) - 0.013 - rib * 0.5, 0.012) * 0.75;
}
float stalk(vec3 p) { return smin(limb(p, vec3(0.0, -0.84, -0.01), vec3(0.0, -1.10, 0.02), 0.046, 0.024), length(p - vec3(0.0, -1.125, 0.02)) - 0.034, 0.03); }
float map(vec3 p) { p = own(p); return min(blade(p), stalk(p)); }
${WALK}
vec4 shot(vec3 ro, vec3 rd, vec3 sun) {
  float t = walk(ro, rd); if (t < 0.0) return vec4(0.0); vec3 p = ro + rd * t, n = normalAt(p, 0.0009 * t), o = own(p), h = normalize(sun - rd); float v = max(0.0, dot(n, -rd)), key = max(0.0, dot(n, sun));
  if (stalk(o) < blade(o)) return vec4(vec3(0.16, 0.075, 0.030) * (0.35 + 0.9 * key) + pow(max(0.0, dot(n, h)), 40.0) * 0.25, 1.0);
  // Alcohol: it runs out from where the drop fell, and the shelves it fills send back green
  float run = bend5(uKnob) * 2.5, far = length(o.xy - vec2(0.10, 0.52)) + 0.16 * (vn(o * 7.0) - 0.5), wet = smoothstep(run, run - 0.14, far) * step(0.001, uKnob), lip = smoothstep(0.09, 0.0, abs(far - run + 0.07)) * step(0.001, uKnob) * step(uKnob, 0.999);
  float r = ridge(o), patchy = vn(vec3(o.x * 11.0, o.y * 3.0, 2.0)), turn = clamp(0.5 + 0.9 * dot(n, h) - 0.55 + 0.35 * o.y + 0.5 * (patchy - 0.5), 0.0, 1.0);
  vec3 blue = mix(vec3(0.004, 0.022, 0.36), vec3(0.008, 0.27, 1.25), turn), green = mix(vec3(0.002, 0.12, 0.085), vec3(0.04, 0.72, 0.16), turn), c = mix(blue, green, wet);
  c *= mix(0.30, 1.15, r) * (0.55 + 0.60 * key);
  // A broad band of light lies across it, and moves as it turns
  float sheen = exp(-pow((o.y - 0.9 * o.x - 0.30 - 1.3 * sin(uTurn)* 0.2 + 0.25 * (patchy - 0.5)) / 0.30, 2.0)); c += mix(vec3(0.004, 0.20, 0.62), vec3(0.10, 0.50, 0.10), wet) * sheen * (0.35 + 0.65 * r);
  // Where the ridges catch the lamp they flash
  c += mix(vec3(0.10, 0.62, 1.1), vec3(0.35, 1.0, 0.45), wet) * pow(max(0.0, dot(n, h)), 14.0) * (0.25 + 0.75 * r) * 0.55;
  c += vec3(1.0) * pow(max(0.0, dot(n, h)), mix(90.0, 260.0, wet)) * mix(0.18, 0.75, wet) + lip * 0.35;
  // The root has only the brown that is really pigment
  c = mix(c, vec3(0.085, 0.040, 0.022) * (0.5 + key), smoothstep(-0.52, -0.92, o.y));
  c += vec3(0.02, 0.10, 0.45) * pow(1.0 - v, 3.0) * (1.0 - wet); return vec4(c, 1.0);
}`),

  houshanchu: lamp(0.62, 0.05, `${OWN}
/** One ball of glass net: round holes, evenly spread, in a thin shell. */
float net(vec3 p, float R, float n, float hole, float thick) { float r = length(p); if (abs(r - R) > 0.16) return abs(r - R) - 0.06; float id; vec3 c = spread(p / r, n, id); float gap = hole - length(p / r - c) * R; return smax(abs(r - R) - thick, gap, 0.018); }
float spine(vec3 p, vec3 u, float a, float b, float w) { float t = dot(p, u); u *= sign(t); t = abs(t); vec3 q = p - u * clamp(t, a, b); float r = w * mix(1.0, 0.10, smoothstep(a, b, t)); vec3 s = normalize(cross(u, vec3(0.3, 1.0, 0.2))), e = cross(u, s); float g = atan(dot(q, s), dot(q, e)); return length(q) - r * (0.80 + 0.20 * cos(g * 3.0)); }
float map(vec3 p) {
  p = own(p); float open = bend5(uKnob), d = net(p, 0.80, 190.0, 0.092, 0.021); vec3 w = normalize(vec3(0.55, 0.35, 0.76)); w.xz = rot(uTurn) * vec3(0.12, 0.0, 1.0).xz; w = normalize(vec3(w.x, 0.28, w.z)); d = max(d, (dot(normalize(p + 1e-4), w) - mix(1.2, 0.42, open)) * 0.6);
  float i = net(p, 0.44, 80.0, 0.074, 0.016); i = max(i, (dot(normalize(p + 1e-4), w) - mix(1.2, 0.66, open)) * 0.4); d = min(d, i); d = min(d, net(p, 0.19, 32.0, 0.048, 0.012));
  const float g = 0.5257311, h = 0.8506508; vec3 v[6] = vec3[6](vec3(g, h, 0.0), vec3(-g, h, 0.0), vec3(0.0, g, h), vec3(0.0, -g, h), vec3(h, 0.0, g), vec3(h, 0.0, -g));
  for (int k = 0; k < 6; k++) { d = min(d, spine(p, v[k], 0.78, 1.34, 0.052)); d = min(d, spine(p, v[k], 0.18, 0.80, 0.017)); } return d;
}
${WHOLE}
vec4 look(vec3 p, vec3 n) { float r = length(p); vec3 c = mix(vec3(0.40, 0.56, 0.64), vec3(0.80, 0.86, 0.88), smoothstep(0.30, 0.82, r)); return vec4(c, 2.2); }
`),

  ikada: clear(0.6, `vec3 own(vec3 p) { p.xz = rot(0.45 * sin(uTurn) - 0.05) * p.xz; p.yz = rot(-0.05) * p.yz; p.xy = rot(0.50) * p.xy; p.x += 0.02; return p / 1.04; }
#define N 9.0
#define GAP 0.112
/** How far rod i has slid. Neighbours push each other, one after the other. */
float slid(float i) { float s = 0.0; for (int j = 0; j < 9; j++) { float f = float(j); if (f < i) s += 0.190 * sin(T * 0.55 - f * 0.42); } float m = 0.0; for (int j = 0; j < 4; j++) m += 0.190 * sin(T * 0.55 - float(j) * 0.42); return s - m; }
/** One rod: a glass box, long and thin, with narrow ends. */
float rod(vec3 p) { float x = abs(p.x) / 0.62, w = 0.048 * (1.0 - 0.72 * pow(min(x, 1.0), 7.0)); vec2 q = abs(p.yz) - vec2(w, 0.044) + 0.016; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.016; return max(d, abs(p.x) - 0.62) * 0.9; }
vec2 raft(vec3 p) { float i = clamp(floor(p.y / GAP + 0.5), -4.0, 4.0), a = 1e3, at = 0.0; for (int k = -1; k <= 1; k++) { float j = i + float(k); if (abs(j) > 4.5) continue; float d = rod(p - vec3(slid(j + 4.0), j * GAP, 0.0)); if (d < a) { a = d; at = j; } } return vec2(a, at); }
float map(vec3 p) { return raft(own(p)).x * 1.04; }
${WALK}
vec4 shot(vec3 ro, vec3 rd, vec3 sun) {
  float t = walk(ro, rd); if (t < 0.0) return vec4(0.0); vec3 p = ro + rd * t, n = normalAt(p, 0.0008 * t), o = own(p), d = normalize(own(p + rd) - o); float j = raft(o).y, v = max(0.0, dot(n, -rd));
  vec3 q = o - vec3(slid(j + 4.0), j * GAP, 0.0); vec3 through = vec3(1.0); float s = 0.0;
  // Glass lets the lamp through; inside lie two long golden plates, with the clear middle of the cell between them
  for (int i = 0; i < 26; i++) { vec3 u = q + d * (float(i) + 0.5) * 0.0075; if (rod(u) > 0.0) break; float x = abs(u.x), w = 0.034 * (1.0 - pow(x / 0.62, 6.0)); float plate = smoothstep(0.010, -0.004, max(abs(u.y) - w * (0.86 + 0.25 * vn(u * vec3(18.0, 40.0, 40.0) + j)), abs(x - 0.315) - 0.225)); through *= exp(-0.0075 * (vec3(8.0, 24.0, 88.0) * plate + vec3(1.6, 1.0, 0.8))); float oil = smoothstep(0.022, 0.014, length(u - vec3(0.24 * sign(u.x), 0.004, 0.0))); through *= exp(-0.0075 * vec3(22.0, 34.0, 60.0) * oil); }
  float ribs = 0.5 + 0.5 * sin(q.x * 330.0), row = smoothstep(0.20, 0.45, ribs) * 0.10, keel = smoothstep(0.006, 0.002, abs(q.y - 0.012)) * step(0.0, n.y * 0.0 + 1.0) * 0.22;
  vec3 c = vec3(0.97, 0.98, 0.98) * through * (1.0 - row - keel * step(0.05, abs(q.x))) * mix(0.30, 1.0, smoothstep(0.02, 0.62, v)); vec3 h = normalize(sun - rd); c += pow(max(0.0, dot(n, h)), 70.0) * 0.8 + 0.10 * max(0.0, dot(n, sun)) ; return vec4(c, 1.0);
}`),

  matsu: lamp(0.62, 0.14, `vec3 own(vec3 p) { p.xz = rot(uTurn + 0.35) * p.xz; return p; }
/** Seen by the mirror x: one body, and a bag of air on each side, hanging a little below. */
float grain(vec3 p, out float part) {
  vec3 q = vec3(abs(p.x), p.yz); float b = egg(p - vec3(0.0, 0.06, 0.0), vec3(0.62, 0.47, 0.50)); float rough = grains(p * 17.0); b += 0.016 * rough * smoothstep(-0.15, 0.25, p.y) - 0.012; vec3 s = q - vec3(0.58, -0.24, 0.0); s.xy = rot(0.62) * s.xy; float a = egg(s, vec3(0.375, 0.440, 0.450)); a += 0.007 * smoothstep(0.24, 0.0, cells(p * 12.0 + 1.3 * vn(p * 6.0))) - 0.003 + 0.02 * (vn(p * 4.0) - 0.5); part = a < b ? 1.0 : 0.0; float neck = abs(a - b); return smin(b, a, 0.05) + 0.018 * smoothstep(0.05, 0.0, neck);
}
vec3 small(vec3 p) { p -= vec3(0.66, -0.80, -0.50); p.xy = rot(2.5) * p.xy; p.yz = rot(0.9) * p.yz; return p / 0.50; }
float map(vec3 p) { p = own(p); vec3 q = p - vec3(-0.12, 0.24, 0.08); q.yz = rot(-0.30) * q.yz; q.xy = rot(0.12) * q.xy; float k, d = grain(q / 0.92, k) * 0.92; return min(d, grain(small(p), k) * 0.50); }
${WHOLE}
vec4 look(vec3 p, vec3 n) { p = own(p); vec3 q = p - vec3(-0.12, 0.24, 0.08); q.yz = rot(-0.30) * q.yz; q.xy = rot(0.12) * q.xy; q /= 0.92; float a, b, d = grain(q, a) * 0.92, e = grain(small(p), b) * 0.50; if (e < d) { a = b; q = small(p); }
  if (a > 0.5) { float w = smoothstep(0.34, 0.02, cells(q * 12.0 + 1.3 * vn(q * 6.0))); return vec4(mix(vec3(1.0, 0.86, 0.50), vec3(0.74, 0.47, 0.13), w * (0.30 + 0.35 * vn(q * 5.0))), 1.0); } return vec4(mix(vec3(0.95, 0.68, 0.20), vec3(0.62, 0.36, 0.08), smoothstep(0.25, 0.62, grains(q * 17.0)) * 0.8) * (0.8 + 0.3 * vn(q * 4.0)), 0.35); }
`),

  gaso: clear(0.6, `vec3 own(vec3 p) { p.xy = rot(-0.008) * p.xy; p.xz = rot(0.62 * sin(uTurn) - 0.02) * p.xz; return p; }
#define SIDE 0.93
#define DEEP 0.16
float slab(vec3 p) { vec3 q = abs(p) - vec3(SIDE, SIDE, DEEP) + 0.07; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.07; }
/** A diamond with soft corners, and a small oval set aslant. */
float gem(vec2 q, float r) { q = abs(q); return (q.x + q.y - r) * 0.7071 - 0.0; }
float round4(vec2 q, float r) { float d = gem(q, r); return smax(d, max(abs(q.x), abs(q.y)) - r * 0.80, 0.09); }
float dotR(vec2 p) { return round4(p - vec2(-0.37, -0.27), 0.47); }
float dotB(vec2 p) { return round4(p - vec2(0.30, 0.19), 0.64); }
float dotG(vec2 p) { vec2 q = rot(0.7854) * (p - vec2(-0.43, 0.46)); return (length(q / vec2(0.135, 0.235)) - 1.0) * 0.135; }
float map(vec3 p) { p = own(p); float d = slab(p), k = min(dotR(p.xy), min(dotG(p.xy), dotB(p.xy))); return min(d, max(k - 0.0, abs(p.z - DEEP) - 0.028 + 0.3 * smoothstep(-0.12, 0.0, k) * 0.05)); }
${WALK}
vec4 shot(vec3 ro, vec3 rd, vec3 sun) {
  float t = walk(ro, rd); if (t < 0.0) return vec4(0.0); vec3 p = ro + rd * t, n = normalAt(p, 0.0010 * t), o = own(p), h = normalize(sun - rd); float v = max(0.0, dot(n, -rd)), key = max(0.0, dot(n, sun));
  float on = 1.0 - bend5(uKnob), r = dotR(o.xy), g = dotG(o.xy), b = dotB(o.xy);
  vec3 cr = vec3(2.3, 0.012, 0.010), cg = vec3(0.015, 1.25, 0.045), cb = mix(vec3(0.006, 0.011, 0.032), vec3(0.012, 0.085, 2.6), on);
  // The dark glass, with the fine wiring under it
  vec3 c = vec3(0.0065, 0.0075, 0.010) * (0.7 + 1.2 * key); vec2 w = abs(fract(o.xy * 4.3 + 0.5) - 0.5); c += vec3(0.008, 0.010, 0.013) * smoothstep(0.05, 0.02, min(w.x, w.y)) * step(0.05, min(r, min(g, b)));
  c += cr * exp(-max(r, 0.0) * 11.0) * 0.045 + cg * exp(-max(g, 0.0) * 11.0) * 0.045 + cb * exp(-max(b, 0.0) * 11.0) * 0.045 * on;
  if (o.z > DEEP - 0.03 && min(r, min(g, b)) < 0.012) {
    float d = min(r, min(g, b)); vec3 e = r <= d ? cr : g <= d ? cg : cb; float lit = 0.55 + 0.45 * smoothstep(0.0, 0.22, -d); c = e * lit * (0.93 + 0.14 * vn(o * 38.0)); c += vec3(0.16) * smoothstep(0.045, 0.0, abs(d + 0.045)) * smoothstep(-0.2, 0.9, dot(normalize(vec2(-0.6, 0.8)), o.xy - (r <= d ? vec2(-0.37, -0.27) : g <= d ? vec2(-0.43, 0.46) : vec2(0.30, 0.19))) * 3.0);
  }
  // The edges of the piece of glass, and what it mirrors
  float edge = smoothstep(0.80, 0.93, max(abs(o.x), abs(o.y))); c += vec3(0.045, 0.062, 0.085) * edge * (0.3 + key); c += vec3(0.55, 0.62, 0.72) * pow(1.0 - v, 4.0) * 0.25 + pow(max(0.0, dot(n, h)), 70.0) * 0.45;
  c += vec3(0.020, 0.024, 0.032) * smoothstep(0.10, 0.0, abs(o.x + o.y * 0.6 - 0.62)) * step(DEEP - 0.01, o.z) * step(0.03, min(r, min(g, b)));
  return vec4(c, 1.0);
}`),

  sekkekkyuu: clear(0.5, `${OWN}
/** A red cell, radius 1: 0.1 to the middle of the hollow, 0.33 at the thickest, as measured. */
float disc(vec3 p) { float r = length(p.xz), y = abs(p.y); return smin(length(vec2(r - 0.675, y)) - 0.315, max(y - 0.10, r - 0.675), 0.34); }
const int M = 6;
void place(int i, out vec3 c, out vec2 tilt, out float s) {
  float f = float(i), k = bend5(uKnob); vec3 h = hash3(vec3(f, 2.0, 5.0)); vec3 a[6] = vec3[6](vec3(-0.30, 0.30, 0.34), vec3(0.74, 0.26, -0.10), vec3(0.44, -0.62, 0.30), vec3(-0.56, -0.70, -0.20), vec3(-0.80, -0.02, -0.66), vec3(0.16, 0.92, -0.70)); vec2 g[6] = vec2[6](vec2(1.05, 0.35), vec2(0.35, -0.65), vec2(1.30, -0.30), vec2(0.75, 0.70), vec2(1.45, 0.15), vec2(0.20, 0.35));
  c = mix(a[i] + 0.03 * vec3(sin(T * 0.6 + f), cos(T * 0.5 + f * 2.0), sin(T * 0.4 + f * 3.0)), vec3(0.0, 0.0, (f - 2.5) * 0.215).xzy, k); tilt = mix(g[i] + 0.06 * sin(T * 0.5 + f), vec2(0.0), k); s = mix(0.46, 0.50, k);
}
float cell(vec3 p, int i) { vec3 c; vec2 g; float s; place(i, c, g, s); p -= c; float r = length(p); if (r > s + 0.2) return r - s - 0.1; p.yz = rot(g.x) * p.yz; p.xy = rot(g.y) * p.xy; return disc(p / s) * s; }
vec3 stand(vec3 p) { p = own(p); float k = bend5(uKnob); p.yz = rot(0.62 * k) * p.yz; p.xy = rot(0.5 * k) * p.xy; return p; }
float map(vec3 p) { p = stand(p); float d = 1e3; for (int i = 0; i < M; i++) d = min(d, cell(p, i)); return d; }
${WALK}
vec4 shot(vec3 ro, vec3 rd, vec3 sun) {
  float t = walk(ro, rd); if (t < 0.0) return vec4(0.0); vec3 p = ro + rd * t, n = normalAt(p, 0.0012 * t); float v = max(0.0, dot(n, -rd)), way = 0.0, edge = 0.0, x = t;
  // How much of the cells the light has to go through: that alone makes the colour
  for (int i = 0; i < 90; i++) { float d = map(ro + rd * x); float st = max(abs(d) * 0.8, 0.009); if (d < 0.0) way += st; x += st; if (x > t + 2.4) break; }
  vec3 c = vec3(0.985, 0.985, 0.98) * exp(-way * vec3(0.16, 2.1, 4.3)); c *= mix(0.62, 1.0, smoothstep(0.0, 0.50, v)); vec3 h = normalize(sun - rd); c += pow(max(0.0, dot(n, h)), 55.0) * 0.55 + pow(1.0 - v, 4.0) * 0.10; return vec4(c, 1.0);
}`),

  enseki: lamp(0.42, 0.04, `${OWN}
/** A plate of lime: two round shields on one short pipe. The upper one is made of T-shaped bars standing in a ring, with slits between. */
float plate(vec3 q, float turn) {
  float a = atan(q.y / 0.84, q.x), r = length(q.xy / vec2(1.0, 0.84)); if (r > 0.52 || abs(q.z) > 0.24) return max(r - 0.40, abs(q.z) - 0.10); float dome = -0.30 * r * r, n = 30.0, s = abs(fract(a * n / (2.0 * PI)) - 0.5) / n * 2.0 * PI * r;
  float bar = mix(0.026, 0.056, smoothstep(0.24, 0.33, r)) * smoothstep(0.10, 0.17, r) + 0.004, up = max(max(abs(q.z - dome - 0.030) - 0.013, r - 0.375), 0.135 - r); up = smax(up, s - bar * 0.62, 0.008); float rim = length(vec2(r - 0.362, q.z - dome - 0.030)) - 0.017; float low = max(max(abs(q.z - dome + 0.045) - 0.012, r - 0.315), 0.135 - r), pipe = max(abs(r - 0.150) - 0.024, abs(q.z + 0.01) - 0.060); float mesh = max(max(abs(q.z + 0.040) - 0.010, r - 0.150), 0.016 - abs(fract(q.x * 13.0) - 0.5) / 13.0); return min(min(min(up, rim), min(low, pipe)), mesh);
}
#define N 20
float map(vec3 p) {
  p = own(p); float r = length(p), d = r - 0.700; if (r > 1.12) return r - 1.0; vec3 u = p / r;
  for (int i = 0; i < N; i++) { float f = float(i), z = 1.0 - (2.0 * f + 1.0) / float(N), g = f * 2.39996, s = sqrt(1.0 - z * z); vec3 c = vec3(cos(g) * s, sin(g) * s, z); if (dot(u, c) < 0.55) continue; vec3 h = hash3(vec3(f, 4.0, 9.0)); c = normalize(c + (h - 0.5) * 0.16); vec3 a = normalize(cross(c, vec3(0.2, 0.9, 0.31))), b = cross(c, a); float w = h.x * 6.28; vec3 q = vec3(dot(p, a), dot(p, b), dot(p, c) - 0.850 - 0.050 * mod(f, 3.0)); q.xy = rot(w) * q.xy; q.yz = rot((h.y - 0.5) * 0.30) * q.yz; q.xz = rot((h.z - 0.5) * 0.30) * q.xz; d = min(d, plate(q / 1.36, w) * 1.36); }
  return d;
}
${WHOLE}
vec4 look(vec3 p, vec3 n) { float r = length(p); if (r < 0.712) return vec4(vec3(0.60, 0.72, 0.36), 0.2); return vec4(mix(vec3(0.80, 0.84, 0.84), vec3(0.985, 0.98, 0.96), smoothstep(0.76, 0.96, r)), 0.6); }
`),

  jishaku: clear(0.6, `vec3 own(vec3 p) { p.xz = rot(0.7 * sin(uTurn) - 0.25) * p.xz; p.xy = rot(0.42 + PI * bend5(uKnob) + 0.05 * sin(T * 0.9)) * p.xy; return p; }
#define LONG 0.80
vec3 mid(float x) { float a = x * 5.6 - T * 1.2; return vec3(x, 0.125 * cos(a), 0.125 * sin(a)); }
/** The cell: a corkscrew with round ends. */
float body(vec3 p) { float x = clamp(p.x, -LONG, LONG); return (length(p - mid(x)) - 0.158) * 0.80; }
/** Whips, one at each end, turning. */
float whip(vec3 p) { float s = sign(p.x), x = abs(p.x) - LONG; if (x < 0.0) return 0.3; float a = x * 10.5 * s - T * 9.0, r = 0.070 * smoothstep(0.0, 0.25, x); vec3 e = mid(LONG * s); vec2 c = mix(e.yz, vec2(0.0), smoothstep(0.0, 0.5, x)) + r * vec2(cos(a), sin(a)); return max((length(p.yz - c) - 0.0085) * 0.72, x - 0.60); }
/** The magnets: some twenty crystals in one row, down the middle. */
float needle(vec3 p, out float id) { float x = clamp(floor(p.x / 0.062 + 0.5), -10.0, 10.0); id = x; vec3 h = hash3(vec3(x, 3.0, 8.0)), q = p - vec3(x * 0.062, 0.028 * sin(x * 0.45), 0.02 * cos(x * 0.6)); float s = 0.0235 * (0.75 + 0.35 * h.x) * smoothstep(12.5, 7.0, abs(x)); q.yz = rot(h.y * 3.0) * q.yz; q = abs(q); float c = max(max(q.x, max(q.y, q.z)) - s, (q.x + q.y + q.z) * 0.577 - s * 1.22); return c; }
float map(vec3 p) { p = own(p); return min(body(p), whip(p)); }
${WALK}
vec4 shot(vec3 ro, vec3 rd, vec3 sun) {
  float t = walk(ro, rd); if (t < 0.0) return vec4(0.0); vec3 p = ro + rd * t, n = normalAt(p, 0.0012 * t), o = own(p), d = normalize(own(p + rd) - o), h = normalize(sun - rd); float v = max(0.0, dot(n, -rd));
  if (whip(o) < body(o)) return vec4(vec3(0.46, 0.52, 0.55) * mix(0.55, 1.0, v), 0.9);
  vec3 c = vec3(0.90, 0.94, 0.93), through = vec3(1.0); float s = 0.0, id; bool stone = false;
  for (int i = 0; i < 60; i++) { vec3 u = o + d * s; if (i > 2 && body(u) > 0.0) break; float k = needle(u, id); if (k < 0.0012) { stone = true; break; } float st = clamp(k * 0.8, 0.002, 0.012); float g = smoothstep(0.42, 0.18, grains(u * 17.0)); through *= exp(-st * (vec3(2.3, 1.05, 1.35) + g * vec3(3.2, 1.9, 2.2))); s += st; }
  if (stone) { vec3 u = o + d * s; vec2 e = vec2(0.002, 0.0); float x; vec3 m = normalize(vec3(needle(u + e.xyy, x) - needle(u - e.xyy, x), needle(u + e.yxy, x) - needle(u - e.yxy, x), needle(u + e.yyx, x) - needle(u - e.yyx, x))); vec3 l = normalize(own(p + sun) - o); c = vec3(0.035, 0.030, 0.035) + vec3(0.40, 0.36, 0.36) * pow(max(0.0, dot(m, l)), 3.0) + 0.45 * pow(max(0.0, dot(reflect(d, m), l)), 14.0); c = mix(vec3(0.5), c, 0.93); }
  c *= through * mix(0.40, 1.0, smoothstep(0.02, 0.55, v)); c += pow(max(0.0, dot(n, h)), 60.0) * 0.45; return vec4(c, 1.0);
}`),

  daichoukin: clear(0.6, `float loose() { return bend5(uKnob); }
vec3 own(vec3 p) { p.xz = rot(0.8 * sin(uTurn * 0.9) - 0.35) * p.xz; p.xy = rot(-0.36 - 0.5 * loose() * sin(T * 1.3)) * p.xy; p /= 1.10; p.x -= 0.58; return p; }
#define HALF 0.300
#define FAT 0.218
float body(vec3 p) { vec3 q = p; q.x -= clamp(p.x, -HALF, HALF); return length(q) - FAT - 0.007 * vn(p * 13.0) + 0.011 * exp(-p.x * p.x * 900.0); }
/** The wheels sit all over the body; when they turn one way, the five threads run together into one rope behind it. */
float threads(vec3 p) {
  float d = 1e3, k = loose(); for (int i = 0; i < 5; i++) {
    float f = float(i), g = f * 1.2566 + 0.5; vec3 root = vec3(-0.12 - 0.045 * f, FAT * cos(g), FAT * sin(g)); vec3 far = vec3(-0.86, 0.036 * cos(g), 0.036 * sin(g)), side = normalize(vec3(-0.9 + 0.55 * f, 1.1 * cos(g * 1.9), 1.1 * sin(g * 1.9)));
    // The first stretch from the wheel to the rope, then the long wave itself
    vec3 knee = mix(vec3(root.x - 0.14, root.y * 1.42, root.z * 1.42), root + side * 0.12, k), from = mix(vec3(-0.66, root.y * 0.62, root.z * 0.62), root + side * 0.20, k), axis = mix(vec3(-1.0, 0.0, 0.0), side, k); axis = normalize(axis);
    d = min(d, limb(p, root * 0.96, knee, 0.0125, 0.0105)); d = min(d, limb(p, knee, from, 0.0105, 0.0105));
    vec3 u = normalize(cross(axis, vec3(0.13, 0.31, 0.94))), w = cross(axis, u), q = p - from; float x = dot(q, axis), a = x * 7.6 - T * 7.0 + f * mix(0.42, 1.9, k); float r = mix(0.092, 0.080, k) * smoothstep(0.0, 0.22, x); vec2 c = r * vec2(cos(a), sin(a)); if (k < 0.5) c += (from.yz * vec2(1.0) ) * 0.0;
    vec2 off = mix(vec2(dot(vec3(0.0, -from.y, -from.z), u), dot(vec3(0.0, -from.y, -from.z), w)) * smoothstep(0.0, 0.35, x), vec2(0.0), k); float z = clamp(x, 0.0, 1.28); d = min(d, max((length(vec2(dot(q, u), dot(q, w)) - c - off) - 0.0105) * 0.72, max(-x, x - 1.28 + 0.12 * f)));
  } return d;
}
/** Short hairs for holding on. */
float hairs(vec3 p) { float d = body(p); if (d > 0.12) return d - 0.09; vec3 q = p; float x0 = clamp(p.x, -HALF, HALF); q.x -= x0; vec3 n = normalize(q); float a = atan(n.z, n.y) * 3.2, x = (p.x) * 10.0; vec2 id = floor(vec2(a, x)), f = fract(vec2(a, x)); vec3 h = hash3(vec3(id, 6.0)); vec2 o = (f - 0.25 - 0.5 * h.xy + (h.yz - 0.5) * d * 3.0) * vec2(FAT / 3.2, 1.0 / 10.0); return max(length(o) - 0.0036, d - 0.045 - 0.055 * h.z) * 0.6; }
float map(vec3 p) { p = own(p); return min(min(body(p), hairs(p)), threads(p)) * 1.10; }
${WALK}
vec4 shot(vec3 ro, vec3 rd, vec3 sun) {
  float t = walk(ro, rd); if (t < 0.0) return vec4(0.0); vec3 p = ro + rd * t, n = normalAt(p, 0.0010 * t), o = own(p), d = normalize(own(p + rd) - o), h = normalize(sun - rd); float v = max(0.0, dot(n, -rd)), b = body(o);
  if (threads(o) < b) return vec4(mix(vec3(0.10, 0.17, 0.22), vec3(0.46, 0.57, 0.61), v * (0.55 + 0.45 * dot(n, sun))), 1.0); if (hairs(o) < b) return vec4(vec3(0.30, 0.40, 0.44), 0.9);
  // Inside: thick soup, and in the middle one very long thread, folded up
  vec3 through = vec3(1.0); float knot = 0.0; for (int i = 0; i < 44; i++) { vec3 u = o + d * (float(i) + 0.5) * 0.0105; if (body(u) > 0.0) break; float core = smoothstep(0.02, -0.09, egg(u, vec3(0.36, 0.150, 0.150))); vec3 k = u * 15.0 + 1.6 * vec3(vn(u * 11.0), vn(u * 11.0 + 7.0), vn(u * 11.0 + 13.0)); float line = smoothstep(0.17, 0.03, abs(vn(k) - 0.5)) * smoothstep(0.20, 0.05, abs(vn(k + 21.0) - 0.5)); knot += core * line * 0.42; float soup = 0.6 + 0.8 * vn(u * 42.0); through *= exp(-0.0105 * mix(vec3(3.0, 1.75, 1.95) * soup, vec3(1.0, 0.65, 0.65), core)); }
  vec3 c = vec3(0.92, 0.95, 0.94) * through; c = mix(c, vec3(0.13, 0.20, 0.32), clamp(knot, 0.0, 0.85)); c *= mix(0.26, 1.0, smoothstep(0.02, 0.60, v)); c += pow(max(0.0, dot(n, h)), 50.0) * 0.40; return vec4(c, 1.0);
}`),

  tabako: beam(0.6, `
float near() { return mix(1.0, 7.0, bend5(uKnob)); }
/** Looked at whole, then so near that every single piece shows. */
vec3 own(vec3 p) { float k = bend5(uKnob); p.xz = rot(0.55 * sin(uTurn) - 0.15) * p.xz; p.xy = rot(0.62) * p.xy; p.xz = rot(0.92 * k) * p.xz; p.yz = rot(0.25 * k) * p.yz; p /= near(); p.x -= 1.165 * k; return p; }
#define RISE 0.0190
#define EACH 16.333
/** The rod: 2130 small wedges, sixteen and a third to a turn, round a hole. Along x; from a to b. */
float rod(vec3 p, float a, float b, out float hue) {
  float r = length(p.yz), g = atan(p.z, p.y) / (2.0 * PI); hue = 0.0; if (r > 0.12) return r - 0.10; float u = p.x / RISE - g, lay = floor(u), w = (g + lay) * EACH, i = floor(w); vec2 f = vec2(u - lay, w - i) - 0.5; hue = i;
  float bump = 0.0030 * (1.0 - 3.2 * f.x * f.x) + 0.0040 * (1.0 - 3.6 * f.y * f.y), d = r - 0.0705 - bump; d = max(d, 0.0168 - r); float cut = max((a + RISE * g) - p.x, p.x - (b + RISE * (g + 0.5))); return max(d, cut) * 0.80;
}
/** The one long thread inside: it lies in a groove in the wall, and hangs out where the wall is not yet built. */
float thread(vec3 p) { float x = -1.20 - p.x; float out1 = max(-x - 0.05, x - 0.42); float wide = length(p.yz) - 0.20; if (out1 > 0.0 || wide > 0.06) return 0.02 + length(max(vec2(out1, wide), 0.0)); float k = smoothstep(0.0, 0.30, x), a = -x * mix(330.0, 26.0, smoothstep(0.0, 0.035, x)) + 6.0 * k, r = mix(0.034, 0.075, k) + 0.03 * sin(x * 17.0) * k; vec2 c = r * vec2(cos(a), sin(a)) + vec2(0.09 * sin(x * 7.0), 0.06 * cos(x * 9.0) - 0.06) * k; return (length(p.yz - c) - 0.0050) * 0.35; }
float loose(vec3 p) { float d = 1e3; for (int i = 0; i < 7; i++) { float f = float(i); vec3 h = hash3(vec3(f, 7.0, 3.0)), c = vec3(-1.225 - mix(0.30, 0.055, bend5(uKnob)) * h.x, (h.y - 0.5) * 0.34, (h.z - 0.5) * 0.30) + 0.010 * vec3(sin(T * 0.7 + f), cos(T * 0.6 + f * 2.0), sin(T * 0.5 + f)); vec3 q = p - c; q.xy = rot(f * 1.7 + T * 0.1) * q.xy; q.yz = rot(f * 2.3) * q.yz; d = min(d, egg(q, vec3(0.0095, 0.029, 0.013))); } return d; }
float map(vec3 p) { p = own(p); float h, d = rod(p, -1.20, 1.28, h); d = min(d, thread(p)); d = min(d, loose(p));
  if (near() < 1.8) { vec3 q = p - vec3(-0.20, 0.46, -0.40); q.xy = rot(0.62) * q.xy; d = min(d, rod(q, -0.98, 0.92, h)); q = p - vec3(0.30, -0.52, -0.20); q.xy = rot(-0.30) * q.xy; d = min(d, rod(q, -0.62, 0.70, h)); } return d * near(); }
float fade(vec3 p) { return smoothstep(REACH, REACH - 0.25, length(p)); }
vec4 look(vec3 p, vec3 n) { p = own(p); float h, d = rod(p, -1.20, 1.28, h); if (thread(p) < min(d, 0.002)) return vec4(vec3(0.95, 0.40, 0.22), 1.5); float s = hash(vec3(h, 3.0, 1.0)); return vec4(mix(vec3(0.42, 0.62, 0.30), vec3(0.66, 0.78, 0.36), s), 0.85 + 0.35 * s); }
`, 1.62),

  phage: beam(0.6, `vec3 own(vec3 p) { p.xz = rot(uTurn) * p.xz; p.y += 0.13; return p; }
float push() { return bend5(uKnob); }
#define FLOOR -0.96
float ground(vec3 p) { float r = length(p.xz); return p.y - FLOOR + 0.16 * r * r * 0.55 - 0.020 * grains(p * vec3(12.0, 5.0, 12.0)) ; }
/** Height of the plate, of the top of the sheath, and of the middle of the head. */
float base() { return mix(-0.62, -0.80, push()); }
float neck() { return base() + mix(0.80, 0.36, push()); }
float crystal(vec3 p, float R, float up) {
  p.y -= clamp(p.y, -up, up); vec3 q = p; float d = -1.0; for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566371; vec2 c = vec2(cos(a), sin(a)), e = vec2(cos(a + 0.6283185), sin(a + 0.6283185)); float f = abs(dot(q, vec3(e.x * 0.6070620, 0.7946545, e.y * 0.6070620))), g = abs(dot(q, vec3(c.x * 0.9822469, 0.1875925, c.y * 0.9822469))); d = smax(d, max(f, g), 0.018); } return d - R;
}
float head(vec3 p) { p.y -= neck() + 0.600; p.xz = rot(0.35) * p.xz; float d = crystal(p, 0.375, 0.165); if (d > 0.05) return d; float id; vec3 w = normalize(vec3(p.x, p.y * 0.72, p.z)), c = spread(w, 260.0, id); return d - 0.012 * smoothstep(0.125, 0.02, length(w - c)); }
/** The sheath: rings of six, each turned a little from the last; when it shortens it gets fatter. */
float sheath(vec3 p) { float k = push(), lo = base() + 0.06, hi = neck(), n = 23.0, y = (p.y - lo) / (hi - lo) * n, i = floor(y), f = y - i - 0.5, a = atan(p.z, p.x), R = mix(0.098, 0.150, k); a = a * 6.0 + (i + f * 0.7) * mix(1.79, 3.40, k); float r = length(p.xz); return max(r - R - 0.017 * sqrt(0.5 + 0.5 * cos(a)) * (1.0 - 2.6 * f * f) , max(lo - p.y, p.y - hi)) * 0.70; }
float plateB(vec3 p) { p.y -= base(); float a = atan(p.z, p.x), s = PI / 3.0; a = mod(a + s * 0.5, s) - s * 0.5; float r = length(p.xz); vec2 q = r * vec2(cos(a), sin(a)); float R = mix(0.195, 0.27, push()); float d = max(q.x - R, abs(p.y) - 0.045) - 0.012; d = max(d, 0.0 - r); vec3 e = vec3(q.x - R * 0.86, p.y + 0.09, q.y); return smin(d, limb(e, vec3(0.0, 0.06, 0.0), vec3(0.03, -0.045 - 0.05 * push(), 0.0), 0.034, 0.012), 0.03); }
/** Six long legs: up to the knee, then down to the ground. */
float legs(vec3 p) { float a = atan(p.z, p.x) + PI / 6.0, s = PI / 3.0; a = mod(a + s * 0.5, s) - s * 0.5; float r = length(p.xz), k = push(); vec3 q = vec3(r * cos(a), p.y, r * sin(a)), h = vec3(0.17, base(), 0.0), n = vec3(mix(0.62, 0.70, k), mix(-0.02, -0.34, k), 0.0), f = vec3(mix(0.93, 1.0, k), FLOOR - 0.045, 0.0); float t = length(q - h), bead = 0.0045 * sin(t * 66.0); return min(min(limb(q, h, n, 0.021, 0.018) - bead, length(q - n) - 0.030), limb(q, n, f, 0.018, 0.013) - 0.0045 * sin(length(q - n) * 60.0)); }
float extra(vec3 p) { float y = p.y - neck(), r = length(p.xz), d = length(vec2(r - 0.095, y - 0.045)) - 0.030; d = min(d, max(r - 0.058, abs(y - 0.06) - 0.09)); float a = atan(p.z, p.x), s = PI / 3.0; a = mod(a, s) - s * 0.5; vec3 q = vec3(r * cos(a), y, r * sin(a)); d = min(d, limb(q, vec3(0.10, 0.045, 0.0), vec3(0.315, -0.095, 0.0), 0.0085, 0.0065)); return min(d, max(r - 0.036, max(p.y - base(), (base() - 0.02 - 0.42 * push()) - p.y))); }
float map(vec3 p) { p = own(p); return min(min(min(head(p), sheath(p)), min(plateB(p), extra(p))), min(legs(p), max(ground(p) * 0.6, length(p.xz) - 1.36))); }
float fade(vec3 p) { p = own(p); return ground(p) < 0.03 || length(p.xz) > 1.33 ? smoothstep(1.24, 0.55, length(p.xz)) : 1.0; }
vec4 look(vec3 p, vec3 n) { p = own(p); float g = ground(p); if (g < 0.012) return vec4(vec3(0.62, 0.42, 0.46), 0.50); if (head(p) < 0.012) return vec4(vec3(0.24, 0.52, 0.86), 1.05); if (legs(p) < 0.004) return vec4(vec3(0.95, 0.62, 0.22), 1.25); return vec4(vec3(0.36, 0.74, 0.62), 1.05); }
`, 1.60),

  kaze: beam(0.55, `${OWN}
/** Mirrored into one sixtieth of a ball, twice over: what is worked out here once stands on all sides. */
vec3 fold(vec3 p) { const vec3 n = vec3(-0.5, -0.8090170, 0.3090170); for (int i = 0; i < 5; i++) { p.xy = abs(p.xy); p -= 2.0 * min(0.0, dot(p, n)) * n; } return p; }
const vec3 FIVE = vec3(0.5257311, 0.0, 0.8506508), THREE = vec3(0.0, 0.3568221, 0.9341724);
/** How far out the surface is in one direction: a star-shaped hill on each of twelve corners, a ditch round it, low hills between. */
float height(vec3 u) { float a = acos(clamp(dot(u, FIVE), -1.0, 1.0)), b = acos(clamp(dot(u, THREE), -1.0, 1.0)), c = acos(clamp(u.z, -1.0, 1.0)); return 0.060 * smoothstep(0.235, 0.120, a) - 0.030 * smoothstep(0.060, 0.0, a) - 0.066 * exp(-pow((a - 0.300) / 0.060, 2.0)) + 0.030 * exp(-pow(b / 0.170, 2.0)) - 0.022 * exp(-pow(c / 0.085, 2.0)) + 0.028 * exp(-pow((a - 0.44) / 0.055, 2.0)); }
float map(vec3 p) { p = own(p); float r = length(p); if (r > 1.22) return r - 1.16; vec3 u = fold(p / r); float d = r - 1.0 - height(u); vec3 q = u * r; float g = grains(q * 17.0), f = grains(q * 34.0 + 5.0); return (d - 0.052 * (0.62 - g) - 0.016 * (0.6 - f)) * 0.72; }
${WHOLE}
vec4 look(vec3 p, vec3 n) { p = own(p); float r = length(p), h = smoothstep(0.93, 1.09, r); vec3 c = h < 0.5 ? mix(vec3(0.16, 0.20, 0.55), vec3(0.20, 0.62, 0.66), h * 2.0) : mix(vec3(0.20, 0.62, 0.66), vec3(0.98, 0.80, 0.34), h * 2.0 - 1.0); return vec4(c, mix(0.42, 1.25, h)); }
`, 1.24),
};
export const mikuroFragment = (slug: string) => `${COMMON}${MIKURO[slug]}`;
