/**
 * 「あの人、だれだっけ？」: 「わたし」から「の父」「の妹」…と押してできた道を、家系図（人と、親・夫婦のつながり）にして、
 * その図の上で呼び名を決める。道の文字列を言いかえるのではなく、図を見るので、「父の妻」は母に、
 * 「母の兄の父」は祖父になる。呼び名は from と to を入れかえるだけで、相手から見た呼び名にもなる。
 *
 * 決めごと: 両親が同じきょうだいとして数える。父と母はいつも夫婦。
 */
export const STEPS = ['f', 'm', 'a', 'n', 'o', 'i', 's', 'd', 'h', 'w'] as const;
export type Step = (typeof STEPS)[number];
export const STEP_WORD: Readonly<Record<Step, string>> = {
  f: '父', m: '母', a: '兄', n: '姉', o: '弟', i: '妹', s: '息子', d: '娘', h: '夫', w: '妻',
};
/** いちどにたどれる数。 */
export const MAX_STEPS = 8;

export type Sex = 'm' | 'f' | null;
const STEP_SEX: Readonly<Record<Step, 'm' | 'f'>> = {
  f: 'm', m: 'f', a: 'm', n: 'f', o: 'm', i: 'f', s: 'm', d: 'f', h: 'm', w: 'f',
};
const other = (s: Sex): Sex => (s === 'm' ? 'f' : s === 'f' ? 'm' : null);

export interface Person {
  id: number;
  sex: Sex;
  parents: number[];
  spouse: number | null;
}

export interface World {
  people: Person[];
  /** [年上, 年下]。 */
  older: [number, number][];
  /** たどった人。walk[0] がわたし。 */
  walk: number[];
  /** 道のうち、実際に使えた分。 */
  path: Step[];
  /** その人が、わたし自身かもしれない（子の父・母で、わたしの性別が分からないとき）。 */
  orMe: Set<number>;
  /** 夫・妻として押したら、親や子の関係からもういた人（再婚相手かもしれない）。 */
  remarry: Set<number>;
}

function add(world: World, sex: Sex, parents: number[] = []): Person {
  const p: Person = { id: world.people.length, sex, parents, spouse: null };
  world.people.push(p);
  return p;
}
function marry(a: Person, b: Person): void {
  a.spouse = b.id;
  b.spouse = a.id;
}
function parentsOf(world: World, p: Person): Person[] {
  if (p.parents.length === 0) {
    const father = add(world, 'm');
    const mother = add(world, 'f');
    marry(father, mother);
    p.parents = [father.id, mother.id];
  }
  return p.parents.map((id) => world.people[id]!);
}
function spouseOf(world: World, p: Person): Person {
  if (p.spouse !== null) return world.people[p.spouse]!;
  const s = add(world, other(p.sex));
  marry(p, s);
  return s;
}

/** いまの人から、この言葉を押せるか。 */
export function canStep(world: World, step: Step): boolean {
  if (world.path.length >= MAX_STEPS) return false;
  if (step !== 'h' && step !== 'w') return true;
  const here = world.people[world.walk.at(-1)!]!;
  return here.sex !== STEP_SEX[step];
}

