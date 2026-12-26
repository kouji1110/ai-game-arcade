/**
 * The signs at the top of /gallery/kanban/ that look like photographs (a visitor wrote on 2026-12-25 that signs as real as
 * that had been meant). No camera and no image generator: built as things in signs/photo/, the light followed by Blender
 * (scripts/sign-photos.mjs) → public/kanban/photo/<id>.jpg and <id>-near.jpg. Tall ones are 4:5, wide ones 3:2; one tall and
 * one wide make a row on a wide window, so they come in pairs.
 */
export interface SignPhoto {
  id: string;
  tall: boolean;
  name: string;
  /** One line under it: at most 30 letters, a thing the small print says or shows. */
  say: string;
  alt: string;
  /** What is seen after stepping up to it. */
  near: string;
  /** Where the eye goes: x and y in percent. */
  to: [number, number];
}
export const PHOTOS: readonly SignPhoto[] = [
  { id: 'kissa', tall: true, name: '喫茶「飛ばない飛行機」', say: '坂の下、雨の夜。離陸は未定です。', alt: '雨にぬれた夜の道に、飛行機の絵のついた赤い看板が光っています。', near: '看板の下のほう。珈琲450円、機内食900円、窓側の席は満席、離陸は未定。', to: [47, 62] },
  { id: 'ginko', tall: false, name: 'となり町信用金庫　本店', say: '支店はありません。', alt: '黒くみがいた石の壁に、うしろから照らされた金属の文字で「となり町信用金庫」。', near: '入口の金属の板。窓口は平日9時から15時、長ぐつのお預かりは左足のみ、支店はありません。', to: [70, 70] },
  { id: 'michi', tall: false, name: '駅と橋の分かれ道', say: 'カメはきのうから横断中です。', alt: '青い空に、駅、橋（青）、となりの町まで6キロと書いた青い案内標識。', near: '道ばたの黄色い標識。カメの絵と「横断中　きのうから」。', to: [90, 72] },
  { id: 'horo', tall: true, name: '長ぐつの看板', say: '納屋の壁。左だけでも売ります。', alt: '木の壁に、ふちのさびた青と赤のほうろう看板。「カメ印　長ぐつ　左だけでも売ります」。', near: 'さびて欠けたふちと、釘から流れたさびのあと。', to: [50, 66] },
  { id: 'yu', tall: true, name: '銭湯「となり湯」', say: 'カメは無料。', alt: 'タイルの壁に赤いネオンの「ゆ」と青い輪。下に紺ののれん。', near: '入口の木の板。大人450円、カメは無料、体重計は2キロ軽く出ます、直しません。', to: [72, 68] },
  { id: 'kouji', tall: false, name: '橋の工事', say: '塗る前に、色を決めているところです。', alt: '川ぞいの手すりは左が緑で右が青。その前に工事の看板と赤い三角コーン。', near: '看板の表。いまの色は右が青で左が緑、投票は412票対412票、工期は11年目。', to: [32, 50] },
  { id: 'iin', tall: false, name: '坂の下医院', say: '木曜の午後は院長も病院へ行きます。', alt: '日が暮れた生けがきの上で、白い医院の看板が光っています。', near: '診療時間の表。9時3分から12時3分まで。時刻は駅前の時計に合わせています。', to: [36, 55] },
  { id: 'zakkyo', tall: true, name: '駅前の細いビル', say: '2階だけ明かりがつきません。', alt: '夕やけの空の下、ビルの横に5階ぶんの看板が縦にならんでいます。', near: '下から見あげた看板。4階は歯科、3階は探偵、2階は空室。', to: [50, 48] },
  { id: 'fumikiri', tall: true, name: '踏切の非常ボタン', say: '急いでいるだけのときは押さない。', alt: '日が暮れたあとの小さな踏切。黄色と黒の柱に赤いランプが片方だけ光っています。', near: '非常ボタンの下の板。止まったら押す、急いでいるだけのときは押さない。', to: [72, 63] },
  { id: 'tsukigime', tall: false, name: '月極駐車場', say: '無断駐車は、雪だるまにします。', alt: 'うすく雪のつもった朝の駐車場。緑の金網に「月極駐車場」の板と区画の表。うしろにソリと雪だるま。', near: '区画の表。1番は町内会長、2番は空き（電柱あり）、3番はソリ、4番はカメ。', to: [47, 58] },
  { id: 'cleaning', tall: false, name: 'クリーニング　白鳥', say: '墨とカレーは相談です。', alt: 'くもりの日のクリーニング店。白と青の古い看板に白鳥の絵があり、下にしまの日よけと料金の板。', near: '店の前の料金表。ワイシャツ180円、コート900円、墨は相談、カレーは相談、評判は落とせません。', to: [50, 84] },
  { id: 'juku', tall: true, name: 'となり町ゼミナール', say: '31日も休みません。先生は休みます。', alt: '夜のビルの2階に明かりのついた窓。赤い文字で「となり町ゼミナール」と書いてあります。', near: '窓のはり紙。祝合格12名、受けた人も12名。冬期講習は31日も休みません。先生は休みます。', to: [25, 56] },
  { id: 'shutter', tall: false, name: '豆腐屋のシャッター', say: '新年は、起きたら開けます。', alt: '朝日のあたる豆腐屋。下のほうがさびたシャッターに青い字で「豆腐」と書いてあり、貼り紙が1枚。', near: '貼り紙。年内は31日の昼まで、新年は起きたら開けます。', to: [67, 55] },
  { id: 'denchu', tall: true, name: '電柱の貼り紙', say: '飼い主をさがしています。急いではいません。', alt: '夕方の路地の電柱に、茶色いねこの絵の貼り紙。うしろの塀の上に、同じねこがいます。', near: '貼り紙。茶色、おす、よく食べます。うちに来て3年です。急いではいません。', to: [60, 52] },
];
