/*
 * もとはといえば: 絵。1冊のぬり絵のように、線（紺）と色の面が少しずれて刷られている。
 * 人は足もとが (0, 0)、物は置いた面のまん中が (0, 0)。PEOPLE と THINGS の関数は、姿（pose）の名前を受けとる。
 */
export const N = '#23264f';
const RED = '#ec5a44';
const YEL = '#f4bf3c';
const TEAL = '#3f9e98';
const PINK = '#f3a6a0';
const CREAM = '#fbf1dc';
const WOOD = '#c98a55';
const WHITE = '#fffdf6';

export const line = (d, w = 3.2, c = N) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const ink = (d, f, w = 3.2) => `<path d="${d}" fill="${f}" transform="translate(2 2)"/>${line(d, w)}`;
const flat = (d, f, o = 1) => `<path d="${d}" fill="${f}" opacity="${o}"/>`;
const box = (x, y, w, h, r = 3) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`;
const oval = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
const at = (x, y, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})">${s}</g>`;
const limb = (pts, c, w = 11) => {
  const d = `M${pts.map((p) => p.join(' ')).join('L')}`;
  return line(d, w + 6) + line(d, w, c);
};
const hand = ([x, y], c) => ink(oval(x, y, 6), c, 3);

/* ---- 顔 ---- 目の形は人ごとにちがう */
function mouth(k, x, y, w = 9) {
  if (k === 'shock') return ink(oval(x, y + 3, w * 0.55, w * 0.85), RED, 3);
  if (k === 'happy') return ink(`M${x - w} ${y - 2}h${2 * w}q-2 ${w + 2} ${-w} ${w + 2}q${-w + 2} 0 ${-w} ${-w - 2}Z`, RED, 3);
  if (k === 'sour') return line(`M${x - w} ${y + 3}q${w / 3} -7 ${(w * 2) / 3} 0t${(w * 2) / 3} 0t${(w * 2) / 3} 0`, 3);
  if (k === 'sorry') return line(`M${x - w * 0.7} ${y + 4}q${w * 0.7} -7 ${w * 1.4} 0`, 3);
  if (k === 'eat') return ink(oval(x, y + 1, w * 0.7, 4), RED, 3);
  return line(`M${x - w * 0.6} ${y + 1}q${w * 0.6} 4 ${w * 1.2} 0`, 3);
}

const FATHER = {
  skin: '#f0b98a', shirt: '#7fb2d9', leg: '#4d6ba8',
  head: (k) => ink('M-21 -34q-3 -16 20 -16t21 14l2 34q-1 14 -21 14t-23 -13Z', '#f0b98a')
    + flat('M-23 -33q-3 -22 21 -22q18 0 23 10q-5 9 -15 5q-15 -6 -20 5q-3 8 -9 2Z', N)
    + line('M-15 -26h10M5 -26h10', 4.6)
    + (k === 'shut' || k === 'sorry' || k === 'sour' ? line('M-14 -18q4 4 8 0M6 -18q4 4 8 0', 3) : k === 'shock' ? ink(oval(-10, -18, 4.5, 6), WHITE, 2.6) + ink(oval(10, -18, 4.5, 6), WHITE, 2.6) : line('M-10 -20v5M10 -20v5', 4))
    + ink('M-3 -17q-4 9 1 10q7 1 6 -4Z', '#e09a6b', 2.8) + mouth(k, 1, 0, 8)
    + `<g fill="${N}" opacity=".5"><circle cx="-13" cy="3" r="1"/><circle cx="-8" cy="7" r="1"/><circle cx="12" cy="3" r="1"/><circle cx="7" cy="7" r="1"/><circle cx="0" cy="9" r="1"/></g>`,
};
const MOTHER = {
  skin: '#fbd3b0', shirt: '#e98a5b', leg: '#8b5a7c',
  head: (k) => flat(oval(0, -50, 12, 11), '#7a3b2e') + line(oval(0, -50, 12, 11), 3)
    + ink('M0 -41q17 5 20 24q2 20 -20 22q-22 -2 -20 -22q3 -19 20 -24Z', '#fbd3b0')
    + flat('M-21 -14q0 -26 21 -30q21 4 21 30q-5 -14 -21 -20q-16 6 -21 20Z', '#7a3b2e') + line('M-21 -14q0 -26 21 -30q21 4 21 30', 3)
    + (k === 'shock' ? ink(oval(-9, -13, 5), WHITE, 2.6) + ink(oval(9, -13, 5), WHITE, 2.6) + flat(oval(-9, -13, 1.8), N) + flat(oval(9, -13, 1.8), N) : line('M-14 -14q5 -5 10 0M4 -14q5 -5 10 0M-15 -13l-3 -3M15 -13l3 -3', 3))
    + line('M0 -10l2 4h-3', 2.4) + mouth(k, 0, -2, 7),
};
const GRANNY = {
  skin: '#f4c9a4', shirt: '#9a77b8', leg: '#5a4a7c',
  head: (k) => flat('M-26 -10q-9 -8 0 -16q-4 -14 11 -15q8 -12 21 -4q16 -2 17 12q12 8 3 20q-3 10 -12 8h-30q-9 2 -10 -5Z', '#c9c7d6') + line('M-26 -10q-9 -8 0 -16q-4 -14 11 -15q8 -12 21 -4q16 -2 17 12q12 8 3 20', 3)
    + ink('M-20 -16q0 -10 20 -10t20 10q2 20 -20 20t-20 -20Z', '#f4c9a4')
    + (k === 'sour' ? line('M-15 -13l8 4l-8 4M15 -13l-8 4l8 4', 3) + flat(oval(-15, 0, 4), RED, 0.5) + flat(oval(15, 0, 4), RED, 0.5)
      : k === 'pray' ? line('M-13 -9q4 -4 8 0M5 -9q4 -4 8 0', 3)
        : ink(oval(-9, -10, 8), WHITE, 2.8) + ink(oval(9, -10, 8), WHITE, 2.8) + line('M-1 -10h2', 2.8) + flat(oval(-8, -9, k === 'shock' ? 4 : 2), N) + flat(oval(10, -9, k === 'shock' ? 4 : 2), N))
    + mouth(k === 'pray' ? 'calm' : k, 0, -1, 6) + line('M-17 -2l4 2M17 -2l-4 2', 2),
};
const SISTER = {
  skin: '#ffd9bd', shirt: YEL, leg: RED,
  head: (k) => ink('M-22 -20q0 -20 22 -20t22 20q1 26 -22 26t-22 -26Z', '#ffd9bd')
    + flat('M-25 -10v-12q1 -23 25 -23t25 23v12h-7l-2 -12q-16 5 -32 0l-2 12Z', '#3a2f4a') + line('M-25 -10v-12q1 -23 25 -23t25 23v12', 3)
    + (k === 'shut' || k === 'wish' ? line('M-17 -11q4 4 8 0M9 -11q4 4 8 0', 3) : flat(oval(-13, -11, 2.8, 3.6), N) + flat(oval(13, -11, 2.8, 3.6), N))
    + flat(oval(-16, -3, 4, 3), RED, 0.45) + flat(oval(16, -3, 4, 3), RED, 0.45) + mouth(k === 'wish' ? 'calm' : k, 0, -4, 6),
};

const standLegs = (h, w = 9) => [[[-w, -h], [-w - 1, 0]], [[w, -h], [w + 1, 0]]];
/** 立つ人: 足、胴、うで、頭の順に重ねる。front のうでは頭の前 */
function person(who, { h = 58, torso = 54, wide = 17, arms = [], legs, face = 'calm', lean = 0, front = false, extra = '', apron = false, tilt = 0 }) {
  const ls = (legs ?? standLegs(h)).map((l) => limb(l, who.leg, 12) + flat(`M${l.at(-1)[0] - 8} ${l.at(-1)[1] + 4}q0 -9 9 -9q10 0 10 9Z`, N)).join('');
  const top = -h - torso;
  const t = ink(`M${-wide} ${-h + 4}L${-wide + 2 + lean} ${top + 8}q2 -9 ${wide - 2} -9t${wide - 2} 9L${wide} ${-h + 4}Z`, who.shirt)
    + (apron ? ink(`M${-wide + 6} ${-h + 16}v-34h${2 * wide - 12}v34Z`, CREAM, 2.6) : '')
    + (who === FATHER ? line(`M${-wide + 7 + lean / 2} ${top + 14}L${-wide + 6} ${-h}M${lean / 2} ${top + 12}L0 ${-h}M${wide - 7 + lean / 2} ${top + 14}L${wide - 6} ${-h}`, 2, '#eaf3fa') : '');
  const as = arms.map((a) => limb(a, who.shirt, 9) + hand(a.at(-1), who.skin)).join('');
  // どなる顔: 太いまゆと、大きくあいた口
  const angry = face === 'angry';
  const hd = at(lean, top - 3, who.head(angry ? 'shock' : face) + (angry ? line('M-17 -27l11 6M17 -27l-11 6', 4.6) : ''), tilt);
  return ls + t + (front ? hd + as : as + hd) + extra;
}