/** 道を家系図にする。押せない言葉が出たら、そこで止める。`me` はわたしの性別（分からなければ null）。 */
export function build(path: readonly Step[], me: Sex = null): World {
  const world: World = { people: [], older: [], walk: [], path: [], orMe: new Set(), remarry: new Set() };
  // 最初に「夫」「妻」と押したら、わたしの性別はそこで分かる。
  const self = add(world, path[0] === 'w' ? 'm' : path[0] === 'h' ? 'f' : me);
  world.walk.push(self.id);
  const walked = new Set<string>();
  for (const step of path) {
    if (!canStep(world, step)) break;
    const from = world.people[world.walk.at(-1)!]!;
    const sex = STEP_SEX[step];
    let to: Person;
    if (step === 'f' || step === 'm') {
      const parents = parentsOf(world, from);
      const fit = parents.find((p) => p.sex === sex);
      if (fit) to = fit;
      else {
        const unknown = parents.filter((p) => p.sex === null);
        // わたしも相手も性別が分からない: 相手のほうと考え、「わたしかもしれない」と言う。
        to = unknown.find((p) => p.id !== self.id) ?? unknown[0]!;
        to.sex = sex;
        if (to.id !== self.id && parents.some((p) => p.id === self.id && p.sex === null)) world.orMe.add(to.id);
      }
    } else if (step === 'h' || step === 'w') {
      const had = from.spouse !== null;
      to = spouseOf(world, from);
      to.sex = sex;
      from.sex ??= other(sex);
      if (had && !walked.has(`${from.id}-${to.id}`)) world.remarry.add(to.id);
      walked.add(`${from.id}-${to.id}`).add(`${to.id}-${from.id}`);
    } else if (step === 's' || step === 'd') {
      const spouse = spouseOf(world, from);
      to = add(world, sex, [from.id, spouse.id]);
    } else {
      const parents = parentsOf(world, from);
      to = add(world, sex, parents.map((p) => p.id));
      world.older.push(step === 'a' || step === 'n' ? [to.id, from.id] : [from.id, to.id]);
    }
    world.walk.push(to.id);
    world.path.push(step);
  }
  return world;
}

/** a は b より年上か。true / false（年下）/ null（分からない）。 */
export function olderThan(world: World, a: number, b: number): boolean | null {
  const reach = (x: number, y: number): boolean => {
    const seen = new Set([x]);
    for (const at of seen) for (const [o, y2] of world.older) if (o === at) seen.add(y2);
    return x !== y && seen.has(y);
  };
  return reach(a, b) ? true : reach(b, a) ? false : null;
}

const sameParents = (a: Person, b: Person): boolean => a.parents.length > 0 && a.parents.every((p) => b.parents.includes(p));

/** いまの人が、道の途中の別の人と同じ人かもしれないとき、その人たち。 */
export function maybeSame(world: World): number[] {
  const t = world.people[world.walk.at(-1)!]!;
  if (t.id === world.walk[0]) return [];
  const same = [...new Set(world.walk)].filter((id) => {
    const k = world.people[id]!;
    return id !== t.id && sameParents(k, t) && (k.sex === null || k.sex === t.sex) && olderThan(world, id, t.id) === null;
  });
  if (world.orMe.has(t.id)) same.push(world.walk[0]!);
  return same;
}

/** 血のつながり: from から u 代上がって、to へ v 代下りる。 */
export interface Blood {
  u: number;
  v: number;
  /** from から共通の先祖まで。 */
  up: number[];
  /** to から共通の先祖まで。 */
  down: number[];
}
function ancestors(world: World, id: number): Map<number, number[]> {
  const found = new Map<number, number[]>([[id, [id]]]);
  for (const [at, chain] of found) {
    for (const p of world.people[at]!.parents) if (!found.has(p)) found.set(p, [...chain, p]);
  }
  return found;
}
export function blood(world: World, from: number, to: number): Blood | null {
  const up = ancestors(world, from);
  let best: Blood | null = null;
  for (const [id, down] of ancestors(world, to)) {
    const mine = up.get(id);
    if (mine && (!best || mine.length + down.length < best.u + best.v + 2)) best = { u: mine.length - 1, v: down.length - 1, up: mine, down };
  }
  return best;
}

export type Kind = 'self' | 'spouse' | 'blood' | 'affine' | 'none';
export interface Name {
  /** ふつうの言葉の呼び名。 */
  label: string;
  /** label の読み。かなだけのときは無し。 */
  yomi?: string;
  /** 正式な言い方。 */
  formal?: string;
  /** 座布団に書く短い言葉。 */
  short: string;
  kind: Kind;
  /** 親等（血族と姻族）。 */
  degree?: number;
  /** 法律の上の親族か。 */
  relative: boolean;
  /** 決まった呼び名がない。 */
  noName?: boolean;
  /** 呼び方のひとこと。 */
  call: string;
  blood?: Blood;
}

type Core = Pick<Name, 'label' | 'yomi' | 'formal' | 'noName'> & { short?: string; call?: string };
const by = <T>(sex: Sex, m: T, f: T, n: T): T => (sex === 'm' ? m : sex === 'f' ? f : n);
const NAME_SAN = '名前に「さん」を付ければ、失礼になりません。';
const byName = (younger: boolean | null): string =>
  younger === true ? '年下なら、名前に「くん」「ちゃん」を付けて呼ぶことが多いです。' : NAME_SAN;

