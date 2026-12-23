/** The specimens of 第2巻「深海」: the same way of drawing as the first volume, but under water, by the light of a lamp. */
import { COMMON, MAIN } from './shader.ts';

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
  d = smin(d, length(vec3(abs(p.x), p.yz) - vec3(0.225, 0.25, 0.33)) - 0.105, 0.05); return d - 0.004 * vn(p * 22.0);
}
vec4 look(vec3 p, vec3 n) { p = own(p); p.y -= 0.05 * sin(T * 1.6); vec3 e = vec3(abs(p.x), p.yz) - vec3(0.225, 0.25, 0.33); float a = atan(p.x, p.z), arm = 0.5 + 0.5 * cos(a * 8.0);
  vec3 c = mix(vec3(0.80, 0.24, 0.13), vec3(0.95, 0.45, 0.24), arm * smoothstep(0.4, 0.95, length(p.xz)) * 0.8) * (0.85 + 0.25 * vn(p * 30.0)); vec3 o = normalize(e); float eye = dot(o, normalize(vec3(0.50, 0.18, 0.85)));
  if (length(e) < 0.125 && eye > 0.62) { c = vec3(0.90, 0.82, 0.62); if (eye > 0.80) c = vec3(0.01); return vec4(c, 1.6); } return vec4(c, 0.35); }
${DARK}${NOVEIL}`),

  ooguchiboya: body(0.6, `${OWN}
