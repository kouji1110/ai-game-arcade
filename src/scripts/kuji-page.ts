import { amida, type Rung } from '../lib/kuji-amida';
import { cleanName, draw, firstMessage, inviteMessage, makeSecureSecret, normalize, parseMessages, sealCode, readInvite, secondMessage } from '../lib/kuji';
import { type Seat, measure, paperSvg, wayPoints } from './kuji-paper';

const KEY = 'tool:kuji:mine';
interface Mine {
  topic: string;
  name: string;
  secret: string;
  code: string;
  /** Began the lottery here, without a link: their first message also asks the others in. */
  host?: boolean;
  /** Everything that came in from the chat so far. */
  got?: string;
  /** Who had a lock on it when this one's key went out. */
  all?: string[];
}
type Pane = 'hello' | 'form' | 'talk' | 'open';

function load(): Mine | undefined {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return v && [v.topic, v.name, v.secret, v.code].every((x) => typeof x === 'string') ? (v as Mine) : undefined;
  } catch {
    return undefined;
  }
}
function save(m: Mine | undefined): void {
  try {
    if (m) localStorage.setItem(KEY, JSON.stringify(m));
    else localStorage.removeItem(KEY);
  } catch {
    /* no storage: the key lives only while the page is open */
  }
}

export function startKuji(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-kuji]');
  if (!root) return;
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const all = <T extends HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const topic = q<HTMLInputElement>('[data-topic]');
  const name = q<HTMLInputElement>('[data-name]');
  const topic2 = q<HTMLInputElement>('[data-topic2]');
  const chat = q<HTMLTextAreaElement>('[data-chat]');
  const joinError = q('[data-join-error]');
  const art = q('[data-art]');
  const say = q('[data-say]');
  const result = q('[data-result]');
  const releaseBtn = q<HTMLButtonElement>('[data-release]');
  const orderEl = q('[data-order]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const exampleTopic = root.dataset.exampleTopic!;
  const exampleNames = root.dataset.exampleNames!.split(' ');
  const page = `${location.origin}${location.pathname}`;

  const invitation = readInvite(location.hash);
  const invited = invitation?.topic;
  /** The lock of whoever sent the link stands there from the beginning. */
  const host = invitation?.from;
  let mine = load();
  /** The sample is on the sheet. */
  let sample = true;
  let seats: Seat[] = exampleNames.map((n) => ({ name: n, state: 'shut' }));
  let rungs: Rung[] | undefined;
  let order: string[] | undefined;
  let title = exampleTopic;
  /** Lines pasted by somebody who only looks on. */
  let watched = host ? firstMessage(host.name, host.code) : '';
  /** Who put a lock on it after the keys had begun to go out. */
  let late: string[] = [];
  const NEXT: Seat = { name: '？', state: 'none' };
  let run = 0;
  let frame = 0;
  signal.addEventListener('abort', () => cancelAnimationFrame(frame));

  const toTop = () => {
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  };

  // ---------- the sheet ----------
  const paint = () => {
    cancelAnimationFrame(frame);
    root.toggleAttribute('data-small', !sample && !rungs);
    const w = Math.floor(art.clientWidth);
    const h = Math.floor(art.clientHeight);
    if (w && h) art.innerHTML = paperSvg({ w, h, seats, rungs });
    q('[data-whose]').hidden = !sample;
    q('[data-board-topic]').textContent = title || 'お題';
  };

  const trace = (who: string) => {
    if (!rungs) return;
    const m = measure({ w: art.clientWidth, h: art.clientHeight, seats });
    const points = wayPoints(m, rungs, seats.findIndex((s) => s.name === who));
    art.querySelector('[data-way]')?.setAttribute('d', `M${points.map((p) => p.map(Math.round).join(' ')).join('L')}`);
    all<HTMLButtonElement>('[data-who]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.who === who)));
  };

  /** Everybody walks down their line at once; then the way of number 1 is shown. */
  const walk = (done: () => void) => {
    const m = measure({ w: art.clientWidth, h: art.clientHeight, seats });
    const dots = art.querySelector('[data-dots]')!;
    const ways = seats.map((_, c) => {
      const p = wayPoints(m, rungs!, c);
      const long = p.slice(1).map((b, i) => Math.hypot(b[0] - p[i][0], b[1] - p[i][1]));
      return { p, long, sum: long.reduce((a, b) => a + b, 0) };
    });
    const r = Math.min(14, m.step * 0.36);
    const ns = 'http://www.w3.org/2000/svg';
    const groups = seats.map((s) => {
      const g = document.createElementNS(ns, 'g');
      g.setAttribute('class', 'kj-dot');
      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('r', String(r));
      const text = document.createElementNS(ns, 'text');
      text.setAttribute('y', '5');
      text.textContent = r > 10 ? [...s.name][0] : '';
      g.append(circle, text);
      dots.append(g);
      return g;
    });
    const time = 2600 + rungs!.length * 40;
    let from = 0;
    const tick = (now: number) => {
      from ||= now;
      const t = Math.min(1, (now - from) / time);
      ways.forEach(({ p, long, sum }, c) => {
        let left = sum * t;
        let i = 0;
        while (i < long.length - 1 && left > long[i]) left -= long[i++];
        const k = long[i] ? Math.min(1, left / long[i]) : 1;
        groups[c].setAttribute('transform', `translate(${p[i][0] + (p[i + 1][0] - p[i][0]) * k} ${p[i][1] + (p[i + 1][1] - p[i][1]) * k})`);
      });
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        dots.replaceChildren();
        done();
      }
    };
    frame = requestAnimationFrame(tick);
  };

  const showOrder = () => {
    orderEl.replaceChildren(
      ...order!.map((n, i) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        const no = document.createElement('i');
        no.textContent = `${i + 1}番`;
        b.type = 'button';
        b.dataset.who = n;
        b.append(no, n);
        li.append(b);
        return li;
      }),
    );
    orderEl.hidden = false;
    q('[data-done]').hidden = false;
    result.textContent = `1番は、${order![0]}。${sample ? 'お風呂そうじです。' : ''}${late.length ? `（${late.join('、')}は、鍵が出たあとに入りました）` : ''}`;
    trace(order![0]);
  };

  /** The locks open, the flap falls, everybody walks. `at once` when it had been opened before. */
  const open = (names: string[], drawn: string[], atOnce = false) => {
    order = drawn;
    seats = names.map((n) => ({ name: n, state: 'open' }));
    rungs = amida(names, drawn);
    orderEl.hidden = true;
    q('[data-done]').hidden = true;
    result.textContent = '全員の鍵がそろいました。';
    go('open', 3);
    paint();
    const svg = art.querySelector('svg')!;
    if (still || atOnce) {
      svg.classList.add('is-fallen');
      showOrder();
      return;
    }
    toTop();
    const id = run;
    setTimeout(() => {
      if (id !== run || signal.aborted) return;
      svg.classList.add('is-fallen');
      setTimeout(() => id === run && !signal.aborted && walk(showOrder), 750);
    }, 650);
  };
  const shut = () => {
    rungs = order = undefined;
  };

  // ---------- the steps ----------
  const go = (to: Pane, no: number) => {
    all('[data-pane]').forEach((p) => (p.hidden = p.dataset.pane !== to));
    all('[data-step]').forEach((li) => (li.dataset.step === String(no) ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current')));
    all('[data-again], [data-pane="open"] [data-own]').forEach((b) => (b.hidden = !sample));
    all('[data-share], [data-new]').forEach((b) => (b.hidden = sample));
  };

  const form = () => {
    run++;
    shut();
    title = normalize(topic.value);
    seats = [...(host && title === invited ? [{ name: host.name, code: host.code, state: 'shut' as const }] : []), { name: cleanName(name.value) || 'あなた', state: 'none' }, NEXT];
    go('form', 1);
    paint();
  };

  /** What goes to the chat now: the lock (from who began it, with the invitation), then the key. */
  const toSend = (m: Mine) =>
    m.all ? secondMessage(m.name, m.code, m.secret) : firstMessage(m.name, m.code) + (m.host ? `\n${inviteMessage(m.topic, page, m)}` : '');

  /** Reads everything that has come in, and shows where the lottery stands. */
  const check = async (atOnce = false) => {
    const id = ++run;
    const own = mine ? `${firstMessage(mine.name, mine.code)}\n${mine.all ? secondMessage(mine.name, mine.code, mine.secret) : ''}\n` : '';
    const entries = parseMessages(own + (mine ? (mine.got ?? '') : watched));
    const t = mine?.topic ?? normalize(topic2.value);
    const d = await draw(t, entries);
    if (id !== run || signal.aborted) return;
    shut();
    title = t;
    late = mine?.all ? d.checked.map((c) => c.name).filter((n) => !mine!.all!.includes(n)) : [];
    if (d.order) {
      open(d.checked.map((c) => c.name).toSorted(), d.order, atOnce);
      return;
    }
    seats = d.checked.map((c) => ({ name: c.name, code: c.code, state: ({ ok: 'open', waiting: 'shut', mismatch: 'wrong' } as const)[c.status] }));
    if (!mine?.all) seats.push(NEXT);
    go('talk', mine?.all || !mine ? 2 : 1);
    q('[data-send]').hidden = !mine;
    q('[data-keep]').hidden = !mine;
    q('[data-topic2-row]').hidden = !!mine;
    if (mine) {
      q('[data-send-say]').textContent = mine.all ? 'こんどは、鍵を同じように送ります。' : 'かかりました。コピーして、LINEなどのトークに送ってください。';
      q('[data-msg]').textContent = toSend(mine).split('\n')[0] + (mine.host && !mine.all ? '\n＋ みんなをさそうリンク（いっしょにコピーされます）' : '');
    }
    paint();

    const n = d.checked.length;
    const list = (of: typeof d.checked) => of.slice(0, 4).map((c) => c.name).join('、') + (of.length > 4 ? ` ほか${of.length - 4}人` : '');
    const wrong = d.checked.filter((c) => c.status === 'mismatch');
    const waiting = d.checked.filter((c) => c.status === 'waiting');
    releaseBtn.hidden = !mine || !!mine.all || n < 2;
    releaseBtn.textContent = `これで全員（${n}人）。鍵を送る`;
    if (!mine && !n) say.textContent = '';
    else if (!t) say.textContent = 'お題も入れてください。';
    else if (wrong.length && wrong.length + waiting.length === n && !mine) say.textContent = '鍵が、どれも合いません。お題が1字でもちがうと、合わなくなります。';
    else if (wrong.length) say.textContent = `${list(wrong)}の鍵が、さいしょの南京錠と合いません。送りまちがいか、あとから鍵を変えています。`;
    else if (mine && !mine.all) say.textContent = n < 2 ? '返事が来たら、上に入れてください。' : `いま${n}人。まだ来ていない人がいたら、鍵は待ってください。`;
    else if (n < 2) say.textContent = '2人いないと、くじになりません。';
    else say.textContent = `まだの鍵: ${list(waiting)}`;
  };

  /** Lines of the chat, one or many: kept, and the field is empty for the next one. */
  const takeIn = (text: string) => {
    const found = parseMessages(text);
    if (!found.length) {
      if (text.trim()) say.textContent = '【くじ】で始まる文が見つかりません。';
      return;
    }
    if (mine && found.some((e) => e.name === mine!.name && e.code !== mine!.code)) {
      say.textContent = `「${mine.name}」が、もう1人います。その人に、別の名前で作り直してもらってください。`;
      return;
    }
    // The first lock of a name is the one that counts: say so instead of leaving a second one out in silence.
    const known = parseMessages(mine ? (mine.got ?? '') : watched);
    const twice = found.find((e) => known.some((k) => k.name === e.name && k.code !== e.code));
    const lines = found.map((e) => (e.secret ? `${firstMessage(e.name, e.code)}\n${secondMessage(e.name, e.code, e.secret)}` : firstMessage(e.name, e.code))).join('\n');
    if (mine) {
      mine.got = `${mine.got ?? ''}\n${lines}`.slice(-20000);
      save(mine);
    } else watched += `\n${lines}`;
    chat.value = '';
    void check().then(() => {
      if (twice && !order) say.textContent = `「${twice.name}」の南京錠が、前に入れたものとちがいます。先に来たほうで数えています。`;
    });
  };

  all('[data-own]').forEach((b) =>
    b.addEventListener('click', () => {
      sample = false;
      form();
      toTop();
      (topic.value ? name : topic).focus({ preventScroll: true });
    }),
  );
  q('[data-watch]').addEventListener('click', () => {
    topic2.value = topic.value;
    void check();
  });

  q('[data-make]').addEventListener('click', async () => {
    const t = normalize(topic.value);
    const n = cleanName(name.value);
    joinError.textContent = !t ? 'お題を入れてください。' : !n ? '名前を入れてください。' : host?.name === n && t === invited ? `「${n}」は、もういます。別の名前にしてください。` : !globalThis.crypto?.subtle ? 'このブラウザでは計算できません。新しめのブラウザで開いてください。' : '';
    if (joinError.textContent) return;
    const secret = makeSecureSecret();
    mine = { topic: t, name: n, secret, code: await sealCode(t, n, secret), host: !invited, ...(host && t === invited ? { got: firstMessage(host.name, host.code) } : {}) };
    save(mine);
    await check();
    q('[data-copy]').focus({ preventScroll: true });
    toTop();
  });
  name.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) q('[data-make]').click();
  });
  [topic, name].forEach((el) => el.addEventListener('input', form));

  releaseBtn.addEventListener('click', async () => {
    if (!mine) return;
    mine.all = seats.filter((s) => s !== NEXT).map((s) => s.name);
    save(mine);
    await check();
    toTop();
  });

  all('[data-reset]').forEach((b) =>
    b.addEventListener('click', () => {
      if (mine && !order && !confirm('鍵を捨てて、作り直します。もうトークに送っていたら、そのくじには入れなくなります。')) return;
      mine = undefined;
      save(undefined);
      chat.value = topic.value = topic2.value = name.value = watched = '';
      form();
      toTop();
      topic.focus({ preventScroll: true });
    }),
  );

  const copy = async (text: string, btn: HTMLElement) => {
    const old = (btn.dataset.words ??= btn.textContent ?? '');
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = 'コピーしました';
    } catch {
      btn.textContent = '上の文を、長押しでコピーしてください';
      q('[data-msg]').textContent = text;
    }
    setTimeout(() => (btn.textContent = old), 2400);
  };
  q('[data-copy]').addEventListener('click', (e) => {
    if (mine) void copy(toSend(mine), e.currentTarget as HTMLElement);
  });
  q('[data-share]').addEventListener('click', (e) => {
    if (order) void copy([`【くじの結果】${title}`, ...order.map((n, i) => `${i + 1}番 ${n}`), `確かめる: ${page}`].join('\n'), e.currentTarget as HTMLElement);
  });
  orderEl.addEventListener('click', (e) => {
    const who = (e.target as HTMLElement).closest<HTMLElement>('[data-who]')?.dataset.who;
    if (who) trace(who);
  });

  let timer = 0;
  chat.addEventListener('input', () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => takeIn(chat.value), 400);
  });
  topic2.addEventListener('input', () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => void check(), 400);
  });
  signal.addEventListener('abort', () => clearTimeout(timer));
  q('[data-paste]').addEventListener('click', async () => {
    let text = '';
    try {
      text = await navigator.clipboard.readText();
    } catch {
      /* not allowed here: the field is there for a long press */
    }
    if (text.trim()) takeIn(text);
    else {
      say.textContent = '左の欄を長押しして、貼ってください。';
      chat.focus();
    }
  });

  /** The sample is drawn with the same sums as a real one, with fresh keys each time. */
  all('[data-draw]').forEach((b) =>
    b.addEventListener('click', async () => {
      const id = ++run;
      const entries = await Promise.all(
        exampleNames.map(async (n) => {
          const secret = makeSecureSecret();
          return { name: n, secret, code: await sealCode(exampleTopic, n, secret) };
        }),
      );
      const d = await draw(exampleTopic, entries);
      if (id === run && d.order) open(exampleNames, d.order);
    }),
  );

  // ---------- opening the page ----------
  /** Somebody else's lottery while a key of an older one is still kept: the old key stays until the new lock is shut. */
  const older = invited && mine && mine.topic !== invited ? mine.topic : '';
  if (older) mine = undefined;
  if (invited && !mine) topic.value = invited;
  if (mine) {
    sample = false;
    void check(true);
  } else if (invited) {
    sample = false;
    form();
    if (older) joinError.textContent = `ここで錠をかけると、前のくじ「${older}」の鍵は消えます。`;
  } else paint();

  let seen = art.clientWidth;
  const resized = new ResizeObserver(() => {
    if (art.clientWidth === seen || !art.clientWidth) return;
    seen = art.clientWidth;
    const who = all<HTMLButtonElement>('[data-who][aria-pressed="true"]')[0]?.dataset.who;
    paint();
    if (order) {
      art.querySelector('svg')!.classList.add('is-fallen');
      showOrder();
      if (who) trace(who);
    }
  });
  resized.observe(art);
  signal.addEventListener('abort', () => resized.disconnect());
}
