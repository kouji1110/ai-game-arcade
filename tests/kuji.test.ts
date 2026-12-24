import { describe, expect, it } from 'vitest';
import {
  WORDS,
  cleanName,
  draw,
  firstMessage,
  inviteHash,
  inviteMessage,
  makeSecret,
  makeSecureSecret,
  parseMessages,
  readInvite,
  sealCode,
  secondMessage,
} from '../src/lib/kuji';
import { amida, way } from '../src/lib/kuji-amida';

const TOPIC = '年末の大掃除 1番がお風呂';

async function person(name: string, secret: string) {
  const code = await sealCode(TOPIC, name, secret);
  return { name, code, secret };
}

describe('words and secrets', () => {
  it('has 256 different words', () => {
    expect(WORDS.length).toBe(256);
    expect(new Set(WORDS).size).toBe(256);
  });
  it('makes a secret of three words and four digits', () => {
    let n = 0;
    const s = makeSecret(() => [0, 0.5, 0.999, 0.0042][n++]);
    expect(s).toMatch(/^[^-]+-[^-]+-[^-]+-0042$/);
    expect(s.startsWith(`${WORDS[0]}-${WORDS[128]}-${WORDS[255]}`)).toBe(true);
    expect(makeSecureSecret()).toMatch(/^[^-]+-[^-]+-[^-]+-\d{4}$/);
  });
});

