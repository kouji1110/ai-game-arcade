/** いま押したらブレーカーは落ちる？ (/tools/breaker/). Sums: src/lib/breaker.ts; pictures: src/lib/breaker-art.ts. */
import { CONTRACTS, DEVICES, ROOMS, ROOM_AMP, roomLoad, SCENES, cue, deviceOf, minutes, names, plan, planText, sooner, stopOne, total, trip, wattsOf, ampOf, ownOf, type House, type Plan, type Room, type Trip } from '../lib/breaker';
import { initPaper } from './breaker-paper';

const KEY = 'tool:breaker:amp';
/** Watts off the labels at home, by device. */
const OWN = 'tool:breaker:own';

/** What somebody says when this stops. The room's own line comes when nothing of theirs was running. */
const LOST: Readonly<Record<string, string>> = {
  tv: 'いま、いいところ！', kotatsu: '足もとから冷えてきた', plate: '肉が半分だけ赤い', soji: '静かになったね',
  range: '……まだ冷たい', kettle: 'お湯になる前の水だ', suihan: '米が！', toaster: 'パンの片面が白い',
  dryer: '頭が半分ぬれてる', kansou: 'タオル、まだぬれてるぞ', stove: 'さむっ', iron: 'シャツが半分しわしわ', moufu: 'ふとんが冷える',
};
const PLAIN: Readonly<Record<Room, string>> = { ue: 'Wi-Fi切れた！', ima: 'あら、まっくら', daidokoro: 'おーい、だれだー', senmen: 'お湯が水に……' };
/** Of what runs in a room, whose stopping hurts most. */
const HURTS = ['suihan', 'range', 'tv', 'dryer', 'plate', 'iron', 'stove', 'kettle', 'toaster', 'kansou', 'soji', 'kotatsu', 'moufu'];
/** Where a room is in the house, for the eyes. */
const SPOT: Readonly<Record<Room, readonly [number, number]>> = { ue: [0, 0], ima: [1, 0], daidokoro: [0, 1], senmen: [1, 1] };