const PARENT = (sex: Sex) => by(sex, '父', '母', '親');
/** n 代前の人。 */
function ancestorWord(n: number, sex: Sex): Core {
  const pick = by(sex, 0, 1, 2);
  const san = by(sex, 'おじいさん', 'おばあさん', 'おじいさんかおばあさん');
  if (n === 1) return { label: PARENT(sex), yomi: by(sex, 'ちち', 'はは', 'おや'), call: by(sex, '「お父さん」と呼びます。', '「お母さん」と呼びます。', '「お父さん」「お母さん」と呼びます。') };
  if (n === 2) return { label: ['祖父', '祖母', '祖父か祖母'][pick]!, yomi: ['そふ', 'そぼ', 'そふかそぼ'][pick]!, call: `「${by(sex, 'おじいちゃん', 'おばあちゃん', 'おじいちゃん・おばあちゃん')}」と呼ぶことが多いです。` };
  const hi = 'ひい'.repeat(n - 2);
  const formal = n === 3 ? ['曾祖父（そうそふ）', '曾祖母（そうそぼ）', '曾祖父母（そうそふぼ）'][pick] : n === 4 ? ['高祖父（こうそふ）', '高祖母（こうそぼ）', '高祖父母（こうそふぼ）'][pick] : undefined;
  return { label: `${hi}${san}`, formal, call: `「ひい${by(sex, 'おじいちゃん', 'おばあちゃん', 'おじいちゃん・おばあちゃん')}」と呼ぶことが多いです。` };
}
/** n 代下の人。 */
function descendantWord(n: number, sex: Sex): Core {
  if (n === 1) return { label: by(sex, '息子', '娘', '子'), yomi: by(sex, 'むすこ', 'むすめ', 'こ'), call: '名前で呼びます。' };
  const call = '名前に「くん」「ちゃん」を付けて呼ぶことが多いです。';
  if (n === 2) return { label: '孫', yomi: 'まご', call };
  if (n === 3) return { label: 'ひ孫', yomi: 'ひまご', formal: '曾孫（そうそん・ひまご）', call };
  if (n === 4) return { label: 'やしゃご', formal: '玄孫（げんそん・やしゃご）', call };
  return { label: n === 5 ? 'やしゃごの子' : `${n}代下の子孫`, formal: n === 5 ? '来孫（らいそん）' : undefined, call };
}
/** 年の上下で「兄」「弟」を決める。 */
function siblingWord(older: boolean | null, sex: Sex): string {
  if (older === true) return by(sex, '兄', '姉', '兄か姉');
  if (older === false) return by(sex, '弟', '妹', '弟か妹');
  return by(sex, '兄か弟', '姉か妹', 'きょうだい');
}
const SIBLING_YOMI: Readonly<Record<string, string>> = { 兄: 'あに', 姉: 'あね', 弟: 'おとうと', 妹: 'いもうと' };
/** 「伯」か「叔」か: 親（や祖父母）より年上なら伯。 */
const hakushuku = (older: boolean | null, sex: Sex, head = ''): string => {
  const tail = by(sex, '父', '母', '父・母');
  return older === null ? `${head}伯${tail}か${head}叔${tail}` : `${head}${older ? '伯' : '叔'}${tail}`;
};
const hakushukuWhy = (older: boolean | null, than: string): string =>
  older === null ? `${than}より年上なら「伯」、年下なら「叔」と書きます` : `${than}より${older ? '年上なので「伯」' : '年下なので「叔」'}`;