describe('sealCode', () => {
  it('is stable and depends on topic, name and secret', async () => {
    const a = await sealCode(TOPIC, 'たろう', 'さくら-ふね-かさ-0001');
    expect(a).toMatch(/^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
    expect(await sealCode(` ${TOPIC} `, 'たろう', 'さくら-ふね-かさ-0001')).toBe(a);
    expect(await sealCode(TOPIC, 'はなこ', 'さくら-ふね-かさ-0001')).not.toBe(a);
    expect(await sealCode('ちがうお題', 'たろう', 'さくら-ふね-かさ-0001')).not.toBe(a);
    expect(await sealCode(TOPIC, 'たろう', 'さくら-ふね-かさ-0002')).not.toBe(a);
  });
  it('cleans names so they fit in one message', () => {
    expect(cleanName(' 山田 太郎 ')).toBe('山田太郎');
    expect(cleanName('Ｔａｒｏ')).toBe('Taro');
    expect([...cleanName('あ'.repeat(30))].length).toBe(20);
  });
});

describe('parseMessages', () => {
  it('picks the lines out of a pasted chat and joins both rounds', async () => {
    const t = await person('たろう', 'くま-ねこ-いぬ-1111');
    const h = await person('はなこ', 'そら-うみ-やま-2222');
    const chat = [
      '12:01 たろう ' + firstMessage(t.name, t.code),
      '12:02 はなこ ' + firstMessage(h.name, h.code),
      'ほか おなかすいた',
      '12:05 たろう ' + secondMessage(t.name, t.code, t.secret),
    ].join('\n');
    expect(parseMessages(chat)).toEqual([
      { name: 'たろう', code: t.code, secret: t.secret },
      { name: 'はなこ', code: h.code, secret: undefined },
    ]);
  });
  it('keeps the first code when someone sends a different one later', async () => {
    const a = await person('じろう', 'くま-ねこ-いぬ-1111');
    const b = await person('じろう', 'くま-ねこ-いぬ-9999');
    const out = parseMessages(`${firstMessage('じろう', a.code)}\n${secondMessage('じろう', b.code, b.secret)}`);
    expect(out).toEqual([{ name: 'じろう', code: a.code, secret: undefined }]);
  });
  it('reads codes typed with full-width letters', async () => {
    const a = await person('みき', 'くま-ねこ-いぬ-1234');
    const wide = secondMessage('みき', a.code, a.secret).replace(/[A-Z0-9-]/g, (c) =>
      String.fromCharCode(c.charCodeAt(0) + 0xfee0),
    );
    expect(parseMessages(wide)).toEqual([a]);
  });
});

describe('draw', () => {
  it('waits until everyone has shown a matching secret', async () => {
    const t = await person('たろう', 'くま-ねこ-いぬ-1111');
    const h = await person('はなこ', 'そら-うみ-やま-2222');
    const waiting = await draw(TOPIC, [t, { ...h, secret: undefined }]);
    expect(waiting.order).toBeUndefined();
    expect(waiting.checked.map((c) => c.status)).toEqual(['ok', 'waiting']);
    const lied = await draw(TOPIC, [t, { ...h, secret: 'そら-うみ-やま-3333' }]);
    expect(lied.order).toBeUndefined();
    expect(lied.checked[1].status).toBe('mismatch');
    expect((await draw(TOPIC, [t])).order).toBeUndefined();
  });
  it('gives the same order to everyone, whatever order the lines came in', async () => {
    const ps = await Promise.all([
      person('たろう', 'くま-ねこ-いぬ-1111'),
      person('はなこ', 'そら-うみ-やま-2222'),
      person('じろう', 'つき-ほし-にじ-3333'),
    ]);
    const a = await draw(TOPIC, ps);
    const b = await draw(TOPIC, ps.toReversed());
    expect(a.order).toEqual(b.order);
    expect(a.order?.toSorted()).toEqual(['じろう', 'たろう', 'はなこ']);
    // Codes people have already sent must go on opening, and give the same order.
    expect(ps.map((p) => p.code)).toEqual(['5TKY-4C3S', 'TP7W-AE8K', 'DVAJ-X82H']);
    expect(a.order).toEqual(['じろう', 'たろう', 'はなこ']);
  });
  it('changes the order when any one secret changes', async () => {
    const base = await Promise.all(
      ['あ', 'い', 'う', 'え', 'お', 'か'].map((n, i) => person(n, `くま-ねこ-いぬ-${1000 + i}`)),
    );
    const first = (await draw(TOPIC, base)).order!.join();
    const seen = new Set([first]);
    for (let i = 0; i < 8; i++) {
      const other = await person('か', `くま-ねこ-いぬ-${2000 + i}`);
      seen.add((await draw(TOPIC, [...base.slice(0, 5), other])).order!.join());
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe('the invitation', () => {
  it('carries the topic and the lock of who invites, and is not taken for a lock itself', () => {
    const from = { name: 'じいじ', code: 'AB2C-9XYZ' };
    expect(readInvite(`#${inviteHash(` ${TOPIC}🎍 `, from)}`)).toEqual({ topic: `${TOPIC}🎍`, from });
    expect(readInvite(`#${inviteHash(TOPIC)}`)).toEqual({ topic: TOPIC });
    for (const bad of ['', '#t=', '#t=%%', '#t=_w', '#t=5bm0&l=5bm0.AB2C', `#${inviteHash('あ'.repeat(81))}`]) expect(readInvite(bad)).toBeUndefined();
    expect(parseMessages(inviteMessage(TOPIC, 'https://example.com/', from))).toEqual([]);
  });
});

describe('amida', () => {
  it('leads everybody to the number that was drawn, and no two rungs touch', () => {
    for (let n = 2; n <= 16; n++)
      for (let k = 0; k < 12; k++) {
        const names = Array.from({ length: n }, (_, i) => `人${i}`);
        const order = names.map((x, i) => ({ x, i: (i * 7 + k * k * 3 + ((i * k) % 5)) % 17 })).toSorted((a, b) => a.i - b.i).map((o) => o.x);
        const rungs = amida(names, order);
        names.forEach((name, c) => expect(way(rungs, c).at(-1)![0]).toBe(order.indexOf(name)));
        rungs.forEach((r, i) => {
          for (const s of rungs.slice(i + 1)) if (Math.abs(r.at - s.at) <= 1) expect(Math.abs(r.y - s.y)).toBeGreaterThan(0.004);
        });
        expect(amida(names, order)).toEqual(rungs);
      }
  });
});