export const PEOPLE = {
  chichi(p) {
    if (p === 'sneeze') return person(FATHER, { arms: [[[-15, -100], [-22, -80], [-4, -112]], [[17, -100], [26, -84], [12, -111]]], face: 'shut', lean: 9, tilt: 12, front: true, extra: ink('M-6 -124l20 -5l5 14l-17 6Z', WHITE, 2.8) + line('M36 -124l16 -6M38 -114l20 1M35 -104l15 7', 3) });
    if (p === 'sit') return at(0, 0, person(FATHER, { h: 10, legs: [[[-6, -12], [28, -10], [54, -4]], [[8, -12], [34, -20], [60, -14]]], arms: [[[-14, -54], [-32, -30], [-30, -6]], [[14, -54], [36, -40], [30, -62]]], face: 'shock' }));
    if (p === 'step') return person(FATHER, { h: 58, arms: [[[-15, -100], [-30, -110], [-34, -128]], [[15, -100], [34, -104], [44, -120]]], legs: [[[-9, -58], [-12, 0]], [[9, -58], [22, -36], [20, -8]]], face: 'shock' });
    if (p === 'ladder') return person(FATHER, { arms: [[[-15, -100], [-24, -122], [-10, -168]], [[15, -100], [28, -92], [22, -70]]], face: 'calm' });
    if (p === 'handstand') return `<g transform="translate(0 -46) rotate(180) translate(0 158)">${person(FATHER, { arms: [[[-15, -100], [-22, -130], [-22, -198]], [[15, -100], [22, -130], [22, -198]]], legs: [[[-9, -58], [-18, -28], [-10, 0]], [[9, -58], [22, -30], [24, 0]]], face: 'happy' })}</g>`;
    if (p === 'kone') return person(FATHER, { arms: [[[-15, -100], [-28, -76], [-20, -70]], [[15, -100], [28, -76], [20, -70]]] });
    // 首に冷たい水: 片手は首へ、片手は上へ
    if (p === 'hya') return person(FATHER, { arms: [[[-15, -100], [-36, -112], [-44, -134]], [[17, -100], [34, -98], [13, -110]]], face: 'shock', lean: -6, tilt: -10, front: true, extra: flat('M11 -124q7 9 0 13q-7 -4 0 -13Z', '#6fb3d6') + line('M11 -124q7 9 0 13q-7 -4 0 -13Z', 2.4) + line('M30 -112l12 -4M30 -102l13 3', 3) });
    if (p === 'white') return person(FATHER, { arms: [[[-15, -100], [-24, -76], [-14, -60]], [[15, -100], [28, -84], [22, -112]]], front: true, extra: flat('M-9 -113q9 -6 20 0q2 9 -10 9t-10 -9Z', WHITE) + line('M12 -112l16 -5', 4, TEAL) });
    if (p === 'shut') return person(FATHER, { arms: [[[-15, -100], [-24, -78], [-20, -56]], [[15, -100], [24, -78], [20, -56]]], face: 'sour', tilt: 4, extra: line('M-34 -120q-8 -6 -4 -14M36 -120q8 -6 4 -14', 3, RED) });
    if (p === 'hya2') return person(FATHER, { arms: [[[-15, -100], [-36, -104], [-44, -128]], [[15, -100], [36, -104], [44, -128]]], face: 'shock' });
    if (p === 'fuku') return person(FATHER, { arms: [[[-15, -100], [-30, -124], [-38, -168]], [[15, -100], [28, -84], [20, -62]]], face: 'happy' });
    // 体重計の上: 息を止めて、おなかをへこませる。はだし
    const bare = (l, r) => [l, r].map(([x, y]) => ink(oval(x, y, 10, 5), FATHER.skin, 2.8)).join('');
    if (p === 'socks') return person(FATHER, { arms: [[[-15, -100], [-24, -78], [-20, -56]], [[15, -100], [24, -78], [20, -56]]], extra: [-11, 11].map((x) => ink(oval(x, 0, 10, 6), WHITE, 2.8) + line(`M${x - 5} -2h10`, 2.4, RED)).join('') });
    if (p === 'hakaru') return person(FATHER, { wide: 14, face: 'shut', arms: [[[-12, -100], [-32, -88], [-40, -70]], [[12, -100], [32, -88], [40, -70]]], extra: bare([-11, 1], [11, 1]) });
    // 正座して、両手で頭の上の物をおさえる。右足だけ、よそへのびている
    if (p === 'boushi') return person(FATHER, { h: 12, torso: 46, wide: 19, legs: [[[-10, -8], [-26, -4]], [[10, -8], [30, -10], [44, -6]]], arms: [[[-17, -46], [-36, -72], [-24, -108]], [[17, -46], [36, -72], [24, -108]]], front: true });
    if (p === 'sit2') return person(FATHER, { h: 12, torso: 46, wide: 19, legs: [[[-10, -8], [-26, -4]], [[10, -8], [26, -4]]], arms: [[[-17, -46], [-26, -28], [-10, -14]], [[17, -46], [26, -28], [10, -14]]] });
    if (p === 'taberu') return person(FATHER, { arms: [[[-15, -100], [-28, -80], [-16, -66]], [[15, -100], [32, -84], [10, -108]]], face: 'happy', front: true, extra: flat(oval(8, -112, 5, 4), '#f59b33') });
    // 掛け軸のつもり: こたつの上で、両手を上げて、せのび。目はあけて、にこにこ（目をとじて壁につるすと、こわく見えた）
    if (p === 'jiku') return person(FATHER, { h: 62, wide: 14, face: 'happy', arms: [[[-12, -104], [-32, -138], [-14, -182]], [[12, -104], [32, -138], [14, -182]]], front: true });
    // できばえを、はなれて見る
    if (p === 'miru' || p === 'miru2') return person(FATHER, { arms: p === 'miru' ? [[[-15, -100], [-30, -80], [-18, -62]], [[15, -100], [32, -90], [11, -100]]] : [[[-15, -100], [-34, -84], [-17, -62]], [[15, -100], [34, -84], [17, -62]]], front: true, tilt: p === 'miru' ? 8 : -8 });
    if (p === 'mienai') return person(FATHER, { arms: [[[-15, -100], [-36, -96], [-52, -108]], [[15, -100], [36, -92], [50, -106]]], legs: [[[-9, -58], [-14, 0]], [[9, -58], [24, -26], [18, 2]]], face: 'shock', extra: bare([-14, 1], [18, 3]) });
    return person(FATHER, { arms: [[[-15, -100], [-24, -78], [-20, -56]], [[15, -100], [24, -78], [20, -56]]] });
  },
  haha(p) {
    const o = { h: 48, torso: 50, wide: 18, apron: true };
    if (p === 'oko' || p === 'oko2') return person(MOTHER, { ...o, arms: [[[-16, -88], [-37, -72], [-20, -56]], [[16, -88], [37, -72], [20, -56]]], face: 'angry' });
    if (p === 'zaru') return person(MOTHER, { ...o, arms: [[[-16, -88], [-30, -68], [-18, -62]], [[16, -88], [30, -68], [18, -62]]], face: 'happy' });
    if (p === 'kona' || p === 'pour') {
      const white = flat(oval(0, -113, 17, 16), WHITE) + line('M-11 -116q4 4 8 0M3 -116q4 4 8 0', 3) + (p === 'pour' ? line('M-6 -105q6 5 12 0', 3) : ink(oval(0, -104, 3.5, 4), RED, 2.4)) + [[-22, -138, 4], [20, -142, 5], [26, -120, 3], [-27, -110, 3], [-10, -92, 4], [12, -80, 3]].map(([x, y, r]) => flat(oval(x, y, r), WHITE)).join('');
      return person(MOTHER, { ...o, front: true, extra: white, arms: p === 'pour' ? [[[-16, -88], [-38, -82], [-52, -70]], [[16, -88], [0, -66], [-38, -88]]] : [[[-16, -88], [-34, -84], [-40, -66]], [[16, -88], [34, -84], [40, -66]]] });
    }
    if (p === 'air') return person(MOTHER, { ...o, arms: [[[-16, -88], [-34, -100], [-42, -124]], [[16, -88], [34, -100], [42, -124]]], face: 'happy', tilt: -8 });
    if (p === 'hold') return person(MOTHER, { ...o, arms: [[[-16, -88], [-26, -68], [-14, -62]], [[16, -88], [26, -68], [14, -62]]], face: 'happy' });
    if (p === 'throw') return person(MOTHER, { ...o, arms: [[[-16, -88], [-32, -92], [-34, -112]], [[16, -88], [32, -92], [34, -112]]], face: 'shock' });
    const stack = [[0, RED], [-8, YEL], [-16, TEAL]].map(([y, c]) => ink(box(-23, y - 66, 46, 8, 3), c, 2.6)).join('');
    if (p === 'towels') return person(MOTHER, { ...o, arms: [[[-16, -88], [-30, -66], [-20, -58]], [[16, -88], [30, -66], [20, -58]]], face: 'happy', front: false, extra: stack });
    if (p === 'slip') {
      const slipper = ink('M24 -10q14 -14 34 -8q10 6 2 14l-34 4Z', TEAL, 2.8) + ink('M36 1l26 -4l18 10l-4 9l-20 -7l-18 2Z', WHITE, 2.6);
      return person(MOTHER, { h: 12, torso: 46, wide: 19, arms: [[[-16, -48], [-40, -62], [-46, -86]], [[16, -48], [38, -66], [42, -92]]], legs: [[[-9, -12], [-26, -4], [-40, 2]], [[9, -12], [30, -20], [44, -6]]], face: 'shock', extra: slipper });
    }
    return person(MOTHER, { ...o, arms: [[[-16, -88], [-25, -70], [-20, -50]], [[16, -88], [25, -70], [20, -50]]] });
  },
  baa(p) {
    const o = { h: 30, torso: 44, wide: 19 };
    if (p === 'cook') return person(GRANNY, { ...o, arms: [[[-17, -64], [-30, -52], [-36, -62]], [[17, -64], [26, -48], [16, -40]]] });
    if (p === 'jump') return at(0, -9, person(GRANNY, { ...o, legs: [[[-9, -30], [-16, -14], [-10, 0]], [[9, -30], [18, -14], [12, -2]]], arms: [[[-17, -64], [-34, -72], [-34, -94]], [[17, -64], [34, -72], [34, -94]]], face: 'shock' })) + line('M-20 4h-10M20 4h10M-4 6h8', 3);
    const s = { h: 12, torso: 46, wide: 20, legs: [[[-10, -8], [14, -5]], [[10, -8], [26, -4]]] };
    if (p === 'tea') return person(GRANNY, { ...s, arms: [[[-17, -46], [-24, -30], [-8, -26]], [[17, -46], [24, -30], [8, -26]]] });
    if (p === 'sour') return person(GRANNY, { ...s, arms: [[[-17, -46], [-30, -34], [-24, -56]], [[17, -46], [26, -30], [10, -26]]], face: 'sour' });
    if (p === 'wipe') return person(GRANNY, { ...s, arms: [[[-17, -46], [-24, -30], [-6, -28]], [[17, -46], [24, -30], [6, -30]]], face: 'pray', extra: ink(oval(-9, -28, 6), WHITE, 2.8) + ink(oval(5, -28, 6), WHITE, 2.8) });
    if (p === 'pray') return person(GRANNY, { ...s, lean: -7, tilt: -14, arms: [[[17, -46], [6, -28], [-18, -38]], [[-17, -46], [-24, -28], [-20, -42]]], face: 'pray', front: true, extra: line('M-34 -72l-8 -5M-36 -62h-10M-34 -52l-8 5', 3, YEL) });
    if (p === 'eat') return person(GRANNY, { ...s, arms: [[[-17, -46], [-28, -36], [-12, -58]], [[17, -46], [24, -30], [16, -14]]], face: 'eat', front: true, extra: ink('M-10 -60q-16 -14 -31 -3q-12 12 -3 27l9 -4q-4 -11 4 -15q8 -3 15 5Z', RED, 2.8) + line('M-23 -67l-1 10M-35 -66l5 10M-45 -55l9 4M-13 -62q-2 -14 -12 -18M-10 -62q4 -12 -2 -20', 2.2) + ink('M-44 -36l-7 8l13 1l4 -11Z', RED, 2.4) });
    // 湯のみから、くつした
    if (p === 'eat2') return person(GRANNY, { ...s, arms: [[[-17, -46], [-24, -30], [-6, -30]], [[17, -46], [24, -30], [6, -30]]], face: 'happy', front: true, extra: ink('M-12 -46h24v18q0 8 -8 8h-8q-8 0 -8 -8Z', TEAL) });
    if (p === 'hige') return person(GRANNY, { h: 30, torso: 44, wide: 19, arms: [[[-17, -64], [-30, -46], [-14, -36]], [[17, -64], [34, -56], [17, -68]]], face: 'calm', tilt: -8, front: true, extra: at(12, -70, ink(box(-7, -8, 14, 26, 6), '#4b4a5c', 2.6) + ink(box(-9, -14, 18, 8, 3), '#cfe5e2', 2.4), -28) + line('M-2 -68l-10 2M0 -60l-8 6M24 -82l8 -6', 2.6) });
    if (p === 'done') return person(GRANNY, { ...s, lean: -3, tilt: -10, face: 'pray', arms: [[[-17, -46], [-22, -30], [-3, -36]], [[17, -46], [22, -30], [3, -36]]], front: false });
    return person(GRANNY, { ...s, arms: [[[-17, -46], [-24, -28], [-10, -16]], [[17, -46], [24, -28], [10, -16]]] });
  },
  // 赤ちゃん: 大きな丸い頭に、くるんと1本の毛
  aka(p) {
    const skin = '#ffd9bd';
    const head = (x, y, k) => at(x, y, ink(oval(0, 0, 21, 19), skin) + line('M0 -19q-2 -13 9 -11q7 3 1 8', 2.8) + flat(oval(-7, -1, 2.6), N) + flat(oval(8, -1, 2.6), N) + flat(oval(-13, 6, 4, 3), RED, 0.4) + flat(oval(14, 6, 4, 3), RED, 0.4) + mouth(k, 0, 7, 5));
    const bubbles = [[-30, -6, 6], [-22, 3, 4], [20, 1, 6], [30, -8, 4], [-2, 4, 5]].map(([x, y, r]) => ink(oval(x, y, r), WHITE, 2.2)).join('');
    if (p === 'crawl') return limb([[-6, -22], [-16, -2]], skin, 9) + limb([[18, -20], [26, 0]], skin, 9) + ink('M-10 -12q-4 -26 20 -26q24 2 22 24q-20 8 -42 2Z', YEL) + head(-18, -30, 'happy') + limb([[-22, -12], [-34, 0]], skin, 8) + bubbles;
    const body = limb([[-8, -6], [-28, 0]], skin, 10) + limb([[8, -6], [28, 0]], skin, 10) + ink('M-18 -2q-4 -34 18 -34t18 34Z', YEL);
    if (p === 'hold') return body + head(0, -50, 'happy') + limb([[-11, -28], [-30, -16]], skin, 8) + ink(box(-44, -20, 14, 12, 2), WHITE, 2.4) + limb([[11, -28], [22, -38]], skin, 8);
    return body + head(0, -50, 'calm') + limb([[-11, -28], [-20, -12]], skin, 8) + limb([[11, -28], [20, -12]], skin, 8);
  },
  imo(p) {
    const o = { h: 34, torso: 36, wide: 14 };
    if (p === 'oko') return person(SISTER, { ...o, arms: [[[-12, -58], [-27, -47], [-15, -36]], [[12, -58], [27, -47], [15, -36]]], face: 'angry' });
    if (p === 'wish') return person(SISTER, { ...o, arms: [[[-12, -58], [-18, -40], [-3, -52]], [[12, -58], [18, -40], [3, -52]]], face: 'wish', tilt: 6 });
    return person(SISTER, { ...o, arms: [[[-12, -58], [-20, -44], [-14, -34]], [[12, -58], [24, -62], [26, -80]]], face: 'happy' });
  },
};

