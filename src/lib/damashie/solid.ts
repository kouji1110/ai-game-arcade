/** The two tricks that are things: walked along each line of sight in WebGL2, so the knob can really go round them. */
const COMMON = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uSize;
uniform float uKnob, uTime;
#define PI 3.14159265
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float box(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float ease(float k) { return k * k * (3.0 - 2.0 * k); }
`;
const NORMAL = 'vec3 normalAt(vec3 p) { vec2 k = vec2(1, -1) * 0.0012; return normalize(k.xyy * map(p + k.xyy) + k.yyx * map(p + k.yyx) + k.yxy * map(p + k.yxy) + k.xxx * map(p + k.xxx)); }\n';
export const SOLIDS: Record<string, string> = {
  sankaku: `${COMMON}
const float R = 0.15;
// Three beams: along x, then up y, then out along z. Seen straight down the line (1,1,1), the last end covers the first.
float map(vec3 p) {
  float a = box(p - vec3(0.5, 0.0, 0.0), vec3(0.5 + R, R, R)), b = box(p - vec3(1.0, 0.5, 0.0), vec3(R, 0.5 + R, R)), c = box(p - vec3(1.0, 1.0, 0.5), vec3(R, R, 0.5 + R));
  // Were the first beam really joined on here, it would hide this much of the last one: exactly that much is cut away. All three cuts lie along the line of sight.
  vec3 q = p - 1.0; float cut = max(max(q.y - q.x, q.z - q.x), q.y - q.z - 2.0 * R) * 0.7071; c = max(c, -(cut + 0.003));
  return min(a, min(b, c));
}
${NORMAL}
vec3 wood(vec3 p, vec3 n) {
  float a = box(p - vec3(0.5, 0.0, 0.0), vec3(0.5 + R, R, R)), b = box(p - vec3(1.0, 0.5, 0.0), vec3(R, 0.5 + R, R)), c = box(p - vec3(1.0, 1.0, 0.5), vec3(R, R, 0.5 + R));
  vec3 q = a < min(b, c) + 1e-4 ? p.xyz : b < c + 1e-4 ? p.yzx : p.zxy; float g = vn(vec3(q.x * 1.6, q.yz * 13.0 + vn(q * 3.0))) * 0.6 + vn(vec3(q.x * 5.0, q.yz * 70.0)) * 0.4;
  return mix(vec3(0.86, 0.58, 0.30), vec3(0.62, 0.35, 0.15), g);
}
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uSize) / min(uSize.x * 0.76, uSize.y); float k = ease(uKnob);
  vec3 d = normalize(vec3(-1.0)); vec3 up = normalize(vec3(-1.0, 2.0, -1.0)), side = cross(d, up), mid = vec3(0.6667, 0.3333, 0.0) + vec3(0.18);
  float turn = k * 1.15, tip = k * 0.18; mat2 T = rot(turn);
  uv = rot(0.0) * uv * 0.98; vec3 o = mid + side * uv.x + up * uv.y - d * 4.0, r = d;
  // Swing round the thing
  o -= mid; o.xz = T * o.xz; r.xz = T * r.xz; vec3 s2 = side; s2.xz = T * s2.xz; float c = cos(tip), s = sin(tip); o = o * c + cross(s2, o) * s + s2 * dot(s2, o) * (1.0 - c); r = r * c + cross(s2, r) * s + s2 * dot(s2, r) * (1.0 - c); o += mid;
  vec3 back = mix(vec3(0.93, 0.93, 0.91), vec3(0.80, 0.82, 0.84), length(uv) * 0.45), col = back; float t = 0.0; bool hit = false;
  for (int i = 0; i < 160; i++) { float m = map(o + r * t); if (m < 0.0006) { hit = true; break; } t += max(m * 0.9, 0.004); if (t > 9.0) break; }
  if (hit) { vec3 p = o + r * t, n = normalAt(p); if (abs(dot(n, vec3(0.57735))) < 0.12 && uKnob < 0.02) n = vec3(0.0, 0.0, 1.0); float l = 0.42 + 0.58 * max(0.0, dot(n, normalize(vec3(0.35, 1.0, 0.62)))); col = wood(p, n) * l * 1.12; }
  outColor = vec4(pow(col, vec3(0.92)), 1.0);
}`,
  neko: `${COMMON}
