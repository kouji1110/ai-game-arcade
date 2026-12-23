/* おわり: 32問ぜんぶ解いた人の、歯がそろった口。金歯は、その人が入れた所にある。 */
import { STAGES } from './stages.js';
import { IDS } from './words.js';
import { face } from './faces.js';
import { golds, isGold, report, save } from './save.js';
import { $, calm, go, live } from './screen.js';
import { play } from './sound.js';
import { endPhoto } from './photo.js';

/** 上に16本、下に16本。まん中ほど大きい。 */
export function grin(gold, size = '') {
  const teeth = Array.from({ length: 32 }, (_, i) => {
    const [row, k] = [i >> 4, i & 15];
    const x = (k - 7.5) / 8;
    const w = 40 - 17 * x * x;
    // 端へ行くほど小さくなるので、位置は幅を足していく
    let left = 0;
    for (let j = 0; j < k; j++) left += 40 - 17 * ((j - 7.5) / 8) ** 2;
    const all = 543.6;
    const [px, bend] = [300 - all / 2 + left, 34 * x * x];
    const h = (row ? 52 : 60) - 14 * x * x;
    const y = row ? 158 - bend * 0.9 : 152 + bend * 0.35 - h;
    return `<rect x="${(px + 1).toFixed(1)}" y="${y.toFixed(1)}" width="${(w - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="8" fill="${gold(i) ? '#ffc21a' : '#fffdf4'}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 270"${size} aria-hidden="true"><path d="M8 96Q90 34 220 26 270 24 300 44 330 24 380 26 510 34 592 96 560 250 300 262 40 250 8 96z" fill="#d61f2c"/><path d="M26 108Q110 66 300 72 490 66 574 108 540 226 300 234 60 226 26 108z" fill="#33091a"/>${teeth}</svg>`;
}
export function ending({ more, own }) {
  go('end');
  const people = save.best.reduce((a, b) => a + b, 0);
  const g = golds();
  const left = STAGES.length - g;
  $('end').innerHTML =
    `<header class="bar"><button class="icon" data-home aria-label="はじめの画面へもどる"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg></button></header>` +
    `<div class="fin"><div class="grin">${grin(isGold)}</div><h2>歯が、32本そろいました</h2>` +
    `<p>32の一言が、のべ${people}人の口を通りました。<br>そのまま伝わったものは、1つもありません。</p>` +
    `<div class="all">${IDS.map((id) => `<span>${face(id)}</span>`).join('')}</div>` +
    `<p class="word">「聞いたとおりに、話しただけです」</p>` +
    `<div class="pair"><button class="btn" id="endMore">${left ? `金歯は、あと${left}本` : '32問の一覧'}</button><button class="btn main" id="endOwn">自分の一言を流す</button></div></div>`;
  play('same');
  if (!calm()) {
    [...$('end').querySelectorAll('rect')].forEach((t, i) => t.animate([{ transform: `translateY(${i < 16 ? -30 : 30}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 200 + (i % 16) * 55, easing: 'ease-out', fill: 'backwards' }));
    [...$('end').querySelectorAll('.all span')].forEach((f, i) => setTimeout(() => (f.classList.add('talk'), setTimeout(() => f.classList.remove('talk'), 700)), 1300 + i * 160));
  }
  $('endMore').onclick = more;
  $('endOwn').onclick = own;
  $('endOwn').focus({ preventScroll: true });
  live(`歯が、32本そろいました。金歯は${g}本。32の一言が、のべ${people}人の口を通りました。`);
  endPhoto(grin(isGold, ' width="1200" height="540"'), people, g).then((image) => report(`「そんなこと、言ってない」32問、ぜんぶ解きました（金歯${g}本）。\n32の一言が、のべ${people}人の口を通って、そのまま伝わったものは1つもありません。`, image));
}
