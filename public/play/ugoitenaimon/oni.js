/*
 * 「走る側」の絵: かべの前に立つ鬼（うしろ姿と、ふりむいた顔）と、走る人の目に見える広場。
 * 鬼の形は draw.js と同じで、背の高さを1とし、足もとが (0,0)。
 */
import { CREAM, INK, SUN, kid, mix } from './draw.js';

const path = (c, col, d) => {
  c.fillStyle = col;
  c.fill(new Path2D(d));
};
const line = (c, col, w, d) => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(new Path2D(d));
};
const ball = (c, col, x, y, rx, ry = rx, a = 0) => {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, 7);
  c.fill();
};
const DARK = '#2a0f22';

/** 1人ずつ、頭の形・目・鼻がちがう。body: からだ、sleeve: そで、skin: はだ、head(c, front, u): u は、ふりむいた目の大きさ（0〜1） */
const WHO = {
  tokei: {
    tall: 1.62, skin: '#e9b184', sleeve: '#f5ead2', legs: '#3c4a4a',
    body(c, front) {
      path(c, '#f5ead2', 'M-.12-.7Q0-.74.12-.7Q.17-.5.15-.36L-.15-.36Q-.17-.5-.12-.7Z');
      path(c, '#1f6f68', front ? 'M-.09-.64H.09L.15-.24Q0-.2-.15-.24Z' : 'M-.15-.42H.15L.16-.24Q0-.2-.16-.24Z');
      if (!front) line(c, '#1f6f68', 0.022, 'M-.1-.69L.13-.42M.1-.69L-.13-.42M0-.42l-.05.12M0-.42l.05.12');
    },
    head(c, front, u) {
      ball(c, this.skin, 0, -0.85, 0.115, 0.14);
      if (!front) return path(c, '#8d8a86', 'M-.125-.87Q-.12-.72 0-.71Q.12-.72.125-.87Q0-.81-.125-.87Z');
      path(c, '#8d8a86', 'M-.13-.8L-.12-.93L-.09-.86ZM.13-.8L.12-.93L.09-.86Z');
      ball(c, DARK, -0.045, -0.86, 0.012 + u * 0.006);
      ball(c, '#2b2b2b', 0.05, -0.86, 0.042 + u * 0.012);
      ball(c, '#ffe9a0', 0.05, -0.86, 0.03 + u * 0.01);
      ball(c, DARK, 0.05, -0.86, 0.013 + u * 0.01);
      path(c, '#d08f66', 'M-.012-.86L.022-.8L-.018-.8Z');
      path(c, '#8d8a86', 'M0-.785Q-.09-.8-.1-.75Q-.04-.755 0-.77Q.04-.755.1-.75Q.09-.8 0-.785Z');
    },
  },
  ana: {
    tall: 1.6, skin: '#f0bb93', sleeve: '#c2304a', legs: '#2c2440',
    body(c, front) {
      path(c, '#c2304a', 'M-.13-.7Q0-.735.13-.7L.16-.36Q0-.32-.16-.36Z');
      path(c, '#2c2440', 'M-.145-.4H.145L.12-.2H-.12Z');
      if (front) path(c, '#fff', 'M-.045-.72L0-.56L.045-.72Z');
    },
    head(c, front, u) {
      if (front) ball(c, '#3a1c1a', 0, -0.87, 0.155, 0.15);
      path(c, front ? this.skin : '#3a1c1a', 'M-.105-.95H.105L.1-.79Q0-.7-.1-.79Z');
      if (!front) return path(c, '#3a1c1a', 'M-.15-.75Q-.18-1.02 0-1.02Q.18-1.02.15-.75Q0-.72-.15-.75Z');
      path(c, '#3a1c1a', 'M-.155-.77Q-.17-1.01.01-1.01Q.17-1.01.155-.77L.105-.8L.1-.93Q-.03-.9-.09-.95L-.105-.8Z');
      for (const s of [-1, 1]) {
        path(c, '#fff', `M${s * 0.02}-.86Q${s * 0.05}${-0.885 - u * 0.02} ${s * 0.085}-.865Q${s * 0.05}-.84 ${s * 0.02}-.86Z`);
        ball(c, DARK, s * 0.052, -0.862, 0.013 + u * 0.004);
        line(c, '#3a1c1a', 0.013, `M${s * 0.025}${-0.905 - u * 0.02}L${s * 0.09}${-0.9 - u * 0.02}`);
      }
      path(c, '#b01e35', 'M-.045-.79H.045Q.03-.755 0-.755Q-.03-.755-.045-.79Z');
      path(c, '#fff', 'M-.035-.79H.035L.03-.779H-.03Z');
    },
  },
  hic: {
    tall: 1.5, skin: '#dfa377', sleeve: '#5d8f3a', legs: '#6a4a2c',
    body(c) {
      path(c, '#5d8f3a', 'M-.14-.68Q0-.74.14-.68Q.24-.46.2-.26Q0-.2-.2-.26Q-.24-.46-.14-.68Z');
      line(c, '#8cbf5d', 0.03, 'M-.21-.42Q0-.36.21-.42M-.2-.52Q0-.46.2-.52');
    },
    head(c, front, u) {
      path(c, this.skin, 'M-.1-.93Q0-1.02.1-.93Q.17-.8.12-.73Q0-.66-.12-.73Q-.17-.8-.1-.93Z');
      path(c, '#7c2f6b', 'M-.13-.9Q-.12-1.06 0-1.06Q.12-1.06.13-.9Q0-.94-.13-.9Z');
      ball(c, '#f3e3c0', 0.02, -1.07, 0.035);
      if (!front) return;
      for (const s of [-1, 1]) {
        ball(c, '#fff', s * 0.05, -0.845, 0.032 + u * 0.01, 0.03 + u * 0.016);
        ball(c, DARK, s * 0.045, -0.845, 0.011);
      }
      ball(c, '#c97a55', 0, -0.8, 0.026, 0.02);
      ball(c, DARK, 0, -0.745, 0.02 + u * 0.012);
    },
  },
  enka: {
    tall: 1.66, skin: '#d99a6c', sleeve: '#26337a', legs: '#e8dcc0',
    body(c, front) {
      path(c, '#26337a', 'M-.14-.71Q0-.74.14-.71L.18-.06H-.18Z');
      path(c, '#d9a02c', 'M-.155-.5H.155L.16-.4H-.16Z');
      path(c, '#e9e4d2', 'M-.15-.2Q-.08-.27-.02-.2Q.05-.13.17-.22V-.06H-.17Z');
      if (front) path(c, '#e9e4d2', 'M-.05-.725L.015-.55L.07-.725L.045-.73L.012-.62L-.025-.73Z');
    },
    head(c, front, u) {
      path(c, this.skin, 'M-.105-.95H.105L.115-.78L.07-.715H-.07L-.115-.78Z');
      if (!front) return path(c, '#17141f', 'M-.125-.78Q-.17-1.09 0-1.08Q.17-1.09.125-.78Q0-.73-.125-.78Z');
      path(c, '#17141f', 'M-.125-.82L-.11-.95Q-.17-1.12.03-1.11Q.21-1.11.18-1Q.12-.91-.06-.94L-.1-.92ZM.125-.82L.11-.95L.095-.9Z');
      for (const s of [-1, 1]) {
        line(c, '#17141f', 0.024, `M${s * 0.018}-.88L${s * 0.09}${-0.9 - u * 0.02}`);
        line(c, DARK, 0.014 + u * 0.012, `M${s * 0.03}-.848H${s * 0.075}`);
      }
      path(c, '#b97a4f', 'M-.02-.85L-.03-.795H.03L.02-.85Z');
      line(c, DARK, 0.014, 'M-.04-.76Q0-.775.04-.76');
    },
  },
  jii: {
    tall: 1.42, skin: '#e2ad86', sleeve: '#8a3a2c', legs: '#5a5148',
    body(c) {
      path(c, '#8a3a2c', 'M-.13-.68Q0-.76.13-.68Q.24-.5.21-.22Q0-.16-.21-.22Q-.24-.5-.13-.68Z');
      line(c, '#c97b45', 0.02, 'M-.13-.6L-.15-.24M0-.7V-.2M.13-.6L.15-.24M-.2-.45H.2');
    },
    head(c, front, u) {
      ball(c, this.skin, 0, -0.83, 0.135, 0.125);
      if (!front) return path(c, '#f2eee4', 'M-.145-.84Q-.13-.7 0-.71Q.13-.7.145-.84Q.07-.78 0-.78Q-.07-.78-.145-.84Z');
      for (const s of [-1, 1]) {
        ball(c, '#f2eee4', s * 0.137, -0.82, 0.032, 0.05);
        path(c, '#f2eee4', `M${s * 0.02}${-0.885 - u * 0.035}Q${s * 0.07}${-0.93 - u * 0.035} ${s * 0.11}${-0.87 - u * 0.03}Q${s * 0.06}${-0.885 - u * 0.03} ${s * 0.02}${-0.865 - u * 0.03}Z`);
        if (u < 0.3) line(c, DARK, 0.012, `M${s * 0.03}-.84Q${s * 0.055}-.825 ${s * 0.08}-.84`);
        else {
          ball(c, '#fff', s * 0.055, -0.84, 0.03 * u, 0.034 * u);
          ball(c, DARK, s * 0.055, -0.84, 0.01);
        }
      }
      ball(c, '#cf8d68', 0, -0.795, 0.034, 0.028);
      line(c, DARK, 0.012, 'M-.035-.745H.035');
    },
  },
  bucho: {
    tall: 1.15, skin: '#a9b765', sleeve: '#a9b765', legs: '#8aa24e', short: true,
    body(c, front) {
      ball(c, front ? '#d9cf8e' : '#5f7a35', 0, -0.42, front ? 0.24 : 0.3, 0.33);
      if (front) {
        line(c, '#5f7a35', 0.07, 'M-.22-.62Q-.33-.4-.2-.18M.22-.62Q.33-.4.2-.18');
        line(c, '#b3a75f', 0.014, 'M0-.7V-.14M-.21-.5H.21M-.22-.32H.22');
        path(c, '#33306a', 'M-.03-.74H.03L.045-.5L0-.45L-.045-.5Z');
      } else line(c, '#33451f', 0.018, 'M-.1-.72L-.14-.42L-.08-.13M.1-.72L.14-.42L.08-.13M-.29-.46L-.14-.42L.14-.42L.29-.46');
    },
    head(c, front, u) {
      ball(c, this.skin, 0, -0.88, 0.115, 0.13);
      if (!front) return;
      for (const s of [-1, 1]) {
        ball(c, '#f4f1cf', s * 0.06, -0.92, 0.03 + u * 0.012);
        ball(c, DARK, s * 0.06, -0.92, 0.012);
      }
      line(c, '#33451f', 0.014, 'M-.06-.83Q0-.81.06-.83');
    },
  },
};
/* 耳のいい ばあちゃん: 白いおだんご、かっぽうぎ、大きな耳 */
const bigEar = (c, skin, s, r) => {
  ball(c, skin, s * (0.12 + r * 0.6), -0.83, r, r * 1.3, s * 0.25);
  line(c, '#a8623f', r * 0.28, `M${s * (0.12 + r * 0.45)} ${-0.83 - r * 0.6}Q${s * (0.12 + r * 1.3)} ${-0.83 - r * 0.2} ${s * (0.12 + r * 0.55)} ${-0.83 + r * 0.5}`);
};
WHO.mimi = {
  tall: 1.34, skin: '#eab48c', sleeve: '#f7f3ea', legs: '#3d5a78',
  body(c, front) {
    path(c, '#3d5a78', 'M-.13-.69Q0-.75.13-.69L.2-.18Q0-.14-.2-.18Z');
    path(c, '#f7f3ea', 'M-.13-.69Q0-.74.13-.69L.17-.34Q0-.3-.17-.34Z');
    if (front) line(c, '#c9bfae', 0.014, 'M-.06-.52H.06V-.42H-.06Z');
    else line(c, '#3d5a78', 0.028, 'M0-.7V-.36M0-.52l-.08.05M0-.52l.08.05');
  },
  head(c, front, u, o) {
    const r = 0.042 + (o.ear ?? 0) * 0.085;
    ball(c, '#dcd8d2', 0, -1.0, 0.075, 0.065);
    line(c, '#c2304a', 0.018, 'M-.085-1.02L.085-.975');
    if (front) for (const s of [-1, 1]) bigEar(c, this.skin, s, 0.055 + u * 0.02);
    else bigEar(c, this.skin, -1, 0.042);
    ball(c, front ? this.skin : '#dcd8d2', 0, -0.84, 0.135, 0.13);
    if (!front) return bigEar(c, this.skin, 1, r);
    path(c, '#dcd8d2', 'M-.14-.86Q-.13-.99 0-.98Q.13-.99.14-.86Q.07-.95 0-.91Q-.07-.95-.14-.86Z');
    for (const s of [-1, 1]) {
      line(c, '#5a3a2c', 0.012, `M${s * 0.055 - 0.038}-.845a.038.034 0 1 0 .076 0a.038.034 0 1 0-.076 0`);
      ball(c, DARK, s * 0.055, -0.845, 0.01 + u * 0.008);
    }
    line(c, '#5a3a2c', 0.01, 'M-.018-.85H.018');
    ball(c, '#cf8d68', 0, -0.8, 0.022, 0.018);
    ball(c, DARK, 0, -0.752, 0.024, 0.012 + u * 0.012);
  },
};
/* しゃしん屋さん: ベレー帽、ちょうネクタイ。ふりむくと、顔の前に 大きなレンズ */
WHO.shashin = {
  tall: 1.62, skin: '#e8ae85', sleeve: '#e9e4d2', legs: '#3a2a22',
  body(c, front) {
    path(c, '#e9e4d2', 'M-.14-.71Q0-.75.14-.71L.15-.34H-.15Z');
    path(c, '#7a4a28', front ? 'M-.14-.71L-.04-.7L0-.5L.04-.7L.14-.71L.15-.34H-.15Z' : 'M-.13-.7Q0-.66.13-.7L.15-.34H-.15Z');
    if (!front) line(c, '#2b1a12', 0.022, 'M-.11-.71L.12-.4');
  },
  head(c, front, u) {
    ball(c, front ? this.skin : '#4a2c1c', 0, -0.85, 0.115, 0.13);
    path(c, '#1d1a26', 'M-.15-.93Q-.14-1.06.03-1.05Q.19-1.04.15-.94Q0-.9-.15-.93Z');
    ball(c, '#1d1a26', 0.02, -1.065, 0.018, 0.026);
    if (!front) return;
    ball(c, DARK, -0.05, -0.87, 0.013);
    path(c, '#2b2b33', 'M-.03-.91H.19V-.76H-.03Z');
    ball(c, '#c9ced6', 0.08, -0.835, 0.066 + u * 0.01);
    ball(c, '#17141f', 0.08, -0.835, 0.048 + u * 0.01);
    ball(c, '#8fd0e8', 0.063, -0.853, 0.015 + u * 0.006);
    line(c, '#3a1c1a', 0.018, 'M-.08-.775Q-.04-.755 0-.775');
    path(c, '#c2304a', 'M0-.7L-.07-.735V-.665ZM0-.7L.07-.735V-.665Z');
  },
};
/** 自分や友だちが鬼のとき。ポスターの子と同じ赤いぼうしに、影の色の上着。 */
const CHILD = {
  tall: 1.36, skin: '#f3b98c', sleeve: '#4a1f66', legs: '#f1e6d2',
  body(c, front) {
    path(c, '#4a1f66', 'M-.115-.67Q0-.71.115-.67Q.17-.5.165-.28Q0-.23-.165-.28Q-.17-.5-.115-.67Z');
    if (front) line(c, '#ffdf6b', 0.018, 'M0-.67V-.26');
  },
  head(c, front, u) {
    ball(c, front ? this.skin : '#2a1720', 0, -0.825, 0.155, 0.15);
    if (front) {
      for (const s of [-1, 1]) {
        ball(c, DARK, s * 0.055, -0.81, 0.017 + u * 0.01, 0.017 + u * 0.016);
        line(c, '#2a1720', 0.016, `M${s * 0.03}${-0.855 - u * 0.01}L${s * 0.085}${-0.87 - u * 0.015}`);
      }
      line(c, DARK, 0.016, 'M-.04-.74Q0-.725.04-.74');
    }
    path(c, '#fff0cf', 'M-.165-.84Q-.16-1 0-1Q.16-1 .165-.84Q0-.9-.165-.84Z');
    ball(c, '#fff0cf', 0, -1.01, 0.04);
  },
};
export const tallOf = (id) => (WHO[id] ?? CHILD).tall;
/** o: { front, stare（0〜1）, t, point（指さす。-1〜1、なければ null）, hop, ear（0〜1）, raise（0〜1） } */
export function oni(c, id, o) {
  const L = WHO[id] ?? CHILD;
  c.save();
  c.lineCap = c.lineJoin = 'round';
  for (const s of [-1, 1]) {
    line(c, L.legs, L.short ? 0.12 : 0.085, `M${s * 0.065}-.34L${s * 0.075}-.04`);
    ball(c, DARK, s * 0.085, -0.02, 0.06, 0.03);
  }
  const arm = (d, hx, hy) => {
    line(c, L.sleeve, 0.08, d);
    ball(c, L.skin, hx, hy, 0.042);
  };
  if (!o.front) {
    // うで: かべに ひじをついて、目をかくす
    L.body(c, false);
    L.head(c, false, 0, o);
    const ear = id === 'mimi' ? (o.ear ?? 0) : 0;
    const up = id === 'shashin' ? (o.raise ?? 0) : 0;
    for (const s of [-1, 1]) {
      if (s > 0 && up) continue;
      // 右手は、足音がすると 耳のうしろへ
      const k = s > 0 ? ear : 0;
      const [x, y] = [s * (0.11 + k * 0.2), -0.87 + k * 0.14];
      arm(`M${s * 0.13}-.62L${s * 0.25}-.7L${x} ${y}`, x, y);
    }
    if (up) {
      // 光る道具を、頭の上へ
      const [x, y] = [0.13 + up * 0.17, -0.87 - up * 0.3];
      arm(`M.13-.62L${0.25 + up * 0.06} ${-0.7 - up * 0.1}L${x} ${y}`, x, y);
      line(c, '#2b2b33', 0.045, `M${x} ${y}v-.13`);
      path(c, '#2b2b33', `M${x - 0.22} ${y - 0.23}h.44l-.06.12h-.32Z`);
      ball(c, '#fff6d8', x, y - 0.23, 0.2, 0.02 + up * 0.04);
    }
  } else {
    if (o.point === null) for (const s of [-1, 1]) arm(`M${s * 0.13}-.62L${s * 0.24}-.5L${s * 0.17}-.38`, s * 0.15, -0.38);
    else arm('M-.13-.62L-.25-.5L-.17-.38', -0.15, -0.38);
    L.body(c, true);
    L.head(c, true, o.stare, o);
    if (o.point !== null) {
      // こちらを まっすぐ指すので、手が 大きく見える
      line(c, L.sleeve, 0.1, `M.12-.63L${0.05 + o.point * 0.1}-.5`);
      const [x, y] = [0.03 + o.point * 0.12, -0.45];
      ball(c, L.skin, x, y, 0.085, 0.075);
      ball(c, L.skin, x - 0.012, y + 0.05, 0.036, 0.05);
      ball(c, mix(L.skin, '#ffffff', 0.45), x - 0.012, y + 0.075, 0.018, 0.018);
    }
  }
  c.restore();
}