const cat = (body, tail, face) => ink(tail, '#8f93a8') + ink(body, '#8f93a8') + face;
const catFace = (x, y, k) => ink(`M${x - 15} ${y + 2}l-1 -19l10 8q6 -2 12 0l10 -8l-1 19q0 12 -15 12t-15 -12Z`, '#8f93a8') + line(`M${x} ${y - 7}v-4M${x - 5} ${y - 7}l-1 -3M${x + 5} ${y - 7}l1 -3`, 2.4)
  + (k === 'shock' ? ink(oval(x - 6, y + 1, 4), YEL, 2.4) + ink(oval(x + 6, y + 1, 4), YEL, 2.4) + ink(oval(x, y + 9, 2.5, 3), RED, 2.2) : line(`M${x - 10} ${y + 2}q3 3 6 0M${x + 4} ${y + 2}q3 3 6 0M${x - 3} ${y + 7}q3 2 6 0`, 2.6));
const strawberry = ink('M-7 -9q7 -5 14 0q1 9 -7 14q-8 -5 -7 -14Z', RED, 2.6) + flat('M-6 -10l6 3l6 -3l-6 -4Z', TEAL) + flat(oval(-2, -3, 1), WHITE) + flat(oval(3, -2, 1), WHITE);

export const THINGS = {
  kagami(p) {
    const frame = ink(box(-42, -124, 84, 124, 30), WOOD) + ink(box(-35, -117, 70, 110, 25), '#d8eef2', 2.8) + line('M-24 -96l22 -14M-22 -82l12 -8', 3, WHITE);
    return p === 'paste' ? frame + line('M-25 -55q14 -10 24 -2M3 -57q12 -8 24 2', 9) + line('M-25 -55q14 -10 24 -2M3 -57q12 -8 24 2', 5, '#56b88a') : frame;
  },
  sentakuki(p) {
    const body = ink(box(-40, -110, 80, 110, 7), WHITE) + ink(box(-40, -110, 80, 20, 6), '#b9d3df', 2.8) + ink(oval(-26, -100, 6), RED, 2.4) + flat(box(8, -104, 24, 8, 2), N) + ink(oval(0, -44, 28), '#c9cbd6') + ink(oval(0, -44, 19), '#7fb2d9', 2.8);
    if (p !== 'on') return body + line('M-10 -52q8 -8 18 -4', 3, WHITE);
    return body + flat('M-16 -38q14 -12 32 -2q-6 18 -16 17t-16 -15Z', WHITE) + line('M-50 -86q-8 10 0 20t0 20M50 -86q8 10 0 20t0 20M-44 -124l-8 -8M44 -124l8 -8', 3.2) + `<rect x="10" y="-116" width="28" height="6" fill="none" stroke="${N}" stroke-width="2" stroke-dasharray="3 4"/>`;
  },
  senzai(p) {
    const b = ink(box(-17, -38, 34, 38, 3), '#3f9e98') + ink(box(-12, -30, 24, 18, 3), CREAM, 2.4) + `<text y="-17" text-anchor="middle" font-size="12" fill="${N}">洗剤</text>`;
    return p === 'fall' ? flat('M-10 -38q-22 -16 -6 -34q16 -8 26 8q18 6 6 26Z', WHITE) + line('M-10 -40q-22 -14 -6 -32q16 -8 26 8q14 6 8 22', 2.6) + b : b;
  },
  kutsushita: (p) => (p === 'on' ? ink('M-7 -22h14v14q10 0 14 8q0 8 -12 8h-10q-8 -2 -6 -12Z', WHITE, 2.8) + line('M-6 -16h12M-6 -11h12', 2.4, RED) : ''),
  taijukei: () => ink('M-36 -6h72l6 20h-84Z', '#f4bf3c') + ink(oval(0, 8, 14, 7), WHITE, 2.4) + line('M0 8l9 -3', 2.6, RED),
  awa(p) {
    if (p !== 'pool') return '';
    const blobs = [[-86, 2, 15], [-68, -8, 13], [-48, 8, 18], [-30, -12, 14], [-8, 6, 20], [14, -10, 15], [36, 8, 17], [56, -6, 14], [74, 6, 12], [-58, 14, 12], [8, 18, 14], [50, 18, 11], [-92, 14, 9], [-112, 12, 14], [-132, 6, 18], [-152, 15, 13], [-126, -12, 11], [-168, 18, 8], [-170, 0, 16], [-152, -10, 19], [-134, -18, 12], [-164, 14, 14]];
    return flat('M-186 16q0 -48 44 -52q42 0 50 28q24 -26 76 -22t112 8q28 14 8 30q-50 16 -130 14t-144 -6Z', '#eef7fb') + blobs.map(([x, y, r]) => ink(oval(x, y, r, r * 0.8), WHITE, 2.2)).join('') + [[-64, 22], [-40, 27], [-18, 25], [28, 27], [62, 23], [2, 28], [-84, 20]].map(([x, y]) => flat(oval(x, y, 3.4), '#3f9e98')).join('');
  },
  teato(p) {
    if (p !== 'on') return '';
    const h = (x, y, r) => at(x, y, flat(oval(0, 0, 6.5, 7), N, 0.55) + [-60, -20, 20, 60].map((a) => flat(oval(9 * Math.sin((a * Math.PI) / 180), -9.5 * Math.cos((a * Math.PI) / 180), 2.4), N, 0.55)).join(''), r);
    return h(-58, -8, -70) + h(-42, 10, -60) + h(-18, -10, -75) + h(2, 10, -60) + h(28, -8, -70) + h(52, 10, -65);
  },
  kami(p) {
    const roll = (x, y, s) => at(x, y, ink(oval(0, -13, 14 * s, 13 * s), WHITE, 2.8) + ink(oval(0, -13, 4), '#d9ae6a', 2.4));
    if (p !== 'long') return roll(0, 6, 1);
    const d = 'M2 -4q22 -14 44 -2t44 4t40 8';
    return line(d, 19) + line(d, 13, WHITE) + line(d, 1.6, '#b8b3c8') + roll(-6, 8, 0.8);
  },
  hose(p) {
    if (p !== 'off') return line('M4 -52q-22 4 -12 30q6 12 16 6', 11) + line('M4 -52q-22 4 -12 30q6 12 16 6', 5, '#8c97a5');
    const d = 'M4 -52q-28 6 -20 34q6 18 -16 24';
    return line(d, 11) + line(d, 5, '#8c97a5') + [[-38, 10], [-46, 16], [-35, 22]].map(([x, y]) => ink(oval(x, y, 3.4, 4.4), '#6fb3d6', 1.8)).join('');
  },
  towel: (p) => (p === 'on' ? ink('M-30 -24q30 -18 60 0l4 40q-10 8 -18 0q-8 10 -16 0q-9 8 -16 0q-8 8 -18 -2Z', TEAL) + line('M-28 -4q28 -10 56 0M-30 6q30 -10 62 0', 2.6, CREAM) : ''),
  hamigaki(p) {
    if (p === 'flat') return flat('M10 -6q18 -14 34 -8q-4 8 -16 8q-10 2 -18 6Z', '#56b88a') + ink('M-22 -7l34 2v6l-34 2Z', WHITE, 2.6) + flat('M-16 -5h18v5h-18Z', RED) + ink(box(12, -7, 8, 8, 2), TEAL, 2.4);
    return ink('M-22 -12l34 3v8l-34 3Z', WHITE, 2.6) + flat('M-16 -10h18v9h-18Z', RED) + ink(box(12, -10, 9, 10, 2), TEAL, 2.4);
  },
  ahiru: () => ink('M-18 -10q-2 16 18 16t20 -14q-8 4 -14 0q8 -20 -8 -22q-14 0 -10 14q-2 8 -6 6Z', YEL, 2.8) + ink('M2 -16l11 2l-9 6Z', '#f59b33', 2.2) + flat(oval(-4, -19, 1.8), N),
  neko(p) {
    // 口のまわりの黒い柄。しょうゆではない
    if (p === 'kuro') return cat('M-24 0q-6 -30 16 -34h16q18 6 16 34Z', 'M22 -4q20 -2 16 -24q-10 -2 -9 8q0 8 -10 9Z', line('M-8 -10v9M8 -10v9', 2.6) + catFace(-4, -38, 'calm') + flat(oval(-4, -30, 8, 5), N) + line('M-7 -31q3 2 6 0', 2, WHITE));
    if (p === 'startle') return cat('M-24 0q-4 -20 6 -30q14 -14 32 0q10 10 8 30h-8v-10h-6v10h-10v-10h-6v10Z', 'M20 -22q18 -8 10 -36q-10 -2 -9 8q0 14 -10 20Z', line('M-16 -31l-3 -8M-6 -37l-2 -8M4 -38l1 -9', 3) + catFace(-22, -34, 'shock'));
    if (p === 'round') return cat('M-27 0q-8 -22 10 -28q18 -7 34 2q14 10 10 26Z', 'M24 -4q-10 12 -34 6q-6 -6 4 -7q14 2 24 -6Z', line('M2 -26l2 6M11 -23l1 6', 2.6) + catFace(-13, -18, 'calm'));
    return cat('M-30 0q-6 -20 12 -24q26 -6 42 6q9 9 5 18Z', 'M26 -4q-14 12 -40 6q-7 -6 4 -7q16 2 28 -6Z', line('M6 -23l2 6M16 -19l1 6', 2.6) + catFace(-17, -13, 'calm'));
  },
  daruma: (p) => ink('M-19 0q-10 -22 0 -34q19 -14 38 0q10 12 0 34Z', RED) + ink('M-13 -16q0 -15 13 -15t13 15q-3 11 -13 11t-13 -11Z', CREAM, 2.8) + ink(oval(-5, -18, 3.6), WHITE, 2.4) + ink(oval(6, -18, 3.6), WHITE, 2.4) + flat(oval(-5, -18, 1.8), N) + (p === 'fall' ? line('M-10 -26l7 3M11 -26l-7 3', 3) : line('M-10 -26q4 -3 7 0M3 -26q4 -3 8 0', 3)) + line('M-5 -10q6 -3 11 0', 2.6) + line('M-12 -3h24', 2.4, YEL),
  cup(p) {
    const c = ink('M-11 -28h22l-3 28h-16Z', '#dff0ee') + flat('M-9 -20h18l-2 18h-14Z', '#a8682f', 0.85);
    if (p === 'spill') return flat('M-52 4q-14 -9 8 -12q30 -7 58 0q26 0 22 8q-4 8 -24 5q-6 26 -13 27q-7 -2 -6 -26q-30 4 -45 -2Z', '#a8682f', 0.88) + `<g transform="translate(20 -9) rotate(84)">${ink('M-11 -28h22l-3 28h-16Z', '#dff0ee')}</g>`;
    return c;
  },
  mikan: () => ink(oval(0, -10, 12, 10), '#f59b33') + flat('M-2 -20q8 -7 13 0q-6 5 -13 0Z', TEAL) + line('M-5 -13l1 0M4 -8l1 0', 2),
  kame: (p) => (p === 'gone' ? '' : ink('M20 -6q14 -10 20 -2q3 9 -8 12h-10Z', '#a9c26a', 2.8) + ink('M-20 2v-6h8v6ZM10 2v-6h8v6Z', '#a9c26a', 2.6) + ink('M-25 -4q2 -24 25 -24t25 24Z', TEAL) + line('M-9 -26l-4 21M9 -26l4 21M-22 -13h44', 2.2) + flat(oval(34, -5, 1.8), N)),
  remote: () => ink(box(-20, -7, 40, 8, 3), '#4b4a5c', 2.6) + flat(oval(-10, -3, 2), RED) + flat(oval(2, -3, 2), YEL),
  tv: (p) => ink(box(-38, -52, 76, 52, 6), '#4b4a5c') + ink(box(-31, -46, 62, 38, 4), p === 'loud' ? YEL : '#cfe5e2', 2.8)
    + at(0, -12, ink('M-13 3q1 -14 13 -14t13 14Z', WHITE, 2.4) + ink(oval(0, -17, 8), '#f4c9a4', 2.4) + ink('M-9 -22q-5 -9 3 -10q6 -5 12 0q8 1 3 10Z', WHITE, 2.4) + (p === 'loud' ? ink(oval(0, -14, 3.5, 4), RED, 2) : line('M-2 -14h4', 2)))
    + (p === 'loud' ? line('M-50 -46l-14 -10M-52 -28h-18M-50 -10l-14 9', 5, RED) : ''),
  shamoji: () => ink('M-4 6v-26q-12 -8 -8 -22q12 -12 24 0q4 14 -8 22v26Z', WOOD, 2.8) + flat(oval(-2, -34, 3), WHITE) + flat(oval(4, -30, 3), WHITE),
  lamp: (p) => line('M0 -80V-24', 3) + ink('M-40 0q4 -24 40 -26q36 2 40 26Z', p === 'off' ? '#8c97a5' : '#f6e7bd') + flat(oval(0, 4, 10, 7), p === 'off' ? '#6b7280' : YEL) + line('M22 2V44', 2.4) + ink(oval(22, 48, 4), WHITE, 2.4) + (p === 'off' ? line('M12 40q-5 6 0 14M32 40q5 6 0 14', 2.4) : line('M-22 14l-8 10M0 18v13', 3, YEL)),
  noren(p) {
    if (p === 'over') return ink('M-30 -2q-6 -36 12 -52q18 -14 36 1q18 16 12 51q-8 5 -14 -2q-6 7 -15 1q-9 6 -16 0q-8 6 -15 1Z', '#3d5fa8') + at(0, -26, ink(oval(0, 0, 13), CREAM, 2.8) + line('M-6 -4q6 5 12 0M-6 3q6 5 12 0', 3.2), 12) + line('M-20 -56l-10 -8M22 -56l10 -7', 3);
    return ink('M-54 0h108v52h-24v-46M-54 0v52h24v-46', '#3d5fa8') + ink('M-28 0h27v52h-27ZM1 0h27v52h-27Z', '#3d5fa8') + ink(oval(0, 25, 13), CREAM, 2.8) + line('M-60 0h120', 6, WOOD);
  },
  nabe: (p) => (p === 'boil' ? flat('M-40 -26q-10 -14 6 -16q6 -12 18 -6q14 -10 26 0q14 -6 18 6q18 2 10 16q6 16 -2 26q-8 4 -8 -12h-56q0 18 -8 12q-10 -10 -4 -26Z', WHITE) + line('M-40 -26q-10 -14 6 -16q6 -12 18 -6q14 -10 26 0q14 -6 18 6q18 2 10 16', 2.8) + ink('M-30 -26h60v16q-1 10 -14 10h-32q-13 0 -14 -10Z', '#a7a9b8') + at(4, -20, ink('M-32 -28q4 -12 32 -12t32 12Z', '#c9cbd6') + ink(oval(0, -43, 5), N), 10) + line('M-26 10q5 -9 0 -14M-9 10q5 -9 0 -14M9 10q5 -9 0 -14M26 10q5 -9 0 -14', 5, RED) : line('M-22 6q4 -6 0 -9M0 6q4 -6 0 -9M20 6q4 -6 0 -9', 3, RED) + ink('M-30 -28h60v18q-1 10 -14 10h-32q-13 0 -14 -10Z', '#a7a9b8') + ink('M-32 -28q4 -12 32 -12t32 12Z', '#c9cbd6') + ink(oval(0, -43, 5), N) + line('M-34 -20h-8M34 -20h8', 5)),
  fuusen(p) {
    if (p === 'pop') return ink('M-14 -4l10 -14l6 9l12 -9l-2 15l9 8l-13 1l-4 12l-7 -10l-13 3Z', RED, 2.8) + line('M-24 -20l-7 -7M22 -24l6 -9M28 4l10 3M-26 10l-9 5M0 -28v-10', 3) + line('M0 6q-8 18 2 32t-4 26', 2);
    return line('M0 0q8 26 -4 46t4 40', 2) + ink('M0 0q-24 -14 -22 -34q3 -20 22 -20t22 20q2 20 -22 34Z', RED) + line('M-12 -40q2 -7 8 -8', 3, WHITE);
  },
  inu(p) {
    const f = (k) => ink('M-16 -10q-2 -20 17 -20q19 0 18 18q12 2 11 10q-3 7 -15 6h-14q-15 0 -17 -14Z', CREAM) + ink('M-12 -28q-14 0 -13 24q8 4 12 -4Z', WOOD, 2.8) + flat(oval(29, -4, 4, 3.4), N) + (k === 'shock' ? ink(oval(7, -13, 4.5), WHITE, 2.4) + flat(oval(8, -13, 1.6), N) : k === 'sleep' ? line('M3 -12q4 4 8 0', 2.8) : flat(oval(7, -13, 2.4), N)) + line('M12 3q7 3 12 -1', 2.4);
    if (p === 'sleep') return ink('M-46 0q-6 -20 12 -24h44q12 4 12 24Z', CREAM) + flat('M-34 -23q14 -3 24 0q2 12 -10 13t-14 -13Z', WOOD) + at(20, -6, f('sleep')) + line('M-46 -6q-12 -2 -10 -14', 5);
    // プレゼントの箱をかぶって
    if (p === 'hako') return limb([[-20, -10], [-22, 0]], CREAM, 7) + limb([[14, -10], [12, 0]], CREAM, 7) + line('M-30 -16q-16 -2 -16 -16', 6) + at(-4, -6, THINGS.present('')) + at(24, -16, f('calm'));
    if (p === 'hide') return ink('M-46 0q-6 -30 18 -40h34q18 4 16 40Z', '#f6d7d2') + at(12, -10, f('shock')) + ink('M-50 2q-6 -42 22 -50q28 -8 38 14q-22 0 -26 20q-2 12 -10 16Z', '#f6d7d2') + line('M-36 -34l4 30M-20 -44l-2 36', 2.4, RED) + line('M-56 -20l-7 -3M-56 -10h-8M56 -26l6 -5M58 -16h8', 3);
    if (p === 'run') return line('M-44 -34q-14 -4 -12 -16', 6) + limb([[-34, -18], [-50, -4]], CREAM, 7) + limb([[24, -18], [42, -6]], CREAM, 7) + ink('M-46 -14q-6 -22 10 -24h54q14 6 10 24Z', CREAM) + flat('M-30 -37q14 -3 24 0q2 12 -10 13t-14 -13Z', WOOD) + at(30, -32, f('shock'));
    return line('M-34 -34q-12 -6 -8 -18', 6) + limb([[-26, -18], [-26, -3]], CREAM, 7) + limb([[14, -18], [14, -3]], CREAM, 7) + ink('M-38 -14q-4 -22 10 -24h42q14 6 10 24Z', CREAM) + flat('M-24 -37q14 -3 24 0q2 12 -10 13t-14 -13Z', WOOD) + at(22, -34, f('calm'));
  },
  cloth: (p) => (p === 'gone' ? '' : ink('M-92 0h184l8 44q-12 -6 -22 0t-24 0t-24 0t-24 0t-24 0t-24 0t-24 0t-26 0q-8 -5 -14 0Z', '#f6d7d2') + line('M-70 6l-4 32M-36 6l-2 32M0 6v32M36 6l2 32M70 6l4 32', 2.4, RED)),
  // near = 目の前（同じ絵を大きく）
  cake: (p) => (p === 'near' ? `<g transform="scale(1.75)">${THINGS.cake('')}${at(0, -38, strawberry)}</g>` : ink('M-34 -4q0 -28 4 -28h60q4 0 4 28Z', WHITE) + flat('M-33 -16h67v6h-67Z', PINK) + ink('M-34 -30q34 -9 68 0q2 9 -7 9t-9 5t-9 -5t-9 4t-9 -4t-9 6t-8 -7q-9 0 -8 -8Z', PINK, 2.8) + ink(box(-42, -4, 84, 6, 3), '#cfe5e2', 2.8) + [-22, 22].map((x) => line(`M${x} -33v-15`, 4, TEAL) + (p === 'up' ? '' : flat(oval(x, -52, 3, 5), YEL))).join('') + (p === 'up' ? line('M-48 -44l-10 -8M50 -44l10 -8M-6 -50v-10', 3) : '')),
  ichigo: (p) => (p === 'gone' ? '' : p === 'in' ? at(0, 0, strawberry, 40) : strawberry),
  yunomi: (p) => ink('M-12 -26h24v18q0 8 -8 8h-8q-8 0 -8 -8Z', TEAL) + flat(oval(0, -25, 10, 3), p === 'red' ? RED : p === 'empty' ? CREAM : '#b9c46a') + line('M-12 -14h24', 2, CREAM),
  present: (p) => (p === 'gone' ? '' : ink(box(-26, -34, 52, 34, 2), TEAL) + flat('M-5 -34h10v34h-10Z', YEL) + ink('M0 -34q-18 2 -16 -10q10 -7 16 10q6 -17 16 -10q2 12 -16 10Z', YEL, 2.8)),
  mado(p) {
    const sky = ink(box(-44, -110, 88, 110, 2), '#a9d3e2');
    if (p === 'open') return sky + line('M-30 -84q20 -8 40 0t26 -6M-34 -60q24 -8 50 0M-30 -34q20 -8 44 0t24 -6', 3, WHITE) + ink('M-44 -114h10l-4 116h-10ZM34 -114h12l4 116h-12Z', CREAM) + ink('M-44 -112h20q10 34 34 48q14 8 26 6q-16 22 -42 12q-26 -12 -38 -8Z', YEL, 2.8) + line('M-34 -110q6 36 34 58', 2) + ink('M44 -112h-14q0 22 10 36q10 12 26 14q-4 14 -22 8Z', YEL, 2.8) + line('M-50 -112H50', 5, WOOD);
    return sky + line('M0 -110V0M-44 -55H44', 5, CREAM) + line('M0 -110V0', 2) + ink('M-44 -112h22q2 50 -6 112h-16ZM44 -112h-22q-2 50 6 112h16Z', YEL, 2.8) + line('M-50 -112H50', 5, WOOD);
  },
  shinbun: (p) => (p === 'face' ? ink('M-26 -26q26 -8 52 2l-4 52q-24 8 -46 -2Z', WHITE) + line('M-18 -16h24M-18 -6h34M-17 3h32M-16 12h16', 2.6) + flat('M10 -20h8v10h-8Z', N) : ink('M-30 0l8 -14h50l8 14Z', WHITE) + line('M-14 -9h26M-18 -4h34', 2.4)),
  kyatatsu: () => line('M-26 0L-10 -92H12L28 0', 10) + line('M-26 0L-10 -92H12L28 0', 5, YEL) + line('M-22 -24h46M-18 -48h38M-14 -70h30', 7) + line('M-22 -24h46M-18 -48h38M-14 -70h30', 3, YEL),
  baketsu: (p) => line('M-19 -28q19 -28 38 0', 3) + ink('M-20 -28h40l-5 28h-30Z', p === 'on' ? '#7fb2d9' : '#7fb2d9') + flat(oval(0, -28, 18, 3.5), p === 'on' ? N : '#dff0f6') + line('M-17 -16h34', 2.4, WHITE),
  mizu: (p) => (p === 'pool' ? flat('M-92 4q-20 -14 24 -17q60 -12 130 -2q50 3 40 14q-14 12 -60 8q-94 10 -134 -3Z', '#6fb3d6', 0.85) + line('M-60 0q14 -5 28 0M0 -5q14 -5 28 0M44 4q12 -4 24 0', 2.4, WHITE) : ''),
  souji: (p) => line('M30 -12q26 -34 34 -2l12 12', 7) + line('M30 -12q26 -34 34 -2l12 12', 3, '#a7a9b8') + ink('M68 -8l22 -2l4 10h-28Z', '#4b4a5c', 2.8) + ink('M-32 -4q-3 -26 20 -28h20q24 2 24 28Z', RED) + flat(oval(-16, -4, 8), N) + flat(oval(18, -4, 8), N) + ink(box(-10, -36, 18, 6, 2), p === 'on' ? YEL : CREAM, 2.6) + (p === 'on' ? line('M-44 -26l-10 -6M-44 -14h-12M94 -18l9 -6M100 -8h10', 3) : ''),
  mochi: () => ink(box(-30, -14, 60, 14, 2), WOOD) + ink('M-36 -20h72v7h-72Z', WOOD) + ink('M-28 -20q-6 -18 28 -18t28 18Z', WHITE) + ink('M-19 -37q-3 -14 19 -14t19 14Z', WHITE) + flat('M-3 -14l3 -5l3 5l-2 13h-2Z', RED),
  tokei: (p) => ink(box(-24, -48, 48, 48, 9), WOOD) + ink(oval(0, -24, 18), WHITE, 2.8) + line('M0 -24v-13M0 -24l-5 8', 3.2) + (p === 'ring' ? line('M-32 -44l-9 -7M-34 -24h-11M32 -44l9 -7M34 -24h11', 4, RED) : ''),
  futon(p) {
    // 中に、まるい物が3つ
    if (p === 'puku') return THINGS.futon('') + [-34, -2, 32].map((x, i) => ink(`M${x - 13} ${-4 + i % 2 * 5}q0 -19 13 -19t13 19`, '#e87f94', 2.8)).join('');
    if (p === 'drag') return ink('M-52 2q-10 -22 14 -26q34 -14 62 4q30 -2 62 -10l4 12q-30 12 -58 22Z', '#d9607a') + flat(oval(-16, -10, 6), YEL) + flat(oval(12, -8, 6), YEL);
    return ink('M-62 -44h124l20 46q-14 6 -30 0t-32 1t-34 0t-36 0t-32 -1Z', '#d9607a') + [-48, -20, 8, 36, 60].map((x, i) => flat(oval(x - 2, i % 2 ? -26 : -14, 6), YEL)).join('') + ink(box(-66, -52, 132, 9, 3), WOOD);
  },
  // 雪うさぎ: 赤い実の目、葉っぱの耳。寝かされると手ぬぐいのふとん
  usagi(p) {
    const leaf = (x, y, r) => at(x, y, ink('M0 0q-9 -10 0 -24q9 14 0 24Z', TEAL, 2.4), r);
    const body = ink('M-24 0q-2 -26 24 -26q22 2 26 26Z', WHITE) + leaf(-4, -23, 22) + leaf(3, -24, 52) + flat(oval(-14, -12, 3.6), RED) + flat(oval(-4, -13, 3.6), RED);
    const tenugui = (d) => ink(d, '#7fb2d9', 2.6);
    if (p === 'neta') return body + tenugui('M-28 -7q14 4 28 -2t30 1l3 9h-62Z') + line('M-16 -3l3 2M4 -5l3 2M18 -3l3 2', 2.4, WHITE);
    if (p === 'melt') return flat('M-46 1q4 -10 46 -9q48 -1 50 9q-4 7 -20 6q0 24 -6 24t-5 -22q-24 3 -40 0q0 38 -6 38t-6 -39q-12 -1 -13 -7Z', '#9fd0e6') + line('M-46 1q4 -10 46 -9q48 -1 50 9', 2.6) + flat('M-12 46q6 9 0 13q-6 -4 0 -13ZM34 36q5 8 0 11q-5 -3 0 -11Z', '#6fb3d6') + tenugui('M-4 -7l34 -4l8 11l-38 3Z') + at(-30, -1, ink('M0 0q10 -9 22 -2q-12 9 -22 2Z', TEAL, 2.2), -12) + at(-20, -8, ink('M0 0q8 -10 21 -7q-8 11 -21 7Z', TEAL, 2.2)) + flat(oval(-34, -5, 3.6), RED) + flat(oval(16, 2, 3.6), RED);
    return ink('M-34 0h68v7h-68Z', WOOD, 2.6) + body;
  },
  menbou: () => ink(box(-42, -6, 84, 12, 6), '#e0ad74') + ink(box(-54, -3, 12, 6, 2), WOOD, 2.6) + ink(box(42, -3, 12, 6, 2), WOOD, 2.6),
  kona(p) {
    if (p === 'dango') return ink('M-34 0q-10 -26 12 -40q24 -14 46 0q20 16 10 40Z', '#b59c76') + line('M-20 -30q8 -8 18 -8M-26 -12q4 8 14 8M14 -20q10 2 12 12', 2.8) + flat('M-30 -40q-3 12 0 16q5 -3 0 -16Z', '#6fb3d6') + flat('M32 -46q-3 12 0 16q5 -3 0 -16Z', '#6fb3d6');
    const label = `<text y="-12" text-anchor="middle" font-size="17" fill="${N}">粉</text>`;
    if (p === 'burst') return flat('M-44 40q22 -16 46 -6t40 6q-30 8 -86 0Z', WHITE) + [[-28, -54, 17], [4, -66, 21], [32, -48, 15], [-40, -30, 10], [38, -20, 9]].map(([x, y, r]) => ink(oval(x, y, r), WHITE, 2.6)).join('') + ink('M-27 0q-3 -22 4 -40l11 11l8 -16l9 17l10 -12l10 -2q6 22 2 42Z', '#dcc193') + label + line('M-56 -62l-9 -6M50 -66l9 -8M0 -96v-9', 3);
    return ink('M-27 0q-5 -30 8 -48h38q13 18 8 48Z', '#dcc193') + line('M-19 -48q4 -10 9 -2q5 -9 10 0q5 -9 10 0q5 -8 9 2', 3) + label;
  },
  zaru(p) {
    // 壁のくぎに、かけてある
    if (p === 'kabe') return ink(oval(0, 0, 25), '#d9ae6a') + line(oval(0, 0, 19), 2) + line('M-17 -7q17 7 34 0M-18 4q18 7 36 0M-7 -17q-5 17 0 35M8 -17q5 17 0 35', 1.8) + flat(oval(0, -21, 3), N);
    const noodles = line('M-24 -6q6 -22 18 -8q4 -18 16 -4q10 -14 16 10M-18 -4q10 -12 18 -2q10 -12 22 0', 3.4, '#8d7a62');
    return (p === 'empty' ? '' : ink('M-26 -2q2 -26 26 -24q26 0 26 24Z', '#e8dcc4', 2.6) + noodles) + ink('M-34 -4h68q-6 17 -34 17t-34 -17Z', '#d9ae6a') + line('M-24 2l6 7M-8 2l6 9M10 2l-6 9M26 2l-6 7', 1.8);
  },
  kutsu(p) {
    const boot = ink('M-13 -52h26v34q18 0 19 12v6h-45Z', '#4f7d5a') + flat('M-13 -6h45v6h-45Z', N) + line('M-13 -44h26', 3, CREAM);
    if (p !== 'soba') return boot + flat(oval(0, -52, 12, 3), N);
    return boot + ink('M-19 -50q-2 -18 13 -17q6 -12 17 -2q14 0 9 19Z', '#e8dcc4', 2.6) + line('M-14 -54q4 -14 12 -2q4 -12 14 0M-16 -52q-9 8 -5 26M-6 -52q2 10 -3 17M14 -52q10 8 7 34M6 -50q4 8 2 12', 3.2, '#8d7a62');
  },
  // そば1本。長ぐつから犬の口まで（置き場所は 200, 450）
  soba(p) {
    if (!p) return '';
    const d = p === 'long2' ? 'M-112 -12Q-84 14 -30 4T52 8T106 -8' : 'M-164 -30Q-134 -52 -116 -18T-46 10Q10 22 52 6T106 -8';
    return line(d, 7) + line(d, 3, '#e8dcc4');
  },
  bin: () => ink('M-15 0v-40q0 -10 9 -15v-13h12v13q9 5 9 15v40Z', '#5b2f28') + ink(box(-15, -34, 30, 20, 1), CREAM, 2.6) + `<text y="-19" text-anchor="middle" font-size="12" fill="${N}">醤油</text>` + flat(box(-6, -71, 12, 5, 1), RED),
  shiru: (p) => (p === 'pool' ? flat('M-42 -3q22 -12 52 -6q24 -10 48 0q30 -2 38 8q-6 12 -36 8q-30 10 -58 0q-40 6 -44 -10Z', '#4a2418', 0.92) + line('M-24 -2q12 -5 24 -1M38 4q14 3 26 -2', 2.4, '#b8795a') : ''),
  nenga(p) {
    const sheep = ink(oval(0, -13, 11, 9), WHITE, 2.2) + ink(oval(0, -10, 5, 6), '#f4c9a4', 2) + flat(oval(-2, -11, 1), N) + flat(oval(2, -11, 1), N) + line('M-7 -17q-7 0 -4 6M7 -17q7 0 4 6', 2);
    const card = (x, y, r) => at(x, y, ink(box(-17, -26, 34, 28, 2), CREAM, 2.6) + sheep + flat(box(7, -23, 7, 8, 1), RED), r);
    const all = card(20, -2, 14) + card(4, -6, -4) + card(-14, 0, -18);
    return p === 'black' ? all + flat('M-36 -24q16 6 18 16q12 -6 22 2q6 8 18 6q-4 10 -24 8l-30 -2Z', '#4a2418', 0.93) : all;
  },
  kotatsu: () => line('M-52 -44V0M52 -44V0', 11) + line('M-52 -44V0M52 -44V0', 5, WOOD) + flat('M-40 -43h80l12 40h-104Z', RED, 0.32) + ink(box(-66, -52, 132, 9, 3), WOOD) + ink(box(-14, -43, 28, 8, 2), RED, 2.6),
  juubako: (p) => ink(box(-26, -18, 52, 18, 2), '#8e2f3a') + ink(box(-26, -36, 52, 18, 2), '#8e2f3a') + flat(oval(0, -18, 5), YEL) + (p === 'open' ? ink('M-24 -36q6 -9 14 -2q5 -9 13 0q8 -10 20 2Z', YEL, 2.6) + at(48, -2, ink('M-20 -3h40v6h-40Z', '#8e2f3a', 2.6), 68) : ink(box(-29, -43, 58, 8, 2), '#8e2f3a')),
  jiku: () => ink(box(-20, 0, 40, 104, 1), CREAM) + line('M-24 0h48M-24 104h48', 6, WOOD) + `<text text-anchor="middle" font-size="21" fill="${N}"><tspan x="0" y="25">一</tspan><tspan x="0" y="48">日</tspan><tspan x="0" y="71">一</tspan><tspan x="0" y="94">善</tspan></text>`,
  // 壁の穴: そうじ機の先の大きさ
  ana: (p) => (p === 'on' ? ink('M-17 -9l9 -9l10 4l13 -3l3 13l-5 13l-13 4l-13 -2l-7 -9Z', '#4b4a5c', 2.8) + line('M-18 -11l-9 -8M18 -6l11 -5M-12 12l-8 10M12 14l6 9', 2.4) + flat(oval(-6, 26, 2.5), CREAM) + flat(oval(9, 30, 3), CREAM) : ''),
  // 黒い電話と、台。受話器は、あわてて置くとさかさま
  denwa(p) {
    const dai = ink('M-26 0v-50h52v50h-8v-36h-36v36Z', WOOD);
    const body = ink('M-20 -52q2 -20 10 -22h20q8 2 10 22Z', '#4b4a5c') + ink(oval(0, -62, 7), CREAM, 2.4);
    const ju = 'M-24 -76q0 -12 12 -12h24q12 0 12 12h-12q0 -4 -4 -4h-16q-4 0 -4 4Z';
    if (p === 'toru') return dai + body + line('M20 -56q14 8 4 26', 2.6);
    if (p === 'naru') return dai + body + `<g transform="translate(0 -160) scale(1 -1)">${ink(ju, '#4b4a5c')}</g>` + ink('M-40 -30l24 -4l3 20l-24 4Z', WHITE, 2.4) + `<text x="-26" y="-16" text-anchor="middle" font-size="13" fill="${N}" transform="rotate(-8 -26 -20)">駅</text>`;
    return dai + body + ink(ju, '#4b4a5c');
  },
  // みかん3つ。ざるに盛ったもの、ころがったもの、皮
  mikan3(p) {
    const one = (x, y) => at(x, y, THINGS.mikan());
    if (p === 'gone') return '';
    if (p === 'loose') return one(-34, 10) + one(6, 10) + one(38, 10);
    if (p === 'kawa') return [-30, 2, 32].map((x) => ink(`M${x} 9q-4 -12 -13 -8q2 8 7 9q10 3 13 0q10 0 12 -8q-10 -4 -12 7Z`, '#f59b33', 2.4)).join('');
    return one(-13, 0) + one(13, 0) + one(0, -13);
  },
  // 置き手紙: 出ていった物のいた所に
  tegami: (p) => (p === 'on' ? at(0, -4, ink('M-26 -44h52v44h-52Z', WHITE, 2.8) + line('M-17 -34h34M-17 -26h30M-17 -18h34', 2.4) + line('M4 -8h14', 2.4, RED), -5) : ''),
  // あなたの手: 下から、そでごと出てくる。(0, 0) が手のひら
  te(p) {
    const arm = line('M0 30L22 420', 46) + line('M0 30L22 420', 39, FATHER.skin) + line('M7 130L22 420', 62) + line('M7 130L22 420', 55, WHITE) + line('M-20 128l54 -4M-17 144l54 -4', 5, RED);
    // 両手で、耳をふさぐ
    if (p === 'mimi' || p === 'mimi2') {
      const side = line('M0 14Q26 60 18 420', 34) + line('M0 14Q26 60 18 420', 27, FATHER.skin) + line('M20 120L18 420', 46) + line('M20 120L18 420', 39, WHITE) + ink('M-10 -14q14 -8 18 6q8 24 -4 34q-16 2 -18 -14q-2 -18 4 -26Z', FATHER.skin) + line('M-7 -4l8 2M-9 6l9 1', 2.4);
      const w = p === 'mimi' ? 32 : 23;
      return at(w, 0, side) + `<g transform="translate(${-w} 0) scale(-1 1)">${side}</g>`;
    }
    const finger = (d, w = 12) => line(d, w + 6) + line(d, w, FATHER.skin);
    const palm = ink('M-23 8q0 -14 23 -14t23 14q2 28 -21 32q-24 -4 -25 -32Z', FATHER.skin);
    if (p === 'catch') return arm + finger('M-22 12q-16 -2 -18 -16') + finger('M22 12q16 -2 18 -16') + ink('M-32 4q32 14 64 0q2 28 -30 36q-34 -6 -34 -36Z', FATHER.skin) + line('M-14 20q14 6 28 0', 2.4);
    if (p === 'pinch') return arm + palm + finger('M-14 8q-14 -14 -4 -30') + finger('M12 8q14 -14 4 -30') + line('M-6 14q6 4 12 0', 2.4);
    if (p === 'point') return arm + palm + finger('M-4 6V-34') + line('M8 4q8 2 8 12M-16 12q4 6 12 4', 2.6);
    return arm + palm + finger('M-16 8q-8 -10 -4 -20', 10) + finger('M-4 4q-4 -14 0 -22', 10) + finger('M8 4q0 -14 4 -21', 10) + finger('M20 12q10 -4 8 -16', 10);
  },
  rec: (p) => (p === 'on' ? flat(box(-34, -15, 68, 30, 8), '#17161c', 0.82) + flat(oval(-19, 0, 7), RED) + `<text x="-6" y="6" font-size="16" fill="#fff">REC</text>` : flat(box(-34, -15, 68, 30, 8), '#17161c', 0.4)),
};

