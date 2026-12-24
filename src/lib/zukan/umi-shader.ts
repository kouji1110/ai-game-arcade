/** The specimens of 第2巻「深海」: the same way of drawing as the first volume, but under water, by the light of a lamp. */
import { COMMON, MAIN } from './shader.ts';
export { VERTEX } from './shader.ts';

const WATER = `
uniform float uLamp;  // 1: our lamp is on, 0: off, only what glows by itself
uniform float uKnob;  // a knob of the specimen's own (the cup)
#define SUN vec3(0.35, 0.75, 0.62)
#define T uTime
vec3 lampDir;
/** Dark water with 海の雪: bits of dead things, always falling. */
vec3 water(vec3 rd) {
  vec2 u = rd.xy / max(0.2, abs(rd.z)); vec3 c = mix(vec3(0.0012, 0.0045, 0.010), vec3(0.004, 0.016, 0.030), smoothstep(0.42, 0.0, length(u - vec2(0.05, 0.08)))) * (0.25 + 0.75 * uLamp);
  for (int i = 0; i < 3; i++) { float f = float(i), k = 11.0 + 9.0 * f; vec2 q = u * k + vec2(0.25 * sin(T * 0.13 + f), T * (0.16 + 0.07 * f)) + f * 7.3; vec2 id = floor(q); vec3 h = hash3(vec3(id, f + 3.0)); if (h.z > 0.90) { float d = length(fract(q) - 0.25 - 0.5 * h.xy); c += vec3(0.35, 0.45, 0.50) * smoothstep(0.075, 0.0, d) * (0.10 + 0.5 * h.x) * uLamp; } }
  return c;
}
float cap(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, l = b - a; return length(q - l * clamp(dot(q, l) / dot(l, l), 0.0, 1.0)) - r; }
/** A limb that gets thinner: ra at a, rb at b. */
float limb(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 q = p - a, l = b - a; float h = clamp(dot(q, l) / dot(l, l), 0.0, 1.0); return length(q - l * h) - mix(ra, rb, h); }
vec3 rainbow(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
`;
/** map() is the shape, look() the colour (w: how shiny), glow() its own light, veil() anything see-through over it. */
const BODY = `
vec3 normalAt(vec3 p, float e) { vec2 k = vec2(1, -1) * e; return normalize(k.xyy * map(p + k.xyy) + k.yyx * map(p + k.yyx) + k.yxy * map(p + k.yxy) + k.xxx * map(p + k.xxx)); }
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  float b = dot(ro, rd), q = b * b - dot(ro, ro) + 1.44 * 1.44, t = 1e6; bool hit = false; vec3 back = water(rd), c = back;
  if (q > 0.0) {
    t = max(0.0, -b - sqrt(q)); float end = -b + sqrt(q);
    for (int i = 0; i < 110; i++) { float d = map(ro + rd * t); if (d < 0.0007 * t) { hit = true; break; } t += d * STEP; if (t > end) break; }
  }
  if (hit) {
    vec3 p = ro + rd * t, n = normalAt(p, 0.0013 * t); vec4 m = look(p, n);
    float l = dot(n, sun), dif = max(0.0, l * 0.72 + 0.28), v = max(0.0, dot(n, -rd));
    float open = clamp(0.35 + map(p + n * 0.10) * 6.5, 0.0, 1.0); // corners are darker
    vec3 h = normalize(sun - rd); float shine = pow(max(0.0, dot(n, h)), 34.0) * m.w;
    c = (m.rgb * dif * 1.25 * open + vec3(0.75, 0.88, 0.95) * shine * 0.7 + m.rgb * vec3(0.20, 0.42, 0.55) * pow(1.0 - v, 3.0) * 0.6) * uLamp + glow(p, n) + m.rgb * vec3(0.004, 0.010, 0.016);
    c = mix(back, c, exp(-max(0.0, t - 3.3) * 0.22) * mix(1.0, smoothstep(1.41, 1.12, length(p)), smoothstep(-0.25, -0.5, p.y)));
  } else t = 1e6;
  return veil(c, ro, rd, t, sun);
}
`;
const FACE = `#define FAR 4.6\n`;
const NOVEIL = 'vec3 veil(vec3 c, vec3 ro, vec3 rd, float t, vec3 sun) { return c; }\n';
const DARK = 'vec3 glow(vec3 p, vec3 n) { return vec3(0.0); }\n';
const OWN = 'vec3 own(vec3 p) { p.xz = rot(uTurn) * p.xz; return p; }\n';
const body = (step: number, text: string) => `${FACE}#define STEP ${step.toFixed(2)}\n${WATER}${text}${BODY}`;

