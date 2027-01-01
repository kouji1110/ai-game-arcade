/**
 * The films as moving woodcuts (第483回): each finished picture is printed again in the four inks of the person's cover.
 * Two critics said by themselves that the covers stand above the films. Nothing is drawn twice: the scene is
 * painted small on a canvas of its own as before, and this shader cuts it — tones into inks, edges into black lines,
 * the tones between into strokes of the knife — with a wobble that changes a few times a second, as a hand would.
 */
import { HEAVY_KEY, LEAST, WARM, heavyList, isHeavy, nextWidth } from '../gl-guard';
import { drawFilm, rgb, shotAt, type Film } from './engine';

/** The colour of the block, light and dark, as on the cover of the life. */
export interface Inks {
  light: string;
  dark: string;
  /** Warm colours come a step lighter and cool ones darker, 0–0.2: the red half of the wall then stands off from the green. */
  warm?: number;
  /** Dark tones come a little lighter, 0–0.15: a dark face at night keeps its eyes. */
  lift?: number;
}
export const KEY = '#15171c';
export const PAPER = '#f4efe2';

const VERT = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
varying vec2 uv;
uniform sampler2D pic;
uniform vec2 size;
uniform float beat,warm,lift,lean;
uniform vec3 key,paper,light,dark;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 at(vec2 q){return texture2D(pic,q).rgb;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){
  float u=min(size.x,size.y)/1000.;
  vec2 px=uv*size/u;
  vec2 wob=vec2(n(px*.045+beat*7.)-.5,n(px*.045+31.+beat*7.)-.5)*5.+vec2(n(px*.22+beat*3.)-.5,n(px*.22+9.+beat*3.)-.5)*1.5;
  vec2 q=(px+wob)*u/size;
  vec2 e=1.5*u/size;
  vec3 c=at(q);
  vec3 gx=at(q+vec2(e.x,0.))-at(q-vec2(e.x,0.)),gy=at(q+vec2(0.,e.y))-at(q-vec2(0.,e.y));
  float edge=length(gx)+length(gy);
  float L=lum(c);
  // Strokes of the knife: long, a little bent, thick where the tone is half way to the next ink.
  vec2 g0=mat2(cos(lean),-sin(lean),sin(lean),cos(lean))*px;
  float row=g0.y*.105+n(g0*vec2(.004,.02))*2.4;
  float cut=abs(fract(row)-.5)*2.;
  cut+=(n(g0*vec2(.018,.3)+floor(row)*17.)-.5)*.9;
  // What stands out from its surroundings keeps standing out: a white line at night stays white.
  vec2 r=9.*u/size;
  float around=(lum(at(q+vec2(r.x,0.)))+lum(at(q-vec2(r.x,0.)))+lum(at(q+vec2(0.,r.y)))+lum(at(q-vec2(0.,r.y)))+lum(at(q+r*.7))+lum(at(q-r*.7))+lum(at(q+vec2(r.x,-r.y)*.7))+lum(at(q+vec2(-r.x,r.y)*.7)))/8.;
  float out_=L-around;
  float g=(L-.5)*1.12+.5+lift*(1.-smoothstep(.0,.45,L))+out_*1.05+warm*clamp((c.r-c.b)*3.6-.3,-.45,1.);
  float t=g+(cut-.5)*.085;
  vec3 ink=t>.72?paper:t>.40?light:t>.20?dark:key;
  // The black outline lies on the darker side of an edge, so that thin bright things are not eaten.
  float line=smoothstep(.13,.22,edge)*(1.-smoothstep(.0,.06,out_));
  ink=mix(ink,key,line);
  // The wood shows in every printed ink.
  float wood=n(g0*vec2(.006,.55))*n(g0*vec2(.05,1.1)+4.);
  float speck=h(floor(px*.9)+beat);
  bool isPaper=distance(ink,paper)<.02;
  if(!isPaper){ink=mix(ink,ink*1.16+.05,smoothstep(.55,.85,wood));if(speck>.992)ink=mix(ink,paper,.35);}
  gl_FragColor=vec4(ink,1.);
}`;

/** The two coloured blocks of each film. Where the life speaks of two colours (indigo; a wall half green, half red), the dark one is the other colour. */
export const INKS: Readonly<Record<string, Inks>> = {
  'aminata-diallo': { light: '#cf5f66', dark: '#23386e', lift: 0.13 },
  'lucia-berti': { light: '#bd7300', dark: '#1d5346', warm: 0.14 },
  'ravi-menon': { light: '#c8603a', dark: '#73301a' },
  'park-minjun': { light: '#5184d6', dark: '#1f3f78' },
  'gilson-amaral': { light: '#a063bd', dark: '#523064' },
  'toma-kautu': { light: '#0a9e80', dark: '#06503f' },
  'sevim-arslan': { light: '#a88008', dark: '#6a5110' },
  'wagih-nassar': { light: '#cb5a7a', dark: '#6a1f36' },
  'edna-piercey': { light: '#8580d8', dark: '#36346f' },
  // Green as on his cover; the lake, the sheet and the sea are printed from the blue block.
  'nguyen-thi-thu': { light: '#7d9905', dark: '#3f4d06' },
  // The orange of her cover; the truck, the nights and the sea are printed from the blue block.
  'dorjiin-enebish': { light: '#cb6f12', dark: '#24437a' },
  'iwanaga-teruyo': { light: '#8a6fd6', dark: '#43346f' },
  'toribio-condori': { light: '#429b3c', dark: '#1f4c8a', warm: 0.14 },
};

export interface Press {
  canvas: HTMLCanvasElement;
  /** Prints `source` at `w`×`h`; `t` moves the wobble, `lean` turns the knife (radians). Gives the milliseconds it took. */
  pull: (source: HTMLCanvasElement, w: number, h: number, t: number, lean?: number) => number;
  /** False once the browser has taken the context away (many tabs, a phone that slept). */
  works: () => boolean;
  close: () => void;
}

/** Undefined where there is no WebGL: the film is then shown as it was painted. */
export function makePress(inks: Inks): Press | undefined {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
  if (!gl) return undefined;
  const prog = gl.createProgram()!;
  for (const [kind, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return undefined;
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return undefined;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const at = (name: string) => gl.getUniformLocation(prog, name);
  for (const [name, hex] of [['key', KEY], ['paper', PAPER], ['light', inks.light], ['dark', inks.dark]] as const) gl.uniform3fv(at(name), rgb(hex).map((v) => v / 255));
  gl.uniform1f(at('warm'), inks.warm ?? 0);
  gl.uniform1f(at('lift'), inks.lift ?? 0);
  const spot = new Uint8Array(4);
  const [size, beat, turn] = [at('size'), at('beat'), at('lean')];
  return {
    canvas,
    pull(source, w, h, t, lean = 0) {
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      const from = performance.now();
      gl.viewport(0, 0, w, h);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      gl.uniform2f(size, w, h);
      gl.uniform1f(beat, Math.floor(t * 6) % 12);
      gl.uniform1f(turn, lean);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // Reading a pixel waits until the GPU has finished: nothing is ever queued.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, spot);
      return performance.now() - from;
    },
    works: () => !gl.isContextLost(),
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

/** Every scene is its own block, cut from another side: with all strokes level they felt like one texture (a viewer, 2026-12-27). */
const LEANS = [0, 0.42, -0.3, 1.45, 0.14, -0.62, 0.8] as const;
export const leanOf = (shot: number): number => LEANS[shot % LEANS.length]!;

/** Longest side of a print: more only makes the strokes of the knife thinner than a screen can show, and a phone warm. */
const LARGEST = 1600;
const NAME = 'film-print';
const heavy = () => {
  try {
    return heavyList(localStorage.getItem(HEAVY_KEY));
  } catch {
    return [];
  }
};

/**
 * Draws a film on a canvas of the page. It asks for the GPU only at the first `show`, which comes after a press (before it the
 * page shows finished pictures), begins small, times every print and grows while there is room, as live-gl.ts does. Where there is
 * no WebGL or even the smallest is too slow, or `plain` asks for it, the picture is shown as it was painted.
 */
export function makeProjector(film: Film, signal: AbortSignal, onPlain?: () => void) {
  const inks = INKS[film.slug];
  const plate = document.createElement('canvas');
  const bed = plate.getContext('2d');
  let able = Boolean(inks && bed) && !isHeavy(heavy(), NAME);
  let press: Press | undefined;
  let width = 0;
  const rest = () => {
    press?.close();
    press = undefined;
  };
  signal.addEventListener('abort', rest);
  document.addEventListener('visibilitychange', () => document.hidden && rest(), { signal });
  const refuse = (remember: boolean) => {
    able = false;
    rest();
    try {
      if (remember) localStorage.setItem(HEAVY_KEY, JSON.stringify([...new Set([...heavy(), NAME])]));
    } catch {
      // Then it is only remembered until the page is left.
    }
    onPlain?.();
  };
  const print = (t: number, long: number, W: number, H: number) => {
    const k = Math.min(1, long / Math.max(W, H));
    const [w, h] = [Math.round(W * k), Math.round(H * k)];
    if (plate.width !== w || plate.height !== h) [plate.width, plate.height] = [w, h];
    drawFilm(bed!, film, t, w, h);
    return press!.pull(plate, w, h, t, leanOf(shotAt(film, t).index));
  };
  return {
    /** Whether films are printed on this device. */
    prints: () => able,
    show(ctx: CanvasRenderingContext2D, t: number, plain = false, grain?: CanvasPattern | null) {
      const { width: W, height: H } = ctx.canvas;
      if (!plain && able && !press?.works()) {
        rest();
        press = makePress(inks!);
        if (!press) refuse(false);
        else {
          // The first one also builds the program, so it does not count.
          print(t, WARM, W, H);
          width = LEAST;
        }
      }
      if (plain || !able || !press) {
        drawFilm(ctx, film, t, W, H, grain);
        return;
      }
      const most = Math.min(LARGEST, Math.max(W, H));
      const next = nextWidth(print(t, width, W, H), width, most);
      if (next === null) {
        refuse(true);
        drawFilm(ctx, film, t, W, H, grain);
        return;
      }
      width = next;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.drawImage(press.canvas, 0, 0, W, H);
    },
  };
}
