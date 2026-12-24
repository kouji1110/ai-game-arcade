/** /tools/shugo-shashin/ の動き。 */
import { onPage } from '../lib/page-life';
import {
  KINDS,
  MAX_PEOPLE,
  MIN_PEOPLE,
  PLACES,
  STORE_KEY,
  addPerson,
  arrange,
  careless,
  heightLike,
  labelOf,
  parseState,
  shotsNeeded,
  timer,
  type Kind,
  type PlaceId,
  type Shot,
  type State,
} from '../lib/shugo-shashin';
import { LOOK, paint, type Actor, type Scene } from './shashin-draw';

const MOVE_MS = 900;

function sceneOf(state: State, shot: Shot): Scene {
  return {
    height: shot.height,
    front: shot.front,
    tall: state.tall,
    outdoor: state.place === 'out',
    actors: shot.spots.map((s) => ({ ...s, look: state.people.find((p) => p.id === s.id)!.look, bob: 0, marked: shot.hidden.includes(s.id) })),
  };
}

/** 歩いている途中の絵。新しく来た人は、横から入る。 */
function between(a: Scene, b: Scene, t: number): Scene {
  const e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
  const mix = (x: number, y: number) => x + (y - x) * e;
  return {
    ...b,
    height: mix(a.height, b.height),
    front: mix(a.front, b.front),
    actors: b.actors.map((to): Actor => {
      const from = a.actors.find((q) => q.id === to.id) ?? { ...to, x: to.x + (to.x < 0 ? -120 : 120) };
      const far = Math.hypot(to.x - from.x, to.z - from.z) > 8;
      return {
        ...to,
        x: mix(from.x, to.x),
        z: mix(from.z, to.z),
        y: mix(from.y, to.y),
        pose: t < 0.5 ? from.pose : to.pose,
        bob: far ? Math.abs(Math.sin(t * Math.PI * 4)) * 4 : 0,
        marked: t >= 1 && to.marked,
      };
    }),
  };
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};

function farText(shot: Shot): string {
  return `いちばん前の列から${(shot.front / 100).toFixed(1)}m`;
}
function timerText(state: State, shot: Shot): string {
  const t = timer(shot);
  if (shot.presser === null) return 'だれかに押してもらいます';
  const who = labelOf(state.people, shot.presser);
  const head = t.enough === 3 ? '3秒でたります' : t.enough === 10 ? '10秒にします（3秒ではたりません）' : '10秒でもいそぎます。音声やリモコンで撮れるなら使います';
  return `押すのは${who}。約${(t.cm / 100).toFixed(1)}m歩いて、列のはしへ。${head}`;
}

/** 上から見た図。後ろの列が上、スマホが下。 */
function plan(box: HTMLElement, state: State, shot: Shot) {
  const names: Record<string, string> = { stand: '後ろ：立つ', chair: 'まん中：いす', floor: '前：床にすわる' };
  const rows = (['stand', 'chair', 'floor'] as const).flatMap((pose) => {
    const list = shot.spots.filter((s) => s.pose === pose).sort((a, b) => a.x - b.x);
    if (!list.length) return [];
    const row = el('div', 'sg-row');
    const people = el('ul');
    for (const s of list) {
      const li = el('li', s.id === shot.presser ? 'is-presser' : '');
      const dot = el('i');
      dot.style.background = LOOK[state.people.find((p) => p.id === s.id)!.look]!.cloth;
      li.append(dot, el('span', '', labelOf(state.people, s.id)));
      const held = shot.spots.filter((b) => b.pose === 'held' && Math.abs(b.x - s.x - 9) < 1 && Math.abs(b.z - s.z + 14) < 1);
      for (const b of held) li.append(el('small', '', `${labelOf(state.people, b.id)}をだっこ`));
      if (s.id === shot.presser) li.append(el('small', '', '押す人'));
      people.append(li);
    }
    row.append(el('p', '', names[pose]!), people);
    return [row];
  });
  box.replaceChildren(...rows, el('p', 'sg-phone', `スマホ（${farText(shot)}）`));
}