/* ---- 走る人から見た広場。夕日は、せなかにある ---- */
export function viewOf(w, h) {
  const f = Math.min(h * 0.86, w * 2.1, 900);
  return { w, h, f, cx: w / 2, hy: h * 0.42, eye: 1.05, half: Math.min(w * 0.4, h * 0.5) };
}
/** d: せなかまで（TOUCH で手がとどく）。gap: そこから手前へ何m */
const zOf = (d) => Math.max(0.5, d) + 0.9;
export const scaleAt = (V, d) => V.f / zOf(d);
const footAt = (V, d) => V.hy + V.eye * scaleAt(V, d);
export function field(c, V, d, dusk) {
  const { w, h, hy, cx } = V;
  const sky = c.createLinearGradient(0, 0, 0, hy);
  sky.addColorStop(0, mix('#4b3a86', '#1c1440', dusk));
  sky.addColorStop(1, mix('#d98aa0', '#6b3a78', dusk));
  c.fillStyle = sky;
  c.fillRect(0, 0, w, hy + 2);
  // 東の空には、もう月
  ball(c, mix('#ffe9d0', '#fff6d8', dusk), w * 0.2, h * 0.2, Math.min(w, h) * 0.035);
  // 地面
  const g = c.createLinearGradient(0, hy, 0, h);
  g.addColorStop(0, mix('#f7a04a', '#a83f4c', dusk));
  g.addColorStop(1, mix('#d9663a', '#5a1f42', dusk));
  c.fillStyle = g;
  c.fillRect(0, hy, w, h - hy);
  // かべ。鬼の すぐうしろ。日が まともに 当たっている
  const s = V.f / (zOf(d) + 0.45);
  const base = V.hy + V.eye * s;
  const top = base - 2.5 * s;
  const wide = Math.max(5.2 * s, w);
  const wg = c.createLinearGradient(0, top, 0, base);
  wg.addColorStop(0, mix('#ffd070', '#ef7443', dusk));
  wg.addColorStop(1, mix('#f58d48', '#b8404c', dusk));
  c.fillStyle = mix('#8c3f4e', '#3d173c', dusk);
  c.fillRect(cx - wide - s * 0.1, top - s * 0.16, wide * 2 + s * 0.2, s * 0.18);
  c.fillStyle = wg;
  c.fillRect(cx - wide, top, wide * 2, base - top);
  c.strokeStyle = 'rgba(120,34,40,.24)';
  c.lineWidth = Math.max(1, s * 0.012);
  c.beginPath();
  for (let r = 0; r < 6; r++) {
    const y = base - r * 0.42 * s;
    c.moveTo(cx - wide, y);
    c.lineTo(cx + wide, y);
    const most = Math.min(40, Math.ceil(wide / (0.9 * s)));
    for (let i = -most; i <= most; i++) {
      const x = cx + (i + (r % 2 ? 0.5 : 0)) * 0.9 * s;
      if (Math.abs(x - cx) > wide) continue;
      c.moveTo(x, y);
      c.lineTo(x, Math.max(top, y - 0.42 * s));
    }
  }
  c.stroke();
  // 走ると、うしろへ流れる 線（1mごと、5mごとに 太い）
  for (let m = 0; m < d + 2; m++) {
    const near = d - m;
    if (near < -0.2) break;
    const y = footAt(V, near);
    if (y > h) continue;
    c.strokeStyle = `rgba(255,240,207,${m % 5 ? 0.16 : 0.4})`;
    c.lineWidth = Math.max(1, scaleAt(V, near) * (m % 5 ? 0.02 : 0.045));
    c.beginPath();
    c.moveTo(cx - 1.7 * scaleAt(V, near), y);
    c.lineTo(cx + 1.7 * scaleAt(V, near), y);
    c.stroke();
  }
  return { base, s };
}
/** 鬼の足もと */
export const oniAt = (V, d) => ({ x: V.cx, y: footAt(V, d), s: scaleAt(V, d) });
/** いっしょに走る子の うしろ姿。前にいる子だけ見える。 */
export function mate(c, V, me, k, o) {
  const gap = me.d - k.d;
  if (gap < 0.5) return;
  const s = V.f / (gap + 1.7);
  const y = V.hy + V.eye * s;
  // 鬼を かくさないように、近い子ほど わきへ
  const x = V.cx + Math.sign(k.lane) * Math.max(V.half * 0.5, s * k.tall * (k.id === 'tama' && k.lane < 0 ? 0.42 : 0.34) + V.w * 0.12);
  c.save();
  c.globalAlpha = Math.min(1, (gap - 0.5) * 2.5);
  c.translate(x, y);
  c.scale(s * k.tall, s * k.tall);
  kid(c, k.id, { step: k.step, tilt: Math.sin(k.step) * 0.05, flap: 0, drift: k.v ? -0.1 : 0, t: o.t, face: o.face ?? '', back: !o.face, k: 0.1 });
  c.restore();
}
/** 自分の影。夕日が ま後ろなので、足もとから 鬼のほうへ のびる。風船も マフラーも、ここに映る。 */
let sheet = null;
export function mine(c, V, k, pose) {
  const y = V.h - Math.max(118, V.h * 0.14);
  const len = Math.min(V.h * 0.34, 300);
  // 手足が重なった所だけ 濃くならないように、べつの紙に 1色でぬってから うすく置く
  sheet ??= document.createElement('canvas');
  const [w, h, n] = [len * 1.5, len * 2, 2];
  sheet.width = w * n;
  sheet.height = h * n;
  const p = sheet.getContext('2d');
  p.scale(n, n);
  p.translate(w / 2, h - len * 0.1);
  p.scale(len * 0.62, len);
  kid(p, k.id, { ...pose, shade: INK });
  c.save();
  c.globalAlpha = 0.6;
  c.drawImage(sheet, V.cx - w / 2, y + len * 0.26 - h, w, h);
  c.restore();
}
export { CREAM, SUN };
