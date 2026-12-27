/* 積み木のような物を、光と影つきで描く小さな道具（WebGL2）。形は、箱・玉・筒・円すい・輪と、ろくろでひいた物だけ。 */
(() => {
  'use strict';
  // ---- 形。どれも、だいたい1の大きさ。底が y=0 の物と、まん中が0の物がある
  const mesh = () => ({ p: [], n: [], i: [] });
  const quad = (m, a, b, c, d, n) => { const s = m.p.length / 3; for (const v of [a, b, c, d]) { m.p.push(...v); m.n.push(...n); } m.i.push(s, s + 1, s + 2, s, s + 2, s + 3); };
  /** 角を落とした箱（底が y=0、横 -0.5〜0.5）。落とす幅は、使うときの大きさで変わらないように、描くときに決める */
  function box() {
    const m = mesh(), dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const n of dirs) {
      const u = n[0] ? [0, 1, 0] : [1, 0, 0], v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      const at = (a, b) => [0, 1, 2].map((k) => (n[k] + u[k] * a + v[k] * b) / 2 + (k === 1 ? 0.5 : 0));
      quad(m, at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), n);
    }
    return m;
  }
  /** ろくろ。prof = [半径, 高さ] を下から */
  function lathe(prof, seg = 28) {
    const m = mesh(), k = prof.length, ns = [];
    for (let i = 0; i < k; i++) { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(k - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; ns.push([dy / l, -dx / l]); }
    for (let i = 0; i < k; i++) for (let j = 0; j <= seg; j++) { const t = (j / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); m.p.push(c * prof[i][0], prof[i][1], s * prof[i][0]); m.n.push(c * ns[i][0], ns[i][1], s * ns[i][0]); }
    for (let i = 0; i < k - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; m.i.push(a, b, b + 1, a, b + 1, a + 1); }
    return m;
  }
  const hard = (...pts) => pts.flatMap((p, i) => (i && i < pts.length - 1 ? [[p[0], p[1]], [p[0] * 0.9999, p[1] + 1e-4 * Math.sign(pts[i + 1][1] - p[1] || 1)]] : [p]));
  function torus(R = 0.5, r = 0.1, span = Math.PI * 2, seg = 36, ring = 12) {
    const m = mesh();
    for (let i = 0; i <= seg; i++) for (let j = 0; j <= ring; j++) { const a = (i / seg) * span, b = (j / ring) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = R + r * Math.cos(b); m.p.push(c * q, r * Math.sin(b), s * q); m.n.push(c * Math.cos(b), Math.sin(b), s * Math.cos(b)); }
    for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i * (ring + 1) + j, b = a + ring + 1; m.i.push(a, a + 1, b + 1, a, b + 1, b); }
    return m;
  }
  const ball = lathe(Array.from({ length: 17 }, (_, i) => { const t = -Math.PI / 2 + (i / 16) * Math.PI; return [Math.cos(t) * 0.5, Math.sin(t) * 0.5]; }));
  const MESH = {
    box: box(), ball,
    dome: lathe(Array.from({ length: 11 }, (_, i) => { const t = (i / 10) * Math.PI / 2; return [Math.cos(t) * 0.5, Math.sin(t)]; })),
    tube: lathe(hard([0, 0], [0.5, 0], [0.5, 1], [0, 1])),
    cone: lathe(hard([0, 0], [0.5, 0], [0, 1])),
    ring: torus(0.5, 0.07), hook: torus(0.5, 0.09, Math.PI * 1.25),
    bowl: lathe(hard([0, 0], [0.24, 0], [0.26, 0.08], [0.42, 0.35], [0.5, 1], [0.45, 1], [0.36, 0.42], [0, 0.22])),
    cup: lathe(hard([0, 0], [0.4, 0], [0.5, 0.16], [0.5, 1], [0.44, 1], [0.42, 0.7], [0, 0.7])),
    tub: lathe(hard([0, 0], [0.46, 0], [0.5, 1], [0.455, 1], [0.44, 0.72], [0, 0.72])),
    kettle: lathe([[0, 0], [0.4, 0], [0.5, 0.18], [0.5, 0.42], [0.42, 0.7], [0.26, 0.86], [0.16, 0.9], [0.16, 0.94], [0.05, 0.96], [0.05, 1.02], [0.08, 1.06], [0.05, 1.12], [0, 1.13]]),
    bell: lathe([[0.4, 0.02], [0.44, 0], [0.5, 0], [0.5, 0.1], [0.465, 0.14], [0.45, 0.3], [0.445, 0.34], [0.43, 0.36], [0.42, 0.7], [0.4, 0.82], [0.34, 0.92], [0.2, 0.99], [0, 1.01]]),
    daruma: lathe([[0, 0], [0.34, 0.01], [0.46, 0.12], [0.5, 0.32], [0.47, 0.54], [0.42, 0.68], [0.37, 0.85], [0.24, 0.97], [0, 1]]),
  };

  const HEAD = `#version 300 es
precision highp float; precision highp sampler2DShadow;`;
  const PLACE = `layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 r0; layout(location=3) in vec4 r1; layout(location=4) in vec4 r2; layout(location=5) in vec3 c1; layout(location=6) in vec3 c2; layout(location=7) in vec2 k;`;
  const VS = `${HEAD}
${PLACE}
uniform mat4 view, sun; out vec3 w, nn, a, b, ln, lp; flat out vec2 kk; out vec4 sh; flat out vec3 size;
void main(){ vec4 q=vec4(p,1.); w=vec3(dot(r0,q),dot(r1,q),dot(r2,q)); mat3 m=mat3(r0.x,r1.x,r2.x,r0.y,r1.y,r2.y,r0.z,r1.z,r2.z);
 size=vec3(length(m[0]),length(m[1]),length(m[2])); nn=mat3(cross(m[1],m[2]),cross(m[2],m[0]),cross(m[0],m[1]))*n; a=c1; b=c2; kk=k; ln=n; lp=p; sh=sun*vec4(w,1.); gl_Position=view*vec4(w,1.); }`;
  const FS = `${HEAD}
in vec3 w, nn, a, b, ln, lp; flat in vec2 kk; in vec4 sh; flat in vec3 size; out vec4 o;
uniform sampler2DShadow depth; uniform vec3 sunDir, sunCol, up, down, fog, eye, lamp; uniform vec4 pool;
float hash(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
float soft(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float line(float v,float g){ float d=abs(fract(v-.5)-.5), e=fwidth(v); return 1.-smoothstep(g,g+e*1.5,d); }
vec3 ground(vec3 c, vec3 c3, float id, vec2 q){
 if(id<1.5){ vec2 t=q/vec2(8.,4.); float odd=step(.5,fract(floor(t.y)*.5)); t.x+=odd*.5; float weave=.5+.5*sin(q.y*26.); c*=.965+.05*weave*(1.-smoothstep(.0,.25,fwidth(q.y*4.)))+.05*hash(floor(t)); c=mix(c,c3,max(line(t.y,.022),line(t.x,.004))); }
 else if(id<2.5){ float r=floor(q.y/1.5); float x=q.x/9.+hash(vec2(r,3.)); c*=.9+.16*hash(vec2(r,floor(x)))+.06*(soft(vec2(q.x*.7,q.y*9.))-.5); c=mix(c,c3,max(line(q.y/1.5,.012),line(x,.002))); }
 else if(id<3.5){ vec2 t=q/1.6; c*=.95+.09*hash(floor(t)); c=mix(c,c3,max(line(t.x,.03),line(t.y,.03))); }
 else if(id<4.5){ c*=.96+.07*soft(q*.55)+.03*soft(q*3.); }
 else if(id<5.5){ c*=.97+.05*soft(q*1.3); }
 else if(id<6.5){ vec2 t=q/vec2(3.2,2.1); t.x+=.5*floor(t.y); c*=.88+.2*hash(floor(t))+.06*soft(q*4.); c=mix(c,c3,max(line(t.x,.018),line(t.y,.024))); }
 else { vec2 t=q/1.7; vec2 f=fract(t)-.5; float d=length(f); c=mix(c,c3,smoothstep(.27,.25,d)); }
 return c; }
float shade(){ vec3 s=sh.xyz*.5+.5; if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.)))) return 1.; float v=0.; vec2 px=1./vec2(textureSize(depth,0)); float t=hash(gl_FragCoord.xy)*6.283; mat2 r=mat2(cos(t),sin(t),-sin(t),cos(t));
 for(int i=0;i<8;i++){ float f=float(i)+.5; float q=f*2.4; v+=texture(depth,vec3(s.xy+r*vec2(cos(q),sin(q))*sqrt(f/8.)*2.1*px,s.z-.0012)); } return v/8.; }
void main(){ vec3 n=normalize(nn), c=a; float id=floor(kk.x+.5), glow=kk.y;
 if(id<.5&&ln.x<-.5) c=b;                               // 箱のうしろの面だけ別の色（倒れると上になる）
 if(id<.5||id>9.5){ vec3 e=(.5-abs(vec3(lp.x,lp.y-.5,lp.z)))*size; vec3 on=step(.5,abs(ln)); vec3 q=mix(e,vec3(9.),on); float m=min(q.x,min(q.y,q.z)); c=mix(c*1.12+.03,c,smoothstep(.0,.045,m)); }
 if(id>.5&&id<8.5&&n.y>.5) c=ground(a,b,id,w.xz);
 float g=max(dot(n,sunDir),0.), s=g>0.?shade():0.; float far=length(w.xz-lamp.xz); float p=mix(1.,smoothstep(pool.y,pool.x,far),pool.z);
 vec3 hemi=mix(down,up,n.y*.5+.5); float low=mix(1.,smoothstep(-.1,.9,w.y-pool.w+.35),id<.5?.35:0.);
 vec3 h=normalize(sunDir+normalize(eye-w)); float sp=pow(max(dot(n,h),0.),42.)*(id>.5?.04:.22);
 vec3 l=c*(hemi*low+sunCol*g*s*p)+sunCol*sp*s*p+c*glow; 
 l=mix(l,fog,smoothstep(13.,34.,length(w.xz-lamp.xz)-1.5*max(0.,w.z-lamp.z)*0.));
 l=l*(1.+l*.12)/(1.+l*.28); o=vec4(pow(max(l,0.),vec3(1./2.2)),1.); }`;
  const VD = `${HEAD}
${PLACE}
uniform mat4 sun; void main(){ vec4 q=vec4(p,1.); gl_Position=sun*vec4(dot(r0,q),dot(r1,q),dot(r2,q),1.); }`;
  const FD = `${HEAD}
void main(){}`;

  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return o; };
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const look = (e, t) => { const z = norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
  const lens = (fov, ar, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / ar, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]); };
  const flat = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
  const lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
  const known = new Map(), color = (hex) => { if (Array.isArray(hex)) return hex; let c = known.get(hex); if (!c) known.set(hex, (c = lin(hex))); return c; };

  const SIZE = 20; // 1つの物の数字: 3x4 の置き方、色2つ、もようと明るさ
  class Bag {
    constructor() { this.data = {}; for (const k in MESH) this.data[k] = []; }
    clear() { for (const k in this.data) this.data[k].length = 0; }
    /** 置く。at 場所、size 大きさ、turn [y, z, x] まわりの角度（この順に外から） */
    put(kind, at, size, c1, { turn = 0, tip = 0, roll = 0, c2 = c1, pat = 9, glow = 0 } = {}) {
      const cy = Math.cos(turn), sy = Math.sin(turn), cz = Math.cos(tip), sz = Math.sin(tip), cx = Math.cos(roll), sx = Math.sin(roll);
      // R = Ry(-turn) Rz(-tip) Rx(roll): turn=0 で +x を向き、tip>0 で前（+x）へ倒れる
      const x = [cy * cz, -sz, sy * cz], y0 = [cy * sz, cz, sy * sz], z0 = [-sy, 0, cy];
      const y = [0, 1, 2].map((i) => y0[i] * cx + z0[i] * sx), z = [0, 1, 2].map((i) => z0[i] * cx - y0[i] * sx), [w, h, d] = typeof size === 'number' ? [size, size, size] : size, a = color(c1), b = color(c2);
      this.data[kind].push(x[0] * w, y[0] * h, z[0] * d, at[0], x[1] * w, y[1] * h, z[1] * d, at[1], x[2] * w, y[2] * h, z[2] * d, at[2], a[0], a[1], a[2], b[0], b[1], b[2], pat, glow);
    }
  }

  function painter(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, alpha: false, powerPreference: 'low-power' }); if (!gl) return null;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); } gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    const main = prog(VS, FS), dark = prog(VD, FD), parts = {};
    for (const k in MESH) {
      const m = MESH[k], vao = gl.createVertexArray(), inst = gl.createBuffer(); gl.bindVertexArray(vao);
      [[m.p, 0], [m.n, 1]].forEach(([d, l]) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.i), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); let o = 0; for (const [l, n] of [[2, 4], [3, 4], [4, 4], [5, 3], [6, 3], [7, 2]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, SIZE * 4, o); gl.vertexAttribDivisor(l, 1); o += n * 4; }
      parts[k] = { vao, inst, n: m.i.length };
    }
    gl.bindVertexArray(null);
    const S = 2048, tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    /** cam = { eye, at, fov }、light = { dir, sun, up, down, fog, pool } */
    return (bags, cam, light) => {
      const all = {}; for (const k in MESH) { let n = 0; for (const b of bags) n += b.data[k].length; const f = new Float32Array(n); let o = 0; for (const b of bags) { f.set(b.data[k], o); o += b.data[k].length; } all[k] = n / SIZE; if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, parts[k].inst); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW); } }
      const run = () => { for (const k in MESH) if (all[k]) { gl.bindVertexArray(parts[k].vao); gl.drawElementsInstanced(gl.TRIANGLES, parts[k].n, gl.UNSIGNED_SHORT, 0, all[k]); } gl.bindVertexArray(null); };
      const R = cam.reach, d = norm(light.dir), t = cam.focus, sun = mul(flat(R, 1, 80), look([t[0] + d[0] * 40, t[1] + d[1] * 40, t[2] + d[2] * 40], t));
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, S, S); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(dark.p); gl.uniformMatrix4fv(dark.u.sun, false, sun); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); run(); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); const bg = light.fog.map((v) => Math.pow((v * (1 + v * 0.12)) / (1 + v * 0.28), 1 / 2.2)); gl.clearColor(...bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(main.p); const u = main.u, view = mul(lens(cam.fov, canvas.width / canvas.height, 1, 120), look(cam.eye, cam.at));
      gl.uniformMatrix4fv(u.view, false, view); gl.uniformMatrix4fv(u.sun, false, sun); gl.uniform3fv(u.sunDir, d); gl.uniform3fv(u.sunCol, light.sun); gl.uniform3fv(u.up, light.up); gl.uniform3fv(u.down, light.down); gl.uniform3fv(u.fog, light.fog); gl.uniform3fv(u.eye, cam.eye); gl.uniform3fv(u.lamp, cam.focus); gl.uniform4fv(u.pool, light.pool);
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.depth, 0); run();
      return view;
    };
  }
  globalThis.TSUMIKI = { painter, Bag, color };
})();