/** 血のつながる人の呼び名。 */
function bloodCore(world: World, from: number, to: number, b: Blood): Core {
  const { u, v, up, down } = b;
  const sexAt = (id: number): Sex => world.people[id]!.sex;
  const sex = sexAt(to);
  const older = olderThan(world, to, from);
  if (u === 0 && v === 0) return { label: 'わたし', call: '' };
  if (v === 0) {
    const core = ancestorWord(u, sex);
    const side = u >= 2 ? by(sexAt(up[1]!), '父方の', '母方の', '') : '';
    return { ...core, short: core.label, formal: side ? `${side}${core.formal ?? core.label}` : core.formal };
  }
  if (u === 0) return descendantWord(v, sex);
  if (u === 1 && v === 1) {
    const word = siblingWord(older, sex);
    return {
      label: word,
      yomi: SIBLING_YOMI[word],
      call: older === true ? by(sex, '「お兄ちゃん」「兄さん」などと呼びます。', '「お姉ちゃん」「姉さん」などと呼びます。', '') : byName(older === false),
    };
  }
  if (u === 2 && v === 1) {
    const parent = up[1]!;
    const elder = olderThan(world, to, parent);
    const word = by(sex, 'おじ', 'おば', 'おじかおば');
    const than = PARENT(sexAt(parent));
    return {
      label: word,
      formal: `${hakushuku(elder, sex)}（${hakushukuWhy(elder, than)}）`,
      short: `${than}の${siblingWord(elder, sex)}`,
      call: by(sex, '「おじさん」で通じます。何人もいるときは「けんじおじさん」のように名前を付けます。', '「おばさん」で通じます。何人もいるときは「ゆみおばさん」のように名前を付けます。', NAME_SAN),
    };
  }
  if (u === 3 && v === 1) {
    const grand = up[2]!;
    const elder = olderThan(world, to, grand);
    const than = by(sexAt(grand), '祖父', '祖母', '祖父母');
    return {
      label: by(sex, '大おじ', '大おば', '大おじか大おば'),
      yomi: by(sex, 'おおおじ', 'おおおば', 'おおおじかおおおば'),
      formal: `${hakushuku(elder, sex, '大')}（${hakushukuWhy(elder, than)}）`,
      short: `${than}の${siblingWord(elder, sex)}`,
      call: '「おじさん」「おばさん」でかまいません。住んでいる町を付けて「仙台のおばさん」のように呼ぶ家も多いです。',
    };
  }
  if (u === 1 && v === 2) {
    return { label: by(sex, '甥', '姪', '甥か姪'), yomi: by(sex, 'おい', 'めい', 'おいかめい'), call: byName(true) };
  }
  if (u === 1 && v === 3) {
    return {
      label: by(sex, '又甥', '又姪', '又甥か又姪'),
      yomi: by(sex, 'またおい', 'まためい', 'またおいかまためい'),
      formal: '姪孫（てっそん）。大甥・大姪ともいいます',
      call: byName(true),
    };
  }
  const older2 = byName(null);
  if (u === 2 && v === 2) {
    return { label: 'いとこ', formal: by(sex, '従兄弟', '従姉妹', '従兄弟・従姉妹'), call: '年の近いいとこは、名前に「ちゃん」「くん」「さん」を付けて呼びます。' };
  }
  if (u === 3 && v === 3) {
    return { label: 'はとこ', formal: `またいとこ。漢字では${by(sex, '再従兄弟', '再従姉妹', '再従兄弟・再従姉妹')}`, call: older2 };
  }
  if (u === 4 && v === 4) return { label: 'みいとこ', formal: '三従兄弟（みいとこ）', call: older2 };
  if (u === 1) {
    const base = bloodCore(world, from, down[v - 2]!, blood(world, from, down[v - 2]!)!);
    const tail = descendantWord(v - 2, sex).label;
    return { label: `${base.label}の${tail}`, formal: v === 4 ? '曾姪孫（そうてっそん）' : undefined, noName: v > 4, call: byName(true) };
  }
  if (u === v) {
    const parent = up[1]!;
    const near = bloodCore(world, parent, down[v - 1]!, blood(world, parent, down[v - 1]!)!);
    return { label: `${PARENT(sexAt(parent))}の${near.label}の子`, noName: true, call: NAME_SAN };
  }
  if (v > u) {
    const k = v - u;
    const base = bloodCore(world, from, down[k]!, blood(world, from, down[k]!)!);
    const label = `${base.label}の${descendantWord(k, sex).label}`;
    if (u === 2 && v === 3) {
      return {
        label,
        formal: `いとこちがい（${by(sex, '従甥・いとこおい', '従姪・いとこめい', '従甥か従姪')}）`,
        call: byName(true),
      };
    }
    if (u === 2 && v === 4) return { label, formal: '従姪孫（じゅうてっそん）', call: byName(true) };
    return { label, noName: true, call: byName(true) };
  }
  const k = u - v;
  const top = up[k]!;
  const base = bloodCore(world, top, to, blood(world, top, to)!);
  const label = `${ancestorWord(k, sexAt(top)).label}の${base.label}`;
  if (u === 3 && v === 2) {
    return {
      label,
      formal: `いとこちがい（${by(sex, 'いとこおじ', 'いとこおば', 'いとこおじかいとこおば')}）`,
      call: '「おじさん」「おばさん」か、名前に「さん」を付けて呼びます。',
    };
  }
  return { label, noName: v > 1 || u > 4, call: NAME_SAN };
}

