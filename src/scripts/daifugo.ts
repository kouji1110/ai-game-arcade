/** 大富豪のルール、どれでいく？ (/tools/daifugo/). The game: src/lib/daifugo.ts; rules and words: src/lib/daifugo-rules.ts. */
import { EMPTY, dice, evening, type RuleId, type Tally } from '../lib/daifugo';
import { COMMON, HOUSE_RULES, VERDICT, codeOf, houseOf, kindOf, paperText, places, quarrels, type House } from '../lib/daifugo-rules';

const KEY = 'tool:daifugo:house';
const DEALS = 1000;
/** Seat 0 is the reader, who begins at the bottom. */
const SEATS = ['わたし', '母', 'おじさん', '兄', 'いとこ', 'ばあちゃん'];

export function initDaifugo(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-df]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-df-${name}]`)!;
  const all = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-df-${name}]`)];

  const sent = houseOf(new URLSearchParams(location.hash.slice(1)).get('r') ?? '');
  let kept: House | null = null;
  try { kept = houseOf(localStorage.getItem(KEY) ?? ''); } catch { /* the common one, then */ }
  const from = kept ?? sent;
  const rules = new Set<RuleId>(from?.rules ?? COMMON);
  // Of a house that was sent the table counts; of one's own the rules.
  let players = (sent ?? from)?.players ?? 4;
  let jokers: 1 | 2 = (sent ?? from)?.jokers ?? 2;
  let before: Tally | null = null;
  let running = 0;
  let nth = 0;

  const house = (): House => ({ rules, players, jokers });
  const link = () => `${location.origin}${location.pathname}#r=${codeOf(house())}`;

  function draw() {
    const apart = new Set(sent ? quarrels(rules, sent.rules).map((r) => r.id) : []);
    for (const b of all('card')) {
      const id = b.dataset.dfCard as RuleId;
      const on = rules.has(id);
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('is-apart', apart.has(id));
      b.querySelector('[data-df-state]')!.textContent = apart.has(id) ? 'ちがう' : on ? 'あり' : 'なし';
    }
    for (const b of all('n')) b.setAttribute('aria-pressed', String(Number(b.dataset.dfN) === players));
    for (const b of all('j')) b.setAttribute('aria-pressed', String(Number(b.dataset.dfJ) === jokers));
    if (sent) {
      const n = apart.size;
      $('lead').textContent = !kept ? 'だれかの家のルールがとどきました。ちがう所を押して直して、送りかえせます。' : n === 0 ? 'とどいたルールと、ぜんぶ同じになりました。' : `ルールがとどきました。表は、こちらの家の「あり」。むこうとちがうのは${n}枚です。押すと、むこうに合います。`;
      $('same').hidden = !kept || n === 0;
    }
    $('who').textContent = `${players}人・ジョーカー${jokers}枚`;
    $('list').innerHTML = HOUSE_RULES.filter((r) => rules.has(r.id)).map((r) => `<li><b>${r.name}</b><span>${r.how}</span><small>${r.ask}</small></li>`).join('');
    const off = HOUSE_RULES.filter((r) => !rules.has(r.id));
    $('off').textContent = off.length === 0 ? `${HOUSE_RULES.length}枚ぜんぶ、ありです。覚えられるかは別の話です。` : rules.size === 0 ? `${HOUSE_RULES.length}枚ぜんぶ、なし。強いカードを出して、先に手が空になった人の勝ちです。` : `なし：${off.map((r) => r.name).join('・')}`;
    $('sent').textContent = '';
  }

  function keep() {
    kept = { rules: new Set(rules), players, jokers };
    try { localStorage.setItem(KEY, codeOf(house())); } catch { /* only for this visit */ }
    // what was counted was counted for other rules
    if (!$('out').hidden) $('run').textContent = 'いまのルールで、もう1000回';
  }

  function tell(id: RuleId) {
    const r = HOUSE_RULES.find((x) => x.id === id)!;
    const on = rules.has(id);
    const word = on ? 'あり' : 'なし';
    $('name').textContent = `${r.name}　${!sent || !kept ? word : sent.rules.has(id) === on ? `むこうと同じ「${word}」にしました` : `こちらは${word}、むこうは${on ? 'なし' : 'あり'}`}`;
    $('how').textContent = `${r.how}${r.ask}`;
    $('fact').textContent = VERDICT[id];
  }

  /** The first deals as lines, one a person: where they cross, somebody rose. */
  function chart(log: number[][]) {
    const svg = $<SVGSVGElement>('chart');
    const names = places(players);
    const small = root!.clientWidth < 700;
    /** So many of them are drawn. */
    const shown = small ? 12 : 20;
    const [left, right, top, step] = small ? [58, 92, 18, 38] : [64, 96, 18, 36];
    const w = small ? 366 : 900;
    const x = (i: number) => left + ((w - left - right) * i) / shown;
    const y = (place: number) => top + place * step;
    const at = [startOrder(), ...log.slice(0, shown)];
    const people = Array.from({ length: players }, (_, p) => at.map((order) => order.indexOf(p)));
    const path = (line: number[]) => line.map((place, i) => {
      if (i === 0) return `M${x(0)} ${y(place)}`;
      const mid = (x(i - 1) + x(i)) / 2;
      return `C${mid} ${y(line[i - 1]!)} ${mid} ${y(place)} ${x(i)} ${y(place)}`;
    }).join('');
    svg.setAttribute('viewBox', `0 0 ${w} ${top * 2 + step * (players - 1)}`);
    svg.innerHTML = [
      ...names.map((n, i) => `<path class="df-rail" d="M${left} ${y(i)}H${w - right}"/><text x="0" y="${y(i) + 5}">${n}</text>`),
      ...people.map((line, p) => `<path class="df-line is-${p}" pathLength="1" d="${path(line)}"/>`).toReversed(),
      ...people.map((line, p) => `<circle class="df-dot is-${p}" cx="${x(at.length - 1)}" cy="${y(line.at(-1)!)}" r="${p === 0 ? 9 : 6}"/><text class="${p === 0 ? 'is-me' : ''}" x="${w - right + 14}" y="${y(line.at(-1)!) + 5}">${SEATS[p]}</text>`),
    ].join('');
    const mine = people[0]!;
    const out = mine.findIndex((place, i) => i > 0 && place < players - 1);
    const king = mine.findIndex((place) => place === 0);
    const crowned = mine.filter((place) => place === 0).length;
    $('story').textContent = `はじめの${shown}回。わたしは大貧民から始めて、${out < 0 ? `${shown}回ずっと大貧民でした。` : `${out}回めで抜け出し${king < 0 ? 'ましたが、大富豪にはなれませんでした。' : king === out ? `て、そのまま大富豪に。${shown}回のうち${crowned}回、大富豪でした。` : `、${king}回めで大富豪に。${shown}回のうち${crowned}回、大富豪でした。`}`}`;
  }

  const startOrder = () => Array.from({ length: players }, (_, i) => (i + 1) % players);
  const percent = (n: number, t: Tally) => `${Math.round((n / t.games) * 100)}%`;

  function show(sum: Tally, last: Tally | null) {
    $('up').textContent = percent(sum.up, sum);
    $('keep').textContent = percent(sum.keep, sum);
    $('laid').textContent = `${Math.round(sum.laid / sum.games)}回`;
    $('up-was').textContent = last ? `さっきは${percent(last.up, last)}` : '';
    $('keep-was').textContent = last ? `さっきは${percent(last.keep, last)}` : '';
    $('laid-was').textContent = last ? `さっきは${Math.round(last.laid / last.games)}回` : '';
  }

  function run() {
    const mine = ++running;
    const table = { players, jokers, rules: new Set(rules) };
    const random = dice(Date.now() + ++nth);
    const button = $<HTMLButtonElement>('run');
    const last = before;
    const log: number[][] = [];
    let sum = EMPTY;
    let order: readonly number[] = startOrder();
    button.disabled = true;
    const go = () => {
      if (signal.aborted || mine !== running) return;
      const until = performance.now() + 24;
      do {
        sum = evening(table, 10, random, sum, order, log);
        order = log.at(-1)!;
      } while (sum.games < DEALS && performance.now() < until);
      button.textContent = `${sum.games}回め…`;
      if (sum.games < DEALS) return void requestAnimationFrame(go);
      button.disabled = false;
      button.textContent = 'もう1000回やってみる';
      $('kind').textContent = kindOf(table.rules, sum);
      show(sum, last);
      chart(log);
      $('out').hidden = false;
      before = sum;
      $('kind').focus({ preventScroll: true });
    };
    requestAnimationFrame(go);
  }

  async function send() {
    const text = paperText(house(), link());
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return void (await navigator.share({ text }));
      await navigator.clipboard.writeText(text);
      $('sent').textContent = `コピーしました。トークに貼ると、こう出ます。\n\n${text}`;
    } catch (err) {
      if ((err as Error).name !== 'AbortError') $('sent').textContent = text;
    }
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    const data = b.dataset;
    if (data.dfCard) {
      const id = data.dfCard as RuleId;
      if (rules.has(id)) rules.delete(id);
      else rules.add(id);
      tell(id);
    } else if (data.dfSame !== undefined && sent) {
      rules.clear();
      for (const id of sent.rules) rules.add(id);
    } else if (data.dfN) players = Number(data.dfN);
    else if (data.dfJ) jokers = data.dfJ === '1' ? 1 : 2;
    else if (data.dfRun !== undefined) return run();
    else if (data.dfSend !== undefined) return void send();
    else return;
    if (data.dfN) before = null;
    keep();
    draw();
  }, { signal });

  draw();
}
