/*
 * ひなたねこ「日がまわる」: いま見えていない時刻の光を、小さい盤にして大きい盤の下（横長の画面では右）にならべる。
 * ねこと × は大きい盤と同じ所に出るので、朝と夕方を同時に見くらべられる。押すと、その時刻へ日がまわる。
 */
import { LIGHTS } from './hinata.js';
import { conflicts } from './logic.js';
import { whenNames } from './mawaru.js';

const CELL = 40;
const LEAST = 96;

/** ひなたの境目の線（n は横のマス数） */
export function edges(v, n) {
  let d = '';
  v.forEach((g, i) => {
    const x = (i % n) * CELL;
    const y = ((i / n) | 0) * CELL;
    if (i % n < n - 1 && v[i + 1] !== g) d += 'M' + (x + CELL) + ' ' + y + 'v' + CELL;
    if (i + n < v.length && v[i + n] !== g) d += 'M' + x + ' ' + (y + CELL) + 'h' + CELL;
  });
  return d;
}

/** 小さい盤1枚の大きさ。count 枚が room の幅と高さに入らなければ 0（出さない）。 */
export function besideSize(count, width, height, most = 210) {
  const s = Math.floor(Math.min(most, height, (width - (count - 1) * 12) / count));
  return s >= LEAST ? s : 0;
}

export function besideHtml(p, when, marks, blocked) {
  const n = p.n;
  const names = whenNames(p);
  const cats = marks.flatMap((m, i) => (m === 2 ? [i] : []));
  return p.views
    .map((v, k) => {
      if (k === when) return '';
      const bad = conflicts({ n, regions: v }, cats);
      const at = (i) => (i % n) * CELL + ' ' + ((i / n) | 0) * CELL;
      const cells = v.map((g, i) => '<path fill="' + LIGHTS[g % 10] + '" d="M' + at(i) + 'h40.5v40.5h-40.5z"/>').join('');
      const things = marks
        .map((m, i) => {
          const x = (i % n) * CELL;
          const y = ((i / n) | 0) * CELL;
          if (m === 2) return (bad.has(i) ? '<path class="badline" d="M' + at(i) + 'h40v40h-40z"/>' : '') + '<use href="#neko' + (bad.has(i) ? '-up' : '') + '" x="' + (x + 2) + '" y="' + (y + 2) + '" width="36" height="36"/>';
          return m === 1 || blocked[i] ? '<path class="x" d="M' + (x + 13) + ' ' + (y + 13) + 'l14 14m0-14l-14 14"/>' : '';
        })
        .join('');
      return '<div class="narabe-1" data-when="' + k + '"><svg viewBox="-4 -4 ' + (n * CELL + 8) + ' ' + (n * CELL + 8) + '">' + cells + '<path class="wall" d="' + edges(v, n) + '"/>' + things + '<path class="wall" d="M0 0H' + n * CELL + 'V' + n * CELL + 'H0z"/></svg><b>' + names[k] + '</b></div>';
    })
    .join('');
}