/** 血のつながる人の夫や妻。 */
function spouseOfBloodCore(world: World, from: number, to: number, r: number, b: Blood): Core {
  const t = world.people[to]!;
  const sex = t.sex;
  const word = by(sex, '夫', '妻', '夫か妻');
  const { u, v, up } = b;
  const base = () => bloodCore(world, from, r, b);
  if (u === 0 && v === 1) {
    return {
      label: `${base().label}の${word}`,
      formal: by(sex, '婿（むこ）', '嫁（よめ）', '子の配偶者'),
      call: by(sex, 'ふだんは名前に「さん」を付けます。よその人には「娘の夫です」と言えば通じます。', 'ふだんは名前に「さん」「ちゃん」を付けます。「嫁」と呼ばれるのがいやな人もいます。', NAME_SAN),
    };
  }
  if (u === 0 && v === 2) return { label: `孫の${word}`, formal: by(sex, '孫婿（まごむこ）', '孫嫁（まごよめ）', '孫の配偶者'), call: NAME_SAN };
  if (u === 1 && v === 1) {
    const older = olderThan(world, r, from);
    const inlaw = siblingWord(older, sex);
    const own = `${siblingWord(older, world.people[r]!.sex)}の${word}`;
    const gi: Readonly<Record<string, string>> = { 兄: '義兄（ぎけい）', 姉: '義姉（ぎし）', 弟: '義弟（ぎてい）', 妹: '義妹（ぎまい）' };
    return {
      label: `義理の${inlaw}`,
      formal: gi[inlaw] ? `${gi[inlaw]}${older === true && sex === 'f' ? '・嫂（あによめ）' : ''}。${own}です` : `${own}です`,
      short: own,
      call: older === true ? `「${by(sex, 'お義兄さん', 'お義姉さん', 'お義兄さん・お義姉さん')}」と呼びます。` : NAME_SAN,
    };
  }
  if (u === 2 && v === 1) {
    const parent = up[1]!;
    const elder = olderThan(world, r, parent);
    return {
      label: `義理の${by(sex, 'おじ', 'おば', 'おじかおば')}`,
      formal: `${hakushuku(elder, sex)}（${elder === null ? '血のつながるほうの' : `${base().short}に合わせて、`}${elder === null ? hakushukuWhy(elder, PARENT(world.people[parent]!.sex)) : `「${elder ? '伯' : '叔'}」と書きます`}）`,
      short: `${base().short ?? base().label}の${word}`,
      call: by(sex, '「おじさん」と呼びます。', '「おばさん」と呼びます。', NAME_SAN),
    };
  }
  if (u === 3 && v === 1) {
    return {
      label: `義理の${by(sex, '大おじ', '大おば', '大おじか大おば')}`,
      yomi: by(sex, 'ぎりのおおおじ', 'ぎりのおおおば', ''),
      short: `${base().short}の${word}`,
      call: by(sex, '「おじさん」でかまいません。', '「おばさん」でかまいません。', NAME_SAN),
    };
  }
  const near = base();
  if (u === 1 && v === 2) return { label: `${near.label}の${word}`, formal: by(sex, '姪婿（めいむこ）', '甥嫁（おいよめ）', ''), call: NAME_SAN };
  return { label: `${near.label}の${word}`, noName: true, call: NAME_SAN };
}

