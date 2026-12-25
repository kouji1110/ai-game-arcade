/*
 * 相手の顔。mood: calm 考え中・glad 勝った・sad 負けた・doubt うたがう。lid は、うたがいの深さ（0 なし・1 すこし・2 かなり）。
 * うたがいかたは、1人ずつちがう: こはるはまぶたが下りる。リクは前髪の下から目を出す。おじさんは片方のまゆが上がる。部長は首をのばす。
 * 新人はめがねがずれる。配達の人は目が細くなる。ばあちゃんは、いつも閉じている目があく。
 * 240×240。首から下は、カードと台にかくれる。
 */
const INK = '#2a1a1f';
const W = '#fffdf6';
const RED = '#e8402a';
const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const e = (x, y, a, b, f, q = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${q ? ` transform="rotate(${q} ${x} ${y})"` : ''}/>`;
const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
const l = (d, w = 6, s = INK) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const two = (f) => f(-1) + f(1);
/** わらった口。歯は1人ずつちがう */
const laugh = (x, y, w, h, teeth = '') => p(`M${x - w} ${y}h${w * 2}q-2 ${h} -${w} ${h}t-${w}-${h}Z`, '#8c1f2b') + teeth;
/** しずんだ目（うたがい）: 0〜2 */
const deep = (mood, lid) => (mood === 'doubt' ? Math.max(1, lid) : lid);

/* skin は顔の色。draw(mood, k) は、うしろから順に重ねた1人ぶん */
export const LOOKS = {
  koharu: {
    skin: '#ffcfa3',
    draw(mood, k) {
      const eye = (q) => {
        const x = 120 + q * 40;
        if (mood === 'glad') return l(`M${x - 17} 136q17-24 34 0`, 7);
        const look = mood === 'doubt' ? 7 : 0;
        const y = 130;
        const cut = [0, y - 8, y][k];
        return c(x, y, 22, W) + c(x + look, y + 3, 14, INK) + c(x + look + 5, y - 2, 4.5, W) + (k ? p(`M${x - 26} ${cut}V${y - 27}h52V${cut}Z`, this.skin) + l(`M${x - 24} ${cut}h48`, 6) + (k > 1 ? p(`M${x - 22} ${y + 13}v10h44v-10Z`, this.skin) + l(`M${x - 18} ${y + 13}h36`, 3.5) : '') : '');
      };
      const m = mood === 'glad' ? laugh(120, 160, 30, 34, `<path d="M106 160h13v11h-13Z" fill="${W}"/>`) : mood === 'sad' ? l('M104 178q16-20 32 0', 6) + e(82, 160, 5, 8, '#8fd3ef') : mood === 'doubt' ? l('M100 172q12-9 20-2t20-4', 6) : l('M106 168q14 10 28 0', 6);
      return c(48, 62, 30, '#4a2a2f') + c(192, 62, 30, '#4a2a2f') + c(66, 78, 9, RED) + c(174, 78, 9, RED) + e(120, 116, 88, 84, '#4a2a2f') + p('M52 240q4-46 68-46t68 46Z', '#f2b91d')
        + e(120, 130, 78, 72, this.skin) + two(eye) + e(60, 162, 14, 9, '#ff9b86') + e(180, 162, 14, 9, '#ff9b86') + c(120, 150, 4, '#e8946c') + m
        + p('M38 120C34 14 206 14 202 120 186 86 160 78 120 78 80 78 54 86 38 120Z', '#4a2a2f');
    },
  },
  riku: {
    skin: '#e9ad78',
    draw(mood, k) {
      // 前髪が目にかかっている。うたがうと、髪の下から目が出る
      const y = 126;
      const eye = (q) => {
        const x = 120 + q * 30;
        if (mood === 'glad') return l(`M${x - 13} ${y + 2}h26`, 6);
        return e(x + (mood === 'doubt' ? 6 : 0), y + 2, 7, k ? 11 : 9, INK) + (k > 1 ? l(`M${x - 15} ${y - 10}l30 ${-q * 5}`, 5) : '');
      };
      const hair = k > 1 || mood === 'doubt' ? 98 : k ? 110 : 120;
      const m = mood === 'glad' ? l('M104 184q22 10 34-10', 6) : mood === 'sad' ? l('M106 186q12-10 26-6', 6) : mood === 'doubt' ? l('M104 180l30 4', 6) : l('M108 182h24', 6);
      return p('M40 240q4-40 80-40t80 40Z', '#3b55b8') + p('M96 190h48v26q-24 14-48 0Z', '#d1945f') + e(46, 122, 14, 26, RED) + e(194, 122, 14, 26, RED)
        + p('M62 70h116v72c0 40-34 66-58 66s-58-26-58-66Z', this.skin) + two(eye) + p('M120 132l10 26h-16Z', '#cf8f5a') + m
        + p(`M50 116C38 20 202 20 190 116L176 ${hair - 6} 158 ${hair + 6} 140 ${hair - 8} 118 ${hair + 8} 96 ${hair - 6} 78 ${hair + 4} 64 ${hair - 8}Z`, '#241c33') + l('M46 104C44 8 196 8 194 104', 9, RED);
    },
  },
  oji: {
    skin: '#ee9d74',
    draw(mood, k) {
      const eye = (q) => {
        const x = 120 + q * 27;
        if (mood === 'glad') return l(`M${x - 12} 106q12-16 24 0`, 6);
        return c(x + (mood === 'doubt' ? 3 : 0), 106, 6.5, INK) + l(`M${x - 13} 120q13 8 26 0`, 3.5, '#c9744e');
      };
      // 左のまゆだけ上がる
      const brow = l(`M78 ${mood === 'sad' ? 96 : 90}q14-9 30-1`, 9) + l(`M132 ${89 - k * 12}q16${k ? '-14' : '-8'} 30 ${mood === 'sad' ? 8 : 1}`, 9);
      const m = mood === 'glad' ? laugh(120, 176, 34, 24, p('M90 176h60l-3 8h-54Z', W)) : mood === 'sad' ? l('M100 192q20-14 40 0', 6) : mood === 'doubt' ? l('M108 188l30-6', 6) : l('M106 184q14 8 28 0', 6);
      return p('M14 240q8-46 106-46t106 46Z', '#2f7d4f') + c(34, 134, 18, this.skin) + c(206, 134, 18, this.skin)
        + p('M120 28c42 0 58 28 62 66 4 28 26 34 26 66 0 34-42 54-88 54s-88-20-88-54c0-32 22-38 26-66 4-38 20-66 62-66Z', this.skin)
        + p('M56 104C54 66 64 56 74 58 70 74 68 88 64 112Z', INK) + p('M184 104C186 66 176 56 166 58 170 74 172 88 176 112Z', INK) + l('M112 32q-8-14 4-22M126 32q8-12 0-24', 4)
        + two(eye) + brow + m + e(120, 136, 30, 24, '#dd5d42') + e(110, 128, 8, 5, '#f08a6c') + p('M66 172q26-28 54-12 28-16 54 12-28 10-54-4-26 14-54 4Z', INK);
    },
  },
  bucho: {
    skin: '#8fc27a',
    draw(mood, k) {
      // うたがうほど、首がのびて、顔が近づく
      const up = k * 14;
      const eye = (q) => {
        const x = 120 + q * 42;
        if (mood === 'glad') return c(x, 92, 21, '#7aae66') + l(`M${x - 13} 97q13-14 26 0`, 6);
        return c(x, 92, 22, '#7aae66') + c(x, 93, 17, W) + `<path d="M${x - 12} ${93 + k * 3}h24" stroke="${INK}" stroke-width="10" stroke-linecap="round" fill="none"/>` + (k ? p(`M${x - 23} ${84 + k * 4}a23 23 0 0 1 46 0Z`, '#7aae66') + l(`M${x - 22} ${84 + k * 4}h44`, 5, '#3f5a30') : '') + (mood === 'sad' ? p(`M${x - 23} 94a23 23 0 0 1 46 0Z`, '#7aae66') : '');
      };
      const m = mood === 'glad' ? p('M66 136q34 8 54 0 20 8 54 0-10 44-54 44t-54-44Z', '#8c1f2b') + p('M98 170q22-14 44 0-22 12-44 0Z', '#e78a86') : mood === 'sad' ? l('M72 160q24-26 48-16 24-10 48 16', 6) : mood === 'doubt' ? l('M68 146h42l10 9 10-9h42', 6) : l('M66 136q22 14 42 10l12 9 12-9q20 4 42-10', 6);
      return e(120, 214, 116, 86, '#4c6b3a') + p('M10 214q30-76 110-82 80 6 110 82', '#5f8549') + l('M60 150l-22 62M180 150l22 62', 5, '#3f5a30') + p('M64 240q4-50 56-50t56 50Z', '#2f3550')
        + p('M86 150h68v54q-34 18-68 0Z', '#7aae66') + l('M88 188q32 14 64 0M88 200q32 14 64 0', 3.5, '#5c8a4c') + p('M98 200h44l-22 34Z', W) + p('M114 206h12l6 34h-24Z', RED)
        + `<g transform="translate(0 ${-up / 2}) translate(120 120) scale(${1 + k * 0.06}) translate(-120 -120)">` + p('M120 34c40 0 68 26 68 68 0 24-6 34-12 48-10 24-32 34-56 34s-46-10-56-34c-6-14-12-24-12-48 0-42 28-68 68-68Z', this.skin) + l('M104 52l16-6 16 6v14l-16 7-16-7Z', 4, '#7aae66') + two(eye) + e(110, 112, 3, 4.5, '#3f5a30') + e(130, 112, 3, 4.5, '#3f5a30') + m + '</g>';
    },
  },
  shinjin: {
    skin: '#ffdcbd',
    draw(mood, k) {
      const eye = (q) => {
        const x = 120 + q * 32;
        return mood === 'glad' ? l(`M${x - 9} 124q9-13 18 0`, 5) : c(x + (mood === 'doubt' ? 5 : 0), 122, 5.5, INK);
      };
      const glasses = `<g transform="translate(0 ${k * 7}) rotate(${k * -5} 120 122)"><circle cx="88" cy="122" r="27" fill="#d9ecf5" fill-opacity=".75" stroke="${INK}" stroke-width="7"/><circle cx="152" cy="122" r="27" fill="#d9ecf5" fill-opacity=".75" stroke="${INK}" stroke-width="7"/><path d="M115 118q5-5 10 0" fill="none" stroke="${INK}" stroke-width="6"/></g>`;
      const m = mood === 'glad' ? laugh(120, 160, 17, 30) : mood === 'sad' ? l('M108 176q6-10 12 0t12 0', 5) : mood === 'doubt' ? e(122, 172, 7, 8, '#8c1f2b') : l('M110 170h20', 5);
      return p('M54 240q2-34 66-34t66 34Z', '#7a4fb5') + p('M102 176h36v36l-18 14-18-14Z', '#efbf98') + p('M94 208l26 32 26-32 8 6-22 26h-24l-22-26Z', W)
        + p('M50 104l-12-34 26 8 0-36 30 24 20-36 22 34 32-22-0 34 28-6-14 36Z', '#b5562a') + e(66, 124, 11, 16, this.skin) + e(174, 124, 11, 16, this.skin)
        + p('M66 84h108v44c0 40-30 64-54 64s-54-24-54-64Z', this.skin) + p('M62 100q6-34 58-34t58 34q-20-16-58-16t-58 16Z', '#b5562a') + glasses + two(eye) + l('M118 144q6 5 8-2', 4, '#d08f66') + m
        + (mood === 'sad' || k ? e(184, 96, 6, 10, '#7cc7e8') : '');
    },
  },
  haitatsu: {
    skin: '#d99a68',
    draw(mood, k) {
      const eye = (q) => {
        const x = 120 + q * 36;
        if (mood === 'glad') return l(`M${x - 14} 128q14-14 28 0`, 6);
        const h = [9, 6, 3][k];
        return p(`M${x - 18} 126Q${x} ${126 - h * 2} ${x + 18} 126Q${x} ${126 + h * 2} ${x - 18} 126Z`, W) + e(x + (mood === 'doubt' ? 6 : 0), 126, 6.5, Math.min(7, h), INK);
      };
      const brow = two((q) => l(`M${120 + q * 16} ${mood === 'sad' ? 106 : mood === 'glad' ? 104 : 105 + k * 4}L${120 + q * 58} ${mood === 'sad' ? 112 : 102}`, 10));
      const m = mood === 'glad' ? laugh(120, 170, 36, 22, p('M88 170h64l-3 12h-58Z', W)) : mood === 'sad' ? l('M100 186q20-14 40 0', 6) : mood === 'doubt' ? l('M100 180h26l10-6', 6) : l('M98 178h44', 6);
      return p('M28 240q4-46 92-46t92 46Z', '#2c6e58') + p('M94 200h52l-26 34Z', W) + l('M58 206l60 34', 12, '#7a4a2a') + c(42, 132, 13, this.skin) + c(198, 132, 13, this.skin)
        + p('M48 88h144v78l-34 46h-76l-34-46Z', this.skin) + p('M66 182q54 24 108 0l-16 30h-76Z', '#c08253') + two(eye) + brow + p('M112 120h14l14 38h-36Z', '#c27d4c') + m
        + p('M44 96C38 38 72 24 120 24s82 14 76 72c-40-12-112-12-152 0Z', '#2c6e58') + p('M48 96c40-14 104-14 144 0l18 14c-54-14-126-14-180 0Z', '#1b4638') + c(120, 58, 19, W) + l('M110 50h20M110 58h20M120 58v11', 5, RED);
    },
  },
  baa: {
    skin: '#f9d3b8',
    draw(mood, k) {
      // いつも糸のように閉じている。1 で片方、2 で両方があく
      const eye = (q) => {
        const x = 120 + q * 34;
        const y = 132;
        if (mood !== 'glad' && (k > 1 || (k && q > 0))) return c(x, y, 17, W) + c(x + (mood === 'doubt' ? 4 : 0), y + 1, 9, INK) + c(x + 6, y - 3, 3, W) + l(`M${x - 18} ${y - 8}q18-18 36 0`, 5);
        return l(mood === 'glad' ? `M${x - 17} ${y + 4}q17-22 34 0` : `M${x - 17} ${y}q17 ${mood === 'sad' ? 4 : 13} 34 0`, 6);
      };
      const fold = '#d99a78';
      const m = mood === 'glad' ? laugh(120, 170, 20, 24) : mood === 'sad' ? l('M108 184q12-10 24 0', 5) : mood === 'doubt' ? l('M108 180q12-8 24 2', 5) : l('M108 176q12 9 24 0', 5);
      return c(120, 34, 30, '#e9e6ef') + l('M100 40q20 12 40 0', 4, '#c9c4d6') + l('M80 26l84-12', 6, '#b8472f') + c(166, 13, 8, RED) + p('M30 240q6-40 90-40t90 40Z', '#8d5aa8') + l('M84 204l36 30 36-30', 9, '#e6d3f0')
        + e(120, 120, 98, 80, '#e9e6ef') + p('M40 130c0-36 36-52 80-52s80 16 80 52c0 24-6 30-10 44-8 26-36 38-70 38s-62-12-70-38c-4-14-10-20-10-44Z', this.skin)
        + two(eye) + l('M96 96q24-8 48 0', 3.5, fold) + two((q) => l(`M${120 + q * 62} 126l${q * 12}-5M${120 + q * 62} 136l${q * 13} 3`, 3.5, fold) + l(`M${120 + q * 34} 160q${q * 12} 12 ${q * 4} 28`, 3.5, fold))
        + e(120, 154, 13, 8, '#eeaf8d') + m + p('M36 134C30 30 210 30 204 134 184 88 150 92 120 72 90 92 56 88 36 134Z', '#e9e6ef');
    },
  },
};
/** 顔1つ。名前は読み上げの側で言う */
export function face(id, mood = 'calm', lid = 0) {
  return `<svg viewBox="0 0 240 240" aria-hidden="true">${LOOKS[id].draw(mood, deep(mood, lid))}</svg>`;
}
/** カードの絵: 0 みかん・1 もち・2 まつ。24×24 */
export const SUITS = [
  '<path d="M12 5.2c6.6 0 10 3.7 10 8.300s-4 8.3-10 8.3-10-3.7-10-8.3 3.4-8.3 10-8.300Z" fill="#ee7d12"/><path d="M12 7c.4-3 2.7-4.8 6-4.700C17.6 5.4 15.4 7.1 12 7Z" fill="#2f7d4f"/>',
  '<g fill="#fff" stroke="#3f6fae" stroke-width="2"><ellipse cx="12" cy="16.2" rx="9.8" ry="5.3"/><ellipse cx="12" cy="8.6" rx="6.6" ry="4.6"/></g>',
  '<path d="M12 1.8 18.2 9h-3l4.3 5h-3.300l4.3 5H3.500l4.3-5H4.500l4.3-5h-3Z" fill="#1f7a53"/><path d="M10.4 19h3.200v3.500h-3.200Z" fill="#7b4a2a"/>',
];
export const SUIT_NAMES = ['みかん', 'もち', 'まつ'];