/* ---- 部屋 ---- 400×480。床は y=392 から */
const floor = (c, l) => flat('M-400 392H800V480H-400Z', c) + line('M-400 392H800', 3.2) + line(l, 2, N);
export const ROOMS = {
  chanoma: () => flat('M-400 0H800V392H-400Z', '#f2d9a8') + line('M20 0V392M396 0V392', 2) + floor('#a9bf7c', 'M-20 480L60 392M190 480L200 392M420 480L340 392') + ink(box(196, 150, 200, 11, 2), WOOD) + line('M220 161v16M372 161v16', 5) + `<ellipse cx="330" cy="150" rx="17" ry="3" fill="none" stroke="${N}" stroke-width="2" stroke-dasharray="3 5"/>` + line('M212 330L204 440M368 330L376 440', 11) + line('M212 330L204 440M368 330L376 440', 5, WOOD) + ink(box(186, 318, 206, 13, 4), WOOD) + ink('M88 452q0 -16 58 -16t58 16q0 13 -58 13t-58 -13Z', '#c65b7c'),
  daidokoro: () => flat('M-400 0H800V392H-400Z', '#bcdccb') + `<g opacity=".35">${line('M-400 230H800M-400 290H800M-400 340H800M180 200V392M240 200V392M300 200V392M360 200V392M420 200V392M480 200V392M540 200V392M600 200V392M-40 200V392M-100 200V392M-160 200V392', 2)}</g>` + floor('#e2b27c', 'M-20 430H440M60 392V430M220 392V430M140 430V480M320 430V480') + ink('M24 392V118h116V392Z', '#efe3c6') + ink(box(268, 126, 126, 10, 2), WOOD) + ink(box(262, 318, 540, 74, 2), '#e9e4d8') + line('M262 334h540M330 334v58M420 334v58M510 334v58M600 334v58', 2.4) + flat(box(300, 310, 64, 8, 2), N),
  tanjoubi: () => flat('M-400 0H800V392H-400Z', '#c9d8ef') + flat('M-400 0H800V20H-400Z', '#e9eef7') + line('M-400 20H800', 3) + line('M-400 60q50 40 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0', 2.6) + [[25, 73, RED], [70, 77, YEL], [125, 73, TEAL], [272, 77, YEL], [325, 73, RED], [372, 77, TEAL]].map(([x, y, c]) => ink(`M${x - 11} ${y}h22l-11 20Z`, c, 2.6)).join('') + floor('#d9a06b', 'M-20 435H440M80 392V435M250 392V435M150 435V480M330 435V480') + line('M160 330V448M330 330V448', 12) + line('M160 330V448M330 330V448', 6, WOOD) + ink(box(146, 320, 198, 12, 4), WOOD),
  osouji: () => flat('M-400 0H800V392H-400Z', '#f4c7b2') + floor('#c9b47c', 'M-20 480L50 392M180 480L190 392M420 480L330 392') + ink(box(268, 312, 124, 82, 3), '#a86a45') + line('M268 338h124M268 364h124', 2.4) + [325, 351, 378].map((y) => line(`M322 ${y}h16`, 4)).join(''),
  // 勝手口: 雪の窓、ストーブの上の棚、粉の袋の台
  katte: () => flat('M-400 0H800V392H-400Z', '#c2d6e4') + flat('M-400 300H800V392H-400Z', '#aac3d6') + line('M-400 300H800', 2.4) + floor('#c9a57a', 'M-20 440H440M40 392V440M200 392V440M340 392V440M120 440V480M290 440V480')
    + ink(box(24, 84, 108, 114, 2), '#34406b') + [[40, 104], [66, 128], [112, 102], [96, 150], [44, 160], [118, 176], [78, 96]].map(([x, y]) => flat(oval(x, y, 3), WHITE)).join('') + flat('M26 184q30 -14 56 -4t48 -4v20h-104Z', WHITE) + line('M78 86v110', 4, CREAM) + ink(box(16, 196, 124, 10, 2), WOOD)
    + ink(box(178, 168, 166, 11, 2), WOOD) + line('M190 179l14 20M332 179l-14 20', 5)
    + ink(box(286, 336, 66, 56, 8), '#57586a') + ink(box(298, 352, 42, 24, 6), '#f08a45', 2.6) + line('M306 370q-4 -8 4 -14q0 8 6 10M322 370q-2 -10 6 -12q-2 8 4 10', 2.4, YEL) + line('M288 290q-8 -12 0 -24t0 -24M346 290q-8 -12 0 -24t0 -24M318 232q-6 -10 0 -20t0 -18', 2.8, RED)
    + ink(box(30, 353, 64, 9, 2), WOOD) + line('M38 362l-6 46M86 362l6 46', 7),
  // 洗面所: 水色のタイル、流し台、たな
  senmen: () => flat('M-400 0H800V392H-400Z', '#cfe6df') + `<g opacity=".3">${line('M-400 80H800M-400 160H800M-400 240H800M-400 320H800', 2) + [-40, 20, 80, 140, 200, 260, 320, 380, 440].map((x) => line(`M${x} 0V392`, 2)).join('')}</g>` + floor('#e2b27c', 'M-20 480L60 392M110 480L150 392M300 480L260 392M420 480L340 392') + ink(box(118, 250, 104, 16, 6), WHITE) + ink('M128 266h84l-6 126h-72Z', '#d9ae6a') + line('M170 266v126M160 320v14M180 320v14', 2.6) + line('M170 250v-12h-14', 7) + line('M170 250v-12h-14', 3, '#c9cbd6') + ink(box(232, 250, 62, 9, 2), WOOD),
  // 掛け軸と時計のうしろだけ、壁の色が新しい
  rusuban: () => flat('M-400 0H800V392H-400Z', '#cdb98f') + flat(box(48, 108, 44, 108, 1), '#f0e2bd') + flat(box(295, 183, 50, 50, 8), '#f0e2bd') + flat(oval(70, 104, 3), N) + flat(oval(320, 178, 3), N) + line('M-400 40H800', 2.4) + line('M20 40V392M390 40V392', 2) + floor('#a9bf7c', 'M-20 480L60 392M200 480V392M420 480L340 392'),
  video: () => flat('M-400 0H800V392H-400Z', '#d8cfe8') + flat('M-400 250H800V392H-400Z', '#c3b5dc') + line('M-400 250H800', 2.4) + floor('#a9bf7c', 'M-20 480L60 392M200 480V392M420 480L340 392'),
};