/** 夫や妻と血のつながる人。 */
function bloodOfSpouseCore(world: World, to: number, s: number, b: Blood): Core {
  const spouse = by(world.people[s]!.sex, '夫', '妻', '夫か妻');
  const sex = world.people[to]!.sex;
  const { u, v, up } = b;
  const near = () => bloodCore(world, s, to, b);
  if (u === 1 && v === 0) {
    return {
      label: by(sex, '義理の父', '義理の母', '義理の親'),
      formal: by(sex, '義父（ぎふ）。舅（しゅうと）ともいいます', '義母（ぎぼ）。姑（しゅうとめ）ともいいます', '義父母（ぎふぼ）'),
      short: `${spouse}の${PARENT(sex)}`,
      call: by(sex, '「お義父さん」と呼びます（声に出すと「おとうさん」）。', '「お義母さん」と呼びます（声に出すと「おかあさん」）。', '「お父さん」「お母さん」と呼びます。'),
    };
  }
  if (v === 0) {
    const core = near();
    return { label: `義理の${core.label}`, short: `${spouse}の${core.label}`, call: core.call };
  }
  if (u === 1 && v === 1) {
    const older = olderThan(world, to, s);
    const inlaw = siblingWord(older, sex);
    const own = `${spouse}の${inlaw}`;
    return {
      label: `義理の${inlaw}`,
      formal: `${own}です。${by(sex, '小舅（こじゅうと）', '小姑（こじゅうとめ）', '小舅・小姑')}ともいいます`,
      short: own,
      call:
        older === true
          ? `「${by(sex, 'お義兄さん', 'お義姉さん', 'お義兄さん・お義姉さん')}」と呼びます。自分より年下でも、${spouse}より年上ならこう呼びます。`
          : NAME_SAN,
    };
  }
  if (u === 1 && v === 2) {
    return { label: `義理の${by(sex, '甥', '姪', '甥か姪')}`, yomi: by(sex, 'ぎりのおい', 'ぎりのめい', ''), short: `${spouse}の${near().label}`, call: byName(true) };
  }
  if (u === 2 && v === 1) {
    const parent = up[1]!;
    const elder = olderThan(world, to, parent);
    return {
      label: `義理の${by(sex, 'おじ', 'おば', 'おじかおば')}`,
      formal: `${hakushuku(elder, sex)}（${hakushukuWhy(elder, `${spouse}の${PARENT(world.people[parent]!.sex)}`)}）`,
      short: `${spouse}の${near().label}`,
      call: by(sex, `${spouse}と同じように「おじさん」と呼びます。`, `${spouse}と同じように「おばさん」と呼びます。`, NAME_SAN),
    };
  }
  const core = near();
  return { label: `${spouse}の${core.label}`, noName: core.noName, call: NAME_SAN };
}

/** 血でも、1回の結婚でもつながらない人（親族ではない）。決まった言い方があるものだけ。 */
function farCore(world: World, from: number, to: number): Core | null {
  const me = world.people[from]!;
  const t = world.people[to]!;
  // 夫や妻のきょうだいの、夫や妻。
  if (me.spouse !== null && t.spouse !== null) {
    const b = blood(world, me.spouse, t.spouse);
    if (b && b.u === 1 && b.v === 1) {
      const s = world.people[me.spouse]!;
      const r = world.people[t.spouse]!;
      const label = `${by(s.sex, '夫', '妻', '夫か妻')}の${siblingWord(olderThan(world, r.id, s.id), r.sex)}の${by(t.sex, '夫', '妻', '夫か妻')}`;
      const aimuko = me.sex === 'm' && t.sex === 'm' && r.sex === 'f';
      const aiyome = me.sex === 'f' && t.sex === 'f' && r.sex === 'm';
      return { label, formal: aimuko ? '相婿（あいむこ）' : aiyome ? '相嫁（あいよめ）' : undefined, noName: !aimuko && !aiyome, call: olderThan(world, r.id, s.id) === true && t.sex ? `ふだんは「お義${t.sex === 'f' ? '姉' : '兄'}さん（お${t.sex === 'f' ? 'ねえ' : 'にい'}さん）」と呼ぶ人が多いです。` : NAME_SAN };
    }
  }
  // 子の夫や妻の、親。
  for (const c of world.people) {
    if (!c.parents.includes(from) || c.spouse === null) continue;
    const inlaw = world.people[c.spouse]!;
    if (inlaw.parents.includes(to)) {
      return {
        label: `${by(c.sex, '息子', '娘', '子')}の${by(inlaw.sex, '夫', '妻', '夫か妻')}の${PARENT(t.sex)}`,
        formal: '相親家（あいやけ）。相舅（あいやけ）とも書きます',
        call: '名字に「さん」を付けるか、「○○ちゃんのお母さん」のように呼びます。',
      };
    }
  }
  return null;
}

