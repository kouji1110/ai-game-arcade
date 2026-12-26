#!/usr/bin/env python3
"""いらない読点を取る（訪問者の伝言17、2026-12-25）。

    pip install janome
    python3 scripts/touten.py [--write] [--show N] FILE...

短い言葉と助詞のあとの読点（「画面を、とじる」「待合室のすみに、すわる」）を取る。文を
品詞に分けて決めるので、並べる読点（A、B、C）、文と文のあいだの読点（「〜ので、」「〜したら、」）、
呼びかけや返事のあとの読点は残る。作品の題の中の読点には触らない。何度かけても同じ結果になる。
"""
import functools, glob, json, re, sys
from multiprocessing import Pool
from janome.tokenizer import Tokenizer

TOK = Tokenizer()
KEEP = '\ue000'

def titles():
    out = set()
    for f in glob.glob('public/play/*/game.json') + glob.glob('public/art/*/work.json'):
        out.add(json.load(open(f)).get('title', ''))
    for f in glob.glob('src/content/stories/*.md') + glob.glob('src/content/mysteries/*.md'):
        m = re.search(r'^title:\s*(.+)$', open(f).read(), re.M)
        if m: out.add(m[1].strip().strip('"\''))
    # 道具・実験室・だまし絵・図鑑・一生の場面・ラジオの題（title: '…'）
    for f in glob.glob('src/lib/**/*.ts', recursive=True) + glob.glob('src/data/uso/*.ts') + glob.glob('src/pages/tools/*.astro'):
        out.update(m[2] for m in re.finditer(r"\btitle[:=]\s*(['\"`])(.*?)\1", open(f).read()))
    for f in glob.glob('src/content/lives/*/*.md'):
        m = re.search(r'^title:\s*(.+)$', open(f).read(), re.M)
        if m: out.add(m[1].strip().strip('"\''))
    # 道具が取って読みにくくなり、手で戻した所（1行に1つ。読んで気づいたら足す）
    out.update(l.strip() for l in open('scripts/touten-keep.txt'))
    return sorted((t for t in out if '、' in t and '${' not in t), key=len, reverse=True)

TAG = r'</?(?:b|i|span|strong|em|a|small|rt|rb|ruby)\b[^<>\n]*>|\{\{[^{}\n]*\}\}|\$?\{[^{}\n"、。]*\}'
RUN = re.compile(r'(?:' + TAG + r'|[ぁ-んァ-ヶー一-龠々〆0-9０-９a-zA-Z、（）()％%・／ 　…―—〜～×＋−.,-])+')
STRIP = re.compile(TAG)
HIRA = re.compile(r'[ぁ-んー]')
def size(s): return len(re.findall(r'[ぁ-んァ-ヶー一-龠々0-9a-zA-Z]', s))

def kind(c): return 'h' if 'ぁ' <= c <= 'ん' else 'k' if 'ァ' <= c <= 'ヶ' or c == 'ー' else 'c' if '一' <= c <= '龠' or c == '々' else 'o'

def hira_run(left, right):
    a = re.search(r'[ぁ-んー]*$', left)[0]; b = re.match(r'[ぁ-んー]*', right)[0]
    return len(a) + min(len(b), 6)

def quoted(t):
    return bool(re.match(r'(は|が|を|に|と|も|の)(?![ぁ-ん])', t) or re.match(r'(という|は、|に、|を、|と、)', t))

def limit(pos, surf, L, first):
    p = pos.split(',')
    if p[0] == '助詞':
        if p[1] == '格助詞' or p[1] == '連体化' or p[1] == '副詞化':
            if surf == 'を': return 30
            if surf in ('に', 'へ', 'で', 'の'): return 24
            if surf == 'が': return 22
            if surf in ('と', 'から', 'より'): return 18
            return 14
        if p[1] == '係助詞': return 18
        if p[1] == '副助詞': return 16
        if p[1] == '接続助詞' and surf in ('て', 'で'): return 13
        return 0
    if p[0] == '副詞': return 16
    if p[0] == '接続詞' and not first: return 16
    return 0

def fix_run(run, after=''):
    if '、' not in run: return run
    marks = [m.group(0) for m in STRIP.finditer(run)]
    parts = run.split('、')
    # かっこの中・タグの中の読点は、そのままに
    if any(STRIP.search(p) is None and ('{' in p or '<' in p) for p in parts): return run
    plain = [STRIP.sub(lambda m: '' if m[0].startswith('<') else 'これ', p) for p in parts]
    total = sum(map(size, plain)); n = len(parts) - 1
    loose = 1.35 if n >= 2 and total / (n + 1) < 10 else 1.0
    # 1つずつ「取ってよいか」と「つなげてよい長さ」を決め、残す数がいちばん少なく、
    # 長さがそろう分けかたを選ぶ
    caps = [cap(plain, i) * loose for i in range(1, len(parts))]
    if not any(caps): return run
    sizes = [size(p) for p in plain]
    # 「短い話は3冊に、長い話の「○○」は」: かぎかっこの中も、つづきの長さのうち
    if after in ('「', '『') and not plain[-2].endswith('を'): sizes[-1] += 18
    m = len(parts)
    best = [(0, None)] + [None] * m
    for j in range(1, m + 1):
        for i in range(j):
            if best[i] is None: continue
            total = sum(sizes[i:j])
            if any(total > c for c in caps[i:j - 1]): continue
            cost = best[i][0] + 1000 + total * total
            if best[j] is None or cost < best[j][0]: best[j] = (cost, i)
    cuts = []; j = m
    while j: cuts.append(j); j = best[j][1]
    out = parts[0]
    for i in range(1, m): out += ('、' if i in cuts else '') + parts[i]
    return out

