/* どの画面でも使うもの。画面の切りかえ、読み上げの1行、大口、歯の絵。 */
import { sound, play } from './sound.js';
import { keep, save } from './save.js';

export const $ = (id) => document.getElementById(id);
const app = $('app');
const still = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => still.matches;
export const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));

let turn = 0;
/** 画面を変える。前の画面の動きは、turnNow() がちがうのを見て、自分で止まる。 */
export function go(name) {
  turn++;
  app.dataset.screen = name;
  $('shout').hidden = true;
  return turn;
}
export const turnNow = () => turn;
export const where = () => app.dataset.screen;
export const mode = (name) => (app.dataset.mode = name);
export const live = (text) => ($('live').textContent = text);

sound.on = !save.mute;
const paintSound = () => $('sound').setAttribute('aria-pressed', String(sound.on));
export function toggleSound() {
  sound.on = !sound.on;
  save.mute = !sound.on;
  keep();
  paintSound();
  play('tooth');
}
paintSound();

/** 歯1本。いちばん短い人数で解けたら金歯、まだなら、ぬけたあと。 */
export function tooth(kind, number = '') {
  if (kind === 'no') return `<path d="M14 0H86Q94 34 78 58 50 70 22 58 6 34 14 0z" fill="#5b1c30"/>`;
  const gold = kind === 'gold';
  return `<path d="M10 0H90Q100 40 94 66 90 92 70 92 58 92 50 84 42 92 30 92 10 92 6 66 0 40 10 0z" fill="${gold ? '#ffc21a' : '#fffdf4'}"/><path d="M80 12Q88 38 82 62" stroke="${gold ? '#fff2ad' : '#e9dfd0'}" stroke-width="6" stroke-linecap="round" fill="none"/>${number ? `<text x="48" y="60" font-size="40" font-weight="900" text-anchor="middle" font-family="Fuda, sans-serif" fill="#17101a">${number}</text>` : ''}`;
}
export const award = (kind, number) => `<svg class="ha" viewBox="0 0 100 100" role="img" aria-label="${kind === 'gold' ? '金歯' : '歯'}"><path d="M0 8Q50-8 100 8V24Q50 12 0 24z" fill="#d61f2c"/><g class="tooth" transform="translate(9 12) scale(.82)">${tooth(kind, number)}</g></svg>`;

/** 「そんなこと、言ってない！」。ポスターの大口が、画面いっぱいに開く。 */
export async function shout() {
  const box = $('shout');
  box.innerHTML = '<img src="poster.jpg" alt="" />';
  box.hidden = false;
  live('そんなこと、言ってない！');
  play('shout');
  const img = box.firstChild;
  const me = turn;
  if (calm()) await wait(900);
  else {
    const frames = [
      { transform: 'scale(1.1, 0.05)', offset: 0 },
      { transform: 'scale(0.94, 1.1)', offset: 0.17 },
      { transform: 'scale(1.03, 0.97) rotate(-1.5deg)', offset: 0.27 },
      ...[0.36, 0.44, 0.52, 0.6, 0.68].map((offset, i) => ({ transform: `scale(1, ${i % 2 ? 0.98 : 1.02}) rotate(${i % 2 ? -1.6 : 1.6}deg)`, offset })),
      { transform: 'none', offset: 0.78 },
      { transform: 'none', offset: 1 },
    ];
    await Promise.race([img.animate(frames, { duration: 1500, easing: 'ease-out' }).finished.catch(() => {}), wait(1700)]);
  }
  if (me === turn) box.hidden = true;
  return me === turn;
}
