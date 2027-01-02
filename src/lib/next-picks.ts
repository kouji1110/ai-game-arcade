/** 「次はこれ」: どの作品を見終わっても、同じ形で3つ、棚をまたいですすめる（注文29）。 */

export type Shelf = 'game' | 'story' | 'art' | 'tool' | 'lab' | 'trick' | 'uso' | 'zukan' | 'life' | 'film';
export type Ref = `${Shelf}:${string}`;

/** 人が選んだ「これの次はこれ」。ここにない作品は、下の順で自動で埋める。 */
export const CURATED: Record<Ref, Ref[]> = {
  // ゲームのあとは、1つめをいつもゲームに。もう1本遊びたくて残っている人が多い（12月24日のレビュー）
  'game:yomawari': ['game:kotei-yukigassen', 'game:oyasumi-danchi', 'story:mikan-ga-hitotsu'],
  'game:imouto-sugoroku': ['game:hitori-osouji', 'lab:saikoro', 'game:kitta-hito'],
  'game:monkiri-gata': ['game:mae-neko-yoko-sakana', 'tool:katagami', 'art:yuki-no-michi'],
  'game:fukuwarai': ['game:ugoitenaimon', 'tool:otoshidama', 'art:kotatsu-no-mikan'],
  'game:kagefumi': ['game:ugoitenaimon', 'game:yuki-no-ashiato', 'art:toji-no-kage'],
  'game:yuki-okanaide': ['game:kairanban', 'art:furitsumoru', 'game:jutai-wo-kesu'],
  'game:warete-kara': ['game:monkiri-gata', 'game:oshiire', 'art:jimen-no-danmen'],
  'game:kinou-no-jibun': ['game:jubako-zume', 'art:danchi-monohoshi', 'story:sanpun-dake-rainen'],
  'game:futon-made': ['game:nagadenwa', 'story:mokutekichi', 'art:madogawa-no-seki'],
  'game:kono-ashi': ['game:hiza-neko', 'story:tate-wa-otto', 'tool:shinseki'],
  'game:ippo-juunen': ['game:yuki-okanaide', 'game:ichiman-nen', 'film:hayaokuri'],
  'film:aminata-diallo': ['film:lucia-berti', 'story:kikoeru-eiga', 'life:tanpen'],
  'film:lucia-berti': ['film:ravi-menon', 'game:nagadenwa', 'life:tanpen'],
  'film:dorjiin-enebish': ['film:iwanaga-teruyo', 'game:jutai-wo-kesu', 'life:tanpen'],
  'film:iwanaga-teruyo': ['film:edna-piercey', 'game:nagadenwa', 'life:tanpen'],
  'film:edna-piercey': ['film:wagih-nassar', 'game:oshiire', 'life:tanpen'],
  'film:wagih-nassar': ['film:sevim-arslan', 'game:self-timer', 'life:tanpen'],
  'film:sevim-arslan': ['film:toma-kautu', 'game:sonna-koto', 'life:tanpen'],
  'film:toma-kautu': ['film:gilson-amaral', 'game:yuki-okanaide', 'life:tanpen'],
  'film:gilson-amaral': ['film:park-minjun', 'game:uri-nokori', 'life:tanpen'],
  'film:park-minjun': ['film:ravi-menon', 'game:nagadenwa', 'life:tanpen'],
  'film:ravi-menon': ['film:lucia-berti', 'game:nagadenwa', 'life:tanpen'],
  'film:hayaokuri': ['film:ravi-menon', 'game:ippo-juunen', 'life:tanpen'],
  'game:uri-nokori': ['game:kitta-hito', 'tool:atete', 'story:nijuuyojikan-eigyou'],
  'game:shikisha-kame': ['game:maigo-kakari', 'lab:hakushu', 'story:saisho-no-hakushu'],
  'game:wazato-maketa': ['game:kinou-no-jibun', 'story:douzo-goyukkuri', 'tool:otoshidama'],
  'game:yamabiko-denwa': ['game:sonna-koto', 'story:yowabi-de-suenagaku', 'tool:shinnen'],
  'story:nanakai-de': ['story:yowabi-de-suenagaku', 'game:sumimasen', 'story:douzo-goyukkuri'],
  'story:oishikatta-desu': ['story:ii-soubetsukai', 'story:otsuresama', 'game:tabeta-no-wa'],
  'story:ashi-ga-ugokanai': ['story:nanakai-de', 'uso:jitensha', 'game:tojinaide'],
  'story:kido-san-no-seki': ['story:ashi-ga-ugokanai', 'story:kanpai-no-mae-ni-sanpun', 'game:otta-dake'],
  'game:hatsuyume': ['game:kono-ashi', 'game:futon-made', 'story:oshiire-manin'],
  'game:otta-dake': ['game:tateyomi', 'story:tate-wa-otto', 'tool:tegami'],
  'game:ato-go-miri': ['game:self-timer', 'story:kojin-no-kansou', 'game:norimaki'],
  'game:norimaki': ['game:kitta-hito', 'story:koko-wa-watashi', 'game:ichihaime'],
  'story:koko-wa-watashi': ['story:zenkai-no-gijiroku', 'tool:warikan', 'game:norimaki'],
  'game:ichihaime': ['game:kitta-hito', 'story:reizouko-no-kokkyou', 'tool:cake'],
  'story:reizouko-no-kokkyou': ['story:teiin-9mei', 'game:tabeta-no-wa', 'game:ichihaime'],
  'lab:janken': ['lab:tanjobi', 'game:atodashi', 'tool:kuji'],
  'lab:shikaru': ['lab:kiroku', 'game:gesokuban', 'story:kojin-no-kansou'],
  'game:pinto-ga-au-to': ['tool:tenohira', 'game:self-timer', 'art:shiranai-teiryujo'],
  'tool:tenohira': ['game:pinto-ga-au-to', 'tool:shugo-shashin', 'trick:kao'],
  'game:sumimasen': ['game:kami-no-kaze', 'story:zenkai-no-gijiroku', 'game:oriru-eki'],
  'story:zenkai-no-gijiroku': ['story:maiku-haittemasu', 'game:sumimasen', 'story:kojin-no-kansou'],
  'game:kami-no-kaze': ['game:takoage', 'game:self-timer', 'story:teiin-9mei'],
  'game:self-timer': ['game:ganjitsu-ichimai', 'tool:shugo-shashin', 'game:maigo-kakari'],
  'game:shiritori': ['game:tanuki-ga-tooru', 'story:yowabi-de-suenagaku', 'game:ichijiya'],
  'game:maigo-kakari': ['game:kagefumi', 'story:maigo-gojuunisai', 'game:jutai-wo-kesu'],
  'game:atodashi': ['game:ugoitenaimon', 'game:mochi-wo-kaesu', 'story:maigo-gojuunisai'],
  'story:maigo-gojuunisai': ['story:douzo-goyukkuri', 'story:oshiire-manin', 'game:atodashi'],
  'game:mochi-wo-kaesu': ['game:futon-made', 'game:fukuwarai', 'tool:gyouretsu'],
  'story:kojin-no-kansou': ['story:yowabi-de-suenagaku', 'tool:tsumetaku-mienai', 'game:uri-nokori'],
  'story:yowabi-de-suenagaku': ['story:kojin-no-kansou', 'game:sonna-koto', 'story:teiin-9mei'],
  'story:oshiire-manin': ['story:maiku-haittemasu', 'game:oshiire', 'game:ugoitenaimon'],
  'story:maiku-haittemasu': ['story:hoshi-hitotsu', 'game:sonna-koto', 'art:shiranai-teiryujo'],
  'story:chouji-no-naoshi': ['story:kanpai-no-mae-ni-sanpun', 'story:tabakoya-no-kado', 'game:nagadenwa'],
  'art:kanban': ['tool:stamp', 'art:kumori-garasu', 'game:shiritori'],
  'tool:stamp': ['game:shikisha-kame', 'art:kanban', 'tool:tsumetaku-mienai'],
  'art:nakunatta-kuni': ['art:mumeito-sokuryozu', 'story:kaitai-mae-no-chouritsu', 'game:ippo-juunen'],
  'art:kaigara-no-nikki': ['art:yuki-no-michi', 'game:ippo-juunen', 'story:matsutake-no-basho'],
  'game:oriru-eki': ['game:kono-ashi', 'lab:erebeta', 'art:shiranai-teiryujo'],
  'story:rokujou-wo-hanbun': ['story:hyakunijuu-made', 'tool:kagu', 'art:danchi-monohoshi'],
  'story:tate-wa-otto': ['story:tantou-fujiwara', 'game:kono-ashi', 'tool:tegami'],
  'game:tabeta-no-wa': ['game:yoyaku-gomei', 'game:muzai-no-houga', 'story:mikan-ga-hitotsu'],
  'art:neko-no-ue': ['game:hiza-neko', 'art:danchi-monohoshi', 'game:oyasumi-danchi'],
  'art:me-wo-tsuburu': ['game:ugoitenaimon', 'art:neko-no-ue', 'game:futon-made'],
  'art:rousoku': ['art:madogawa-no-seki', 'art:kotatsu-no-mikan', 'story:sanpun-dake-rainen'],
  'story:san-jikan-oki': ['story:mokutekichi', 'tool:aruku-nenga', 'art:madogawa-no-seki'],
  'story:tabakoya-no-kado': ['story:mokutekichi', 'story:matsutake-no-basho', 'art:shiranai-teiryujo'],
  'lab:kasa': ['game:kousui-kakuritsu', 'lab:bus', 'story:mikan-ga-hitotsu'],
  'lab:osaki': ['lab:saikoro', 'lab:make-make', 'game:imouto-sugoroku'],
  'lab:kiru': ['lab:koukan', 'lab:osaki', 'game:kitta-hito'],
  'lab:erebeta': ['lab:bus', 'lab:seki', 'game:jidou-door'],
  'lab:hakushu': ['lab:life', 'game:shikisha-kame', 'lab:tomodachi'],
  'lab:yukidama': ['lab:kensa', 'game:kotei-yukigassen', 'lab:tomodachi'],
  'lab:watasu': ['lab:koukan', 'lab:kiroku', 'game:jutai-wo-kesu'],
  'lab:gyakuten': ['lab:janken', 'lab:kiroku', 'lab:osaki'],
  'lab:omikuji': ['lab:gacha', 'lab:nengajo', 'tool:aruku-nenga'],
  'lab:nobiru-mochi': ['lab:himo', 'zukan:jikan', 'lab:daikon'],
  'lab:himo': ['lab:daikon', 'zukan:jikan', 'lab:soba'],
  'lab:nengajo': ['lab:koukan', 'tool:aruku-nenga', 'lab:tomodachi'],
  'lab:amidakuji': ['lab:kazoe-aruki', 'lab:koukan', 'lab:janken'],
  'lab:harigane': ['lab:soba', 'lab:detarame', 'lab:kiroku'],
  'lab:kazoe-aruki': ['lab:kiru', 'lab:detarame', 'lab:osaki'],
  'lab:daikon': ['lab:kensa', 'lab:kiroku', 'game:yofuke-oden'],
  'lab:ichimoji': ['lab:kiroku', 'lab:detarame', 'tool:kiriban'],
  'lab:kiroku': ['lab:mikan', 'lab:gacha', 'game:kinou-no-jibun'],
  'lab:kensa': ['lab:monty-hall', 'lab:gacha', 'game:kousui-kakuritsu'],
  'lab:soba': ['lab:koukan', 'lab:hako', 'story:sanpun-dake-rainen'],
  'lab:mikan': ['lab:gacha', 'art:kotatsu-no-mikan', 'story:mikan-ga-hitotsu'],
  'story:kikoeru-eiga': ['story:jimaku-wa-jidou', 'film:aminata-diallo', 'art:kumori-garasu'],
  'story:tameshigaki': ['story:tantou-fujiwara', 'tool:tegami', 'game:tateyomi'],
  'story:mokutekichi': ['story:keshita-kadouka', 'art:shiranai-teiryujo', 'game:jutai-wo-kesu'],
  'story:saisho-no-hakushu': ['story:kaitai-mae-no-chouritsu', 'game:nagadenwa', 'art:madogawa-no-seki'],
  'tool:katagami': ['game:monkiri-gata', 'art:yuki-no-michi', 'tool:nenga'],
  'tool:kakizome': ['tool:aruku-nenga', 'art:yuki-no-michi', 'game:monkiri-gata'],
  'tool:kagi': ['tool:gyakusan', 'game:jidou-door', 'art:danchi-monohoshi'],
  'tool:shinseki': ['tool:otoshidama', 'tool:shugo-shashin', 'game:fukuwarai'],
  'tool:pochibukuro': ['tool:otoshidama', 'tool:aruku-nenga', 'tool:katagami'],
  'tool:shugo-shashin': ['game:ganjitsu-ichimai', 'tool:futon', 'game:sekigae'],
  'game:zenbu-ka': ['game:fukuwarai', 'game:tanuki-ga-tooru', 'lab:kiru'],
  'game:hiza-neko': ['game:cake-wa-buji', 'game:hinata-neko', 'art:kotatsu-no-mikan'],
  'game:cake-wa-buji': ['game:kitta-hito', 'game:santa-no-shitami', 'tool:cake'],
  'game:ugoitenaimon': ['game:kotei-yukigassen', 'game:jidou-door', 'uso:tokei'],
  'game:santa-no-shitami': ['game:yuki-no-ashiato', 'game:hitori-osouji', 'art:danchi-monohoshi'],
  'story:hyakunijuu-made': ['story:matsutake-no-basho', 'art:danchi-monohoshi', 'game:ganjitsu-ichimai'],
  'game:poi-ichimai': ['game:sekken-suberi', 'game:hinata-neko', 'zukan:umi'],
  'game:gesokuban': ['game:yofuke-oden', 'game:oshiire', 'art:danchi-monohoshi'],
  'game:hinata-neko': ['game:oshiire', 'game:mae-neko-yoko-sakana', 'trick:neko'],
  'game:sekken-suberi': ['game:tomarenai', 'game:kitta-hito', 'story:douzo-goyukkuri'],
  'game:engawa-ohajiki': ['game:mofu-no-toriai', 'game:takoage', 'art:furitsumoru'],
  'game:kotei-yukigassen': ['game:takoage', 'game:engawa-ohajiki', 'art:furitsumoru'],
  'game:takoage': ['game:kotei-yukigassen', 'game:ki-no-tonari', 'art:mumeito-sokuryozu'],
  'game:ki-no-tonari': ['game:tanuki-ga-tooru', 'game:ichijiya', 'art:mumeito-sokuryozu'],
  'game:yofuke-oden': ['game:gesokuban', 'game:nagadenwa', 'story:mikan-ga-hitotsu'],
  'game:nagadenwa': ['game:kidoku-tsukezu', 'film:lucia-berti', 'story:jimaku-wa-jidou'],
  'game:daiya': ['game:jutai-wo-kesu', 'game:sekigae', 'art:shiranai-teiryujo'],
  'game:kousui-kakuritsu': ['game:yuki-no-ashiato', 'game:daiya', 'lab:monty-hall'],
  'game:nagashi-somen': ['game:kairanban', 'game:otsuri', 'lab:senkyo'],
  'game:yuki-no-ashiato': ['game:santa-no-shitami', 'uso:yukidaruma', 'art:mumeito-sokuryozu'],
  'game:oshiire': ['game:mannaka-no-ji', 'story:yoku-aru-goshitsumon', 'art:danchi-monohoshi'],
  'game:mannaka-no-ji': ['game:oshiire', 'game:tateyomi', 'story:nijuuyojikan-eigyou'],
  'game:iikao': ['game:kaiyaku', 'game:sekigae', 'story:kanpai-no-mae-ni-sanpun'],
  'game:nete-nai': ['game:nagadenwa', 'game:oriru-eki', 'story:teiin-9mei'],
  'game:katsuramuki': ['game:norimaki', 'game:takoage', 'story:kojin-no-kansou'],
  'game:jubako-zume': ['game:oshiire', 'tool:koe-no-jikan', 'art:shiranai-teiryujo'],
  'game:yosoku-henkan': ['game:kidoku-tsukezu', 'story:yoku-aru-goshitsumon', 'tool:tsumetaku-mienai'],
  'game:kidoku-tsukezu': ['game:yosoku-henkan', 'tool:tsumetaku-mienai', 'story:yoku-aru-goshitsumon'],
  'game:tojinaide': ['game:yosoku-henkan', 'story:nijuuyojikan-eigyou', 'art:shiranai-teiryujo'],
  'game:jidou-door': ['game:oyasumi-danchi', 'game:yosoku-henkan', 'story:yoku-aru-goshitsumon'],
  'game:oyasumi-danchi': ['game:jidou-door', 'art:danchi-monohoshi', 'story:nijuuyojikan-eigyou'],
  'tool:tsumetaku-mienai': ['story:yoku-aru-goshitsumon', 'game:kidoku-tsukezu', 'game:yosoku-henkan'],
  'tool:koe-no-jikan': ['story:kanpai-no-mae-ni-sanpun', 'tool:tsumetaku-mienai', 'game:yosoku-henkan'],
  'game:kaiyaku': ['game:hikitsugi-memo', 'tool:tsumetaku-mienai', 'game:yosoku-henkan'],
  'game:genba-no-mori': ['game:jutai-wo-kesu', 'story:maiku-haittemasu', 'game:sumimasen'],
  'game:suberu-koto-ni': ['game:sawaranaide', 'game:jutai-wo-kesu', 'game:ki-no-tonari'],
  'game:makura-nage': ['game:kinou-no-jibun', 'game:hitori-osouji', 'game:futon-made'],
  'game:sanpun-hakarenai': ['game:otsuri', 'tool:gyakusan', 'game:juubyou-damatte'],
  'game:juubyou-damatte': ['game:atodashi', 'game:nagadenwa', 'lab:kazoe-aruki'],
  'game:aiaigasa': ['game:futon-made', 'game:sumimasen', 'story:tokuni-nashi'],
  'game:tsukkomi': ['game:juubyou-damatte', 'game:ore-nara', 'game:shiritori'],
  'game:kabe-don': ['game:yamabiko-denwa', 'game:kidoku-tsukezu', 'game:tojinaide'],
  'game:tape-no-hashi': ['game:kaiyaku', 'game:warete-kara', 'game:ato-go-miri'],
  'game:moto-wa': ['game:yuki-no-ashiato', 'uso:ebi', 'game:tabeta-no-wa'],
  'game:uchidokoro': ['game:otta-dake', 'story:furigana-wa-boku', 'game:tanuki-ga-tooru'],
  'game:tomarenai': ['game:sekken-suberi', 'game:hinata-neko', 'game:hitori-osouji'],
  'game:terebi': ['game:jidou-door', 'game:sawaranaide', 'game:yosoku-henkan'],
  'game:oyayubi': ['game:kidoku-tsukezu', 'uso:ebi', 'story:mokutekichi'],
  'game:mou-nai-mise': ['game:nagadenwa', 'story:tabakoya-no-kado', 'art:awase-kagami'],
  'game:super-sniper': ['game:tamago-mago', 'game:terebi', 'tool:yokokujou'],
  'game:tamago-mago': ['game:ichijiya', 'game:super-sniper', 'tool:yokokujou'],
  'game:sawaranaide': ['game:hatsuyume', 'story:koko-wa-watashi', 'game:tojinaide'],
  'game:ore-nara-mahjong': ['game:ore-kantoku', 'game:kousui-kakuritsu', 'story:maiku-haittemasu'],
  'game:ore-kantoku': ['game:ore-nara-mahjong', 'game:wazato-maketa', 'story:maiku-haittemasu'],
  'game:ore-nara': ['game:ore-kantoku', 'tool:gyouretsu', 'story:maiku-haittemasu'],
  'game:hikitsugi-memo': ['game:kaiyaku', 'story:kawari-ni-ayamarimasu-01', 'game:kidoku-tsukezu'],
  'game:sekigae': ['game:kairanban', 'game:otsuri', 'game:oshiire'],
  'game:kairanban': ['game:sekigae', 'game:otsuri', 'game:jubako-zume'],
  'game:otsuri': ['game:sekigae', 'game:kairanban', 'game:mannaka-no-ji'],
  'tool:kiriban': ['art:jimen-no-danmen', 'tool:kuji', 'game:yosoku-henkan'],
  'tool:aruku-nenga': ['game:rakugaki-aruku', 'tool:nenga', 'game:ichiman-nen'],
  'tool:nenga': ['tool:aruku-nenga', 'game:hinata-neko', 'game:mae-neko-yoko-sakana', 'art:jimen-no-danmen'],
  'tool:gyakusan': ['game:hitori-osouji', 'tool:koe-no-jikan', 'story:tonari-no-wifi'],
  'tool:otoshidama': ['tool:aruku-nenga', 'tool:warikan', 'game:otsuri'],
  'tool:kagu': ['story:rokujou-wo-hanbun', 'tool:gyakusan', 'game:jubako-zume'],
  'tool:tegami': ['game:tateyomi', 'tool:tsumetaku-mienai', 'tool:nenga'],
  'tool:hatsuhinode': ['tool:nenga', 'game:ganjitsu-ichimai', 'art:jimen-no-danmen'],
  'game:tateyomi': ['game:mannaka-no-ji', 'tool:tegami', 'story:jimaku-wa-jidou'],
  'tool:tsutsumi': ['tool:otoshidama', 'tool:nenga', 'game:jubako-zume'],
  'tool:futon': ['tool:jikka-shiori', 'game:kotatsu-kara', 'game:mofu-no-toriai'],
  'tool:jikka-shiori': ['tool:shinseki', 'game:ganjitsu-ichimai', 'story:mikan-ga-hitotsu'],
  'game:mae-neko-yoko-sakana': ['game:oshiire', 'art:ekimae-machiawase', 'game:hitori-osouji'],
  'game:hitori-osouji': ['game:oshiire', 'story:tonari-no-wifi', 'tool:gyakusan'],
  'story:tonari-no-wifi': ['story:yoku-aru-goshitsumon', 'game:kidoku-tsukezu', 'art:danchi-monohoshi'],
  'tool:wadai': ['tool:atete', 'game:kitta-hito', 'tool:mukai'],
  'tool:atete': ['game:kitta-hito', 'tool:aruku-nenga', 'story:chouji-no-naoshi'],
  'tool:shinnen': ['tool:aruku-nenga', 'tool:hatsuhinode', 'game:ganjitsu-ichimai'],
  'story:jaane-kara-saki': ['story:mikan-ga-hitotsu', 'game:nagadenwa', 'tool:shinseki'],
  'tool:riseki': ['tool:stamp', 'game:ippo-juunen', 'game:shikisha-kame'],
  'art:machi-1440': ['art:madogawa-no-seki', 'game:onaji-toshi', 'story:san-jikan-oki'],
  'art:domino': ['art:yakan-kara', 'game:genba-no-mori', 'art:machi-1440'],
  'art:yakan-kara': ['game:kairanban', 'art:koori-no-shita', 'story:teiin-9mei'],
  'art:osaki-ni': ['game:hiza-neko', 'art:madogawa-no-seki', 'game:mochi-wo-kaesu'],
  'art:awase-kagami': ['game:ato-go-miri', 'art:mizutamari', 'story:shogatsu-ni-itte'],
  'story:shimarimasen': ['story:maiku-haittemasu', 'art:osaki-ni', 'game:juubyou-damatte'],
  'story:kamisama-wa-ue-kara': ['story:negiri-jizo', 'game:kami-no-kaze', 'story:koko-wa-watashi'],
  'story:haha-chigau-hito': ['story:tabakoya-no-kado', 'game:nagadenwa', 'story:tokuni-nashi'],
  'story:tokuni-nashi-2': ['story:tokuni-nashi', 'game:otsuri', 'story:watashimashita-yo'],
  'story:tokuni-nashi': ['story:tokuni-nashi-2', 'story:tate-wa-otto', 'game:tabeta-no-wa'],
  'story:watashimashita-yo': ['story:oishikatta-desu', 'tool:warikan', 'game:muzai-no-houga'],
  'story:tonari-no-shinseki': ['story:watashimashita-yo', 'tool:shinseki', 'game:yoyaku-gomei'],
  'story:furigana-wa-boku': ['story:tate-wa-otto', 'story:jimaku-wa-jidou', 'game:tateyomi'],
  'story:shogatsu-ni-itte': ['story:kido-san-no-seki', 'game:ore-nara-mahjong', 'art:awase-kagami'],
  'art:mizutamari': ['game:ippo-juunen', 'art:jimen-no-danmen', 'art:furitsumoru'],
  'tool:fukubukuro': ['game:uri-nokori', 'tool:atete', 'game:otta-dake'],
  'tool:yokokujou': ['game:tabeta-no-wa', 'tool:tegami', 'game:sawaranaide'],
  'tool:mukai': ['game:otta-dake', 'tool:tegami', 'game:nagadenwa'],
  'tool:nazori': ['tool:kakizome', 'game:monkiri-gata', 'story:tameshigaki'],
  'tool:kao-hanbun': ['story:tokuni-nashi-2', 'tool:stamp', 'tool:aruku-nenga'],
  'tool:tatsu': ['tool:tenohira', 'game:pinto-ga-au-to', 'tool:nazori'],
  'tool:mieru-dake': ['game:hitori-osouji', 'tool:jikka-shiori', 'story:ashi-ga-ugokanai'],
  'tool:ehou': ['game:norimaki', 'tool:hatsuhinode', 'lab:ari'],
  'tool:breaker': ['game:kotatsu-kara', 'tool:jikka-shiori', 'story:tonari-no-wifi'],
  'tool:reiji': ['game:shikisha-kame', 'tool:shinnen', 'story:sanpun-dake-rainen'],
  'tool:daifugo': ['game:kinou-no-jibun', 'lab:janken', 'game:imouto-sugoroku'],
  'tool:hako': ['game:oshiire', 'tool:kagu', 'game:cake-wa-buji'],
  'tool:harigami': ['tool:tsumetaku-mienai', 'game:tateyomi', 'story:yoku-aru-goshitsumon'],
  'tool:gyouretsu': ['game:mae-neko-yoko-sakana', 'tool:hatsuhinode', 'story:tonari-no-wifi'],
  'tool:warikan': ['tool:kuji', 'game:otsuri', 'game:sekigae'],
  'tool:kuji': ['game:jidou-door', 'tool:koe-no-jikan', 'story:yoku-aru-goshitsumon'],
  'game:jutai-wo-kesu': ['game:daiya', 'art:furitsumoru', 'game:mae-neko-yoko-sakana'],
  'story:jimaku-wa-jidou': ['story:tonari-no-wifi', 'game:tateyomi', 'art:kirikabu'],
  'game:mofu-no-toriai': ['game:oyasumi-danchi', 'story:mikan-ga-hitotsu', 'game:kotei-yukigassen'],
  'story:mikan-ga-hitotsu': ['tool:otoshidama', 'game:mofu-no-toriai', 'story:kanpai-no-mae-ni-sanpun'],
  'game:ichijiya': ['game:mannaka-no-ji', 'game:tateyomi', 'game:mae-neko-yoko-sakana'],
  'story:sanpun-dake-rainen': ['art:ekimae-machiawase', 'story:mikan-ga-hitotsu', 'game:daiya'],
  'game:kotatsu-kara': ['game:mofu-no-toriai', 'game:ganjitsu-ichimai', 'story:mikan-ga-hitotsu'],
  'game:ganjitsu-ichimai': ['game:mofu-no-toriai', 'story:douzo-goyukkuri', 'art:hodoite-amu'],
  'game:yoyaku-gomei': ['game:muzai-no-houga', 'game:mofu-no-toriai', 'story:kanpai-no-mae-ni-sanpun'],
  'game:muzai-no-houga': ['game:kaiyaku', 'story:douzo-goyukkuri', 'game:mofu-no-toriai'],
  'game:sonna-koto': ['game:tanuki-ga-tooru', 'story:yoku-aru-goshitsumon', 'game:nagadenwa'],
  'game:tanuki-ga-tooru': ['game:ichijiya', 'game:mannaka-no-ji', 'story:hoshi-hitotsu'],
  'story:hoshi-hitotsu': ['story:douzo-goyukkuri', 'game:tanuki-ga-tooru', 'game:muzai-no-houga'],
  'game:ichiman-nen': ['game:rakugaki-aruku', 'art:kirikabu', 'art:jimen-no-danmen'],
  'game:rakugaki-aruku': ['game:ichiman-nen', 'tool:aruku-nenga', 'art:kumori-garasu'],
  'game:kitta-hito': ['game:mofu-no-toriai', 'tool:cake', 'game:kotatsu-kara'],
  'tool:cake': ['game:kitta-hito', 'tool:tsutsumi', 'game:ganjitsu-ichimai'],
  'art:madogawa-no-seki': ['art:danchi-monohoshi', 'game:sonna-koto', 'story:tonari-no-wifi'],
  'art:yuki-no-michi': ['art:furitsumoru', 'game:yuki-no-ashiato', 'game:kousui-kakuritsu'],
  'art:dareka-no-hikidashi': ['art:danchi-monohoshi', 'story:tonari-no-wifi', 'game:oshiire'],
  'story:negiri-jizo': ['story:douzo-goyukkuri', 'story:hoshi-hitotsu', 'game:otsuri'],
  'story:douzo-goyukkuri': ['story:mikan-ga-hitotsu', 'game:kaiyaku', 'game:ganjitsu-ichimai'],
  'art:hodoite-amu': ['art:suna-no-niwa', 'game:ganjitsu-ichimai', 'story:tonari-no-wifi'],
  'art:kirikabu': ['art:jimen-no-danmen', 'story:jimaku-wa-jidou', 'game:yuki-no-ashiato'],
};

