/** Those one passes in the hole (who, when and where: src/lib/machi-ana-guests.ts). Fetched with the first fall. */
import type { Fall } from '../../lib/machi-ana';
import { meets, spot, type Meet, type Who } from '../../lib/machi-ana-guests';

const line = (d: string, stroke: string, width: number) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`;
const dot = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
/** Head, hair and body as the one who falls has them: no face. */
const torso = (shirt: string, skin: string, hair: string) =>
  `<rect x="-13" y="-19" width="26" height="37" rx="9" fill="${shirt}"/>${dot(0, -30, 12.5, skin)}${fill('M-13-29q0-16 13-16t13 16q-13-10-26 0z', hair)}`;
const legs = line('M-6 16L-9 40M6 16L9 40', '#3a4152', 9) + line('M-10 43h-5M10 43h5', '#2a2c36', 8);

const DRAW: Record<Exclude<Who, 'maeme'>, string> = {
  ura: `<g transform="rotate(180)">${legs}${line('M-10-12Q-26-4-28 10M10-12Q28-16 28-34', '#e8553d', 8)}${dot(-28, 13, 5, '#a8704c')}${dot(28, -37, 5, '#a8704c')}${torso('#e8553d', '#a8704c', '#2a2c36')}</g>`,
  mikan: `<g transform="scale(.8)">${dot(0, 0, 21, '#f28c28')}${dot(-8, -8, 5, '#ffb45c')}${fill('M0-20q10-14 20-6q-8 10-20 6z', '#4f7a3d')}${line('M0-19l-2-7', '#6b4f3a', 4)}</g>`,
  // The head is out for a moment only.
  kame: `<g data-head opacity="0">${line('M16-6L32-20', '#9dbb58', 13)}${dot(34, -23, 10, '#9dbb58')}${dot(37, -26, 1.8, '#2a2c36')}${fill('M24-13h8l-1 4 4 12-7 6-6-7 3-11z', '#2456b8')}</g><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="0.9s" repeatCount="indefinite"/>${dot(0, 0, 27, '#3f6130')}${dot(0, 0, 22, '#54803a')}${line('M-7-12H7L13 0L7 12H-7L-13 0ZM-7-12l-5-9M7-12l5-9M13 0h11M7 12l5 9M-7 12l-5 9M-13 0h-11', '#9dbb58', 3)}</g>`,
  kasa: `${legs}${line('M-10-12Q-18 2-14 6M10-12Q22-18 12-34', '#7a9e5f', 8)}${torso('#7a9e5f', '#e4b48c', '#6b4a2f')}${line('M12-32V-72', '#2a2c36', 3.5)}${fill('M-32-66q6-32 44-32t44 32q-11-8-22 0q-11-8-22 0q-11-8-22 0q-11-8-22 0z', '#4a7fb5')}${dot(12, -34, 5, '#e4b48c')}`,
  kotatsu: `${torso('#8c3f8f', '#f0c8a0', '#2a2c36')}${line('M-11-10L-22 4M11-10L22 4', '#8c3f8f', 8)}${fill('M-34 8h68l9 32q-21 9-43 2q-22 7-43-2z', '#e8553d')}${line('M-22 16l-4 22M2 18v22M24 16l4 22', '#fffaf0', 3)}<rect x="-38" y="2" width="76" height="9" rx="3" fill="#7a4a2a"/><rect x="13" y="-12" width="12" height="14" rx="2" fill="#fffaf0"/>${line('M19-17q-5-6 0-12', '#ffffff', 3)}`,
};

/** The same drawing a little larger all round, in cream, to lie under it: found at once among the houses. (A filter would be slow.) */
const edged = (art: string) => `<g stroke="#fffaf0" stroke-width="7" stroke-linejoin="round">${art.replace(/#[0-9a-f]{6}/g, '#fffaf0').replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${Number(w) + 7}"`)}</g>${art}`;

interface Guest { meet: Meet; t: number; el: HTMLElement; bubble?: HTMLElement }

export function openGuests(one: HTMLElement) {
  const mine = one.querySelector<SVGElement>('svg')!;
  let round = 0;
  let waiting: Meet[] = [];
  let guests: Guest[] = [];
  /** An empty spot on the map to move about: 6 is over the names of the houses (5), 4 under them. */
  const layer = (z: number) => {
    const el = document.createElement('div');
    el.className = 'ana-one';
    el.style.zIndex = String(z);
    el.setAttribute('aria-hidden', 'true');
    one.after(el);
    return el;
  };
  const make = (meet: Meet): Guest => {
    const el = layer(meet.who === 'maeme' ? 4 : 6);
    el.dataset.pose = 'fall';
    el.dataset.anaGuest = meet.who;
    // 前のわたし is the figure itself, small and pale.
    el.innerHTML = `<svg viewBox="-50 -60 100 120">${meet.who === 'maeme' ? `<g transform="scale(.45)" opacity=".8">${mine.innerHTML}</g>` : edged(DRAW[meet.who])}</svg>`;
    const text = meet.who === 'maeme' ? '前のわたし' : meet.say;
    if (!text) return { meet, t: 0, el };
    const bubble = layer(7);
    const say = document.createElement('span');
    say.className = 'ana-say';
    say.style.cssText = 'top:0;bottom:auto;left:0;translate:-50% 0;white-space:pre';
    // A long greeting breaks after its comma and nowhere else.
    say.textContent = text.length > 8 ? text.replace('、', '、\n') : text;
    bubble.append(say);
    return { meet, t: 0, el, bubble };
  };
  const clear = () => {
    for (const g of guests) { g.el.remove(); g.bubble?.remove(); }
    guests = [];
  };

  return {
    /** No one in sight while one holds on or lies still; the fall goes on from here. */
    hide() {
      for (const g of guests) { g.el.hidden = true; if (g.bubble) g.bubble.hidden = true; }
    },
    /** `x` and `y`: where the one who falls is, in px of the map. */
    step(nth: number, dt: number, f: Fall, top: number, end: number, x: number, y: number, width: number) {
      if (nth !== round) {
        clear();
        round = nth;
        waiting = meets(nth);
      }
      waiting = waiting.filter((meet) => {
        if (!meet.when(f, top, end)) return true;
        guests.push(make(meet));
        return false;
      });
      const size = mine.clientWidth;
      guests = guests.filter((g) => {
        g.t += dt;
        const part = g.t / g.meet.seconds;
        if (part >= 1) { g.el.remove(); g.bubble?.remove(); return false; }
        const { dx, dy } = spot(g.meet, part);
        const [gx, gy] = [x + dx * size, y + dy * innerHeight];
        g.el.hidden = false;
        g.el.style.transform = `translate(${gx.toFixed(1)}px, ${gy.toFixed(1)}px)`;
        for (const head of g.el.querySelectorAll('[data-head]')) head.setAttribute('opacity', part > 0.42 && part < 0.62 ? '1' : '0');
        if (g.bubble) {
          // Words only while level or a little below; 前のわたし is never near, and is named as long as it is there.
          g.bubble.hidden = g.meet.who !== 'maeme' ? dy < -0.1 || dy > 0.22 : dy > 0.34;
          const half = (g.bubble.firstElementChild as HTMLElement).offsetWidth / 2;
          const bx = Math.max(half + 6, Math.min(width - half - 6, gx));
          // Never up beside the one who falls, where their own words are.
          const by = Math.max(gy + size * (g.meet.who === 'maeme' ? 0.32 : 0.62), y + size * 0.8);
          g.bubble.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px)`;
        }
        return true;
      });
    },
    clear,
  };
}