onPage('tool-shugo-shashin', (signal) => {
  const root = document.querySelector<HTMLElement>('[data-shugo]');
  if (!root) return;
  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const all = <T extends Element>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const canvas = q<HTMLCanvasElement>('[data-canvas]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let saved = '';
  try {
    saved = localStorage.getItem(STORE_KEY) ?? '';
  } catch {
    /* 保存できない設定でも使える */
  }
  const state = parseState(saved);
  let view: 'good' | 'careless' = 'good';
  let picked: number | null = null;
  let good = arrange(state);
  let bad = careless(state);
  let shown: Scene = sceneOf(state, good);
  let frame = 0;
  signal.addEventListener('abort', () => cancelAnimationFrame(frame));

  const size = () => {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round((canvas.clientWidth || 600) * ratio);
    const h = Math.round(state.tall ? (w * 4) / 3 : (w * 3) / 4);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };
  const draw = () => paint(canvas.getContext('2d')!, canvas.width, canvas.height, shown);

  const walkTo = (target: Scene, moving: boolean) => {
    cancelAnimationFrame(frame);
    size();
    if (!moving || still) {
      shown = target;
      draw();
      return;
    }
    const from = shown;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / MOVE_MS);
      shown = between(from, target, t);
      draw();
      if (t < 1) frame = requestAnimationFrame(step);
      else shown = target;
    };
    frame = requestAnimationFrame(step);
  };

  const chips = () => {
    q('[data-people]').replaceChildren(
      ...state.people.map((p) => {
        const b = el('button');
        b.type = 'button';
        b.dataset.person = String(p.id);
        b.setAttribute('aria-pressed', String(p.id === picked));
        const dot = el('i');
        dot.style.background = LOOK[p.look]!.cloth;
        const words = el('span', '', labelOf(state.people, p.id));
        words.append(el('small', '', `${p.cm}cm${p.chair ? '・いす' : ''}`));
        b.append(dot, words);
        return b;
      }),
    );
    q('[data-total]').textContent = `${state.people.length}人`;
    for (const b of all<HTMLButtonElement>('[data-add]')) b.disabled = state.people.length >= MAX_PEOPLE;
  };

  const editor = () => {
    const p = state.people.find((x) => x.id === picked);
    q<HTMLElement>('[data-edit]').hidden = !p;
    if (!p) return;
    const input = q<HTMLInputElement>('[data-name]');
    if (document.activeElement !== input) input.value = p.name;
    input.placeholder = KINDS[p.kind].name;
    for (const b of all<HTMLElement>('[data-kind]')) b.setAttribute('aria-pressed', String(b.dataset.kind === p.kind));
    q('[data-height]').textContent = `${p.cm}cm`;
    const chair = q<HTMLButtonElement>('[data-chair]');
    chair.setAttribute('aria-pressed', String(p.chair));
    chair.disabled = p.kind === 'baby';
    q<HTMLButtonElement>('[data-remove]').disabled = state.people.length <= MIN_PEOPLE;
  };

  const words = () => {
    const shot = view === 'good' ? good : bad;
    const n = shot.hidden.length;
    q('[data-count]').replaceChildren('顔がかくれる人 ', el('strong', '', `${n}人`));
    q<HTMLElement>('[data-count]').dataset.bad = String(n > 0);
    for (const b of all<HTMLButtonElement>('[data-view]')) {
      b.setAttribute('aria-pressed', String(b.dataset.view === view));
      b.querySelector('small')!.textContent = `${(b.dataset.view === 'good' ? good : bad).hidden.length}人かくれる`;
    }
    const warn = q<HTMLElement>('[data-warn]');
    warn.hidden = !good.short && !good.hidden.length;
    const room = PLACES[state.place].name;
    const next = state.place === 'out' ? '2組に分けて撮ります。' : state.tall ? 'スマホを横向きにするか、庭・外に出ます。' : '広い部屋か庭・外に出るか、2組に分けて撮ります。';
    warn.textContent = good.short === 'wide' ? `${room}では、横はばがたりません。${next}` : good.short === 'deep' ? `${room}では、スマホを下げる奥行きがたりません。${state.tall ? 'スマホを横向きにします。' : next}` : good.hidden.length ? `この顔ぶれでは、${good.hidden.length}人がかくれます。かくれる人は少し横にずれてもらいます。` : '';
    plan(q<HTMLElement>('[data-plan]'), state, good);
    q('[data-far]').textContent = farText(good);
    const like = heightLike(good.height);
    q('[data-high]').textContent = `床から${good.height}cm${like ? `（${like}）` : ''}`;
    q('[data-timer]').textContent = timerText(state, good);
    q('[data-shots]').textContent = `${state.people.length}人なら${shotsNeeded(state.people.length)}枚`;
    for (const b of all<HTMLElement>('[data-place]')) b.setAttribute('aria-pressed', String(b.dataset.place === state.place));
    for (const b of all<HTMLElement>('[data-tall]')) b.setAttribute('aria-pressed', String((b.dataset.tall === '1') === state.tall));
    canvas.parentElement!.dataset.tall = String(state.tall);
  };

  const show = (moving: boolean) => {
    words();
    walkTo(sceneOf(state, view === 'good' ? good : bad), moving);
  };

  const changed = () => {
    q('[data-sent]').textContent = '';
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      /* 保存できなくてもよい */
    }
    good = arrange(state);
    bad = careless(state);
    chips();
    editor();
    show(true);
  };

  root.addEventListener(
    'click',
    (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button');
      if (!b) return;
      const { view: v, person, kind, cm, add, place, tall } = b.dataset;
      const p = state.people.find((x) => x.id === picked);
      if (v) {
        view = v as typeof view;
        return show(true);
      }
      if (person) {
        picked = picked === Number(person) ? null : Number(person);
        chips();
        return editor();
      }
      if (kind && p) {
        const k = KINDS[kind as Kind];
        if (p.kind === kind) return;
        const fresh = addPerson({ ...state, people: state.people.filter((x) => x !== p) }, kind as Kind)!;
        Object.assign(p, { kind, cm: k.cm, look: fresh.look, chair: kind === 'baby' ? false : p.chair });
      } else if (cm && p) p.cm = Math.min(KINDS[p.kind].max, Math.max(KINDS[p.kind].min, p.cm + Number(cm)));
      else if (b.hasAttribute('data-chair') && p) p.chair = !p.chair;
      else if (b.hasAttribute('data-remove') && p && state.people.length > MIN_PEOPLE) {
        state.people = state.people.filter((x) => x !== p);
        picked = null;
      } else if (add) {
        if (!addPerson(state, add as Kind)) return;
        picked = null;
      } else if (place) state.place = place as PlaceId;
      else if (tall) state.tall = tall === '1';
      else return;
      changed();
    },
    { signal },
  );

  const name = q<HTMLInputElement>('[data-name]');
  name.addEventListener('change', () => {
    const p = state.people.find((x) => x.id === picked);
    if (!p) return;
    p.name = name.value.trim();
    changed();
  });
  name.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) name.blur();
  });

  window.addEventListener('resize', () => walkTo(sceneOf(state, view === 'good' ? good : bad), false), { signal });

  q('[data-send]').addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title: '集合写真の並び方', url });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      q('[data-sent]').textContent = 'アドレスをコピーしました。';
    } catch {
      window.prompt('このアドレスをコピーしてください', url);
    }
  });

  /** 写真と、並び方を1枚の画像にする。 */
  const image = (): Promise<Blob> => {
    const pw = 1200;
    const ph = state.tall ? 1600 : 900;
    const rows = (['stand', 'chair', 'floor'] as const).flatMap((pose) => {
      const list = good.spots.filter((s) => s.pose === pose).sort((a, b) => a.x - b.x);
      if (!list.length) return [];
      const head = { stand: '後ろ（立つ）', chair: 'まん中（いす）', floor: '前（床）' }[pose];
      const lines: string[] = [];
      for (let i = 0; i < list.length; i += 6) lines.push(`${i ? '　　' : `${head}：`}${list.slice(i, i + 6).map((s) => labelOf(state.people, s.id)).join('・')}`);
      return lines;
    });
    const babies = good.spots.filter((s) => s.pose === 'held').map((s) => labelOf(state.people, s.id));
    if (babies.length) rows.push(`だっこ：${babies.join('・')}`);
    rows.push(`スマホ：${farText(good)}・高さ${good.height}cm`, `${state.people.length}人なら${shotsNeeded(state.people.length)}枚とる`);
    const cv = document.createElement('canvas');
    cv.width = pw;
    cv.height = ph + 90 + rows.length * 50;
    const c = cv.getContext('2d')!;
    paint(c, pw, ph, sceneOf(state, good));
    c.fillStyle = '#ffffff';
    c.fillRect(0, ph, pw, cv.height - ph);
    c.fillStyle = '#14181a';
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    c.font = "700 32px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
    rows.forEach((t, i) => c.fillText(t, 40, ph + 62 + i * 50));
    c.font = "500 24px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
    c.textAlign = 'right';
    c.fillText(`${location.host}/tools/shugo-shashin/`, pw - 30, cv.height - 22);
    return new Promise((resolve, reject) => cv.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no image'))), 'image/png'));
  };
  q('[data-save]').addEventListener('click', async () => {
    const said = q('[data-sent]');
    try {
      const file = new File([await image()], 'narabikata.png', { type: 'image/png' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          return;
        } catch (e) {
          if ((e as Error).name === 'AbortError') return;
        }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      said.textContent = '画像を保存しました。';
    } catch {
      said.textContent = '画像を作れませんでした。画面の写真（スクリーンショット）を使ってください。';
    }
  });

  chips();
  editor();
  show(false);
});
