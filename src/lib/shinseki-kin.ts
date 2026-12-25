import type { Step } from './shinseki';

/**
 * Single relatives with a page of their own (/tools/shinseki/<slug>/), for whoever looks up just that one. The title is what people type.
 * `ways` are all the ways that end at such a person; the first is the one the family tree opens with.
 * `answer` opens the page, `call` is how to speak to them, `also` what is easily mixed up.
 */
export interface Kin {
  slug: string;
  who: string;
  title: string;
  answer: string;
  call: string;
  also: string[];
  ways: { who: string; path: readonly Step[] }[];
}
export const KIN: readonly Kin[] = [
  {
    slug: 'itoko-no-ko',
    who: 'いとこの子',
    title: 'いとこの子の呼び方は？ 何親等？',
    answer: 'いとこの子は5親等です。ふだんは「いとこの子」でじゅうぶん通じます。言葉としては「いとこちがい」、男の子なら「いとこおい」（漢字で従甥）、女の子なら「いとこめい」（従姪）といいます。',
    call: '本人を呼ぶときは名前に「くん」「ちゃん」を付けるのがふつうです。',
    also: ['わたしの子といとこの子は、おたがいに「はとこ（またいとこ）」です。', '相手から見ると、わたしは「父か母のいとこ」です。「おじさん」「おばさん」と呼ばれることが多いです。'],
    ways: [
      { who: 'いとこの娘', path: ['m', 'a', 's', 'd'] },
      { who: 'いとこの息子', path: ['m', 'a', 's', 's'] },
    ],
  },
  {
    slug: 'hatoko',
    who: 'はとこ',
    title: 'はとこってだれ？ 何親等？ またいとこ・いとことのちがい',
    answer: 'はとこは親どうしがいとこの間がらです。6親等で、「またいとこ」も同じ人のことです。わたしと同じ曾祖父母（ひいおじいさんとひいおばあさん）がいます。',
    call: '本人を呼ぶときは名前に「さん」を付ければ失礼になりません。年が近ければ名前で呼びあう人も多いです。',
    also: ['いとこは4親等で、同じ祖父母がいます。はとこは1つ上の代でつながります。', 'いとこの子は、はとこではありません。わたしから見て5親等の「いとこちがい」です。', '日本の法律で親族と呼ぶ血のつながりは6親等までなので、はとこは、そのいちばん外側です。'],
    ways: [
      { who: '祖母の妹の孫息子', path: ['m', 'm', 'i', 'd', 's'] },
      { who: '祖父の弟の孫娘', path: ['f', 'f', 'o', 's', 'd'] },
    ],
  },
  {
    slug: 'sofubo-no-kyoudai',
    who: '祖父母のきょうだい',
    title: '祖父母の兄弟姉妹の呼び方は？ 大おじ・大おば、何親等？',
    answer: 'おじいさんやおばあさんの兄弟は「大おじ（おおおじ）」、姉妹は「大おば（おおおば）」です。4親等です。漢字は、祖父母より年上なら「大伯父・大伯母」、年下なら「大叔父・大叔母」と書きます。',
    call: '本人を呼ぶときは「おじさん」「おばさん」でかまいません。町の名前を付けて「仙台のおじさん」のように呼ぶ家も多いです。',
    also: ['「伯」か「叔」かは、父方か母方かではなく、祖父母より年上か年下かで決まります。', '大おじの子は父か母のいとこです。わたしから見て5親等です。', '相手から見ると、わたしは「又甥（またおい）」か「又姪（まためい）」です。'],
    ways: [
      { who: '祖母の妹', path: ['f', 'm', 'i'] },
      { who: '祖父の兄', path: ['f', 'f', 'a'] },
      { who: '祖父の姉', path: ['m', 'f', 'n'] },
      { who: '祖母の弟', path: ['m', 'm', 'o'] },
    ],
  },
];
