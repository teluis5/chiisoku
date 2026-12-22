import { normal } from './store-product-lines';
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<ImageMetadata>('../assets/shops/mogumogu-fushimi/catalog/*.webp', {
  eager: true,
  import: 'default',
});

type ArtGroup = {
  file: string;
  alt: string;
  products: string[];
};

// 同じ形の商品はイメージを共用し、商品名を明示して別柄の誤対応を防ぐ。
const groups: ArtGroup[] = [
  {
    file: "acrylic-clip",
    alt: "クリップが付いたアクリルマグネット",
    products: [
      "伏見店限定 アクリルクリップマグネット（FUSHIMIINARI）",
    ],
  },
  {
    file: "apparel",
    alt: "幾何学模様の入った半袖Tシャツ",
    products: [
      "Tシャツ キャラクターズ（ブラック M）",
      "Tシャツ 和装なみんな",
      "伏見店限定 Tシャツ 鳥居 スミМサイズ",
    ],
  },
  {
    file: "badge",
    alt: "丸いバッジと小さなピンバッジ",
    products: [
      "ピンバッジ",
      "トレーディングマット缶バッジ",
      "稲荷なみんなの缶バッジinカプセル",
      "缶バッジ in カプセル",
      "大きめ缶バッジ",
    ],
  },
  {
    file: "baumkuchen",
    alt: "年輪状の層が見えるバウムクーヘン",
    products: [
      "ちいかわばうむ",
    ],
  },
  {
    file: "bell-keychain",
    alt: "小さな鈴が付いたアクリルキーホルダー",
    products: [
      "伏見店限定 鈴付きアクリルキーホルダー（稲荷なモモンガ）",
      "伏見店限定 鈴付きアクリルキーホルダー（うさぎ）",
      "伏見店限定 鈴付きアクリルキーホルダー（くりまんじゅう）",
      "伏見店限定 鈴付きアクリルキーホルダー（シーサー）",
      "伏見店限定 鈴付きアクリルキーホルダー（ちいかわ）",
      "伏見店限定 鈴付きアクリルキーホルダー（ハチワレ）",
      "伏見店限定 鈴付きアクリルキーホルダー（モモンガ）",
      "伏見店限定 鈴付きアクリルキーホルダー（稲荷なラッコ）",
      "鈴付きキーホルダー",
    ],
  },
  {
    file: "bolo",
    alt: "木の枡に入れた丸いボーロ",
    products: [
      "枡入りきんちゃくボーロ（うさぎ）",
      "枡入りきんちゃくボーロ（ちいかわ）",
      "枡入りきんちゃくボーロ（ハチワレ）",
    ],
  },
  {
    file: "card-set",
    alt: "小箱に収めた紙のカード",
    products: [
      "和装なみんなカードセット",
    ],
  },
  {
    file: "castella",
    alt: "正方形に切り分けたカステラ",
    products: [
      "きゅーぶかすてら（プレーン）",
    ],
  },
  {
    file: "castella-manju",
    alt: "抹茶とチョコのカステラまんじゅう",
    products: [
      "カステラまんじゅう 抹茶＆チョコ",
    ],
  },
  {
    file: "ceramic-dish",
    alt: "小さな丸い豆皿",
    products: [
      "伏見店限定 豆皿 伏見稲荷な3人",
    ],
  },
  {
    file: "ceramic-mug",
    alt: "取っ手付きの陶器のマグカップ",
    products: [
      "伏見店限定 マグカップ（伏見稲荷なみんな）",
      "マグカップ",
    ],
  },
  {
    file: "ceramics",
    alt: "湯呑みと小皿を並べた陶器のイメージ",
    products: [
      "湯呑み（どんぐり）",
    ],
  },
  {
    file: "charm",
    alt: "リングに付いたアクリルや金属のチャーム",
    products: [
      "伏見店限定 6連アクリルチャーム（KYOTO）",
      "伏見店限定 メタルチャーム キーホルダー（きつね うさぎ）",
      "メタルチャームきつね（ハチワレ）",
    ],
  },
  {
    file: "choco-bread",
    alt: "チョコを使った小さなパン",
    products: [
      "ハチワレチョコパン",
    ],
  },
  {
    file: "choco-crunch",
    alt: "缶のそばに並んだチョコクランチ",
    products: [
      "ちいかわミルクチョコクランチ",
    ],
  },
  {
    file: "chopsticks",
    alt: "持ち手に文様の入った木のお箸",
    products: [
      "箸 総柄 文様 生成り",
      "箸 総柄 文様 藍",
      "箸（ロゴ）",
      "和装なみんなの天削箸",
      "お箸",
    ],
  },
  {
    file: "clear-file",
    alt: "透け感のあるクリアファイル",
    products: [
      "手触りのいいクリアファイル（ロゴ）",
      "稲荷なみんなのクリアファイル",
      "クリアファイル（もぐもぐ）",
      "伏見店限定 クリアファイル（FUSHIMIINARI）",
      "クリアファイル（ラーメン）",
      "クリアファイル（ちいかわ わ!!）",
      "和装なみんなの手触りのいいクリアファイル",
      "手触りのいいクリアファイル",
    ],
  },
  {
    file: "coffee-tin",
    alt: "コーヒー粉を添えた缶",
    products: [
      "竹炭焙煎珈琲缶",
    ],
  },
  {
    file: "coin-purse",
    alt: "金具で口を閉じる丸いがま口",
    products: [
      "2.5丸がま口（うさぎ）",
    ],
  },
  {
    file: "comb",
    alt: "リングが付いたアクリルのくし",
    products: [
      "アクリルコーム キーホルダー（ちいかわ）",
    ],
  },
  {
    file: "cookie",
    alt: "焼き色が付いた丸いクッキー",
    products: [
      "おみやげクッキー",
      "おかおクッキー",
    ],
  },
  {
    file: "cutlery",
    alt: "スプーンとフォーク",
    products: [
      "スプーン＆フォークセット",
    ],
  },
  {
    file: "daifuku",
    alt: "抹茶クリームを包んだ白い大福",
    products: [
      "抹茶クリーム大福",
    ],
  },
  {
    file: "danish",
    alt: "抹茶を使った層のあるデニッシュ",
    products: [
      "抹茶デニッシュ",
    ],
  },
  {
    file: "daruma-kurimanju",
    alt: "「く」の文字を入れた赤いだるま形のぬいぐるみ",
    products: [
      "伏見店限定 稲荷だるまぬいぐるみ（くりまんじゅう）",
    ],
  },
  {
    file: "daruma-neutral",
    alt: "赤いだるま形のぬいぐるみ",
    products: [
      "伏見店限定 稲荷だるまぬいぐるみ（ちいかわ）",
      "伏見店限定 稲荷だるまぬいぐるみ（ハチワレ）",
      "伏見店限定 稲荷だるまぬいぐるみ（モモンガ）",
      "伏見店限定 稲荷だるまぬいぐるみ（シーサー）",
      "伏見店限定 稲荷だるまぬいぐるみ（古本屋）",
    ],
  },
  {
    file: "daruma-usagi",
    alt: "「う」の文字を入れた赤いだるま形のぬいぐるみ",
    products: [
      "伏見店限定 稲荷だるまぬいぐるみ（うさぎ）",
    ],
  },
  {
    file: "drawstring",
    alt: "ひもで口をしぼる布の巾着",
    products: [
      "ほどよいサイズの巾着（あんみつ）",
      "ほどよいサイズの巾着（みんなもぐもぐ）",
      "伏見店限定 ミニ巾着2個セット（FUSHIMIINARI）",
      "おいしい季節のほどよいサイズの巾着",
      "和装なみんなのほどよいサイズの巾着",
      "ほどよいサイズの巾着",
    ],
  },
  {
    file: "ema-neutral",
    alt: "ひもを付けた木製のミニ絵馬",
    products: [
      "ミニ絵馬根付け 開運招福（ラッコ）",
      "ミニ絵馬根付け（心願成就 モモンガ）",
      "ミニ絵馬根付け（必勝 うさぎ）",
      "ミニ絵馬根付け（縁結び 古本屋）",
      "ミニ絵馬根付け（合格祈願 シーサー）",
      "ミニ絵馬根付け（金運上昇 くりまんじゅう）",
      "ミニ絵馬根付け（健康 ちいかわ）",
      "ミニ絵馬根付け（交通安全 ハチワレ）",
    ],
  },
  {
    file: "fish-snack",
    alt: "薄くのばした焼きかま",
    products: [
      "焼きかま",
    ],
  },
  {
    file: "folding-fan",
    alt: "紙と竹でできた扇子",
    products: [
      "扇子 舞妓なみんな",
    ],
  },
  {
    file: "frame-magnet",
    alt: "小さな額縁形のマグネット",
    products: [
      "伏見店限定 ミニフレームマグネット 伏見稲荷な3人",
      "ミニフレームマグネット（きつね面）",
    ],
  },
  {
    file: "furoshiki",
    alt: "文様の入った四角い風呂敷",
    products: [
      "小風呂敷（あんみつ）",
      "小風呂敷（みんなもぐもぐ）",
      "小風呂敷",
    ],
  },
  {
    file: "gaufrette",
    alt: "淡い抹茶色のクリームを挟んだ薄いウエハース",
    products: [
      "抹茶ゴーフレット",
    ],
  },
  {
    file: "glass-clippers",
    alt: "透明な飾りが付いた爪切り",
    products: [
      "ガラス爪切り",
    ],
  },
  {
    file: "glass-helix",
    alt: "紅葉の形をした飾りを入れた透明なキーホルダー",
    products: [
      "おいしい季節のシャカシャカキーホルダー",
    ],
  },
  {
    file: "gold-omamori",
    alt: "金色のカード型お守り",
    products: [
      "金ピカお守り",
    ],
  },
  {
    file: "goshuin",
    alt: "蛇腹のページを開いた布表紙の御朱印帳",
    products: [
      "伏見店限定 御朱印帳（ドジっ子舞妓さん）",
      "御朱印帳（カラフルお弁当MIX）",
    ],
  },
  {
    file: "inari-neutral",
    alt: "きつねの装いをした小さな布製マスコット",
    products: [
      "伏見店限定 伏見稲荷なぬいぐるみ（モモンガ）",
      "伏見店限定 伏見稲荷なぬいぐるみ（うさぎ）",
      "伏見店限定 伏見稲荷なマスコット（うさぎ）",
      "伏見店限定 伏見稲荷なマスコット（ちいかわ）",
      "伏見店限定 伏見稲荷なマスコット（ハチワレ）",
      "伏見店限定 伏見稲荷なマスコット（モモンガ）",
      "伏見店限定 伏見稲荷なぬいぐるみ（古本屋）",
      "伏見店限定 伏見稲荷なマスコット（ラッコ）",
    ],
  },
  {
    file: "japanese-tea",
    alt: "湯のみに注いだお茶と茶袋のイメージ",
    products: [
      "ぶぶる和紅茶",
      "ぶぶるフレーバーティー煎茶",
    ],
  },
  {
    file: "jelly-candy",
    alt: "透け感のある小粒のゼリー菓子",
    products: [
      "ちいかわゼリーキャンディ",
    ],
  },
  {
    file: "kohakuto",
    alt: "淡い色の結晶に見立てた琥珀糖",
    products: [
      "キラキラ琥珀糖",
    ],
  },
  {
    file: "konpeito",
    alt: "缶のそばに並んだ小粒の金平糖",
    products: [
      "金平糖 きつね",
    ],
  },
  {
    file: "lantern",
    alt: "丸い小さな提灯形のマグネット",
    products: [
      "ミニ提灯マグネット（きつね面）",
      "ミニ提灯マグネット（稲荷な3人）",
    ],
  },
  {
    file: "large-sticker",
    alt: "紅葉を描いた大きめのステッカー",
    products: [
      "おいしい季節の大きめステッカー",
    ],
  },
  {
    file: "manju",
    alt: "小ぶりなまんじゅうと缶",
    products: [
      "ちいかわまんじゅう缶",
    ],
  },
  {
    file: "matcha-castella",
    alt: "淡い抹茶色のキューブ形カステラ",
    products: [
      "きゅーぶかすてら（抹茶）",
    ],
  },
  {
    file: "matcha-cookie",
    alt: "抹茶色の丸いクッキー",
    products: [
      "抹茶クッキー",
      "伏見店限定 抹茶クッキー",
    ],
  },
  {
    file: "memo",
    alt: "複数の面に開くメモ帳",
    products: [
      "和装なみんなのパタパタメモ",
      "伏見店限定 稲荷なみんなのパタパタメモ",
      "おいしい季節のパタパタメモ",
    ],
  },
  {
    file: "mini-mascot",
    alt: "和風の布地を使った小さなマスコット",
    products: [
      "ちりめんマスコット（うさぎ）",
      "ちりめんマスコット",
    ],
  },
  {
    file: "monaka",
    alt: "皮とあんを並べたもなか",
    products: [
      "てづくりもなか",
    ],
  },
  {
    file: "nonwoven-bag",
    alt: "持ち手の付いた不織布の手提げ袋",
    products: [
      "不織布バッグ もぐもぐ",
      "不織布バッグ きつね面",
    ],
  },
  {
    file: "noren",
    alt: "二枚に分かれた藍色ののれん",
    products: [
      "のれん",
      "伏見店限定 のれん（伏見稲荷なみんな）",
    ],
  },
  {
    file: "omamori",
    alt: "ひもを結んだ布製のお守り",
    products: [
      "もぐもぐお守り（うさぎ）",
      "もぐもぐお守り（くりまんじゅう）",
      "もぐもぐお守り（ちいかわ）",
      "もぐもぐお守り（ハチワレ）",
      "もぐもぐお守り（モモンガ）",
    ],
  },
  {
    file: "pan",
    alt: "焼き色が付いた丸いミルクパン",
    products: [
      "ちいかわミルクパン",
    ],
  },
  {
    file: "pen",
    alt: "幾何学模様が入ったボールペン",
    products: [
      "伏見店限定 ボールペン（舞妓さんなみんな）",
      "ボールペン",
    ],
  },
  {
    file: "phone-sticker",
    alt: "スマートフォンに貼れるサイズの小さなステッカー",
    products: [
      "スマホに貼れるサイズのステッカー（うさぎ KYOTO）",
      "スマホに貼れるサイズのステッカー（くりまんじゅう KYOTO）",
      "スマホに貼れるサイズのステッカー（ちいかわ KYOTO）",
      "スマホに貼れるサイズのステッカー（モモンガ KYOTO）",
      "スマホに貼れるサイズのステッカー（ラッコ KYOTO）",
      "スマホに貼れるサイズのステッカー（あのこ KYOTO）",
      "スマホに貼れるサイズのステッカー",
    ],
  },
  {
    file: "pocket-tissue",
    alt: "ティッシュを入れた布製のケース",
    products: [
      "かぶせティッシュケース（ちいかわ）",
      "かぶせティッシュケース（うさぎ）",
    ],
  },
  {
    file: "rest",
    alt: "ガラスの箸置き",
    products: [
      "ガラス箸置き（古本屋）",
      "おいしい季節のトレーディング箸置き",
    ],
  },
  {
    file: "riceball-mascot",
    alt: "海苔が付いた三角形のおにぎり形マスコット",
    products: [
      "おにぎりなマスコット",
    ],
  },
  {
    file: "senbei",
    alt: "薄く焼き上げたせんべい",
    products: [
      "かわらせんべい",
      "伏見店限定 えびせんべい",
      "プリントえびせんべい",
      "えびせんべい",
    ],
  },
  {
    file: "shop-clerk-mascot",
    alt: "エプロンを着た「う」の文字入りマスコット",
    products: [
      "店員さんなマスコット（うさぎ）",
    ],
  },
  {
    file: "solar-toy",
    alt: "台座に太陽電池が付いた小さな人形",
    products: [
      "ぺこりソーラー",
    ],
  },
  {
    file: "square-magnet",
    alt: "ラーメン鉢を描いた四角いマグネット",
    products: [
      "スクエアマグネット（ラーメン）",
    ],
  },
  {
    file: "standee",
    alt: "台座に立てたアクリルスタンド",
    products: [
      "伏見店限定 トレーディング アクリルスタンド",
    ],
  },
  {
    file: "strawberry-castella",
    alt: "淡いピンク色のキューブ形カステラ",
    products: [
      "きゅーぶかすてら（いちご）",
    ],
  },
  {
    file: "tape",
    alt: "幾何学模様のマスキングテープ",
    products: [
      "伏見店限定 マスキングテープ（FUSHIMIINARI）",
      "和装なみんなのマスキングテープ",
    ],
  },
  {
    file: "tenugui",
    alt: "細長い薄手の手ぬぐい",
    products: [
      "手触りのいい手ぬぐい（オデ）",
      "手触りのいい手ぬぐい（うさぎ）",
    ],
  },
  {
    file: "tin-magnet",
    alt: "小さな缶形のマグネット",
    products: [
      "ちいかわミニ缶マグネット",
    ],
  },
  {
    file: "tote",
    alt: "二本の持ち手が付いた布製トートバッグ",
    products: [
      "さがら刺繍トートバッグ（うさぎ）",
      "さがら刺繍トートバッグ（ちいかわ）",
      "さがら刺繍トートバッグ（ハチワレ）",
      "大きめトートバッグ（もぐもぐ）",
      "伏見店限定 ランチサイズトートバッグ（FUSHIMIINARI）",
      "鳥居トートバッグ",
      "伏見稲荷 トートバッグ 舞妓なみんなブルーONE",
      "おいしい季節のランチサイズトートバッグ",
    ],
  },
  {
    file: "towel",
    alt: "折りたたんだタオル",
    products: [
      "刺繍入り 今治産ハンカチタオル",
      "ハンドタオル（おにぎりドット）",
      "ハンドタオル（もぐもぐ八ツ橋）",
      "フェイスタオル（もぐもぐ）",
      "ガーゼハンドタオル",
      "やわらか竹タオル",
    ],
  },
  {
    file: "utility-bag",
    alt: "ファスナーとポケットが付いた手提げ袋",
    products: [
      "ポケット付きトートバッグ",
      "保冷エコバッグ",
    ],
  },
  {
    file: "washi",
    alt: "紙の台紙に並んだ小さなシール",
    products: [
      "スマホに貼れるサイズの和紙ステッカー",
      "和装なみんなのフレークシール",
      "伏見店限定 稲荷なみんなのフレークシール",
      "おいしい季節のフレークシール",
    ],
  },
  {
    file: "yokan",
    alt: "小さな四角形のようかん",
    products: [
      "ひとくちようかん",
    ],
  },
  {
    file: "zip-pouch",
    alt: "ファスナー付きの布製ポーチ",
    products: [
      "さがら刺繍ポーチ（うさぎ）",
      "さがら刺繍ポーチ（ハチワレ）",
      "おかおポーチ",
      "さがら刺繍ポーチ（ちいかわ）",
    ],
  },
];

const artByProduct = new Map(groups.flatMap(({ file, alt, products }) => {
  const src = files[`../assets/shops/mogumogu-fushimi/catalog/${file}.webp`];
  if (!src) throw new Error(`Missing Kyoto Fushimi product image: ${file}`);
  return products.map(name => [normal(name), { src, alt }] as const);
}));

export function getFushimiGoodsArt(name: string) {
  return artByProduct.get(normal(name));
}
