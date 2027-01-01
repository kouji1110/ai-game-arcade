/**
 * A story in the seating plans of a wedding (「木戸さんの席」): `## 第N稿　<day>　<how long>` a draft, `来た人: ` who came, `<who>: ` what
 * was said, `名前: 木戸 → 木戸 航` a card written anew, `直し: 木戸 → 新郎友人3、…` who moves where. The plan beside each draft is worked
 * out from these lines and START, so words and plans cannot part. What the plans show, no line and no other page says.
 */
export interface Said { who: string; text: string }
export interface Move { who: string; from: string; to: string }
export interface Draft { no: string; day: string; took: string; came: string; said: Said[]; moves: Move[]; seats: ReadonlyMap<string, string>; names: ReadonlyMap<string, string> }

export const TABLES = ['新郎上司', '新婦上司', '新郎友人', '新婦友人', '新郎家族', '新婦家族'] as const;
/** Six seats a table: 1 to 3 down its left side, 4 to 6 down its right one. An empty string is a free seat. */
export const START: Readonly<Record<(typeof TABLES)[number], readonly string[]>> = {
  新郎上司: ['', '大河原', '沢', '桑田', '平井', '内海'],
  新婦上司: ['', '久我', '水野', '寺尾', '北見', '児玉'],
  新郎友人: ['須藤', '柏', '江口', '米倉', '宮下', '早川'],
  新婦友人: ['芦田', '野村', '', '倉橋', '相川', '岸'],
  新郎家族: ['父', '母', '', '祖母', '姉', ''],
  新婦家族: ['新婦の父', '新婦の母', '弟', '新婦の祖母', '本間', '滝'],
};
/** What stands on a card, where it is not the name used in the lines. */
const CARD: Readonly<Record<string, string>> = { 新婦の父: '父', 新婦の母: '母', 新婦の祖母: '祖母', 遠山: '遠山 悠', 三好: '三好 円' };
const AWAY = '欠席';
/** On the day itself everybody but one carries a chair to the door: `直し: 全員 → 集合写真`. */
const PHOTO = '集合写真';
const PHOTOGRAPHER = '木戸';
/** From the door upwards: how high a row stands, its first column and how many are in it. */
const PHOTO_ROWS = [[456, 0, 4], [428, 0, 6], [400, 0, 6], [372, 0, 6], [344, 0, 6], [316, 1, 5]] as const;