@functools.lru_cache(200000)
def tokens(t): return [(x.surface, x.part_of_speech) for x in TOK.tokenize(t)]

def cap(plain, i):
    """i つめの読点を取ってよいときの、つながったあとの長さの上限。0 なら残す"""
    hold, right = plain[i - 1], plain[i]
    if not hold.strip() or not right.strip() or kind(right[0]) not in 'hkc' or hold[-1] in '（(…―— 　': return 0
    toks, nxt = tokens(hold), tokens(right); surf, pos = toks[-1]; last = i + 1 == len(plain)
    lim = limit(pos, surf, 0, len(toks) == 1 and i == 1)
    a, b = hold[-1], right[0]
    if not lim or a == b or (kind(a) in 'kc' and kind(a) == kind(b)): return 0
    if surf != 'を' and hira_run(hold, right) > (7 if surf in ('は', 'も', 'で') else 9): return 0
    if quoted(right) or (not last and quoted(plain[i + 1])): return 0
    if nxt[0][1].split(',')[0] in ('助詞', '助動詞') and hira_run('', right) < 3: return 0
    # 「1人が投稿を、もう1人が返事を」「父が、母が」: 同じ助詞がまた来るのは、並べている
    if surf in ('を', 'が', 'は') and any(t == surf and q.startswith('助詞') for t, q in nxt): return 0
    if surf == 'を' and not last and any(t == 'を' for t, _ in tokens(plain[i + 1])): return 0
    # 「短い話は3冊に、長い話は1冊ずつ」
    if surf in ('に', 'で', 'へ', 'と', 'から') and any(t == 'は' and q.startswith('助詞') for t, q in nxt): return 0
    # 「黒い髪の、かばんを持った人」: つなげると、かかる先が変わる
    if surf == 'の' and any(q.startswith(('動詞', '助詞,格')) for _, q in nxt): return 0
    if surf in ('て', 'で') and pos.startswith('助詞,接続') and not any(q.startswith('動詞') for _, q in nxt): return 0
    if surf in ('も', 'と', 'て', 'で', 'の', 'や', 'か'):
        if nxt[-1][0] == surf: return 0
        if surf in ('も', 'と') and re.search(surf + r'(?![ぁ-ん])', right[:10]): return 0
        if i >= 2 and plain[i - 2].endswith(surf): return 0
    # 取りすぎた読点（第444回に戻した）: 「1段ずつ、棒の1本ずつ」「手ばなせば星に、持っておけば明かりに」「立ち止まって、それからおこった」「大きい人で、名刺を出した」
    if surf == 'ずつ' and 'ずつ' in right: return 0
    if re.search(r'(ば|たら|なら)[^、]', hold) and re.search(r'(ば|たら|なら)[^、]', right): return 0
    if surf in ('て', 'で') and re.match(r'(それ(から|で)|そして|また)', right): return 0
    if surf == 'も' and re.search(r'も(?![ぁ-んー])|も(なく|なり|でき)', right): return 0
    if surf == 'で' and re.search(r'(人|熱|雨|雪|留守|休み|病気)で$', hold): return 0
    if surf == 'に' and hold.endswith(('かわりに', '代わりに')): return 0
    if surf == 'は' and size(hold) <= 1 and i == 1: return 0
    if re.search(r'[てで]から$|について$|として$', hold): return 0
    if surf in ('て', 'で') and pos.startswith('助詞,接続') and not last: return 0
    return lim

COMMENT = re.compile(r'^\s*(//|\*|/\*|<!--|#(?!#))')

def fix(text, code):
    out = []
    block = False
    for line in text.split('\n'):
        if code and (COMMENT.match(line) or re.search(r'''split\(|RegExp|[(=:,&|!]\s*/[^/\n'"`<]*、[^/\n'"`<]*/[gimsuy]*[.,;) ]''', line)): out.append(line); continue
        out.append(RUN.sub(lambda m: fix_run(m[0], line[m.end():m.end() + 1]), line) if '、' in line else line)
    return '\n'.join(out)

def main():
    args = sys.argv[1:]; write = '--write' in args; show = 0
    if '--show' in args: i = args.index('--show'); show = int(args[i+1]); del args[i:i+2]
    args = [a for a in args if a != '--write']
    before = after = 0
    with Pool() as pool: done = pool.map(one, args, chunksize=1)
    for f, src, new in done:
        if new.replace('、', '') != src.replace('、', ''): raise SystemExit(f'{f}: 読点のほかが変わった')
        before += src.count('、'); after += new.count('、')
        if show:
            for a, b in zip(src.split('\n'), new.split('\n')):
                if a != b: print(b.strip()[:show])
        if write and new != src: open(f, 'w').write(new)
    print(f'{len(args)} files: {before} -> {after}', file=sys.stderr)

KEEPERS = titles()
def one(f):
    src = open(f).read(); t = src
    for k in KEEPERS: t = t.replace(k, k.replace('、', KEEP))
    while (n := fix(t, not f.endswith(('.md', '.json')))) != t: t = n
    return f, src, t.replace(KEEP, '、')

if __name__ == '__main__': main()