export const UMI: Record<string, string> = {
  mendako: body(0.6, `${OWN}
float wave(float a, float r) { return 0.055 * sin(T * 1.6 - r * 3.0) * r * r + 0.03 * sin(a * 8.0) * smoothstep(0.4, 1.0, r); }
float map(vec3 p) {
  p = own(p); p.y -= 0.05 * sin(T * 1.6); float r = length(p.xz), a = atan(p.x, p.z), rim = 0.98 + 0.075 * cos(a * 8.0);
  vec3 q = p; q.y -= wave(a, r); float top = 0.40 * pow(max(0.0, 1.0 - pow(min(r / rim, 1.0), 2.4)), 0.62) + 0.02, d = max(q.y - top + 0.10, -(q.y + 0.13 - 0.05 * r)) * 0.62; d = max(d, (r - rim) * 0.8);
  d = smin(d, egg(p - vec3(0.0, 0.17, -0.02), vec3(0.44, 0.33, 0.42)), 0.14);
  vec3 f = vec3(abs(p.x), p.yz) - vec3(0.42, 0.40, -0.10); f.xy = rot(-0.65 + 0.38 * sin(T * 1.6 + 0.7)) * f.xy; d = smin(d, egg(f - vec3(0.13, 0.0, 0.0), vec3(0.20, 0.035, 0.10)), 0.05);
  d = smin(d, length(vec3(abs(p.x), p.yz) - vec3(0.215, 0.285, 0.335)) - 0.105, 0.05); return d - 0.004 * vn(p * 22.0);
}
vec4 look(vec3 p, vec3 n) { p = own(p); p.y -= 0.05 * sin(T * 1.6); vec3 e = vec3(abs(p.x), p.yz) - vec3(0.215, 0.285, 0.335); float a = atan(p.x, p.z), arm = 0.5 + 0.5 * cos(a * 8.0);
  vec3 c = mix(vec3(0.80, 0.24, 0.13), vec3(0.95, 0.45, 0.24), arm * smoothstep(0.4, 0.95, length(p.xz)) * 0.8) * (0.85 + 0.25 * vn(p * 30.0)); vec3 o = normalize(e); float eye = dot(o, normalize(vec3(0.50, 0.18, 0.85)));
  if (length(e) < 0.125 && eye > 0.62) { c = vec3(0.90, 0.82, 0.62); if (eye > 0.72) c = vec3(0.004); return vec4(c, 1.6); } return vec4(c, 0.35); }
${DARK}${NOVEIL}`),

  ooguchiboya: body(0.6, `${OWN}
float one(vec3 p, float s, float ph) {
  p /= s; p.x += 0.05 * sin(T * 0.5 + ph) * (p.y + 1.0); float stalk = cap(p, vec3(0.0, -1.1, -0.05), vec3(0.0, -0.32, -0.02), 0.066 + 0.012 * vn(p * 6.0) + 0.030 * smoothstep(-0.55, -0.32, p.y));
  vec3 q = p - vec3(0.0, 0.10, 0.0); float gape = 0.52 + 0.16 * sin(T * 0.45 + ph); float shell = abs(egg(q, vec3(0.50, 0.50, 0.46))) - 0.022;
  // The mouth: a wide wedge cut out of the front, with thick lips
  vec3 m = q - vec3(0.0, 0.02, 0.10); float wedge = max(abs(m.y) - max(0.0, m.z + 0.10) * gape * 1.5, -m.z - 0.05); shell = max(shell, -wedge);
  float lip = max(abs(wedge) - 0.02, abs(egg(q, vec3(0.50, 0.50, 0.46))) - 0.035); return min(smin(shell, stalk, 0.10), lip) * s * 0.8;
}
float ground(vec3 p) { return p.y + 0.98 - 0.12 * fbm(p * 2.3); }
float map(vec3 p) { p = own(p); float d = one(p - vec3(-0.08, 0.12, 0.05), 0.92, 0.0); vec3 a = p - vec3(0.72, -0.35, -0.25); a.xz = rot(-0.5) * a.xz; d = min(d, one(a, 0.52, 2.0)); vec3 b = p - vec3(-0.80, -0.42, -0.05); b.xz = rot(0.6) * b.xz; d = min(d, one(b, 0.44, 4.0)); return min(d, max(ground(p) * 0.7, length(p) - 1.38)); }
vec4 look(vec3 p, vec3 n) { p = own(p); if (ground(p) < 0.03) return vec4(vec3(0.20, 0.17, 0.14) * (0.5 + 0.7 * fbm(p * 7.0)), 0.1); float vein = smoothstep(0.35, 0.0, abs(sin(p.x * 26.0 + 2.0 * vn(p * 6.0)))) * 0.25; return vec4(mix(vec3(0.72, 0.84, 0.90), vec3(0.95, 0.80, 0.62), smoothstep(0.1, -0.7, p.y)) * (0.75 + vein), 1.0); }
${DARK}${NOVEIL}`),

  kudakurage: `${FACE}${WATER}
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  // One string, wound in a flat spiral, with a curtain of stinging threads hanging from it. All of it is light passing through.
  vec3 c = water(rd), sum = vec3(0.0); float t = 3.1, s = 3.0 / 84.0; t += s * hash(vec3(gl_FragCoord.xy, 2.0));
  for (int i = 0; i < 84; i++) {
    vec3 p = ro + rd * t; p.xz = rot(uTurn) * p.xz; p.yz = rot(-0.30) * p.yz; float r = length(p.xz), a = atan(p.z, p.x) / (2.0 * PI), pitch = 0.235;
    float y0 = 0.30 + 0.07 * sin(a * 4.0 * PI + T * 0.4) + 0.05 * sin(r * 6.0 - T * 0.5), turn = r / pitch - a, near = floor(turn + 0.5), off = (turn - near) * pitch; float on = smoothstep(0.6, 0.9, near) * smoothstep(5.0, 4.4, near + a);
    float d = length(vec2(off, p.y - y0)), along = (near + a) * r * 26.0, bead = 0.65 + 0.35 * sin(along);
    sum += on * (vec3(1.0, 0.62, 0.30) * exp(-d * d * 5200.0) * 15.0 * bead + vec3(0.75, 0.85, 1.0) * exp(-d * d * 700.0) * 1.6 * (0.4 + 0.6 * bead)) * s;
    float low = y0 - p.y, len = 0.42 + 0.35 * vn(vec3(near * 3.0, a * 30.0, 1.0)); if (low > 0.0 && low < len) { float sway = off + 0.02 * sin(low * 9.0 + along * 0.1 + T); sum += on * vec3(0.55, 0.72, 0.95) * exp(-sway * sway * 2600.0) * (0.3 + 0.7 * smoothstep(0.55, 1.0, sin(along * 1.9))) * (1.0 - low / len) * 2.6 * s; }
    t += s;
  }
  return c + sum * (uLamp + vec3(0.02, 0.07, 0.13));
}`,

  demenigisu: body(0.55, `vec3 own(vec3 p) { p.xz = rot(uTurn + 1.25) * p.xz; p.y -= 0.03 * sin(T * 0.8); return p * 1.08 + vec3(0.0, 0.0, -0.20); }
const vec3 HEAD = vec3(0.0, 0.115, 0.52), CLEAR = vec3(0.235, 0.300, 0.45);
vec3 swim(vec3 p) { p.x += 0.07 * sin(T * 1.6 + p.z * 2.6) * smoothstep(0.3, -1.1, p.z); return p; }
/** Half the height and half the width of the body, from the snout (z 1) to the root of the tail (z -0.92). */
vec2 outline(float z) { float t = clamp((1.0 - z) / 1.92, 0.0, 1.0); float h = 0.40 * pow(sin(PI * pow(t, 0.62)), 0.75) + 0.055 * smoothstep(0.5, 1.0, t); return vec2(h, h * mix(0.62, 0.42, t)); }
float trunk(vec3 p) { vec2 o = max(outline(p.z), vec2(0.02)); vec2 q = vec2(p.x / o.y, (p.y + 0.02 * sin(p.z * 2.0)) / o.x); float d = (length(q) - 1.0) * o.y * 0.8; return max(d, abs(p.z - 0.04) - 0.965); }
/** A thin fin in the plane x = 0, held in by a soft outline. */
float blade(vec3 p, float shape, float thick) { return max(abs(p.x) - thick, shape) * 0.75; }
float tail(vec3 p) { vec3 f = p - vec3(0.0, 0.0, -0.90); float back = -f.z, wide = 0.05 + 0.80 * back - 0.55 * back * back, notch = back - (0.17 + 0.85 * abs(f.y)); return blade(f, max(max(abs(f.y) - wide, notch * 0.7), -back - 0.03), 0.006 + 0.004 * sin(atan(f.y, back + 0.15) * 46.0)); }
float side(vec3 p, vec3 at, float turn, vec2 size) { vec3 g = vec3(abs(p.x), p.yz) - at; g.xy = rot(turn) * g.xy; g.yz = g.zy; vec2 u = vec2(g.x / size.x, (g.y + 0.35 * g.x) / size.y); float a = atan(u.y, u.x + 0.2); return max(abs(g.z) - 0.006 - 0.004 * sin(a * 26.0), (length(u - vec2(0.9, 0.0)) - 0.95) * min(size.x, size.y)) * 0.7; }
float fish(vec3 p) {
  p = swim(p); float d = trunk(p); d = smin(d, egg(p - vec3(0.0, -0.13, 0.86), vec3(0.085, 0.075, 0.20)), 0.09);
  d = max(d, -egg(p - HEAD - vec3(0.0, 0.05, 0.0), CLEAR * vec3(2.6, 0.97, 0.97))); // the head is hollow on top: that part is clear
  d = min(d, tail(p)); vec3 b = p - vec3(0.0, 0.26, -0.52); d = min(d, blade(b, max(max(-b.y - 0.05, b.y - 0.22 + 0.9 * abs(b.z + 0.04)), -1.0), 0.006 + 0.003 * sin(b.z * 90.0 + b.y * 30.0)));
  vec3 e = p - vec3(0.0, -0.24, -0.56); d = min(d, blade(e, max(e.y - 0.05, -e.y - 0.20 + 0.9 * abs(e.z + 0.03)), 0.006 + 0.003 * sin(e.z * 90.0 - e.y * 30.0)));
  d = min(d, side(p, vec3(0.13, -0.13, 0.22), 0.55 + 0.16 * sin(T * 1.2), vec2(0.27, 0.17))); return min(d, side(p, vec3(0.08, -0.30, -0.18), 1.05 + 0.12 * sin(T * 1.2 + 1.0), vec2(0.21, 0.13)));
}
float eyes(vec3 p) { vec3 e = vec3(abs(swim(p).x), p.yz) - vec3(0.092, 0.13, 0.52); return min(cap(e, vec3(0.0, -0.09, 0.0), vec3(0.0, 0.06, 0.0), 0.080), length((e - vec3(0.0, 0.075, 0.0)) * vec3(1.0, 1.15, 1.0)) - 0.088); }
float map(vec3 p) { p = own(p); return min(fish(p) * 0.8, eyes(p)); }
vec4 look(vec3 p, vec3 n) { p = own(p); if (eyes(p) < 0.006) { float up = p.y - 0.19; return up > 0.0 ? vec4(mix(vec3(0.05, 0.50, 0.20), vec3(0.30, 1.0, 0.46), smoothstep(0.0, 0.10, up)), 1.8) : vec4(vec3(0.045, 0.05, 0.045), 1.0); }
  vec3 s = swim(p); if (egg(s - HEAD - vec3(0.0, 0.05, 0.0), CLEAR * vec3(2.6, 0.97, 0.97)) < 0.018) return vec4(vec3(0.115, 0.075, 0.055) * (0.5 + 0.9 * fbm(p * 14.0)), 0.6);
  if (trunk(s) > 0.02) { float ray = 0.5 + 0.5 * sin(atan(s.y, -s.z - 0.6) * 46.0); return vec4(mix(vec3(0.075, 0.062, 0.058), vec3(0.20, 0.17, 0.155), ray * 0.6), 0.5); }
  // Large thin scales, each darker at its hind edge
  vec2 u = vec2(s.z * 17.0, s.y * 17.0); u.y += 0.5 * mod(floor(u.x), 2.0); vec2 f = fract(u) - 0.5; float edge = smoothstep(0.30, 0.52, length(f * vec2(0.9, 1.0) + vec2(0.16, 0.0)));
  vec3 c = mix(vec3(0.135, 0.105, 0.092), vec3(0.030, 0.024, 0.022), edge); c = mix(c, vec3(0.055, 0.045, 0.045), smoothstep(0.42, 0.75, s.z));
  if (length(vec3(abs(s.x), s.yz) - vec3(0.058, -0.082, 1.02)) < 0.030) c = vec3(0.004); if (s.z > 0.93 && abs(s.y + 0.165) < 0.008) c = vec3(0.004); return vec4(c, 1.1 * (1.0 - edge) + 0.2); }
${DARK}
vec3 veil(vec3 c, vec3 ro, vec3 rd, float t, vec3 sun) {
  // The clear dome, level with the back: only its edge and the lamp's reflection show
  vec3 o = own(ro), d = own(ro + rd) - o, q = (o - HEAD - vec3(0.0, 0.05, 0.0)) / CLEAR, e = d / CLEAR; float L = length(d), A = dot(e, e), B = dot(q, e), C = dot(q, q) - 1.0, D = B * B - A * C;
  if (D > 0.0) { float s = (-B - sqrt(D)) / A; if (s < t) { vec3 p = o + d * s, n = normalize((q + e * s) / CLEAR), v3 = -d / L; float low = smoothstep(-0.13, -0.06, p.y); float v = max(0.0, dot(n, v3)); vec3 l = normalize(own(sun) - own(vec3(0.0))); vec3 h = normalize(l + v3);
    c = mix(c, c * 0.92 + (vec3(0.40, 0.60, 0.68) * pow(1.0 - v, 3.0) * 0.50 + vec3(0.010, 0.018, 0.021) + vec3(1.0) * pow(max(0.0, dot(n, h)), 160.0) * 1.5) * uLamp, low); } }
  return c;
}
`),

  gusokumushi: body(0.55, `vec3 own(vec3 p) { p.xz = rot(uTurn + 0.7) * p.xz; p.y += 0.10; return p; }
float shell(vec3 p) { float st = fract(p.z * 3.9 + 0.5), mid = smoothstep(0.98, 0.66, abs(p.z)); vec3 q = p; q.x /= 1.0 + 0.085 * (1.0 - st) * mid; q.z += 0.16 * p.x * p.x * mid; float d = egg(q, vec3(0.56, 0.33, 1.02)); d = max(d, -(p.y + 0.02 + 0.16 * abs(p.x))); return (d - 0.034 * pow(1.0 - st, 1.6) * mid + 0.012) * 0.85; }
float legs(vec3 p) { float d = 1e3; vec3 q = vec3(abs(p.x), p.yz); for (int i = 0; i < 7; i++) { float f = float(i), z = 0.64 - f * 0.19, w = 0.045 * sin(T * 1.3 + f * 1.2 + (p.x > 0.0 ? 1.5 : 0.0)), out1 = 1.0 - 0.10 * abs(f - 3.0) / 3.0, back = (f - 2.0) * 0.045; vec3 a = vec3(0.30, -0.09, z), b = vec3(0.56 * out1, -0.17 + w * 0.3, z - back * 0.6 + w), c = vec3(0.72 * out1, -0.24 + w * 0.5, z - back * 1.3 + w), e = vec3(0.80 * out1, -0.40, z - back * 2.0 + w * 0.6); d = min(d, min(limb(q, a, b, 0.046, 0.032), min(limb(q, b, c, 0.034, 0.022), limb(q, c, e, 0.022, 0.006)))); } return d; }
float map(vec3 p) {
  p = own(p); vec3 q = vec3(abs(p.x), p.yz); float d = shell(p); d = min(d, legs(p)); d = smin(d, egg(p - vec3(0.0, 0.02, 0.88), vec3(0.30, 0.17, 0.20)), 0.05);
  d = min(d, min(limb(q, vec3(0.10, -0.03, 0.98), vec3(0.30, -0.05, 1.12), 0.026, 0.017), limb(q, vec3(0.30, -0.05, 1.12), vec3(0.78, -0.16, 0.80), 0.016, 0.004)));
  vec3 u = q - vec3(0.20, -0.02, -1.0); u.xz = rot(0.45) * u.xz; d = min(d, egg(u, vec3(0.13, 0.03, 0.24))); d = smin(d, egg(p - vec3(0.0, 0.0, -0.98), vec3(0.24, 0.05, 0.28)), 0.04);
  return min(d, max((p.y + 0.42 - 0.03 * fbm(p * 5.0)) * 0.8, length(p) - 1.42));
}
vec4 look(vec3 p, vec3 n) { p = own(p); vec3 q = vec3(abs(p.x), p.yz); if (p.y < -0.375) return vec4(vec3(0.34, 0.31, 0.26) * (0.7 + 0.5 * vn(p * 40.0)), 0.05);
  vec3 e = q - vec3(0.215, 0.05, 0.94); if (length(e * vec3(1.0, 1.5, 1.0)) < 0.085) return vec4(vec3(0.75, 0.80, 0.62) * (0.35 + 0.65 * step(0.3, sin(p.y * 190.0) * sin(p.x * 190.0) + 0.6)), 2.2);
  return vec4(mix(vec3(0.72, 0.62, 0.62), vec3(0.56, 0.48, 0.55), fbm(p * 5.0)) * (0.88 + 0.2 * vn(p * 45.0)), 0.9); }
${DARK}${NOVEIL}`),

  kushikurage: `${FACE}${WATER}
vec3 shot(vec3 ro, vec3 rd, vec3 sun) {
  vec3 c = water(rd), k = vec3(0.66, 0.98, 0.66); mat2 m = rot(uTurn), g = rot(0.24 + 0.05 * sin(T * 0.6)); vec3 o = ro, d = rd; o.xy = g * o.xy; d.xy = g * d.xy; o.xz = m * o.xz; d.xz = m * d.xz; vec3 l = sun; l.xy = g * l.xy; l.xz = m * l.xz;
  vec3 q = o / k, e = d / k; float A = dot(e, e), B = dot(q, e), C = dot(q, q) - 1.0, D = B * B - A * C; if (D < 0.0) return c; D = sqrt(D);
  // Far side first, then the red stomach inside, then the near side: the body itself is clear
  for (int side = 0; side < 2; side++) {
    vec3 p = o + d * ((-B + (side == 0 ? D : -D)) / A), n = normalize(p / (k * k)); float v = abs(dot(n, d)), a = atan(p.x, p.z) / (2.0 * PI) * 8.0, row = abs(fract(a) - 0.5), id = floor(a), y = p.y / k.y;
    if (side == 1) { vec3 s = (o - vec3(0.0, -0.10, 0.0)) / vec3(0.30, 0.50, 0.24), f = d / vec3(0.30, 0.50, 0.24); float a2 = dot(f, f), b2 = dot(s, f), d2 = b2 * b2 - a2 * (dot(s, s) - 1.0); if (d2 > 0.0) { vec3 h = o + d * ((-b2 - sqrt(d2)) / a2), n2 = normalize((h - vec3(0.0, -0.10, 0.0)) / vec3(0.09, 0.25, 0.058)); float w = vn(h * 9.0); c = mix(c, vec3(0.62, 0.035, 0.03) * (0.25 + 0.9 * max(0.0, dot(n2, l))) * (0.6 + 0.7 * w) * uLamp, 0.55 + 0.42 * smoothstep(0.0, 0.05, d2)); } }
    float edge = pow(1.0 - v, 2.4); c += vec3(0.42, 0.62, 0.72) * edge * 0.42 * uLamp + vec3(0.015, 0.024, 0.028) * uLamp;
    float width = 0.085 * sqrt(max(0.0, 1.0 - y * y)) + 0.02, comb = smoothstep(width, width * 0.6, row) * smoothstep(0.95, 0.80, abs(y)); float plate = 0.45 + 0.55 * smoothstep(-0.2, 0.7, sin(y * 150.0)), run = y * 2.2 + T * 0.55 + id * 0.137;
    float beat = 0.30 + 0.70 * pow(0.5 + 0.5 * sin(y * 13.0 + T * 3.2 + id), 2.0); vec3 hue = rainbow(run); c += comb * plate * (hue * 1.35 * beat + vec3(0.10)) * uLamp * (side == 0 ? 0.35 : 1.0);
    // With the lamp off, a faint light of its own runs along the rows
    c += comb * vec3(0.05, 0.42, 0.75) * pow(0.5 + 0.5 * sin(y * 5.0 - T * 2.0 + id * 0.8), 6.0) * (1.0 - uLamp) * (side == 0 ? 0.3 : 0.9); c += pow(max(0.0, dot(side == 0 ? -n : n, normalize(l - d))), 70.0) * 0.8 * uLamp * float(side);
  }
  return c;
}`,

  kairoudouketsu: body(0.55, `${OWN}
float bend(float y) { return 0.10 * sin(y * 1.4 + 0.5); }
/** Threads of glass, crossed four ways, on a tube that widens upwards. */
float net(vec3 p, out float r) { p.x -= bend(p.y); r = length(p.xz); float R = 0.24 + 0.085 * smoothstep(-1.0, 0.9, p.y) , a = atan(p.x, p.z) / (2.0 * PI) * 20.0, y = p.y * 9.6; float cell = 2.0 * PI * R / 20.0;
  float v = abs(fract(a) - 0.5) * cell, h = abs(fract(y) - 0.5) / 9.6, x1 = abs(fract((a + y) * 0.5) - 0.5) * cell * 1.41, x2 = abs(fract((a - y) * 0.5) - 0.5) * cell * 1.41; float line = min(min(v, h), min(x1, x2) + 0.004), out1 = abs(r - R);
  float ridge = abs(fract((a * 0.15 + y * 0.16)) - 0.5) / 0.16 / 9.6; float d = length(vec2(out1, line)) - 0.0085; d = min(d, length(vec2(r - R - 0.022, ridge)) - 0.013); d = max(d, 0.40 - length(vec2((a + 1.4) * cell, (p.y - 0.09) * 0.50)) * 1.55); return max(d, abs(p.y) - 0.98); }
/** A shrimp, head to the right: a bent body in rings, a fan at the tail, two claws, feelers, thin legs. */
float prawn(vec3 p) {
  float d = egg(p - vec3(0.045, 0.012, 0.0), vec3(0.062, 0.034, 0.030)), a = 2.3; vec3 at = vec3(-0.005, 0.014, 0.0);
  for (int i = 0; i < 5; i++) { float f = float(i); d = smin(d, length((p - at) * vec3(1.0, 1.0, 1.1)) - (0.031 - 0.0035 * f), 0.006); a += 0.30; at += 0.030 * vec3(cos(a + 0.55), -sin(a + 0.55) * 0.55 + 0.012, 0.0); }
  vec3 z = vec3(p.xy, abs(p.z)); d = min(d, egg(z - at - vec3(-0.012, -0.012, 0.012), vec3(0.030, 0.006, 0.014)));
  d = min(d, limb(z, vec3(0.085, 0.0, 0.016), vec3(0.135, -0.030, 0.034), 0.006, 0.005)); d = min(d, limb(z, vec3(0.135, -0.030, 0.034), vec3(0.185, -0.010, 0.026), 0.012, 0.003));
  d = min(d, limb(z, vec3(0.10, 0.018, 0.008), vec3(0.20, 0.085, 0.045), 0.003, 0.0012)); for (int i = 0; i < 3; i++) { float f = float(i); d = min(d, limb(z, vec3(0.055 - 0.026 * f, -0.012, 0.014), vec3(0.070 - 0.040 * f, -0.062, 0.030), 0.0045, 0.002)); }
  return min(d, length(z - vec3(0.088, 0.026, 0.017)) - 0.008);
}
float two(vec3 p) { p.x -= bend(p.y); p.xz = rot(-0.40) * p.xz; vec3 a = p - vec3(-0.05, 0.25 + 0.02 * sin(T * 0.9), 0.07), b = p - vec3(0.04, -0.07 + 0.02 * sin(T * 1.1), 0.05); b.x = -b.x; a.xy = rot(-0.25) * a.xy; return min(prawn(a / 1.60) * 1.60, prawn(b / 1.30) * 1.30); }
float map(vec3 p) { p = own(p); float r, d = net(p, r); d = min(d, two(p)); vec3 q = p; q.x -= bend(0.98); d = min(d, max(max(abs(q.y - 0.98 - 0.05 * (1.0 - r * r * 9.0)) - 0.010, r - 0.325), 0.012 - length(vec2(abs(fract(p.x * 9.0) - 0.5), abs(fract(p.z * 9.0) - 0.5))) / 9.0 + 0.030));
  float a = atan(p.x, p.z); if (p.y < -0.80) { vec3 u = p; u.x -= bend(-0.98); float rr = length(u.xz), w = 0.17 + 0.17 * (-0.95 - p.y); d = min(d, max(max(abs(rr - w - 0.02 * vn(vec3(a * 14.0, p.y * 3.0, 0.0))) - 0.012, abs(fract(a * 14.0) - 0.5) / 14.0 * rr * 2.0 - 0.006), -p.y - 1.30) * 0.7); }
  return min(d, max((p.y + 1.18 - 0.05 * fbm(p * 4.0)) * 0.7, length(p) - 1.42)); }
vec4 look(vec3 p, vec3 n) { p = own(p); if (two(p) < 0.004) return vec4(mix(vec3(0.95, 0.34, 0.22), vec3(1.0, 0.70, 0.58), vn(p * vec3(46.0, 20.0, 20.0))), 1.3); if (p.y < -1.12) return vec4(vec3(0.27, 0.24, 0.21) * (0.6 + 0.6 * fbm(p * 9.0)), 0.05); return vec4(vec3(0.86, 0.95, 1.0), 1.5); }
${DARK}${NOVEIL}`),

  chouchinankou: body(0.55, `vec3 own(vec3 p) { p.xz = rot(uTurn + 1.05) * p.xz; p.y -= 0.03 * sin(T * 0.7); return p * 1.10 - vec3(0.0, 0.06, 0.12); }
vec3 lure() { return vec3(0.03 * sin(T * 1.1), 0.72 + 0.03 * sin(T * 0.9), 0.98); }
/** Long thin teeth, one by one, along a jaw: an oval of half-widths w round the middle line. */
float teeth(vec3 p, vec2 w, float up) { p.y *= up; float n = 11.0, a = atan(p.x / w.x, p.z / w.y) * n / PI, d = 1e3; for (int k = 0; k < 2; k++) { float id = floor(a) + float(k), c = id * PI / n; if (abs(c) > 1.75) continue; float len = 0.10 + 0.17 * hash(vec3(id, up + 2.0, 1.0)); vec3 b = vec3(sin(c) * w.x, -0.02, cos(c) * w.y); d = min(d, limb(p, b, b + vec3(-0.05 * sin(c), len, -0.05 * cos(c)), 0.021, 0.003)); } return d; }
float jaws(vec3 p) { return min(teeth(p - vec3(0.0, -0.185, 0.36), vec2(0.42, 0.47), 1.0), teeth(p - vec3(0.0, 0.215, 0.02), vec2(0.48, 0.55), -1.0)); }
float map(vec3 p) {
  p = own(p); float d = egg(p - vec3(0.0, 0.0, -0.12), vec3(0.58, 0.60, 0.74)); d = smin(d, egg(p - vec3(0.0, 0.0, -0.80), vec3(0.17, 0.22, 0.34)), 0.20);
  d = smin(d, egg(p - vec3(0.0, -0.32, 0.36), vec3(0.52, 0.22, 0.54)), 0.10); vec3 m = p - vec3(0.0, -0.02, 0.46); d = max(d, -egg(m, vec3(0.50, 0.29, 0.62))); // mouth
  d -= 0.018 * (fbm(p * 7.0) - 0.4); d = min(d, jaws(p) * 0.8);
  vec3 l = lure(); d = min(d, min(cap(p, vec3(0.0, 0.52, 0.18), vec3(0.0, 0.86, 0.48), 0.017), cap(p, vec3(0.0, 0.86, 0.48), l + vec3(0.0, 0.05, -0.04), 0.013))); d = min(d, length(p - l) - 0.062);
  vec3 f = p - vec3(0.0, 0.02, -1.16); d = min(d, max(egg(f, vec3(0.018, 0.30, 0.24)), 0.0)); vec3 g = vec3(abs(p.x), p.yz) - vec3(0.52, -0.08, -0.42); g.xz = rot(-0.6) * g.xz; d = min(d, egg(g, vec3(0.018, 0.15, 0.16))); d = min(d, egg(p - vec3(0.0, 0.50, -0.66), vec3(0.015, 0.20, 0.20)));
  return min(d, length(vec3(abs(p.x), p.yz) - vec3(0.36, 0.29, 0.34)) - 0.055);
}
vec4 look(vec3 p, vec3 n) { p = own(p); if (jaws(p) < 0.005) return vec4(vec3(0.70, 0.78, 0.78), 1.4); if (length(p - lure()) < 0.07) return vec4(vec3(0.6, 0.95, 1.0), 0.5); if (length(vec3(abs(p.x), p.yz) - vec3(0.36, 0.29, 0.34)) < 0.062) return vec4(dot(normalize(vec3(abs(p.x), p.yz) - vec3(0.36, 0.29, 0.34)), normalize(vec3(0.8, 0.1, 0.6))) > 0.80 ? vec3(0.01) : vec3(0.35, 0.50, 0.55), 2.0);
  if (egg(p - vec3(0.0, -0.02, 0.46), vec3(0.50, 0.29, 0.62)) < 0.02) return vec4(vec3(0.075, 0.03, 0.03), 0.4); return vec4(vec3(0.105, 0.075, 0.065) * (0.6 + 0.9 * fbm(p * 11.0)), 0.55); }
/** The lure is a lamp: it lights the fish's own face. */
vec3 glow(vec3 p, vec3 n) { vec3 q = own(p), l = lure(), d = l - q; float r2 = dot(d, d); if (r2 < 0.0055) return vec3(0.55, 1.5, 1.7); vec3 m = (own(p + n) - q) / 1.10; return look(p, n).rgb * vec3(0.35, 0.95, 1.1) * max(0.0, dot(m, normalize(d))) * 0.55 / (0.08 + r2); }
vec3 veil(vec3 c, vec3 ro, vec3 rd, float t, vec3 sun) { vec3 o = own(ro), d = own(ro + rd) - o, l = lure() - o; float m = dot(l, d) / 1.21, r2 = dot(l, l) - m * m * 1.21; return c + (m < t + 0.15 ? vec3(0.10, 0.62, 0.78) * (0.0022 / (0.0035 + r2) + 0.16 * exp(-r2 * 14.0)) : vec3(0.0)); }
`),

  scalyfoot: body(0.5, `vec3 own(vec3 p) { p.xz = rot(uTurn + 0.5) * p.xz; p.y += 0.12; return p; }
float shell(vec3 p) { p -= vec3(-0.12, 0.34, -0.12); p /= 1.28; float d = 1e3, a = -1.1, q = 1.0; for (int i = 0; i < 30; i++) { vec3 c = vec3(0.08 - 0.46 * (1.0 - q), q * 0.24 * sin(a), q * 0.27 * cos(a)); d = smin(d, length((p - c) * vec3(1.0, 1.0, 0.94)) - 0.275 * q, 0.03 * q); a += 0.42; q *= 0.925; } return d - 0.0022 * sin(atan(p.y, p.z) * 64.0); }
/** Overlapping scales, row by row. */
float scales(vec3 p, out float s) { float d = egg(p - vec3(0.0, -0.18, 0.10), vec3(0.52, 0.24, 0.92)); float a = atan(p.y + 0.30, p.x) * 5.2, z = p.z * 8.6; vec2 u = vec2(a + 0.5 * mod(floor(z), 2.0), z); vec2 f = fract(u) - vec2(0.5, 0.0); s = 1.0 - f.y; float tip = smoothstep(0.62, 0.40, length(vec2(f.x, f.y * 0.55))); return d - 0.050 * s * tip - 0.01; }
float map(vec3 p) { p = own(p); float s, d = scales(p, s) * 0.7; d = max(d, -(p.y + 0.38)); d = min(d, shell(p)); vec3 q = vec3(abs(p.x), p.yz); d = smin(d, egg(p - vec3(0.0, -0.10, 0.96), vec3(0.16, 0.12, 0.18)), 0.06); d = min(d, cap(q, vec3(0.09, -0.06, 1.02), vec3(0.24, 0.04, 1.26 + 0.02 * sin(T)), 0.022)); return min(d, max((p.y + 0.40 - 0.10 * fbm(p * 3.0)) * 0.7, length(p) - 1.42)); }
vec4 look(vec3 p, vec3 n) { p = own(p); float s; if (shell(p) < 0.006) return vec4(mix(vec3(0.055, 0.042, 0.036), vec3(0.30, 0.20, 0.11), smoothstep(0.35, 0.75, fbm(p * vec3(9.0, 5.0, 5.0)))), 1.5); if (scales(p, s) < 0.02 && p.y > -0.375) return vec4(mix(vec3(0.022, 0.022, 0.026), vec3(0.17, 0.145, 0.10), s * s * s), 2.6); if (p.z > 0.80 && p.y > -0.3) return vec4(vec3(0.72, 0.28, 0.22), 0.8); return vec4(vec3(0.10, 0.09, 0.085) * (0.5 + 1.0 * fbm(p * 8.0)), 0.3); }
${DARK}${NOVEIL}`),

  haorimushi: body(0.55, `${OWN}
vec3 root(float f) { vec3 h = hash3(vec3(f, 3.0, 7.0)); float a = f * 2.4, r = 0.17 * sqrt(f); return vec3(cos(a) * r, -1.05, sin(a) * r); }
vec3 tip(float f) { vec3 h = hash3(vec3(f, 5.0, 2.0)), b = root(f); return vec3(b.x * 1.65 + (h.x - 0.5) * 0.2, -0.10 + 0.72 * h.y - 0.10 * length(b.xz), b.z * 1.65 + (h.z - 0.5) * 0.2) + 0.018 * vec3(sin(T + f), 0.0, cos(T * 0.8 + f * 2.0)); }
/** No tube grows straight. */
vec3 bent(vec3 p, float f) { p.xz += 0.055 * vec2(sin(p.y * 4.1 + f * 2.3), cos(p.y * 3.4 + f * 1.7)); return p; }
float tubes(vec3 p, out float id) { float d = 1e3; id = 0.0; for (int i = 0; i < 17; i++) { float f = float(i); vec3 a = root(f), b = tip(f), w = bent(p, f); float k = 0.9 * cap(w, a, b, 0.047 + 0.0008 * sin(dot(p, normalize(b - a)) * 95.0) + 0.006 * vn(vec3(dot(p, normalize(b - a)) * 7.0, f, 0.0))); if (k < d) { d = k; id = f; } } return d; }
float plumes(vec3 p) { float d = 1e3; for (int i = 0; i < 17; i++) { float f = float(i); vec3 a = root(f), b = tip(f), u = normalize(b - a), q = bent(p, f) - b - u * 0.13; if (dot(q, q) > 0.12) { d = min(d, length(q) - 0.20); continue; } float y = dot(q, u); vec3 s = normalize(cross(u, vec3(sin(f), 0.0, cos(f)))); float x = dot(q, s), z = dot(q, cross(u, s)); float open = 0.098 * (1.0 + 0.10 * sin(T * 0.7 + f)); vec3 v = vec3(x, y, z); float blade2 = egg(v, vec3(open * (1.0 + 1.6 * y), 0.185, 0.044)); blade2 += 0.0035 * sin((y + abs(x) * 0.9) * 230.0) + 0.010 * smoothstep(0.012, 0.0, abs(x)); d = min(d, blade2); d = min(d, max(length(vec2(x, z)) - 0.055, abs(y + 0.135) - 0.030)); } return d; }
float map(vec3 p) { p = own(p); float id, d = tubes(p, id); d = min(d, plumes(p) * 0.8); return min(d, max((p.y + 1.0 - 0.16 * fbm(p * 2.6)) * 0.7, length(p) - 1.42)); }
vec4 look(vec3 p, vec3 n) { p = own(p); float id; float tube = tubes(p, id); if (plumes(p) < 0.006 && tube > -0.02) { vec3 a = root(id), b = tip(id), u = normalize(b - a); float y = dot(bent(p, id) - b - u * 0.13, u); if (y < -0.10) return vec4(vec3(0.86, 0.52, 0.46), 0.9); return vec4(mix(vec3(0.46, 0.012, 0.018), vec3(0.88, 0.085, 0.06), smoothstep(-0.12, 0.12, y)) * (0.72 + 0.5 * vn(p * 60.0)), 1.1); } if (tube < 0.008) return vec4(vec3(0.86, 0.84, 0.78) * (0.72 + 0.35 * hash(vec3(id, 1.0, 1.0))) * mix(0.55, 1.0, smoothstep(-1.0, -0.3, p.y)), 0.7); return vec4(vec3(0.085, 0.08, 0.08) * (0.5 + fbm(p * 8.0)), 0.3); }
${DARK}${NOVEIL}`),

  smoker: body(0.55, `${OWN}
float pipe(vec3 p, vec3 c, float h, float w) { vec3 q = p - c; q.x += 0.05 * sin(q.y * 5.0 + c.x * 9.0); float r = length(q.xz), k = w * (1.25 - 0.45 * smoothstep(-1.0, h, q.y)) + 0.05 * (fbm(p * vec3(6.0, 3.5, 6.0)) - 0.5) * 2.2; float d = max(r - k, q.y - h); return max(d, -max(r - k * 0.45, h - 0.16 - q.y)) * 0.75; }
float map(vec3 p) { p = own(p); float d = pipe(p, vec3(0.0, 0.0, 0.0), 0.02, 0.20); d = min(d, pipe(p, vec3(-0.42, 0.0, 0.12), -0.36, 0.15)); d = min(d, pipe(p, vec3(0.38, 0.0, -0.16), -0.24, 0.13)); d = smin(d, max((p.y + 0.86 - 0.36 * exp(-dot(p.xz, p.xz) * 2.2) - 0.16 * fbm(p * 3.0)) * 0.6, length(p) - 1.40), 0.10); return d - 0.012 * fbm(p * 17.0); }
vec4 look(vec3 p, vec3 n) { p = own(p); float r = fbm(p * 4.0); vec3 c = mix(vec3(0.16, 0.13, 0.11), vec3(0.42, 0.24, 0.12), smoothstep(0.42, 0.68, r)); c = mix(c, vec3(0.62, 0.60, 0.52), smoothstep(0.60, 0.80, fbm(p * 7.0 + 4.0))); return vec4(c * (0.6 + 0.7 * vn(p * 24.0)), 0.4); }
${DARK}
/** Hot water with metal in it, turning black where it meets the cold. */
float smoke(vec3 p, vec3 c, float w) { vec3 q = p - c; if (q.y < 0.0) return 0.0; q.xz += 0.10 * vec2(sin(q.y * 4.0 - T * 1.3), cos(q.y * 3.3 - T * 1.1)) * q.y; float r = length(q.xz), k = w + 0.26 * q.y; float n = fbm(vec3(q.x * 5.0, q.y * 3.6 - T * 1.5, q.z * 5.0) + c); return smoothstep(k, k * 0.25, r + (n - 0.5) * 0.34 * (0.3 + q.y)) * smoothstep(0.30, 0.62, n + 0.16) * smoothstep(1.5, 0.7, q.y); }
vec3 veil(vec3 c, vec3 ro, vec3 rd, float t, vec3 sun) {
  vec3 g = cross(vec3(0.0, 0.42, 0.0) - ro, rd); if (t > 1e5) c += vec3(0.075, 0.135, 0.155) * exp(-dot(g, g) * 1.5) * uLamp; float s = 2.9 / 46.0, u = 3.15 + s * hash(vec3(gl_FragCoord.xy, 3.0)), T1 = 1.0; vec3 sum = vec3(0.0);
  for (int i = 0; i < 46; i++) { if (u > t || T1 < 0.02) break; vec3 p = own(ro + rd * u); float d = smoke(p, vec3(0.0, -0.02, 0.0), 0.085) + smoke(p, vec3(-0.42, -0.40, 0.12), 0.06) + smoke(p, vec3(0.38, -0.28, -0.16), 0.05); if (d > 0.01) { float e = smoke(own(ro + rd * u + sun * 0.12), vec3(0.0, -0.02, 0.0), 0.085); float a = 1.0 - exp(-d * s * 17.0); sum += T1 * a * vec3(0.030, 0.027, 0.026) * (0.10 + 1.0 * exp(-e * 2.6)) * uLamp; T1 *= 1.0 - a; } u += s; }
  return c * T1 + sum;
}
`),

  cup: body(0.6, `// It only swings: neither cup may hide the other.
vec3 own(vec3 p) { p.xz = rot(0.42 * sin(uTurn)) * p.xz; return p; }
float beads(vec3 p) { vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z); vec3 r = g + hash3(i + g) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
/** A foam cup, h = 1 as it was. Every side shrinks alike, so it keeps its shape. */
float cup(vec3 p, float s) { p /= s; p.y += 0.0; float r = length(p.xz), R = 0.36 + 0.115 * (p.y + 0.62) / 1.24; float d = max(abs(r - R) - 0.026 / pow(s, 0.6), abs(p.y) - 0.62); d = min(d, max(r - 0.36, abs(p.y + 0.585) - 0.035)); d = min(d, length(vec2(r - 0.478, p.y - 0.62)) - 0.036 / pow(s, 0.5)); return d * s * 0.95; }
float size() { return mix(1.0, 0.4815, uKnob); }
float map(vec3 p) { p = own(p); float s = size(); float a = cup(p - vec3(-0.52, -0.16, 0.0), 1.0), b = cup(p - vec3(0.52, -0.78 + 0.62 * s, 0.0), s); return min(min(a, b), max(p.y + 0.78, length(p) - 1.42)); }
vec4 look(vec3 p, vec3 n) { p = own(p); if (p.y < -0.775) return vec4(vec3(0.16, 0.20, 0.23), 0.4); float s = p.x > 0.0 ? size() : 1.0; vec3 q = p - (p.x > 0.0 ? vec3(0.52, -0.78 + 0.62 * s, 0.0) : vec3(-0.52, -0.16, 0.0)); float b = beads(q / s * 15.0); vec3 c = vec3(0.93, 0.93, 0.90) * mix(0.80, 1.0, smoothstep(0.0, 0.16, b));
  // A yellow band drawn on both, to show how much smaller it got
  float y = q.y / s; if (abs(y) < 0.12) c = mix(c, vec3(1.0, 0.80, 0.0), 0.92); return vec4(c, mix(0.25, 0.8, p.x > 0.0 ? uKnob : 0.0)); }
${DARK}${NOVEIL}`),
};
export const umiFragment = (slug: string) => `${COMMON}${UMI[slug]}${MAIN}`;
