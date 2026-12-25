/** The page of くまの夢 (/kuma/): the room, the dream of the morning, and what can be laid beside the pillow today. */
import { newVoterId } from '../lib/predictions';
import { KUMA_KEY, VOTER_KEY } from '../lib/storage-keys';
import { DAYS, FIRST, LAST, THINGS, dayAfter, dayOf, indexOf, nameOf, parseLaid, parseMine, phaseOf, type Laid, type ThingId } from '../lib/kuma/days';

/** Sky and moon or sun by the hour, and what of it falls on the floor. */
function skyOf(hour: number): [sky: string, orb: string, beam: string] {
  if (hour < 5 || hour >= 18) return ['#1d2a52', '#ffe9a5', '#7f93c41c'];
  if (hour < 8) return ['#f0b48c', '#fff0c4', '#ffc79a26'];
  if (hour < 16) return ['#a9d3ec', '#fff6cf', '#dff0ff24'];
  return ['#e58a63', '#ffd98a', '#ff9f6a26'];
}
const words = (day: string) => `${Number(day.slice(5, 7))}月${Number(day.slice(8))}日の朝`;

export function openKuma(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-kuma]');
  if (!root) return;
  const $ = <T extends HTMLElement = HTMLElement>(name: string) => document.querySelector<T>(`[data-km-${name}]`)!;
  const local = import.meta.env.DEV || location.hostname === 'localhost';
  const at = local ? new URLSearchParams(location.search).get('at') : null;
  const shift = at ? Date.parse(`${at}+09:00`) - Date.now() : 0;
  const now = () => Date.now() + shift;
  if (phaseOf(dayOf(now())) === 'before') return;
  void enter();

  async function enter() {
    const [{ dreamOf, FIRST_THING }, { PICTURES, PLACES, room }] = await Promise.all([import('../lib/kuma/dreams'), import('../lib/kuma/draw')]);
    if (signal.aborted) return;
    const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
    const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* it works without */ } };
    let mine = parseMine(read(KUMA_KEY));
    let served: Laid = {};
    let today = '';
    let shown = '';

    const icon = (id: ThingId) => `<svg viewBox="-56 -104 112 112" aria-hidden="true">${PICTURES[id]}</svg>`;
    /** What the server knows and what was laid here: the page goes on when the server does not answer. */
    const laid = (): Laid => Object.fromEntries(DAYS.map((d) => [d, THINGS.map((t) => t.id).filter((id) => mine[d] === id || served[d]?.includes(id))]));

    const things = (dropped?: ThingId) => {
      const all = laid();
      const there = [...new Set<ThingId>([FIRST_THING, ...DAYS.filter((d) => d <= shown).flatMap((d) => all[d])])];
      for (const shape of ['tall', 'wide'] as const) {
        const g = root!.querySelector(`[data-km-floor="${shape}"]`)!;
        // From the back to the front.
        g.innerHTML = there.map((id, i) => ({ id, spot: PLACES[shape][i] })).sort((a, b) => a.spot[1] - b.spot[1]).map(({ id, spot: [x, y, s] }) => {
          return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="4" cy="0" rx="46" ry="9" fill="#2b1e1c" opacity=".35"/><g${id === dropped ? ' class="km-drop"' : ''}>${PICTURES[id]}</g></g>`;
        }).join('');
      }
    };
    const tell = () => {
      const dream = dreamOf(shown, laid());
      if (!dream) return;
      $('day').textContent = words(shown);
      $('form').textContent = dream.form;
      const text = $('text');
      const line = (s: string, thing?: ThingId, name = '') => {
        const p = document.createElement('p');
        const words = document.createElement('span');
        words.textContent = s;
        // What the line is about stands beside it: some name it not at all.
        if (thing) p.innerHTML = icon(thing);
        p.append(words);
        p.className = name;
        text.append(p);
      };
      text.replaceChildren();
      if (dream.none) line('きのうは、だれも枕元に物を置きませんでした。くまは、寝返りを3回うちました。');
      if (dream.open) line(dream.open);
      const own = shown > FIRST ? mine[dayAfter(shown, -1)] : undefined;
      for (const l of dream.lines) line(l.text, l.thing, l.thing === own ? 'is-mine' : '');
      if (dream.close) line(dream.close);
      $<HTMLButtonElement>('back').disabled = shown <= FIRST;
      $<HTMLButtonElement>('on').disabled = shown >= (today < LAST ? today : LAST);
    };
    const say = (failed = false) => {
      const own = mine[today];
      $('say').textContent = failed ? 'うまく置けませんでした。もう一度、押してください。'
        : own ? `${nameOf(own)}を置きました。${today === dayAfter(LAST, -1) ? 'あしたの朝、くまが見つけます。' : 'あしたの朝、夢に出ます。'}` : '枕元に、1つ置いてください。あしたの朝、夢に出ます。';
      document.querySelectorAll<HTMLButtonElement>('[data-km-put]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kmPut === own)));
    };

    /** The room on the morning that is shown: asleep on the older ones even when the bear is up by now. */
    const paint = () => {
      const awake = shown === LAST;
      const picture = (shape: 'tall' | 'wide') => `<svg class="is-${shape}" viewBox="${shape === 'tall' ? '0 0 700 1000' : '0 0 1440 820'}" preserveAspectRatio="${shape === 'tall' ? 'xMinYMax' : 'xMidYMax'} slice" aria-hidden="true">${room(shape, awake)}<g data-km-floor="${shape}"></g></svg>`;
      root!.dataset.phase = awake ? 'awake' : 'asleep';
      $('room').innerHTML = picture('tall') + picture('wide');
      things();
    };
    /** The day turns while somebody looks: another dream, an empty choice; on the last one the bear is awake. */
    const dawn = () => {
      const day = dayOf(now());
      const [sky, orb, beam] = skyOf(new Date(now() + 9 * 3_600_000).getUTCHours());
      root!.style.cssText = `--km-sky:${sky};--km-orb:${orb};--km-beam:${beam}`;
      if (day === today) return;
      today = day;
      const phase = phaseOf(day);
      shown = day < LAST ? day : LAST;
      paint();
      $('shut').hidden = true;
      $('cloud').hidden = false;
      $('tray').hidden = phase === 'awake';
      $('rule').hidden = phase === 'awake';
      $('after').hidden = false;
      tell();
      say();
    };

    $('things').innerHTML = THINGS.map((t) => `<li><button type="button" data-km-put="${t.id}" aria-pressed="false">${icon(t.id)}<span>${t.name}</span></button></li>`).join('');
    dawn();
    const timer = setInterval(dawn, 20_000);
    signal.addEventListener('abort', () => clearInterval(timer));

    const turn = (n: number) => {
      shown = DAYS[Math.min(DAYS.length - 1, Math.max(0, indexOf(shown) + n))];
      paint();
      tell();
    };
    $('back').addEventListener('click', () => turn(-1));
    $('on').addEventListener('click', () => turn(1));
    $('things').addEventListener('click', async (e) => {
      const id = (e.target as Element).closest<HTMLElement>('[data-km-put]')?.dataset.kmPut as ThingId | undefined;
      if (!id || id === mine[today]) return;
      const day = today;
      let voter = read(VOTER_KEY) ?? '';
      if (!/^[a-z0-9]{16,40}$/.test(voter)) write(VOTER_KEY, (voter = newVoterId()));
      if (!at) {
        const res = await fetch('/api/kuma', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ voter, thing: id }) }).catch(() => undefined);
        if (signal.aborted) return;
        if (!res?.ok) return say(true);
        served = parseLaid(await res.json().catch(() => null));
      }
      if (shown !== today) {
        shown = today;
        paint();
        tell();
      }
      mine = { ...mine, [day]: id };
      if (!at) write(KUMA_KEY, JSON.stringify(mine));
      things(id);
      say();
      // On a phone the pillow is above the window by now.
      if (root!.getBoundingClientRect().bottom < innerHeight * 0.45) root!.scrollIntoView({ block: 'end', behavior: 'smooth' });
    });

    if (at) {
      // Trying another day: a few visitors, so that every sort of morning can be seen (`with=mikan,taiko`).
      const guests = (new URLSearchParams(location.search).get('with') ?? '').split(',');
      served = parseLaid({ days: Object.fromEntries(DAYS.filter((d) => d < today).map((d) => [d, guests])) });
    } else served = parseLaid(await fetch('/api/kuma').then((r) => r.json()).catch(() => null));
    if (signal.aborted) return;
    things();
    tell();
  }
}