/** どこから来た人にもすすめられる、評判のよかった作品。棚をまぜて置く（ここから先に選ぶ）。 */
export const FIRST_TIMERS: Ref[] = [
  'game:jidou-door', 'trick:tama', 'story:yomu-tabi-ni-ichigyou',
  'game:yuki-no-ashiato', 'lab:monty-hall', 'zukan:umi',
  'game:kaiyaku', 'story:teiin-9mei', 'uso:bucho',
  'game:hitori-osouji', 'life:tanpen', 'lab:senkyo', 'film:hayaokuri',
  'game:ichiman-nen', 'zukan:ana', 'story:yoku-aru-goshitsumon', 'art:kotatsu-no-mikan',
  'game:tanuki-ga-tooru', 'zukan:mikuro', 'story:hoshi-hitotsu',
];

export function shelfOf(ref: Ref): Shelf {
  return ref.slice(0, ref.indexOf(':')) as Shelf;
}

export function slugOf(ref: Ref): string {
  return ref.slice(ref.indexOf(':') + 1);
}

/** 文字列から決まった数をつくる（乱数は使わない）。 */
export function hashString(text: string): number {
  let h = 2166136261;
  for (const ch of text) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/**
 * `current` のあとにすすめる作品を n 個。同じ入力なら同じ結果。
 * `first`: 順に見ていくもの（実験室・だまし絵・うそさがし）の、つぎの1つ。いつも先頭に来る。
 */
export function nextPicks(current: Ref, available: ReadonlySet<Ref> | readonly Ref[], n = 3, first?: Ref): Ref[] {
  const ok = new Set<Ref>(available);
  const picks: Ref[] = [];
  const usable = (ref: Ref) => ref !== current && ok.has(ref) && !picks.includes(ref);
  if (first && usable(first)) picks.push(first);

  for (const ref of CURATED[current] ?? []) {
    if (picks.length < n && usable(ref)) picks.push(ref);
  }

  const turn = <T>(list: T[]) => {
    const start = list.length ? hashString(current) % list.length : 0;
    return [...list.slice(start), ...list.slice(0, start)];
  };
  const pool = [...turn(FIRST_TIMERS), ...turn([...ok].filter((r) => !FIRST_TIMERS.includes(r)).toSorted())];
  // ゲームのあとの1つめはゲーム、小説のあとの1つめは小説。もう1つ、と思って残っている人のために。
  const same = shelfOf(current);
  if ((same === 'game' || same === 'story') && (!picks[0] || shelfOf(picks[0]) !== same)) {
    const at = picks.findIndex((r) => shelfOf(r) === same);
    const more = at >= 0 ? picks.splice(at, 1)[0] : pool.find((r) => usable(r) && shelfOf(r) === same);
    if (more) picks.splice(0, 0, more), picks.splice(n);
  }

  // まだ出ていない棚のものを先に。人が選んだ3つがあれば、それが勝つ。
  const seen = () => new Set([shelfOf(current), ...picks.map(shelfOf)]);
  while (picks.length < n) {
    const ref = pool.find((r) => usable(r) && !seen().has(shelfOf(r))) ?? pool.find(usable);
    if (!ref) break;
    picks.push(ref);
  }
  return picks;
}

/** What has not been opened yet stands first, and in front of it one from the same shelf as before (after a game, a game). */
export function unseenFirst<T>(list: readonly T[], seen: (one: T) => boolean, shelf: (one: T) => string = () => ''): T[] {
  const order = [...list.filter((x) => !seen(x)), ...list.filter(seen)];
  const lead = order.find((x) => !seen(x) && shelf(x) === shelf(list[0]!)) ?? order[0]!;
  return list.length ? [lead, ...order.filter((x) => x !== lead)] : [];
}