export function parseSeats(body: string): Draft[] {
  const seats = new Map<string, string>([['遠山', '高砂1'], ['三好', '高砂2']]);
  for (const t of TABLES) START[t].forEach((who, i) => who && seats.set(who, `${t}${i + 1}`));
  const names = new Map<string, string>([...seats.keys()].map((who) => [who, CARD[who] ?? who]));
  const drafts: Draft[] = [];
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const head = /^## (\S+?)　(\S+?)　(\S+)$/.exec(block);
    if (head) {
      drafts.push({ no: head[1]!, day: head[2]!, took: head[3]!, came: '', said: [], moves: [], seats: new Map(seats), names: new Map(names) });
      continue;
    }
    const line = /^([^:]+): (.+)$/.exec(block);
    const draft = drafts.at(-1);
    if (!line || !draft) throw new Error(`Not from the seating plans: ${block.slice(0, 20)}`);
    const [, who, text] = line as unknown as [string, string, string];
    if (who === '来た人') draft.came = text;
    else if (who === '名前' || who === '直し') {
      for (const part of text.split('、')) {
        const [a, b] = part.split(' → ') as [string, string];
        if (who === '名前') { names.set(a, b); continue; }
        if (b === PHOTO) {
          // Whoever sits nearest to the door stays there; the others close up behind.
          const all = [...seats].filter(([w]) => w !== PHOTOGRAPHER).map(([w, from]) => ({ who: w, from, ...placeOf(from) })).sort((p, q) => q.y - p.y || p.x - q.x);
          let n = 0;
          for (const [, , size] of PHOTO_ROWS) {
            for (const g of all.slice(n, n + size).sort((p, q) => p.x - q.x)) {
              n += 1;
              draft.moves.push({ who: g.who, from: g.from, to: `${PHOTO}${n}` });
              seats.set(g.who, `${PHOTO}${n}`);
            }
          }
          continue;
        }
        const to = b === '高砂' ? '高砂1' : b;
        draft.moves.push({ who: a, from: seats.get(a) ?? '', to });
        if (!names.has(a)) names.set(a, a);
        if (to === AWAY) seats.delete(a); else seats.set(a, to);
      }
      draft.seats = new Map(seats);
      draft.names = new Map(names);
      if (new Set(seats.values()).size !== seats.size) throw new Error(`Two on one chair: ${draft.no}`);
    } else draft.said.push({ who, text });
  }
  return drafts;
}
/** The words alone, for counting and for the search page. */
export const seatsText = (body: string): string => body.replace(/^## /gm, '').replace(/^(直し|名前): .+$/gm, '').replace(/^[^:\n]+: /gm, '');

/** 「新郎友人3」 → 「新郎友人の席」, as the correction under the plan says it. */
export const placeName = (at: string): string => at === '' ? 'あとから' : at === '高砂2' ? '新婦の席' : at.startsWith('高砂') ? '新郎の席' : at.startsWith('出口のわき') ? '出口のわき' : /\d$/.test(at) ? `${at.slice(0, -1)}の席` : at;

/** The line under the plan. */
export const moveText = (m: Move): string =>
  m.from && m.from.slice(0, -1) === m.to.slice(0, -1) ? '同じテーブルの別の席' : `${placeName(m.from)} → ${placeName(m.to)}`;

// ---- the hall, 360 wide, so that a card can be read on the smallest phone
const [W, H] = [54, 25];
const CX = [90, 270] as const;
const CY = [142, 256, 370] as const;
const R = 27;
const DOOR = { x: 78, y: 456 } as const;

export function placeOf(at: string): { x: number; y: number } {
  if (at === '高砂1') return { x: 142, y: 48 };
  if (at === '高砂2') return { x: 218, y: 48 };
  if (at.startsWith('出口のわき')) {
    const n = Number(at.slice(5) || 1) - 1;
    return { x: DOOR.x + 50 + (n % 4) * 57, y: DOOR.y - (n < 4 ? 0 : 28) };
  }
  if (at.startsWith(PHOTO)) {
    let n = Number(at.slice(PHOTO.length)) - 1;
    for (const [y, col, size] of PHOTO_ROWS) {
      if (n < size) return { x: y === DOOR.y ? DOOR.x + 50 + n * 57 : 34 + (col + n) * 58, y };
      n -= size;
    }
  }
  if (at === '' || at === AWAY) return { x: 14, y: DOOR.y + 4 };
  const t = TABLES.indexOf(at.slice(0, -1) as (typeof TABLES)[number]);
  const n = Number(at.slice(-1)) - 1;
  if (t < 0 || !(n >= 0 && n < 6)) throw new Error(`No such seat: ${at}`);
  return { x: CX[t % 2]! + (n < 3 ? -1 : 1) * (R + 4 + W / 2), y: CY[Math.floor(t / 2)]! + ((n % 3) - 1) * 30 };
}
const card = (cls: string, x: number, y: number, name = '', style = '') =>
  `<g transform="translate(${x} ${y})"><g class="${cls}"${style ? ` style="${style}"` : ''}><rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" rx="3"/>${name ? `<text y="5">${name}</text>` : ''}</g></g>`;

export const isPhoto = (d: Draft): boolean => d.moves.some((m) => m.to.startsWith(PHOTO));

/** The plan of a draft: what is inside the <svg viewBox="-10 0 380 482">. */
export function planOf(d: Draft): string {
  const photo = isPhoto(d);
  let o = `<path class="sk-wall" d="M-6 474V8H366V474H40"/><path class="sk-door" d="M-6 474l28-28"/><text class="sk-word" x="44" y="466" text-anchor="start">出口</text>`;
  o += `<g class="sk-speaker"><path d="M4 309h6l8-6v21l-8-6h-6Z"/><path d="M23 308q4 5 0 11M28 305q6 8 0 17"/></g>`;
  o += `<rect class="sk-top" x="102" y="30" width="156" height="36" rx="3"/><text class="sk-word" x="142" y="25">新郎</text><text class="sk-word" x="218" y="25">新婦</text>`;
  TABLES.forEach((t, i) => {
    if (photo && i > 3) return;
    const [x, y] = [CX[i % 2]!, CY[Math.floor(i / 2)]!];
    o += `<circle class="sk-table" cx="${x}" cy="${y}" r="${R}"/><text class="sk-word" x="${x}" y="${y - 2}">${t.slice(0, 2)}</text><text class="sk-word" x="${x}" y="${y + 13}">${t.slice(2)}</text>`;
  });
  const taken = new Set(d.seats.values());
  const left = new Set(d.moves.map((m) => m.from));
  // A chair nobody has: drawn where somebody has just stood up, and always for the groom.
  for (const at of new Set([...left, '高砂1'])) if (at && !taken.has(at) && !(photo && at !== '高砂2')) { const { x, y } = placeOf(at); o += card('sk-free', x, y); }
  const moved = new Map(d.moves.map((m) => [m.who, m]));
  let lines = '';
  let cards = '';
  for (const [who, at] of d.seats) {
    const { x, y } = placeOf(at);
    const m = moved.get(who);
    const name = d.names.get(who)!;
    if (!m) { cards += card(at.startsWith('高砂') ? 'sk-card is-top' : 'sk-card', x, y, name); continue; }
    const f = placeOf(m.from);
    const [dx, dy] = [f.x - x, f.y - y];
    const len = Math.hypot(dx, dy) || 1;
    // The red pen: a little bent, from chair to chair, below the cards.
    const [bx, by] = [(x + f.x) / 2 - (dy / len) * 14, (y + f.y) / 2 + (dx / len) * 14];
    if (!photo) lines += `<path class="sk-pen" pathLength="1" d="M${f.x} ${f.y}Q${bx.toFixed(1)} ${by.toFixed(1)} ${x} ${y}"/>`;
    cards += card('sk-card is-moved', x, y, name, `--dx:${dx}px;--dy:${dy}px`);
  }
  for (const m of d.moves) if (m.to === AWAY) { const { x, y } = placeOf(m.from); cards += card('sk-card is-gone', x, y, d.names.get(m.who)) + `<path class="sk-cross" d="M${x - 24} ${y - 9}L${x + 24} ${y + 9}M${x + 24} ${y - 9}L${x - 24} ${y + 9}"/>`; }
  return o + lines + cards;
}

/** Every chair somebody was given before the photograph, in order; a chair kept is told once. */
export function journeyOf(drafts: readonly Draft[], who: string): string[] {
  const first = drafts.flatMap((d) => d.moves).find((m) => m.who === who)?.from ?? '';
  const all = [first, ...drafts.filter((d) => !isPhoto(d)).map((d) => d.seats.get(who) ?? '')];
  return all.filter((at, i) => at !== '' && at !== all[i - 1]);
}
/** The same in words: tables, not chairs, so that somebody who only slid along stays where he was. */
export const journeyText = (stops: readonly string[]): string => {
  const at = stops.map(placeName);
  const tables = at.filter((t, i) => t !== at[i - 1]);
  return tables.length > 1 ? tables.join(' → ') : `ずっと${tables[0]}`;
};
/** The hall with nobody's name on the cards: the ground on which one guest's year is drawn. */
export function emptyPlan(d: Draft): string {
  let o = `<path class="sk-wall" d="M-6 474V8H366V474H40"/><path class="sk-door" d="M-6 474l28-28"/><rect class="sk-top" x="102" y="30" width="156" height="36" rx="3"/>`;
  TABLES.forEach((t, i) => {
    const [x, y] = [CX[i % 2]!, CY[Math.floor(i / 2)]!];
    o += `<circle class="sk-table" cx="${x}" cy="${y}" r="${R}"/><text class="sk-word" x="${x}" y="${y - 2}">${t.slice(0, 2)}</text><text class="sk-word" x="${x}" y="${y + 13}">${t.slice(2)}</text>`;
  });
  for (const at of d.seats.values()) { const { x, y } = placeOf(at); o += card('sk-free', x, y); }
  return o;
}
/** One guest's year over that ground: the red pen from chair to chair, and the card on the last of them. */
export function journeyPlan(stops: readonly string[], name: string): string {
  const at = stops.map(placeOf);
  const last = at.at(-1)!;
  let o = '';
  at.slice(1).forEach((b, i) => {
    const a = at[i]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const bow = 14 + (i % 3) * 7;
    o += `<path class="sk-pen" pathLength="1" d="M${a.x} ${a.y}Q${((a.x + b.x) / 2 + ((a.y - b.y) / len) * bow).toFixed(1)} ${((a.y + b.y) / 2 + ((b.x - a.x) / len) * bow).toFixed(1)} ${b.x} ${b.y}"/>`;
  });
  for (const p of at.slice(0, -1)) o += `<circle class="sk-was" cx="${p.x}" cy="${p.y}" r="6"/>`;
  return o + card('sk-card is-moved', last.x, last.y, name);
}
/** Who it is, under the photograph: a card that only says 「父」 is not enough there. */
export const guestName = (d: Draft, who: string): string =>
  /^(父|母|祖母|姉)$/.test(who) ? `新郎の${who}` : who === '弟' ? '新婦の弟' : who.startsWith('新婦の') ? who : d.names.get(who) ?? who;
