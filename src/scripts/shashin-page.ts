/** /tools/shugo-shashin/ の動き。 */
import { onPage } from '../lib/page-life';
import { canHold,
  KINDS,
  MAX_PEOPLE,
  MIN_PEOPLE,
  PLACES,
  STORE_KEY,
  addPerson,
  arrange,
  careless,
  frameIn,
  heightLike,
  isSampleName,
  labelOf,
  lens,
  parseState,
  roomNeeded,
  shotsNeeded,
  timer,
  type Kind,
  type PlaceId,
  type Shot,
  type State,
} from '../lib/shugo-shashin';
import { head, paint, type Actor, type Scene } from './shashin-draw';
import { plan } from './shashin-plan';
import { shoot, type Taken } from './shashin-shoot';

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
/** 押した所にいる、いちばん手前の人。 */
function whoAt(s: Scene, f: { x: number; y: number; w: number; h: number }, px: number, py: number, tall: boolean): number | null {
  const { h, v } = lens(tall);
  const near = [...s.actors].sort((a, b) => a.z - b.z);
  for (const a of near) {
    const x = f.x + f.w / 2 + (a.x / a.z / h) * (f.w / 2);
    const y = f.y + f.h / 2 - ((a.y - s.height) / a.z / v) * (f.h / 2);
    const k = f.w / 2 / (h * a.z);
    if (Math.hypot(px - x, py - y) < a.r * 1.3 * k || (Math.abs(px - x) < (a.sw / 2) * k && py > y && py < y + a.y * k)) return a.id;
  }
  return null;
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
  /** 撮っているあいだと、撮った写真を見ているあいだ */
  let busy: AbortController | null = null;
  let taken: Taken[] = [];
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    busy?.abort();
  });

  const size = () => {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round((canvas.clientWidth || 600) * ratio);
    const h = Math.round((canvas.clientHeight || 450) * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };
  /** 部屋は画面いっぱいにつづき、写真になるのは、わくの中だけ。 */
  const draw = () => {
    const c = canvas.getContext('2d')!;
    const f = frameIn(canvas.width, canvas.height, state.tall);
    paint(c, f.w, f.h, shown, { l: f.x, r: f.x, t: f.y, b: f.y });
    c.fillStyle = 'rgba(20,24,26,.5)';
    c.beginPath();
    c.rect(0, 0, canvas.width, canvas.height);
    c.rect(f.x, f.y, f.w, f.h);
    c.fill('evenodd');
    const k = f.w / (state.tall ? 24 : 32);
    const m = k * 0.7;
    c.strokeStyle = '#fff';
    c.lineWidth = Math.max(3, k * 0.13);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    for (const [sx, sy] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
      const x = f.x + (sx ? f.w - m : m);
      const y = f.y + (sy ? f.h - m : m);
      c.moveTo(x + (sx ? -k : k) * 1.3, y);
      c.lineTo(x, y);
      c.lineTo(x, y + (sy ? -k : k) * 1.3);
    }
    c.stroke();
  };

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
        const dot = el('canvas');
        dot.width = dot.height = 128;
        head(dot, p.look);
        const words = el('span', '', labelOf(state.people, p.id));
        words.append(el('small', '', `${p.cm}cm`));
        if (p.chair) words.append(el('small', '', 'いす'));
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
    chair.hidden = p.kind === 'baby';
    q<HTMLElement>('[data-by-row]').hidden = p.kind !== 'baby';
    if (p.kind === 'baby') {
      const by = state.people.some((o) => o.id === p.by && canHold(o)) ? p.by : undefined;
      q('[data-by-list]').replaceChildren(
        ...[undefined, ...state.people.filter(canHold).map((o) => o.id)].map((id) => {
          const b = el('button', '', id === undefined ? 'おまかせ' : labelOf(state.people, id));
          b.type = 'button';
          b.dataset.by = String(id ?? '');
          b.setAttribute('aria-pressed', String(id === by));
          return b;
        }),
      );
    }
    q<HTMLButtonElement>('[data-remove]').disabled = state.people.length <= MIN_PEOPLE;
  };

  const words = () => {
    const shot = view === 'good' ? good : bad;
    const n = shot.hidden.length;
    q('[data-count]').textContent = n ? `${n}人の顔がかくれる` : 'だれの顔もかくれない';
    q<HTMLElement>('[data-count]').dataset.bad = String(n > 0);
    for (const b of all<HTMLButtonElement>('[data-view]')) {
      b.setAttribute('aria-pressed', String(b.dataset.view === view));
      b.querySelector('small')!.textContent = `${(b.dataset.view === 'good' ? good : bad).hidden.length}人かくれる`;
    }
    const warn = q<HTMLElement>('[data-warn]');
    warn.hidden = !good.short && !good.hidden.length;
    const room = PLACES[state.place].name;
    const next = state.place === 'out' ? '2組に分けて撮ります。' : state.tall ? 'スマホを横向きにするか、庭・外に出ます。' : '広い部屋か庭・外に出るか、2組に分けて撮ります。';
    warn.textContent = good.short === 'wide' ? `${room}では、横はばがたりません。${next}` : good.short === 'deep' ? `${room}では、スマホを下げる奥行きがたりません。${state.tall ? 'スマホを横向きにします。' : next}` : good.hidden.length ? `この顔ぶれでは${good.hidden.length}人がかくれます。かくれる人は少し横にずれてもらいます。` : '';
    plan(q<HTMLElement>('[data-plan]'), state, good);
    q('[data-far]').textContent = `${(good.front / 100).toFixed(1)}m`;
    const like = heightLike(good.height);
    q('[data-high]').textContent = `${good.height}cm`;
    q('[data-like]').textContent = like ? `床から。${like}` : '床から';
    const t = timer(good);
    q('[data-timer]').textContent = good.presser === null ? 'なし' : `${t.enough ?? 10}秒`;
    q('[data-walk]').textContent = good.presser === null ? 'だれかに押してもらいます' : `押すのは${labelOf(state.people, good.presser)}。${(t.cm / 100).toFixed(1)}m歩いて列のはしへ。${t.enough === 10 ? '3秒ではたりません' : t.enough === 3 ? '3秒でたります' : '10秒でもいそぎます。リモコンか声で撮れるなら、そちらで'}`;
    const shots = shotsNeeded(state.people.length);
    q('[data-shots]').textContent = `${shots}枚`;
    q('[data-many]').textContent = `${state.people.length}人なら、これで全員の目があいた1枚がほぼ入ります`;
    q('[data-press]').textContent = 'ためし撮りをする';
    const need = roomNeeded(good);
    q('[data-room]').textContent = `この人数は、奥行き${(need.deep / 100).toFixed(1)}m・横${(need.wide / 100).toFixed(1)}mあれば撮れます${good.short ? '' : `。${PLACES[state.place].name}に入ります`}。`;
    q('[data-lead]').textContent = `スマホは前の列から${(good.front / 100).toFixed(1)}m、床から${good.height}cm。${good.presser === null ? '' : `押すのは${labelOf(state.people, good.presser)}。`}`;
    root.dataset.place = state.place === 'out' ? 'out' : 'room';
    for (const b of all<HTMLElement>('[data-place]')) b.setAttribute('aria-pressed', String(b.dataset.place === state.place));
    for (const b of all<HTMLElement>('[data-tall]')) b.setAttribute('aria-pressed', String((b.dataset.tall === '1') === state.tall));
    q<HTMLElement>('.sg-cam').dataset.tall = String(state.tall);
  };

  /** 撮った写真をしまって、いまの並びにもどる。 */
  const putAway = () => {
    busy?.abort();
    busy = null;
    taken = [];
    q<HTMLElement>('[data-film]').hidden = q<HTMLElement>('[data-result]').hidden = true;
    q<HTMLElement>('[data-clock]').hidden = true;
    q<HTMLElement>('.sg-cam').dataset.state = 'live';
  };
  const show = (moving: boolean) => {
    putAway();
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

  /** n枚めを大きく見る。 */
  const look = (n: number) => {
    const shot = taken[n];
    if (!shot) return;
    shown = shot.scene;
    draw();
    for (const b of all<HTMLElement>('[data-taken]')) b.setAttribute('aria-pressed', String(Number(b.dataset.taken) === n));
    const names = shot.closed.map((id) => labelOf(state.people, id)).join('・');
    q('[data-which]').textContent = shot.closed.length ? `${n + 1}枚め：${names}が目をつぶった` : `${n + 1}枚め：全員の目があいた`;
  };
  const press = async () => {
    putAway();
    const now = view === 'good' ? good : bad;
    const base = sceneOf(state, now);
    const stop = new AbortController();
    busy = stop;
    cancelAnimationFrame(frame);
    size();
    const cam = q<HTMLElement>('.sg-cam');
    cam.dataset.state = 'busy';
    q('[data-press]').textContent = 'やめる';
    const film = q<HTMLElement>('[data-film]');
    const done = await shoot({
      shot: { ...now, presser: good.presser },
      scene: { ...base, actors: base.actors.map((a) => ({ ...a, marked: false })) },
      shots: shotsNeeded(state.people.length),
      quick: still,
      signal: stop.signal,
      show: (scene) => {
        shown = scene;
        draw();
      },
      clock: (n) => {
        const box = q<HTMLElement>('[data-clock]');
        box.hidden = n === null;
        box.textContent = String(n ?? '');
      },
      flash: (one, n) => {
        if (n === 0) film.replaceChildren();
        film.hidden = false;
        const b = el('button');
        b.type = 'button';
        b.dataset.taken = String(n);
        b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-label', `${n + 1}枚め${one.closed.length ? '。目をつぶった人がいる' : ''}`);
        const cv = el('canvas');
        cv.width = state.tall ? 180 : 240;
        cv.height = state.tall ? 240 : 180;
        paint(cv.getContext('2d')!, cv.width, cv.height, one.scene);
        b.append(cv, el('small', '', one.closed.length ? `目 ${one.closed.length}人` : 'よし'));
        b.dataset.ok = String(!one.closed.length);
        film.append(b);
        if (!still) q('[data-flash]').animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 260 });
      },
    });
    if (!done || stop.signal.aborted) return;
    busy = null;
    taken = done;
    cam.dataset.state = 'done';
    const ok = done.filter((d) => !d.closed.length).length;
    const covered = now.hidden.length;
    q<HTMLElement>('[data-result]').hidden = false;
    q('[data-count]').textContent = ok === done.length ? `ためし撮りは${ok}枚とも全員の目があいた` : ok ? `ためし撮り${done.length}枚のうち${ok}枚は全員の目があいた` : `ためし撮り${done.length}枚とも、だれかの目がとじた`;
    if (covered) q('[data-count]').textContent += `。でも${covered}人の顔はかくれたまま`;
    q('[data-press]').textContent = 'もう1回撮る';
    look(Math.max(0, done.findIndex((d) => !d.closed.length)));
  };
  q('[data-shutter]').addEventListener('click', () => (busy ? show(false) : void press()), { signal });

  /** 写真の中の人を押すと、その人をえらぶ。 */
  canvas.addEventListener(
    'click',
    (e) => {
      if (busy) return;
      const box = canvas.getBoundingClientRect();
      const px = ((e.clientX - box.left) / box.width) * canvas.width;
      const py = ((e.clientY - box.top) / box.height) * canvas.height;
      const id = whoAt(shown, frameIn(canvas.width, canvas.height, state.tall), px, py, state.tall);
      if (id === null) return;
      picked = id;
      chips();
      editor();
      q('[data-people]').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    },
    { signal },
  );

  root.addEventListener(
    'click',
    (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button');
      if (!b) return;
      if (b.dataset.taken) return look(Number(b.dataset.taken));
      const { view: v, person, kind, cm, add, place, tall, by } = b.dataset;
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
        if (isSampleName(p.name)) p.name = '';
        Object.assign(p, { kind, cm: k.cm, look: fresh.look, chair: kind === 'baby' ? false : p.chair });
      } else if (cm && p) p.cm = Math.min(KINDS[p.kind].max, Math.max(KINDS[p.kind].min, p.cm + Number(cm)));
      else if (b.hasAttribute('data-chair') && p) p.chair = !p.chair;
      else if (b.hasAttribute('data-remove') && p && state.people.length > MIN_PEOPLE) {
        state.people = state.people.filter((x) => x !== p);
        for (const o of state.people) if (o.by === p.id) o.by = undefined;
        picked = null;
      } else if (by !== undefined && p) p.by = by === '' ? undefined : Number(by);
      else if (add) {
        // 足したら、すぐ呼び名と身長を直せるように
        const fresh = addPerson(state, add as Kind);
        if (!fresh) return;
        picked = fresh.id;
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

  let wide = innerWidth;
  window.addEventListener(
    'resize',
    () => {
      size();
      draw();
      // スマホは、なぞるたびに高さが変わる。図は、幅が変わったときだけ
      if (wide !== innerWidth) plan(q<HTMLElement>('[data-plan]'), state, good);
      wide = innerWidth;
    },
    { signal },
  );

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
    const babies = good.spots.filter((s) => s.pose === 'held').map((s) => {
      const arms = good.spots.find((o) => o.pose !== 'held' && Math.abs(o.x + 9 - s.x) < 0.01 && Math.abs(o.z - 14 - s.z) < 0.01);
      return `${labelOf(state.people, s.id)}${arms ? `（${labelOf(state.people, arms.id)}）` : ''}`;
    });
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