/** 親・子・夫婦のつながりを1本ずつたどる、いちばん短い道。 */
function route(world: World, from: number, to: number): number[] {
  const found = new Map<number, number[]>([[from, [from]]]);
  for (const [at, chain] of found) {
    if (at === to) return chain;
    const p = world.people[at]!;
    const next = [...p.parents, ...world.people.filter((c) => c.parents.includes(at)).map((c) => c.id), ...(p.spouse === null ? [] : [p.spouse])];
    for (const n of next) if (!found.has(n)) found.set(n, [...chain, n]);
  }
  return [from, to];
}

/** from から見た to の呼び名。 */
export function nameOf(world: World, from: number, to: number): Name {
  const wrap = (core: Core, kind: Kind, degree?: number, b?: Blood): Name => ({
    ...core,
    short: core.short ?? core.label,
    call: core.call ?? NAME_SAN,
    kind,
    degree,
    relative: kind === 'self' || kind === 'spouse' || (kind === 'blood' && degree! <= 6) || (kind === 'affine' && degree! <= 3),
    blood: b,
  });
  const me = world.people[from]!;
  const t = world.people[to]!;
  if (from === to) return wrap({ label: 'わたし', call: '' }, 'self');
  const own = blood(world, from, to);
  if (own) return wrap(bloodCore(world, from, to, own), 'blood', own.u + own.v, own);
  if (me.spouse === to) {
    const word = by(t.sex, '夫', '妻', '夫か妻');
    return wrap({ label: word, yomi: by(t.sex, 'おっと', 'つま', ''), formal: '配偶者（はいぐうしゃ）', call: '呼び方は、ふたりの決めたとおりで。' }, 'spouse');
  }
  if (t.spouse !== null) {
    const b = blood(world, from, t.spouse);
    if (b) return wrap(spouseOfBloodCore(world, from, to, t.spouse, b), 'affine', b.u + b.v);
  }
  if (me.spouse !== null) {
    const b = blood(world, me.spouse, to);
    if (b) return wrap(bloodOfSpouseCore(world, to, me.spouse, b), 'affine', b.u + b.v);
  }
  const far = farCore(world, from, to);
  if (far) return wrap(far, 'none');
  // 呼び名のある人のところで区切って、「○○の△△」と言う。
  const way = route(world, from, to);
  for (let k = way.length - 2; k > 0; k--) {
    const mid = way[k]!;
    const head = blood(world, from, mid) || me.spouse === mid ? nameOf(world, from, mid) : null;
    if (!head) continue;
    const tail = nameOf(world, mid, to);
    return wrap({ label: `${head.short}の${tail.short}`, noName: true, call: NAME_SAN }, 'none');
  }
  return wrap({ label: 'とおい親せき', noName: true, call: NAME_SAN }, 'none');
}

/** 「何親等」の言い方。 */
export function degreeText(n: Name): string {
  if (n.kind === 'self') return '';
  if (n.kind === 'spouse') return '配偶者（親等は数えません）';
  if (n.kind === 'none') return '法律の上の親族ではありません';
  const kind = n.kind === 'blood' ? '血族' : '姻族';
  return `${kind}${n.degree}親等${n.relative ? '' : '（法律の上の親族には入りません）'}`;
}

