/* 話している人と、ふだと、町のうわさ。1問ずつでも、流した一言を聞くときでも同じ。 */
import { FIELDS, JOIN, changed, sentence, words } from './logic.js';
import { face } from './faces.js';
import { FONT, forgetWidths, makeBoard, plate } from './board.js';
import { PEOPLE } from './words.js';
import { $, calm } from './screen.js';
import { play } from './sound.js';

export const board = makeBoard($('board'), { calm, onFlap: () => play('pata') });
/** 字の幅は、ふだの字が届いてから測りなおす。 */
export function relay(...more) {
  const again = () => {
    forgetWidths();
    for (const b of [board, ...more]) b.lay();
    layGoal();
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
/* 町で言われていること。手もとの一言と同じならび、同じ字で。まだちがう所だけが、白いふだのまま残る */
const goalBox = $('goal');
goalBox.insertAdjacentHTML('beforeend', `${FIELDS.map((f) => `<div class="koma" data-f="${f}" aria-hidden="true"></div>`).join('')}<p class="sr" id="goalSay"></p>`);
const komas = [...goalBox.querySelectorAll('.koma')];
let target = null;
let off = null;
function layGoal() {
  if (!target) return;
  const boxes = komas.map((k) => [k, k.clientWidth, k.clientHeight]);
  for (const [k, w, h] of boxes) {
    const f = k.dataset.f;
    k.className = `koma${off ? (off.includes(f) ? ' left' : ' ok') : ''}`;
    // 細い枠では、しるしの分だけ字をせまくする
    const mark = k.classList.contains('ok') && (f === 'day' || f === 'n') ? 14 : 0;
    if (w && h) k.innerHTML = plate(f, target[f], w - mark, h);
  }
}
/** now があれば、それとくらべる。 */
export function goal(state, now) {
  target = words(state);
  off = now ? changed(state, now) : null;
  $('goalHead').textContent = now ? 'めざす文' : 'はじめ';
  $('goalSay').textContent = `${sentence(state)}${off?.length ? `。まだちがうのは、${off.map((f) => target[f] + JOIN[f]).join('と')}` : ''}`;
  layGoal();
}
new ResizeObserver(layGoal).observe(goalBox);
/** 上の列。best 人までの空いた丸に、話した人が入っていく。こえた分は、その先に足す。 */
export function trail(path, best) {
  $('path').innerHTML = Array.from({ length: Math.max(best, path.length) }, (_, i) => `<li class="${i >= best ? 'over' : ''}">${path[i] ? face(path[i]) : ''}</li>`).join('');
}