float one(vec3 p, float s, float ph) {
  p /= s; p.x += 0.05 * sin(T * 0.5 + ph) * (p.y + 1.0); float stalk = cap(p, vec3(0.0, -1.1, -0.05), vec3(0.0, -0.32, -0.02), 0.075 + 0.02 * sin(p.y * 40.0) * 0.3);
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

  demenigisu: body(0.6, `vec3 own(vec3 p) { p.xz = rot(uTurn + 1.9) * p.xz; p.y -= 0.03 * sin(T * 0.8); return p * 1.0; }
const vec3 HEAD = vec3(0.0, 0.10, 0.50);
float fish(vec3 p) { float sway = 0.05 * sin(T * 1.7 + p.z * 3.0) * smoothstep(0.2, -1.0, p.z); p.x += sway; float d = egg(p - vec3(0.0, 0.0, 0.05), vec3(0.27, 0.36, 0.88)); d = smin(d, egg(p - vec3(0.0, -0.12, 0.74), vec3(0.17, 0.15, 0.30)), 0.10);
  // The head is hollow on top: that part is clear
  d = max(d, -egg(p - HEAD - vec3(0.0, 0.10, 0.0), vec3(0.262, 0.32, 0.43)));
  vec3 f = p - vec3(0.0, 0.02, -1.02); d = smin(d, max(abs(f.x) - 0.008 - 0.004 * sin(atan(f.y, -f.z + 0.12) * 40.0), max(length(f - vec3(0.0, 0.0, 0.10)) - 0.40, 0.17 - length(f - vec3(0.0, 0.0, -0.40)))) * 0.7, 0.05); d = max(d, f.z < 0.2 ? abs(f.y) - 0.33 + f.z * 0.55 : -1.0);
  vec3 g = vec3(abs(p.x), p.yz) - vec3(0.24, -0.10, 0.10); g.xy = rot(0.7 + 0.18 * sin(T * 1.2)) * g.xy; d = min(d, egg(g - vec3(0.27, 0.0, -0.10), vec3(0.34, 0.012, 0.20))); vec3 v = vec3(abs(p.x), p.yz) - vec3(0.10, -0.32, -0.25); v.xy = rot(1.1) * v.xy; d = min(d, egg(v - vec3(0.20, 0.0, -0.10), vec3(0.26, 0.012, 0.17)));
  return min(d, egg(p - vec3(0.0, 0.36, -0.42), vec3(0.012, 0.17, 0.22))); }
float eyes(vec3 p) { vec3 e = vec3(abs(p.x), p.yz) - vec3(0.105, 0.16, 0.50); return min(cap(e, vec3(0.0, -0.05, 0.0), vec3(0.0, 0.09, 0.0), 0.088), length(e - vec3(0.0, 0.11, 0.0)) - 0.100); }
float map(vec3 p) { p = own(p); return min(fish(p) * 0.85, eyes(p)); }
vec4 look(vec3 p, vec3 n) { p = own(p); if (eyes(p) < 0.006) { float up = p.y - 0.255; return up > 0.012 ? vec4(vec3(0.16, 0.95, 0.42), 1.6) : vec4(vec3(0.10, 0.12, 0.10), 0.8); }
  float inside = egg(p - HEAD - vec3(0.0, 0.10, 0.0), vec3(0.262, 0.32, 0.43)); if (inside < 0.02) return vec4(vec3(0.20, 0.15, 0.12) * (0.6 + 0.8 * vn(p * 18.0)), 0.5);
  float sc = 0.8 + 0.3 * sin(p.z * 60.0 + sin(p.y * 60.0)); vec3 c = mix(vec3(0.060, 0.050, 0.046), vec3(0.15, 0.125, 0.115), sc * 0.5); if (length(vec3(abs(p.x), p.yz) - vec3(0.10, -0.09, 0.985)) < 0.030) c = vec3(0.0); return vec4(c, 0.8); }
${DARK}
vec3 veil(vec3 c, vec3 ro, vec3 rd, float t, vec3 sun) {
  // The clear dome: only its edge and the lamp's reflection show
  vec3 o = own(ro), d = own(ro + rd) - o, k = vec3(0.265, 0.34, 0.45), q = (o - HEAD - vec3(0.0, 0.03, 0.0)) / k, e = d / k; float A = dot(e, e), B = dot(q, e), C = dot(q, q) - 1.0, D = B * B - A * C;
  if (D > 0.0) { float s = (-B - sqrt(D)) / A; if (s < t) { vec3 p = o + d * s, n = normalize((q + e * s) / k); if (p.y > -0.04) { float v = max(0.0, dot(n, -d)); vec3 l = own(sun + vec3(0.0)); l = normalize(l - own(vec3(0.0))); c = c * (0.90) + (vec3(0.45, 0.66, 0.74) * pow(1.0 - v, 2.6) * 0.55 + vec3(0.02, 0.035, 0.04) + vec3(1.0) * pow(max(0.0, dot(n, normalize(l - d))), 90.0) * 1.3) * uLamp; } } }
  return c;
}
`),

  gusokumushi: body(0.55, `vec3 own(vec3 p) { p.xz = rot(uTurn + 0.7) * p.xz; p.y += 0.10; return p; }
float shell(vec3 p) { float z = p.z; float k = 7.2, st = fract(z * k * 0.5 + 0.5); float d = egg(p, vec3(0.52, 0.36, 1.02)); d = max(d, -(p.y + 0.06 + 0.10 * abs(p.x))); return d - 0.030 * (1.0 - st) * smoothstep(0.98, 0.70, abs(z)) + 0.012; }
float legs(vec3 p) { float d = 1e3; vec3 q = vec3(abs(p.x), p.yz); for (int i = 0; i < 7; i++) { float f = float(i), z = 0.62 - f * 0.185, w = 0.05 * sin(T * 1.3 + f * 1.2 + (p.x > 0.0 ? 1.5 : 0.0)); vec3 a = vec3(0.26, -0.08, z), b = vec3(0.60, -0.05 + w * 0.6, z + 0.05 - f * 0.03 + w), c = vec3(0.70, -0.38, z + 0.02 - f * 0.05 + w); d = min(d, min(cap(q, a, b, 0.036), cap(q, b, c, 0.024))); } return d; }
float map(vec3 p) {
  p = own(p); vec3 q = vec3(abs(p.x), p.yz); float d = shell(p); d = min(d, legs(p)); d = smin(d, egg(p - vec3(0.0, 0.02, 0.88), vec3(0.30, 0.17, 0.20)), 0.05);
  d = min(d, min(cap(q, vec3(0.10, 0.0, 1.02), vec3(0.30, 0.02, 1.16), 0.020), cap(q, vec3(0.30, 0.02, 1.16), vec3(0.62, -0.02, 0.98), 0.012)));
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
  float ridge = abs(fract((a * 0.15 + y * 0.16)) - 0.5) / 0.16 / 9.6; float d = length(vec2(out1, line)) - 0.0085; d = min(d, length(vec2(r - R - 0.022, ridge)) - 0.013); return max(d, abs(p.y) - 0.98); }
float prawn(vec3 p) { float d = cap(p, vec3(-0.09, 0.0, 0.0), vec3(0.03, 0.035, 0.0), 0.034); d = smin(d, cap(p, vec3(-0.09, 0.0, 0.0), vec3(-0.13, -0.07, 0.0), 0.020), 0.02); d = min(d, cap(p, vec3(0.05, 0.04, 0.0), vec3(0.17, -0.04, 0.05), 0.010)); return min(d, cap(p, vec3(0.05, 0.05, 0.0), vec3(0.16, 0.13, -0.04), 0.005)); }
float two(vec3 p) { p.x -= bend(p.y); vec3 a = p - vec3(0.02, 0.28 + 0.02 * sin(T * 0.9), 0.04), b = p - vec3(-0.02, -0.12 + 0.02 * sin(T * 1.1), -0.02); b.x = -b.x; return min(prawn(a), prawn(b * 1.15) / 1.15); }
float map(vec3 p) { p = own(p); float r, d = net(p, r); d = min(d, two(p)); vec3 q = p; q.x -= bend(0.98); d = min(d, max(max(abs(q.y - 0.98 - 0.05 * (1.0 - r * r * 9.0)) - 0.010, r - 0.325), 0.012 - length(vec2(abs(fract(p.x * 9.0) - 0.5), abs(fract(p.z * 9.0) - 0.5))) / 9.0 + 0.030));
  float a = atan(p.x, p.z); if (p.y < -0.80) { vec3 u = p; u.x -= bend(-0.98); float rr = length(u.xz), w = 0.17 + 0.17 * (-0.95 - p.y); d = min(d, max(max(abs(rr - w - 0.02 * vn(vec3(a * 14.0, p.y * 3.0, 0.0))) - 0.012, abs(fract(a * 14.0) - 0.5) / 14.0 * rr * 2.0 - 0.006), -p.y - 1.30) * 0.7); }
  return min(d, max((p.y + 1.18 - 0.05 * fbm(p * 4.0)) * 0.7, length(p) - 1.42)); }
vec4 look(vec3 p, vec3 n) { p = own(p); if (two(p) < 0.004) return vec4(vec3(1.0, 0.52, 0.40), 1.2); if (p.y < -1.12) return vec4(vec3(0.27, 0.24, 0.21) * (0.6 + 0.6 * fbm(p * 9.0)), 0.05); return vec4(vec3(0.86, 0.95, 1.0), 1.5); }
${DARK}${NOVEIL}`),

  chouchinankou: body(0.55, `vec3 own(vec3 p) { p.xz = rot(uTurn + 1.05) * p.xz; p.y -= 0.03 * sin(T * 0.7); return p; }
vec3 lure() { return vec3(0.03 * sin(T * 1.1), 0.72 + 0.03 * sin(T * 0.9), 0.98); }
float teeth(vec3 p, float up) { float a = atan(p.x, p.z), n = 17.0, id = floor(a * n / PI + 0.5), c = id * PI / n; if (abs(c) > 0.95) return 1e3; float len = (0.13 + 0.17 * hash(vec3(id, up, 1.0))); vec3 b = vec3(sin(c) * 0.46, 0.0, cos(c) * 0.68); vec3 q = p - b; q.y *= up; float t = clamp(q.y / len, 0.0, 1.0); return (length(vec3(q.x, q.y - t * len, q.z + 0.05 * t)) - 0.026 * (1.0 - t) - 0.002) * 0.7; }
float map(vec3 p) {
  p = own(p); float d = egg(p - vec3(0.0, 0.0, -0.12), vec3(0.58, 0.60, 0.74)); d = smin(d, egg(p - vec3(0.0, 0.0, -0.80), vec3(0.17, 0.22, 0.34)), 0.20);
  d = smin(d, egg(p - vec3(0.0, -0.32, 0.36), vec3(0.52, 0.22, 0.54)), 0.10); vec3 m = p - vec3(0.0, -0.02, 0.46); d = max(d, -egg(m, vec3(0.50, 0.29, 0.62))); // mouth
  d -= 0.018 * (fbm(p * 7.0) - 0.4); d = min(d, teeth(p - vec3(0.0, -0.20, 0.06), 1.0)); d = min(d, teeth(p - vec3(0.0, 0.17, 0.02), -1.0));
  vec3 l = lure(); d = min(d, min(cap(p, vec3(0.0, 0.52, 0.18), vec3(0.0, 0.86, 0.48), 0.017), cap(p, vec3(0.0, 0.86, 0.48), l + vec3(0.0, 0.05, -0.04), 0.013))); d = min(d, length(p - l) - 0.062);
  vec3 f = p - vec3(0.0, 0.02, -1.16); d = min(d, max(egg(f, vec3(0.018, 0.30, 0.24)), 0.0)); vec3 g = vec3(abs(p.x), p.yz) - vec3(0.52, -0.08, -0.42); g.xz = rot(-0.6) * g.xz; d = min(d, egg(g, vec3(0.018, 0.15, 0.16))); d = min(d, egg(p - vec3(0.0, 0.50, -0.66), vec3(0.015, 0.20, 0.20)));
  return min(d, length(vec3(abs(p.x), p.yz) - vec3(0.36, 0.29, 0.34)) - 0.055);
}
vec4 look(vec3 p, vec3 n) { p = own(p); if (min(teeth(p - vec3(0.0, -0.20, 0.06), 1.0), teeth(p - vec3(0.0, 0.17, 0.02), -1.0)) < 0.005) return vec4(vec3(0.70, 0.78, 0.78), 1.4); if (length(p - lure()) < 0.07) return vec4(vec3(0.6, 0.95, 1.0), 0.5); if (length(vec3(abs(p.x), p.yz) - vec3(0.36, 0.29, 0.34)) < 0.062) return vec4(dot(normalize(vec3(abs(p.x), p.yz) - vec3(0.36, 0.29, 0.34)), normalize(vec3(0.8, 0.1, 0.6))) > 0.80 ? vec3(0.01) : vec3(0.35, 0.50, 0.55), 2.0);
  if (egg(p - vec3(0.0, -0.02, 0.46), vec3(0.50, 0.29, 0.62)) < 0.02) return vec4(vec3(0.075, 0.03, 0.03), 0.4); return vec4(vec3(0.105, 0.075, 0.065) * (0.6 + 0.9 * fbm(p * 11.0)), 0.55); }
/** The lure is a lamp: it lights the fish's own face. */
vec3 glow(vec3 p, vec3 n) { vec3 q = own(p), l = lure(), d = l - q; float r2 = dot(d, d); if (r2 < 0.0055) return vec3(0.55, 1.5, 1.7); vec3 m = own(p + n) - q; return look(p, n).rgb * vec3(0.35, 0.95, 1.1) * max(0.0, dot(m, normalize(d))) * 0.55 / (0.08 + r2); }
vec3 veil(vec3 c, vec3 ro, vec3 rd, float t, vec3 sun) { vec3 o = own(ro), d = own(ro + rd) - o, l = lure() - o; float m = dot(l, d), r2 = dot(l, l) - m * m; return c + (m < t + 0.15 ? vec3(0.10, 0.62, 0.78) * (0.0022 / (0.0035 + r2) + 0.16 * exp(-r2 * 14.0)) : vec3(0.0)); }
`),

  scalyfoot: body(0.5, `vec3 own(vec3 p) { p.xz = rot(uTurn + 0.5) * p.xz; p.y += 0.12; return p; }
float shell(vec3 p) { p -= vec3(-0.05, 0.36, -0.12); float d = 1e3, a = 0.0, r = 0.50, s = 0.40; for (int i = 0; i < 9; i++) { vec3 c = vec3(0.045 * float(i), r * 0.62 * sin(a) * 0.9, r * 0.62 * cos(a)); d = smin(d, length((p - c) * vec3(0.95, 1.0, 1.0)) - s, 0.035); a += 1.05; r *= 0.78; s *= 0.80; } return d + 0.010 * sin(atan(p.y, p.z) * 34.0) * smoothstep(0.1, 0.5, length(p.yz)); }
/** Overlapping scales, row by row. */
float scales(vec3 p, out float s) { float d = egg(p - vec3(0.0, -0.18, 0.10), vec3(0.52, 0.24, 0.92)); float a = atan(p.y + 0.30, p.x) * 5.2, z = p.z * 8.6; vec2 u = vec2(a + 0.5 * mod(floor(z), 2.0), z); vec2 f = fract(u) - vec2(0.5, 0.0); s = 1.0 - f.y; float tip = smoothstep(0.62, 0.40, length(vec2(f.x, f.y * 0.55))); return d - 0.050 * s * tip - 0.01; }
float map(vec3 p) { p = own(p); float s, d = scales(p, s) * 0.7; d = max(d, -(p.y + 0.38)); d = min(d, shell(p)); vec3 q = vec3(abs(p.x), p.yz); d = smin(d, egg(p - vec3(0.0, -0.10, 0.96), vec3(0.16, 0.12, 0.18)), 0.06); d = min(d, cap(q, vec3(0.09, -0.06, 1.02), vec3(0.24, 0.04, 1.26 + 0.02 * sin(T)), 0.022)); return min(d, max((p.y + 0.40 - 0.10 * fbm(p * 3.0)) * 0.7, length(p) - 1.42)); }
vec4 look(vec3 p, vec3 n) { p = own(p); float s; if (shell(p) < 0.006) return vec4(mix(vec3(0.13, 0.10, 0.08), vec3(0.36, 0.25, 0.14), fbm(p * 8.0)), 1.3); if (scales(p, s) < 0.02 && p.y > -0.375) return vec4(mix(vec3(0.05, 0.05, 0.055), vec3(0.42, 0.34, 0.20), s * s * 0.8), 2.6); if (p.z > 0.80 && p.y > -0.3) return vec4(vec3(0.72, 0.28, 0.22), 0.8); return vec4(vec3(0.10, 0.09, 0.085) * (0.5 + 1.0 * fbm(p * 8.0)), 0.3); }
${DARK}${NOVEIL}`),

  haorimushi: body(0.55, `${OWN}
vec3 root(float f) { vec3 h = hash3(vec3(f, 3.0, 7.0)); float a = f * 2.4, r = 0.17 * sqrt(f); return vec3(cos(a) * r, -1.05, sin(a) * r); }
vec3 tip(float f) { vec3 h = hash3(vec3(f, 5.0, 2.0)), b = root(f); return vec3(b.x * 1.65 + (h.x - 0.5) * 0.2, -0.10 + 0.72 * h.y - 0.10 * length(b.xz), b.z * 1.65 + (h.z - 0.5) * 0.2) + 0.018 * vec3(sin(T + f), 0.0, cos(T * 0.8 + f * 2.0)); }
float tubes(vec3 p, out float id) { float d = 1e3; id = 0.0; for (int i = 0; i < 17; i++) { float f = float(i); vec3 a = root(f), b = tip(f); float k = cap(p, a, b, 0.050 + 0.006 * sin(dot(p, normalize(b - a)) * 60.0)); if (k < d) { d = k; id = f; } } return d; }
float plumes(vec3 p) { float d = 1e3; for (int i = 0; i < 17; i++) { float f = float(i); vec3 a = root(f), b = tip(f), u = normalize(b - a), q = p - b - u * 0.13; if (dot(q, q) > 0.12) { d = min(d, length(q) - 0.20); continue; } float y = dot(q, u); vec3 s = normalize(cross(u, vec3(sin(f), 0.0, cos(f)))); float x = dot(q, s), z = dot(q, cross(u, s)); d = min(d, egg(vec3(x, y, z), vec3(0.078, 0.17, 0.045)) - 0.012 * sin(x * 150.0) * 0.6); } return d; }
float map(vec3 p) { p = own(p); float id, d = tubes(p, id); d = min(d, plumes(p) * 0.8); return min(d, max((p.y + 1.0 - 0.16 * fbm(p * 2.6)) * 0.7, length(p) - 1.42)); }
vec4 look(vec3 p, vec3 n) { p = own(p); float id; if (plumes(p) < 0.006) return vec4(vec3(0.86, 0.055, 0.045) * (0.7 + 0.5 * vn(p * 40.0)), 0.9); if (tubes(p, id) < 0.008) return vec4(vec3(0.86, 0.84, 0.78) * (0.72 + 0.35 * hash(vec3(id, 1.0, 1.0))) * mix(0.55, 1.0, smoothstep(-1.0, -0.3, p.y)), 0.7); return vec4(vec3(0.085, 0.08, 0.08) * (0.5 + fbm(p * 8.0)), 0.3); }
${DARK}${NOVEIL}`),

  smoker: body(0.55, `${OWN}
float pipe(vec3 p, vec3 c, float h, float w) { vec3 q = p - c; q.x += 0.05 * sin(q.y * 5.0 + c.x * 9.0); float r = length(q.xz), k = w * (1.25 - 0.45 * smoothstep(-1.0, h, q.y)) + 0.05 * (fbm(p * vec3(6.0, 3.5, 6.0)) - 0.5) * 2.2; float d = max(r - k, q.y - h); return max(d, -max(r - k * 0.45, h - 0.16 - q.y)) * 0.75; }
float map(vec3 p) { p = own(p); float d = pipe(p, vec3(0.0, 0.0, 0.0), 0.02, 0.20); d = min(d, pipe(p, vec3(-0.42, 0.0, 0.12), -0.36, 0.15)); d = min(d, pipe(p, vec3(0.38, 0.0, -0.16), -0.24, 0.13)); d = smin(d, max((p.y + 0.86 - 0.36 * exp(-dot(p.xz, p.xz) * 2.2) - 0.16 * fbm(p * 3.0)) * 0.6, length(p) - 1.40), 0.10); return d - 0.012 * fbm(p * 17.0); }
vec4 look(vec3 p, vec3 n) { p = own(p); float r = fbm(p * 4.0); vec3 c = mix(vec3(0.16, 0.13, 0.11), vec3(0.42, 0.24, 0.12), smoothstep(0.42, 0.68, r)); c = mix(c, vec3(0.62, 0.60, 0.52), smoothstep(0.60, 0.80, fbm(p * 7.0 + 4.0))); return vec4(c * (0.6 + 0.7 * vn(p * 24.0)), 0.4); }
${DARK}
/** Hot water with metal in it, turning black where it meets the cold. */
float smoke(vec3 p, vec3 c, float w) { vec3 q = p - c; if (q.y < 0.0) return 0.0; q.xz += 0.10 * vec2(sin(q.y * 4.0 - T * 1.3), cos(q.y * 3.3 - T * 1.1)) * q.y; float r = length(q.xz), k = w + 0.26 * q.y; float n = fbm(vec3(q.x * 5.0, q.y * 3.6 - T * 1.5, q.z * 5.0) + c); return smoothstep(k, k * 0.25, r + (n - 0.5) * 0.34 * (0.3 + q.y)) * smoothstep(0.30, 0.62, n + 0.16) * smoothstep(1.5, 0.7, q.y); }
vec3 veil(vec3 c, vec3 ro, vec3 rd, float t, vec3 sun) {
  float s = 2.9 / 46.0, u = 3.15 + s * hash(vec3(gl_FragCoord.xy, 3.0)), T1 = 1.0; vec3 sum = vec3(0.0);
  for (int i = 0; i < 46; i++) { if (u > t || T1 < 0.02) break; vec3 p = own(ro + rd * u); float d = smoke(p, vec3(0.0, -0.02, 0.0), 0.085) + smoke(p, vec3(-0.42, -0.40, 0.12), 0.06) + smoke(p, vec3(0.38, -0.28, -0.16), 0.05); if (d > 0.01) { float e = smoke(own(ro + rd * u + sun * 0.12), vec3(0.0, -0.02, 0.0), 0.085); float a = 1.0 - exp(-d * s * 17.0); sum += T1 * a * vec3(0.075, 0.078, 0.085) * (0.12 + 1.0 * exp(-e * 2.2)) * uLamp; T1 *= 1.0 - a; } u += s; }
  return c * T1 + sum;
}
`),

  cup: body(0.6, `${OWN}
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
