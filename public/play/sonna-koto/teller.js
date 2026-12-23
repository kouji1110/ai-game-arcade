/* 話している人と、ふだと、町のうわさ。1問ずつでも、流した一言を聞くときでも同じ。 */
import { FIELDS, JOIN, changed, words } from './logic.js';
import { face } from './faces.js';
import { FONT, forgetWidths, makeBoard } from './board.js';
import { PEOPLE } from './words.js';
import { $, calm, esc } from './screen.js';
import { play } from './sound.js';

export const board = makeBoard($('board'), { calm, onFlap: () => play('pata') });
/** 字の幅は、ふだの字が届いてから測りなおす。 */
export function relay(...more) {
  const again = () => {
    forgetWidths();
    for (const b of [board, ...more]) b.lay();
  };
  document.fonts.load(`20px ${FONT}`, 'そんなこと言ってない').then(again);
  document.fonts.addEventListener?.('loadingdone', again);
}

export function teller(id, first) {
  const p = PEOPLE[id];
  $('teller').className = id ? 'talk' : '';
  $('teller').toggleAttribute('data-first', !id);
  $('tellerFace').innerHTML = id ? face(id) : '';
  $('tellerName').textContent = id ? p.name : first;
  $('tellerPre').textContent = id ? p.pre : '';
  $('tellerPost').textContent = id ? p.post : '';
  if (id) setTimeout(() => $('teller').classList.remove('talk'), 700);
}
/** 町で言われていること。もう合っている言葉はうすく、まだの言葉には線。 */
export function goal(state, now) {
  const w = words(state);
  const off = now ? changed(state, now) : [];
  const after = { day: '、', place: '、', who: '、', what: '', n: '、', verb: '' };
  $('goalText').innerHTML = FIELDS.map((f) => `<span class="${off.includes(f) ? 'left' : 'ok'}"><u>${esc(w[f])}${JOIN[f]}</u>${after[f]}</span>`).join('');
}
