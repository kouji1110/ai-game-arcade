/** 「何時に始めればいい？」の画面。計算は lib/gyakusan.ts。 */
import {
  MAX_NAME,
  MAX_STEPS,
  PRESETS,
  PRESET_IDS,
  actuals,
  clampMins,
  parseMins,
  clockText,
  deadlineFor,
  isPresetId,
  isPractice,
  move,
  observation,
  parseClock,
  progress,
  readHistory,
  readRun,
  readSteps,
  remember,
  schedule,
  spanText,
  startVerb,
  totalMins,
  usual,
  type History,
  type PresetId,
  type PresetList,
  type Run,
} from '../../lib/gyakusan';
import { skyAt } from '../../lib/gyakusan-sky';
import { paintSky, setInk, type Mark } from './sky';

export function initGyakusan(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-gyakusan]');
  if (!root) return;
  const LIST_KEY = 'tool:gyakusan:list';
  const HISTORY_KEY = 'tool:gyakusan:times';
  const RUN_KEY = 'tool:gyakusan:run';
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const stage = q('[data-plan]');
  const hourEl = q<HTMLSelectElement>('[data-hour]');
  const minuteEl = q<HTMLSelectElement>('[data-minute]');
  const timeBtn = q<HTMLButtonElement>('[data-time-open]');
  const timeBox = q('[data-time-box]');
  const rowsEl = q('[data-rows]');
  const addBtn = q<HTMLButtonElement>('[data-add]');

  const load = (key: string): unknown => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? 'null');
    } catch {
      return null;
    }
  };
  const store = (key: string, value: unknown) => {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* 保存できなくても、開いているあいだは使える */
    }
  };

  const sample = (id: PresetId): PresetList => ({ time: PRESETS[id].time, steps: PRESETS[id].steps.map((s) => ({ ...s })) });
  const lists = { go: sample('go'), cook: sample('cook'), clean: sample('clean') };
  let preset: PresetId = 'go';
  const saved = load(LIST_KEY) as { preset?: unknown; lists?: Record<string, { time?: unknown; steps?: unknown }> } | null;
  if (saved) {
    if (isPresetId(saved.preset)) preset = saved.preset;
    for (const id of PRESET_IDS) {
      const l = saved.lists?.[id];
      const steps = readSteps(l?.steps);
      if (steps) lists[id] = { time: typeof l?.time === 'string' ? l.time : PRESETS[id].time, steps };
    }
  }
  let history: History = readHistory(load(HISTORY_KEY));
  let run: Run | null = readRun(load(RUN_KEY), Date.now());

  const list = () => lists[preset];
  const save = () => store(LIST_KEY, { preset, lists });
  const saveRun = () => store(RUN_KEY, run);

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const button = (cls: string, text: string, act: string, label?: string) => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.dataset.act = act;
    if (label) b.setAttribute('aria-label', label);
    return b;
  };
  const nameOf = (name: string) => name.trim() || '（名前なし）';

  // ---- 予定 ----

  /** 時刻とボタンが帯の横に並ぶ幅（tools-gyakusan.css と同じ）。 */
  const wide = window.matchMedia('(min-width: 760px)');
  /** 開いている手順（一度に1つ）。 */
  let open = -1;

  const paint = () => {
    if (stage.hidden) return;
    const { steps, time } = list();
    const target = parseClock(time);
    const top = stage.getBoundingClientRect().top;
    const side = wide.matches
      ? {
          top: q('.gy-answer').getBoundingClientRect().bottom - top,
          bottom: q('.gy-end').getBoundingClientRect().top - top,
        }
      : null;
    if (target === null || !steps.length) {
      const now = target ?? parseClock(PRESETS[preset].time)!;
      paintSky(
        stage,
        [
          { y: 0, min: now },
          { y: stage.offsetHeight, min: now },
        ],
        side,
      );
      return;
    }
    const starts = schedule(target, steps);
    const marks: Mark[] = [...rowsEl.children].map((row, i) => ({ y: row.getBoundingClientRect().top - top, min: starts[i]! }));
    marks.push({ y: rowsEl.getBoundingClientRect().bottom - top, min: target });
    paintSky(stage, marks, side);
  };

  const renderHints = () => {
    let differs = false;
    list().steps.forEach((s, i) => {
      const row = rowsEl.children[i];
      const box = row?.querySelector<HTMLElement>('.gy-usual');
      if (!row || !box) return;
      const u = usual(history, s.name);
      row.querySelector('.gy-seg-note')!.textContent = u === null || u === s.mins ? '' : `いつもは ${u}分`;
      box.hidden = u === null;
      box.replaceChildren();
      if (u === null) return;
      box.append(el('span', '', `いつもは ${u}分`));
      if (u !== s.mins) {
        differs = true;
        box.append(button('gy-pill', `${u}分にする`, 'usual'));
      }
    });
    q('[data-all-box]').hidden = !differs;
  };

  const renderAnswer = () => {
    const { steps, time } = list();
    const target = parseClock(time);
    const info = PRESETS[preset];
    const ready = target !== null && steps.length > 0;
    const starts = ready ? schedule(target, steps) : [];

    const end = target === null ? null : clockText(target);
    q('[data-end-time]').textContent = end ? end.time : '時刻を入れる';
    q('[data-end-verb]').textContent = end ? `に${info.done}` : '';
    timeBtn.setAttribute('aria-label', `${info.ask} ${end ? end.time : ''} 押すと直せます`);
    const value = target ?? parseClock(info.time)!;
    hourEl.value = String(Math.floor(value / 60));
    minuteEl.value = String(value % 60);

    q<HTMLButtonElement>('[data-start]').disabled = !ready;
    const first = ready ? clockText(starts[0]!) : null;
    q('[data-answer-day]').textContent = first?.day ?? '';
    q('[data-answer-time]').textContent = first?.time ?? '';
    q('[data-answer-verb]').textContent = first ? `に${startVerb(steps)}` : target === null ? '着く時刻を入れてください' : '手順を足してください';
    q('[data-answer-total]').textContent = ready ? `ぜんぶで ${spanText(totalMins(steps))}` : '';

    [...rowsEl.children].forEach((row, i) => {
      const s = steps[i]!;
      const at = row.querySelector<HTMLElement>('.gy-at')!;
      at.replaceChildren();
      if (ready) {
        const c = clockText(starts[i]!);
        if (c.day) at.append(el('small', '', c.day));
        at.append(document.createTextNode(c.time));
      }
      (row as HTMLElement).style.setProperty('--m', String(s.mins));
      row.querySelector('.gy-seg-name')!.textContent = nameOf(s.name);
      row.querySelector('.gy-seg-mins')!.textContent = `${s.mins}分`;
    });
    paint();
  };

  const showOpen = () => {
    [...rowsEl.children].forEach((row, i) => {
      row.classList.toggle('is-open', i === open);
      row.querySelector('.gy-seg-head')!.setAttribute('aria-expanded', String(i === open));
      row.querySelector<HTMLElement>('.gy-seg-edit')!.hidden = i !== open;
    });
  };

  const buildRows = () => {
    const { steps } = list();
    rowsEl.replaceChildren();
    steps.forEach((s, i) => {
      const li = el('li', 'gy-seg');
      li.dataset.i = String(i);
      const at = el('span', 'gy-at');
      at.dataset.ink = '';

      const head = button('gy-seg-head', '', 'open');
      head.setAttribute('aria-controls', `gy-seg-edit-${i}`);
      head.append(el('span', 'gy-seg-name'), el('span', 'gy-seg-note'), el('b', 'gy-seg-mins'));

      const name = el('input', 'gy-name');
      name.type = 'text';
      name.maxLength = MAX_NAME;
      name.value = s.name;
      name.placeholder = 'すること';
      name.dataset.f = 'name';
      name.setAttribute('aria-label', `${i + 1}番目にすること`);
      const mins = el('input');
      mins.type = 'text';
      mins.inputMode = 'numeric';
      mins.maxLength = 3;
      mins.value = String(s.mins);
      mins.dataset.f = 'mins';
      mins.setAttribute('aria-label', `${i + 1}番目にかかる分`);
      const box = el('label', 'gy-mins');
      box.append(mins, el('span', '', '分'));
      const up = button('gy-sq', '上へ', 'up', `${i + 1}番目を前にする`);
      up.disabled = i === 0;
      const down = button('gy-sq', '下へ', 'down', `${i + 1}番目を後にする`);
      down.disabled = i === steps.length - 1;
      const amount = el('div', 'gy-amount');
      amount.append(button('gy-sq', '−5', 'less', '5分へらす'), box, button('gy-sq', '＋5', 'more', '5分ふやす'));
      const order = el('div', 'gy-order');
      order.append(up, down, button('gy-sq', '消す', 'remove', `${i + 1}番目を消す`));
      const tools = el('div', 'gy-seg-tools');
      tools.append(amount, order);
      const error = el('p', 'gy-error');
      error.id = `gy-mins-error-${i}`;
      error.setAttribute('role', 'alert');
      error.hidden = true;
      const edit = el('div', 'gy-seg-edit');
      edit.id = `gy-seg-edit-${i}`;
      edit.append(name, tools, error, el('div', 'gy-usual'));

      const face = el('div', 'gy-face');
      const grip = el('span', 'gy-grip');
      grip.setAttribute('aria-hidden', 'true');
      grip.title = '上下に引くと、分が変わります';
      face.append(head, edit, grip);
      li.append(at, face);
      rowsEl.append(li);
    });
    addBtn.disabled = steps.length >= MAX_STEPS;
    showOpen();
    renderHints();
  };

  /** Says so beside a minutes field that holds something that is not a number. */
  const setMinsError = (row: Element, message: string) => {
    const input = row.querySelector<HTMLInputElement>('[data-f="mins"]')!;
    const error = row.querySelector<HTMLElement>('.gy-error')!;
    error.textContent = message;
    error.hidden = !message;
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  };

  const showTimeBox = (on: boolean) => {
    timeBox.hidden = !on;
    timeBtn.setAttribute('aria-expanded', String(on));
  };

  const showPreset = () => {
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-preset]')) {
      b.setAttribute('aria-pressed', String(b.dataset.preset === preset));
    }
    q('[data-ask]').textContent = PRESETS[preset].ask;
    open = -1;
    showTimeBox(false);
    buildRows();
    renderAnswer();
  };

  const changed = () => {
    save();
    renderHints();
    renderAnswer();
  };

  const setTime = (mins: number) => {
    const m = ((mins % 1440) + 1440) % 1440;
    list().time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    save();
    renderAnswer();
  };

  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-preset]')) {
    b.addEventListener('click', () => {
      if (!isPresetId(b.dataset.preset)) return;
      preset = b.dataset.preset;
      save();
      showPreset();
    });
  }
  timeBtn.addEventListener('click', () => {
    showTimeBox(!!timeBox.hidden);
    paint();
  });
  for (const select of [hourEl, minuteEl]) {
    select.addEventListener('change', () => setTime(Number(hourEl.value) * 60 + Number(minuteEl.value)));
  }
  /** 続けて押す人には、時と分の欄をひらく（4つめの「−5分」は、ほしい時刻が遠いしるし）。 */
  let shifts = 0;
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-shift]')) {
    b.addEventListener('click', () => {
      setTime((parseClock(list().time) ?? parseClock(PRESETS[preset].time)!) + Number(b.dataset.shift));
      if (++shifts === 4 && q('[data-time-box]').hidden) q('[data-time-open]').click();
    });
  }
  /** 取り返しのつかないボタンは、2回押す。確認の窓は、出ないブラウザがある（LINEの中など）。 */
  const twice = (name: string, sure: string, run: () => void) => {
    const button = q(name);
    const calm = button.textContent;
    let timer = 0;
    const rest = () => {
      window.clearTimeout(timer);
      delete button.dataset.sure;
      button.textContent = calm;
    };
    button.addEventListener('click', () => {
      if (button.dataset.sure) {
        rest();
        run();
        return;
      }
      button.dataset.sure = '1';
      button.textContent = sure;
      timer = window.setTimeout(rest, 4000);
    });
  };
  const setStep = (i: number, mins: number) => {
    const step = list().steps[i];
    const row = rowsEl.children[i];
    if (!step || !row) return;
    step.mins = clampMins(mins);
    row.querySelector<HTMLInputElement>('[data-f="mins"]')!.value = String(step.mins);
    setMinsError(row, '');
    changed();
  };
  rowsEl.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement;
    const step = list().steps[Number(input.closest<HTMLElement>('.gy-seg')?.dataset.i)];
    if (!step) return;
    if (input.dataset.f === 'name') step.name = input.value;
    else {
      const mins = parseMins(input.value);
      const bad = mins === null && input.value.trim() !== '';
      setMinsError(input.closest('.gy-seg')!, bad ? `数字で入れてください。いまは${step.mins}分のままです。` : '');
      if (mins === null) return;
      step.mins = mins;
    }
    changed();
  });
  // 打ち終わったら、実際に使っている数にそろえる。
  rowsEl.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const step = list().steps[Number(input.closest<HTMLElement>('.gy-seg')?.dataset.i)];
    // 数字でないものは、直せるように残しておく（下に注意が出ている）。
    if (step && input.dataset.f === 'mins' && !input.hasAttribute('aria-invalid')) input.value = String(step.mins);
  });
  rowsEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    const row = btn?.closest<HTMLElement>('.gy-seg');
    if (!btn || !row) return;
    const i = Number(row.dataset.i);
    const l = list();
    const step = l.steps[i];
    if (!step) return;
    const act = btn.dataset.act!;
    if (act === 'open') {
      open = open === i ? -1 : i;
      showOpen();
      paint();
      return;
    }
    if (act === 'less' || act === 'more' || act === 'usual') {
      setStep(i, act === 'usual' ? (usual(history, step.name) ?? step.mins) : step.mins + (act === 'more' ? 5 : -5));
      return;
    }
    if (act === 'remove') {
      l.steps.splice(i, 1);
      open = -1;
    } else {
      l.steps = move(l.steps, i, act === 'up' ? -1 : 1);
      open = i + (act === 'up' ? -1 : 1);
    }
    save();
    buildRows();
    renderAnswer();
    // 並べかえたあとも、同じ手順のボタンを押しつづけられるように。
    if (act !== 'remove') {
      const moved = rowsEl.children[open];
      const same = moved?.querySelector<HTMLButtonElement>(`[data-act="${act}"]`);
      (same && !same.disabled ? same : moved?.querySelector<HTMLButtonElement>(`[data-act="${act === 'up' ? 'down' : 'up'}"]`))?.focus();
    }
  });

  // マウスのときだけ、区切りの下のはしを引いて分を変える。指ではつまめない（ページが動くのが先）。
  let drag: { i: number; y: number; mins: number; perPx: number } | null = null;
  rowsEl.addEventListener('pointerdown', (e) => {
    const grip = (e.target as HTMLElement).closest('.gy-grip');
    if (!grip || e.pointerType !== 'mouse' || e.button !== 0) return;
    const row = grip.closest<HTMLElement>('.gy-seg')!;
    const i = Number(row.dataset.i);
    const mins = list().steps[i]!.mins;
    const tall = row.offsetHeight / Math.max(1, mins);
    drag = { i, y: e.clientY, mins, perPx: 1 / Math.min(8, Math.max(3, tall)) };
    e.preventDefault();
  });
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!drag) return;
      if (!(e.buttons & 1)) {
        drag = null;
        return;
      }
      const mins = clampMins(drag.mins + Math.round(((e.clientY - drag.y) * drag.perPx) / 5) * 5);
      if (mins !== list().steps[drag.i]!.mins) setStep(drag.i, mins);
    },
    { signal },
  );
  window.addEventListener('pointerup', () => (drag = null), { signal });

  addBtn.addEventListener('click', () => {
    if (list().steps.length >= MAX_STEPS) return;
    list().steps.push({ name: '', mins: 10 });
    open = list().steps.length - 1;
    save();
    buildRows();
    renderAnswer();
    rowsEl.lastElementChild?.querySelector<HTMLInputElement>('[data-f="name"]')?.focus();
  });
  twice('[data-reset]', 'もう1回押すと、もどります', () => {
    lists[preset] = sample(preset);
    save();
    showPreset();
  });
  const useUsual = (id: PresetId) => {
    for (const s of lists[id].steps) s.mins = clampMins(usual(history, s.name) ?? s.mins);
    save();
    showPreset();
  };
  q('[data-all]').addEventListener('click', () => useUsual(preset));

  // ---- 計る ----

  let timer = 0;
  const stop = () => {
    window.clearInterval(timer);
    timer = 0;
  };
  signal.addEventListener('abort', stop);

  const clockAt = (ms: number) => {
    const d = new Date(ms);
    return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const secText = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return `${h ? `${h}時間` : ''}${h || m ? `${m}分` : ''}${h ? '' : `${String(sec % 60).padStart(m ? 2 : 1, '0')}秒`}`;
  };

  const tick = () => {
    if (!run) return;
    const p = progress(run, Date.now());
    if (p.finished) return;
    const d = new Date();
    const sky = skyAt(d.getHours() * 60 + d.getMinutes());
    const scene = q('[data-live]');
    scene.style.background = sky;
    setInk(scene, sky);
    const done = PRESETS[run.preset].done;
    const status = q('[data-status]');
    const text =
      isPractice(run)
        ? '練習です。ほんとうは何分かかるかを、計っています'
        : p.lateMin > 0
        ? `いま${spanText(p.lateMin)}おくれ。このままだと ${clockAt(p.arriveAt)} に${done}`
        : p.lateMin < 0
          ? `いま${spanText(-p.lateMin)}の余裕。このままだと ${clockAt(p.arriveAt)} に${done}`
          : `ちょうど間に合います。このままだと ${clockAt(p.arriveAt)} に${done}`;
    if (status.textContent !== text) status.textContent = text;
    status.classList.toggle('is-late', p.lateMin > 0);
    const over = p.leftMs < 0;
    const left = q('[data-left]');
    left.classList.toggle('is-over', over);
    left.replaceChildren(
      el('small', '', over ? '予定より' : 'のこり'),
      el('b', '', secText(over ? Math.floor(-p.leftMs / 1000) : Math.ceil(p.leftMs / 1000))),
      el('small', '', over ? 'すぎました' : ''),
    );
  };

  const renderResult = (r: Run) => {
    const rows = actuals(r);
    q('[data-obs]').textContent = observation(rows);
    const p = progress(r, Date.now());
    const goal = clockAt(r.deadline);
    const gap =
      p.lateMin > 0 ? `${goal} より${spanText(p.lateMin)}おくれです` : p.lateMin < 0 ? `${goal} より${spanText(-p.lateMin)}早く終わりました` : `${goal} ちょうどです`;
    q('[data-sum]').replaceChildren(el('span', '', `終わったのは ${clockAt(p.arriveAt)}。`), el('span', '', run && isPractice(run) ? '練習で計りました。' : `${gap}。`));
    const scene = q('[data-result]');
    const end = new Date(p.arriveAt);
    const sky = skyAt(end.getHours() * 60 + end.getMinutes());
    scene.style.background = sky;
    setInk(scene, sky);

    // 予定と実際を、同じものさしの2本の帯にする。
    const planned = rows.reduce((sum, a) => sum + a.planned, 0);
    const real = rows.reduce((sum, a) => sum + a.actual, 0);
    const max = Math.max(1, planned, real);
    const strip = (label: string, total: number, pick: 'planned' | 'actual', cls: string) => {
      const line = el('div', `gy-strip ${cls}`);
      const head = el('p');
      head.append(el('span', '', label), el('b', '', spanText(total)));
      const track = el('div', 'gy-track');
      rows.forEach((a, i) => {
        const part = el('i', '', a[pick] / max >= 0.06 ? String(i + 1) : '');
        part.style.width = `${(a[pick] / max) * 100}%`;
        track.append(part);
      });
      line.append(head, track);
      return line;
    };
    q('[data-strips]').replaceChildren(strip('予定', planned, 'planned', 'is-plan'), strip('実際', real, 'actual', 'is-real'));
    q('[data-compare]').replaceChildren(
      ...rows.map((a, i) => {
        const li = el('li');
        const d = a.actual - a.planned;
        const word = !a.counted ? '計れていません' : d > 0 ? `${d}分長い` : d < 0 ? `${-d}分早い` : 'ぴったり';
        li.append(
          el('span', 'gy-no', String(i + 1)),
          el('strong', '', nameOf(a.name)),
          el('span', d > 0 && a.counted ? 'gy-diff is-long' : 'gy-diff', word),
          el('small', '', `予定 ${a.planned}分 → 実際 ${a.actual}分`),
        );
        return li;
      }),
    );
    const useful = lists[r.preset].steps.some((s) => {
      const u = usual(history, s.name);
      return u !== null && u !== s.mins;
    });
    q('[data-result-all]').hidden = !useful;
    q('[data-close]').classList.toggle('btn-hi', !useful);
  };

  const show = (focus = false) => {
    stop();
    const p = run ? progress(run, Date.now()) : null;
    const live = !!p && !p.finished;
    const result = !!p && p.finished;
    stage.hidden = !!run;
    q('[data-live]').hidden = !live;
    q('[data-result]').hidden = !result;
    if (run && p && live) {
      const step = run.steps[p.index]!;
      const next = run.steps[p.index + 1];
      q('[data-count]').textContent = `${run.steps.length}こ中の${p.index + 1}こめ`;
      q('[data-now-name]').textContent = nameOf(step.name);
      q('[data-next]').textContent = next ? `次は「${nameOf(next.name)}」 ${next.mins}分` : 'これで最後です';
      q('[data-done]').textContent = next ? '終わった、つぎへ' : '終わった';
      q<HTMLButtonElement>('[data-back]').disabled = p.index === 0;
      tick();
      timer = window.setInterval(tick, 250);
    } else if (run && result) renderResult(run);
    else {
      renderHints();
      renderAnswer();
    }
    if (focus) {
      const target = live ? q('[data-now-name]') : result ? q('[data-obs]') : null;
      target?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  };

  q('[data-start]').addEventListener('click', () => {
    const { steps, time } = list();
    const target = parseClock(time);
    if (target === null || !steps.length) return;
    const now = Date.now();
    run = {
      preset,
      steps: steps.map((s) => ({ ...s })),
      startedAt: now,
      deadline: deadlineFor(now, target, totalMins(steps)),
      stamps: [],
    };
    saveRun();
    show(true);
  });
  let lastTap = 0;
  q('[data-done]').addEventListener('click', () => {
    // 二度押しで2つ進まないように。
    if (!run || Date.now() - lastTap < 600 || progress(run, Date.now()).finished) return;
    lastTap = Date.now();
    run.stamps.push(lastTap);
    const finished = progress(run, lastTap).finished;
    if (finished) {
      run.before = history;
      history = remember(history, actuals(run));
      store(HISTORY_KEY, history);
    }
    saveRun();
    show(finished);
  });
  const back = () => {
    if (!run?.stamps.length) return;
    if (run.before) {
      history = run.before;
      delete run.before;
      store(HISTORY_KEY, history);
    }
    run.stamps.pop();
    saveRun();
    show(true);
  };
  q('[data-back]').addEventListener('click', back);
  q('[data-result-back]').addEventListener('click', back);
  twice('[data-quit]', 'もう1回押すと、やめます', () => {
    if (!run) return;
    // 終わったぶんは、ほんとうの時間なので覚えておく。
    if (run.stamps.length) {
      history = remember(history, actuals(run));
      store(HISTORY_KEY, history);
    }
    run = null;
    saveRun();
    show(true);
  });
  const close = () => {
    run = null;
    saveRun();
    show(true);
  };
  q('[data-close]').addEventListener('click', close);
  q('[data-result-all]').addEventListener('click', () => {
    if (!run) return;
    preset = run.preset;
    useUsual(preset);
    close();
  });
  document.addEventListener('visibilitychange', () => tick(), { signal });

  // 場面の大きさが変わったら（文字の読みこみ、画面の向き）、空を塗りなおす。
  const watch = new ResizeObserver(() => paint());
  watch.observe(stage);
  watch.observe(rowsEl);
  signal.addEventListener('abort', () => watch.disconnect());

  showPreset();
  show();
  root.dataset.ready = '';
}