float egg(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.0) / max(b, 1e-4); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
/** The cat's head, sticking out towards +z. */
float head(vec3 p) {
  p.x = abs(p.x); float d = egg(p, vec3(0.60, 0.52, 0.46));
  vec3 e = p - vec3(0.36, 0.44, 0.02); e.xy = rot(0.42) * e.xy; d = smin(d, egg(e, vec3(0.17, 0.34, 0.15)), 0.12);
  d = smin(d, egg(p - vec3(0.10, -0.20, 0.40), vec3(0.17, 0.13, 0.15)), 0.10); d = smin(d, egg(p - vec3(0.0, -0.10, 0.50), vec3(0.075, 0.055, 0.07)), 0.05); d = smin(d, egg(p - vec3(0.0, -0.36, 0.33), vec3(0.15, 0.10, 0.12)), 0.08);
  return max(d, -egg(p - vec3(0.235, 0.09, 0.47), vec3(0.13, 0.115, 0.075)));
}
/** A block with the head pressed into it from the front. The inside is turned the other way in depth. */
float open1() { return mix(-0.90, 0.0, smoothstep(0.45, 1.0, uKnob)); } // the block is sawn through, down to the middle
float map(vec3 p) { return max(max(box(p - vec3(0.0, 0.05, -0.31), vec3(0.86, 0.92, 0.31)), -head(vec3(p.xy, -p.z))), open1() - p.x); }
${NORMAL}
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uSize) / min(uSize.x * 0.80, uSize.y); float k = ease(uKnob), a = 0.52 * sin(uTime * 0.75) * (1.0 - k) - k * 1.42, b = 0.10 * sin(uTime * 0.52) * (1.0 - k) + k * 0.10;
  vec3 o = vec3(0.0, 0.0, 4.4), r = normalize(vec3(uv * 0.29, -1.0)); o.yz = rot(b) * o.yz; r.yz = rot(b) * r.yz; o.xz = rot(-a) * o.xz; r.xz = rot(-a) * r.xz; o.y += 0.05;
  vec3 col = mix(vec3(0.10, 0.20, 0.26), vec3(0.05, 0.10, 0.14), length(uv) * 0.6); float t = 2.6; bool hit = false;
  for (int i = 0; i < 120; i++) { float m = map(o + r * t); if (m < 0.0009) { hit = true; break; } t += m * 0.75; if (t > 7.0) break; }
  if (hit) {
    vec3 p = o + r * t, n = normalAt(p); vec3 q = vec3(abs(p.x), p.y, -p.z); bool sawn = uKnob > 0.45 && p.x < open1() + 0.002, inside = !sawn && head(vec3(p.xy, -p.z)) < 0.004;
    vec3 c = inside ? vec3(0.95, 0.62, 0.30) : vec3(0.88, 0.90, 0.92); if (sawn) c = vec3(1.0, 0.86, 0.0);
    if (inside) {
      // Tabby stripes, white round the mouth, eyes and nose: painted on the hollow
      float s = smoothstep(0.25, 0.75, sin(q.x * 26.0 + 3.0 * q.y) * step(0.24, q.y) + sin((q.y + q.x * 0.3) * 40.0) * step(0.40, q.x) * step(q.y, 0.2)); c = mix(c, vec3(0.70, 0.36, 0.13), s * 0.8);
      c = mix(c, vec3(1.0, 0.96, 0.90), smoothstep(0.27, 0.20, length((q.xy - vec2(0.06, -0.26)) * vec2(0.85, 1.0))));
      float eye = length((q.xy - vec2(0.235, 0.09)) * vec2(0.92, 1.05)); if (eye < 0.112) { c = vec3(0.62, 0.86, 0.34); c = mix(c, vec3(0.02), smoothstep(0.045, 0.037, length((q.xy - vec2(0.228, 0.09)) * vec2(1.15, 0.62)))); if (length(q.xy - vec2(0.262, 0.135)) < 0.017) c = vec3(1.0); if (eye > 0.100) c = vec3(0.16, 0.08, 0.05); }
      if (length((q.xy - vec2(0.0, -0.105)) * vec2(1.0, 1.35)) < 0.058) c = vec3(0.90, 0.42, 0.45);
      float mouth = abs(length(q.xy - vec2(0.068, -0.215)) - 0.070); if (mouth < 0.008 && q.y < -0.215) c = vec3(0.30, 0.14, 0.10);
      if (q.x < 0.007 && q.y < -0.15 && q.y > -0.225) c = vec3(0.30, 0.14, 0.10);
    }
    // Seen from the side, the paint goes: what is left is a hole in the shape of a face.
    if (inside) c = mix(c, vec3(0.24, 0.17, 0.12), smoothstep(0.55, 0.95, uKnob));
    if (sawn && abs(head(vec3(p.xy, -p.z))) < 0.014) c = vec3(0.06);
    // Light without hard shadows: a hard shadow would give the hollow away.
    float l = 0.62 + 0.38 * dot(n, normalize(vec3(0.0, inside ? -0.75 : 0.75, 0.75))); col = c * (sawn ? 1.0 : l);
  }
  outColor = vec4(pow(max(col, 0.0), vec3(0.90)), 1.0);
}`,
};