export function initBreaker(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-bk]');
  if (!root) return;
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-bk-${name}]`)!;
  const all = <T extends HTMLElement>(name: string) => [...root.querySelectorAll<T>(`[data-bk-${name}]`)];
  const house: House = { amp: SCENES[0]!.amp, rangeAlone: false };
  let watts: Record<string, number> = {};
  try {
    const kept = Number(localStorage.getItem(KEY));
    if ((CONTRACTS as readonly number[]).includes(kept)) house.amp = kept;
    watts = ownOf(localStorage.getItem(OWN));
  } catch { /* the usual one, then */ }
  const inAmps = () => { house.own = Object.fromEntries(Object.entries(watts).map(([id, w]) => [id, Math.round(w / 10) / 10])); };
  inAmps();
  const on = new Set<string>(SCENES[0]!.on);
  const paper = initPaper(root, house, signal);
  let last = '';
  let dark: Trip | null = null;
  let jobs: { id: string; min: number }[] = [];
  let made: Plan | null = null;

  const fullName = (id: string) => names([id]);
  const isDark = (room: Room) => dark !== null && (dark.where === 'ie' || dark.where === room);

  function people() {
    const from = last ? deviceOf(last).room : 'daidokoro';
    for (const { id } of ROOMS) {
      const el = root!.querySelector<HTMLElement>(`[data-bk-room="${id}"]`)!;
      el.classList.toggle('is-dark', isDark(id));
      const [x, y] = [SPOT[from][0] - SPOT[id][0], SPOT[from][1] - SPOT[id][1]];
      el.style.setProperty('--lx', String(x));
      el.style.setProperty('--ly', String(id === from ? 1 : y));
      const said = el.querySelector<HTMLElement>('[data-bk-said]')!;
      said.hidden = !isDark(id);
      if (!isDark(id)) continue;
      const hurt = HURTS.find((d) => on.has(d) && d !== last && deviceOf(d).room === id);
      said.textContent = last && id === from ? '……押したの、わたし' : hurt ? LOST[hurt]! : PLAIN[id];
    }
  }

  function meter() {
    const sum = total(on, house);
    const box = $('meter');
    box.classList.toggle('is-dark', dark !== null);
    $('sum').textContent = `${dark ? dark.load : sum}A`;
    const where = dark && dark.where !== 'ie' ? ROOMS.find((r) => r.id === dark!.where)!.name : '';
    $('of').textContent = where ? `／${where}は${dark!.limit}Aまで` : `／${house.amp}Aまで`;
    $('fill').style.width = `${Math.min(100, ((dark?.load ?? sum) / (dark?.limit ?? house.amp)) * 100)}%`;
    $('do').hidden = !dark;
    const tell = $('tell');
    if (dark) {
      const stop = stopOne([...on], house).filter((d) => d.id !== last);
      const lead = where ? `${where}だけまっくら。` : 'バチン。家じゅう、まっくら。';
      tell.textContent = `${lead}${stop.length ? `先に${fullName(stop[0]!.id)}を切れば、${last ? `${fullName(last)}を` : ''}使えます。` : last ? `${fullName(last)}はほかが終わってから。` : 'どれか2つ以上切ると、つきます。'}`;
      const timed = [...on].filter((id) => deviceOf(id).min);
      $('order').hidden = timed.length === 0;
      return;
    }
    const bad = DEVICES.filter((d) => !on.has(d.id) && trip([...on, d.id], house));
    const room = Math.round((house.amp - sum) * 10) / 10;
    // The number for the house looks like plenty while a room is nearly full: say which, and how much it has left.
    const full = ROOMS.find((r) => bad.some((d) => trip([...on, d.id], house)!.where === r.id) && roomLoad(on, r.id, house) > 0);
    const least = full ? `${full.name}だけは${ROOM_AMP}Aまでで、あと${Math.round((ROOM_AMP - roomLoad(on, full.id, house)) * 10) / 10}A。` : '';
    tell.textContent = bad.length === 0 ? `✓は使っているもの。あと${room}A。1つ足すだけなら、どれでも大丈夫。` : `✓は使っているもの。あと${room}A。${least}赤い「落ちる」を押すと、まっくら。`;
  }

  function draw() {
    for (const b of all<HTMLButtonElement>('thing')) {
      const d = deviceOf(b.dataset.bkThing!);
      const runs = on.has(d.id);
      const danger = !dark && !runs && trip([...on, d.id], house) !== null;
      b.setAttribute('aria-pressed', String(runs));
      b.classList.toggle('is-running', runs && !isDark(d.room));
      b.classList.toggle('is-danger', danger);
      b.querySelector('[data-bk-tag]')!.textContent = danger ? '落ちる' : `${runs ? '✓' : ''}${ampOf(d.id, house)}A`;
      b.disabled = dark !== null;
    }
    for (const b of all('amp')) b.setAttribute('aria-pressed', String(Number(b.dataset.bkAmp) === house.amp));
    all('scene').forEach((b, i) => b.setAttribute('aria-pressed', String(!dark && SCENES[i]!.on.length === on.size && SCENES[i]!.on.every((id) => on.has(id)))));
    people();
    meter();
  }

  /** After anything that may put the lights out. */
  function check() {
    dark = trip(on, house);
    draw();
    paper();
  }

  function up() {
    if (!dark) return;
    if (last && on.has(last)) on.delete(last);
    // A smaller contract or a scene may leave more than one thing too many.
    while (trip(on, house)) {
      const most = [...on].map(deviceOf).filter((d) => !d.keep).toSorted((a, b) => ampOf(b.id, house) - ampOf(a.id, house))[0];
      if (!most) break;
      on.delete(most.id);
    }
    const back = last;
    last = '';
    check();
    if (back) root!.querySelector<HTMLElement>(`[data-bk-thing="${back}"]`)?.focus({ preventScroll: true });
  }

  function showPlan() {
    const stay = [...on].filter((id) => !deviceOf(id).min);
    made = plan(jobs, stay, house);
    const steps = $('steps');
    const none = $('send') as HTMLButtonElement;
    none.disabled = !made;
    $('off').hidden = !made?.off.length;
    if (made) {
      if (made.off.length) $('off').textContent = `先に${names(made.off)}を切っておきます。`;
      steps.innerHTML = made.steps.map((s) => `<li><small>${s.at === 0 ? 'はじめに' : `${minutes(s.at)}後`}</small><p>${s.after.length ? `<span>${cue(s)}</span>` : ''}<b>${names(s.begin)}</b></p></li>`).join('');
      const saved = made.slow - made.length;
      $('end').textContent = `ぜんぶで${minutes(made.length)}。${saved > 0 ? `1つずつより${minutes(saved)}早く終わります。` : jobs.length > 1 ? 'この家では、1つずつです。' : ''}`;
      const tip = sooner(jobs, stay, house, made);
      if (tip) $('end').textContent += `${fullName(tip.off)}を切っておけば、${minutes(tip.length)}で終わります。`;
    } else {
      steps.innerHTML = '';
      $('end').textContent = '使いたいものを押してください。';
    }
    $('sent').textContent = '';
    $('jobs').innerHTML = DEVICES.filter((d) => d.min).map((d) => {
      const j = jobs.find((x) => x.id === d.id);
      const name = d.full ?? d.name;
      return `<li><button type="button" data-job="${d.id}" aria-pressed="${Boolean(j)}">${name}</button>${j ? `<span><button type="button" data-less="${d.id}" aria-label="${name}の時間をへらす">−</button><output>${minutes(j.min)}</output><button type="button" data-plus="${d.id}" aria-label="${name}の時間をふやす">＋</button></span>` : ''}</li>`;
    }).join('');
  }

  function openPlan() {
    jobs = [...on].filter((id) => deviceOf(id).min).map((id) => ({ id, min: deviceOf(id).min! }));
    showPlan();
    $('plan').hidden = false;
    $('plan-title').focus({ preventScroll: true });
    $('plan').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    const data = b.dataset;
    if (data.bkThing && !dark) {
      last = data.bkThing;
      if (on.has(last)) on.delete(last);
      else on.add(last);
      check();
      if (dark) $('up').focus({ preventScroll: true });
      else last = '';
    } else if (data.bkAmp) {
      house.amp = Number(data.bkAmp);
      try { localStorage.setItem(KEY, data.bkAmp); } catch { /* only for this visit */ }
      check();
      if (!$('plan').hidden) showPlan();
    } else if (data.bkScene) {
      on.clear();
      last = '';
      for (const id of SCENES[Number(data.bkScene)]!.on) on.add(id);
      check();
    } else if (data.bkUp !== undefined) up();
    else if (data.bkOrder !== undefined) openPlan();
    else if (data.job) {
      jobs = jobs.some((j) => j.id === data.job) ? jobs.filter((j) => j.id !== data.job) : [...jobs, { id: data.job, min: deviceOf(data.job).min! }];
      showPlan();
      root.querySelector<HTMLElement>(`[data-job="${data.job}"]`)?.focus({ preventScroll: true });
    } else if (data.less || data.plus) {
      const id = (data.less ?? data.plus)!;
      jobs = jobs.map((j) => {
        if (j.id !== id) return j;
        const by = j.min > 30 || (data.plus && j.min === 30) ? 10 : j.min > 10 || (data.plus && j.min === 10) ? 5 : 1;
        return { id, min: Math.min(240, Math.max(1, j.min + (data.plus ? by : -by))) };
      });
      showPlan();
      root.querySelector<HTMLElement>(`[data-${data.less ? 'less' : 'plus'}="${id}"]`)?.focus({ preventScroll: true });
    } else if (data.bkHome !== undefined) {
      up();
      $('plan').hidden = true;
      $('house').scrollIntoView({ block: 'center' });
    } else if (data.bkSend !== undefined) void send();
  }, { signal });
  $('own').addEventListener('change', (e) => {
    house.rangeAlone = (e.target as HTMLInputElement).checked;
    check();
    if (!$('plan').hidden) showPlan();
  }, { signal });

  /** What each label says, a line a device: an empty field is the usual size. */
  const again = () => {
    inAmps();
    try {
      if (Object.keys(watts).length) localStorage.setItem(OWN, JSON.stringify(watts));
      else localStorage.removeItem(OWN);
    } catch { /* only for this visit */ }
    for (const el of all<HTMLOutputElement>('ampere')) el.textContent = `${ampOf(el.dataset.bkAmpere!, house)}A`;
    $('usual').hidden = Object.keys(watts).length === 0;
    if (dark) dark = null;
    // Numbers that are too much for what runs now switch things off here, not with a bang behind the visitor's back.
    last = '';
    while (trip(on, house)) {
      const most = [...on].map(deviceOf).filter((d) => !d.keep).toSorted((a, b) => ampOf(b.id, house) - ampOf(a.id, house))[0];
      if (!most) break;
      on.delete(most.id);
    }
    check();
    if (!$('plan').hidden) showPlan();
  };
  for (const el of all<HTMLInputElement>('watt')) {
    const id = el.dataset.bkWatt!;
    if (watts[id]) el.value = String(watts[id]);
    el.addEventListener('input', () => {
      const w = wattsOf(el.value);
      el.setAttribute('aria-invalid', String(el.value.trim() !== '' && w === null));
      if (w === null) delete watts[id];
      else watts[id] = w;
      again();
    }, { signal });
  }
  $('usual').addEventListener('click', () => {
    watts = {};
    for (const el of all<HTMLInputElement>('watt')) { el.value = ''; el.setAttribute('aria-invalid', 'false'); }
    again();
  }, { signal });

  async function send() {
    if (!made) return;
    const text = planText(made, house);
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return void (await navigator.share({ text }));
      await navigator.clipboard.writeText(text);
      $('sent').textContent = 'コピーしました。トークに貼って送れます。';
    } catch (err) {
      if ((err as Error).name !== 'AbortError') $('sent').textContent = text;
    }
  }

  if (Object.keys(watts).length) again();
  else check();
}