/** 同じ先祖から受けついだ分の、平均の割合（0〜1）。血がつながらなければ null。 */
export function shared(n: Name): number | null {
  const b = n.blood;
  if (!b || n.kind !== 'blood') return null;
  // きょうだいから先は、先祖が夫婦2人なので、2倍になる。
  return b.u === 0 || b.v === 0 ? 0.5 ** (b.u + b.v) : 0.5 ** (b.u + b.v - 1);
}
export function percent(share: number): string {
  const p = share * 100;
  return `${p >= 10 ? Math.round(p * 10) / 10 : Number(p.toPrecision(2))}%`;
}

const PAIR = (n: number): string => ['', '父と母', '祖父母', '曾祖父母', '高祖父母'][n] ?? `${n}代前の先祖の夫婦`;
/** どこで血がつながるか。 */
export function meetText(world: World, n: Name): string {
  if (n.kind === 'self') return '';
  if (n.kind !== 'blood') return n.kind === 'spouse' || n.kind === 'affine' ? '血はつながっていません。結婚でできた関係です。' : '血はつながっていません。';
  const { u, v, up } = n.blood!;
  if (u === 0) return 'わたしから、まっすぐ下の子孫です。';
  if (v === 0) return 'わたしの、まっすぐ上の先祖です。';
  if (u === 1 && v === 1) return '父と母が同じです。';
  const side = u >= 2 ? by(world.people[up[1]!]!.sex, '父方の', '母方の', '') : '';
  return u === v ? `${side}${PAIR(u)}が同じです。` : `わたしの${side}${PAIR(u)}が、その人の${PAIR(v)}です。`;
}

/** 押した順の言葉（「母の兄の息子」）。 */
export const pathWords = (path: readonly Step[]): string => path.map((s) => STEP_WORD[s]).join('の');

export interface Answer {
  world: World;
  name: Name;
  /** その人から見たわたし。 */
  back: Name;
  /** 「わたし自身のこともあります」など。 */
  note: string;
}
export function answer(path: readonly Step[], me: Sex = null): Answer {
  const world = build(path, me);
  const here = world.walk.at(-1)!;
  const self = world.walk[0]!;
  const name = nameOf(world, self, here);
  const notes: string[] = [];
  const same = maybeSame(world);
  if (same.length > 0) {
    const who = [...new Set(same.map((id) => (id === self ? 'わたし自身' : nameOf(world, self, id).short)))];
    notes.push(`${who.join('や')}のこともあります。`);
  }
  if (world.remarry.has(here) && here !== self) notes.push(`${nameOf(world, self, world.walk.at(-2)!).short}の再婚相手なら、べつの人です。`);
  if (world.orMe.has(here)) name.label = `わたしか、${name.label}`;
  return { world, name, back: nameOf(world, here, self), note: notes.join('') };
}

/** URL の # に入れる形: `p=m,a,s`（わたしの性別を決めていれば `&me=f`）。 */
export function writeHash(path: readonly Step[], me: Sex): string {
  const parts = [...(path.length > 0 ? [`p=${path.join(',')}`] : []), ...(me ? [`me=${me}`] : [])];
  return parts.length > 0 ? `#${parts.join('&')}` : '';
}
export function readHash(hash: string): { path: Step[]; me: Sex } {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const me = q.get('me');
  const steps = (q.get('p') ?? '').split(',').filter((s): s is Step => (STEPS as readonly string[]).includes(s));
  const sex: Sex = me === 'm' || me === 'f' ? me : null;
  return { path: build(steps, sex).path, me: sex };
}

/** 送る文。 */
export function shareText(a: Answer): string {
  const { name, world } = a;
  if (name.kind === 'self') return 'あの人、わたしの何にあたる？を、家系図でたしかめられます。';
  const formal = name.kind === 'blood' ? name.formal?.split(/[（。]/)[0] : undefined;
  const extra = [formal, degreeText(name)].filter(Boolean).join('・');
  const way = pathWords(world.path);
  return way === name.label ? `この人は、わたしの${way}（${extra}）` : `わたしの${way}は、「${name.label}」（${extra}）`;
}

export const QUICK: readonly { label: string; path: Step[] }[] = [
  { label: 'いとこの子', path: ['m', 'a', 's', 'd'] },
  { label: 'おばあちゃんの妹', path: ['f', 'm', 'i'] },
  { label: 'はとこって、だれ？', path: ['m', 'm', 'i', 'd', 's'] },
];
