import type { ImageMetadata } from 'astro';
import maikoMascot from '../assets/shops/mogumogu-fushimi/maiko-mascot-compact-ai.png';
import maikoAcrylic from '../assets/shops/mogumogu-fushimi/maiko-acrylic-compact-ai.png';
import maikoPouch from '../assets/shops/mogumogu-fushimi/maiko-pouch-compact-ai.png';
import thirdArt0 from '../assets/shops/mogumogu-fushimi/ai-third-clearfile.png';
import thirdArt1 from '../assets/shops/mogumogu-fushimi/ai-third-masking-tape.png';
import thirdArt2 from '../assets/shops/mogumogu-fushimi/ai-third-sticky-notes.png';
import thirdArt3 from '../assets/shops/mogumogu-fushimi/ai-third-stickers.png';
import thirdArt4 from '../assets/shops/mogumogu-fushimi/ai-third-badge.png';
import thirdArt5 from '../assets/shops/mogumogu-fushimi/ai-third-eco-bag.png';
import thirdArt6 from '../assets/shops/mogumogu-fushimi/ai-third-inari-shirt.png';
import thirdArt7 from '../assets/shops/mogumogu-fushimi/ai-third-maiko-shirt.png';
import thirdArt8 from '../assets/shops/mogumogu-fushimi/ai-third-hoodie.png';
import thirdArt9 from '../assets/shops/mogumogu-fushimi/ai-third-shoulder.png';
import thirdArt10 from '../assets/shops/mogumogu-fushimi/ai-third-tote.png';
import thirdArt11 from '../assets/shops/mogumogu-fushimi/ai-third-wasou-mascot.png';
import thirdArt12 from '../assets/shops/mogumogu-fushimi/ai-third-chirimen-purse.png';
import thirdArt13 from '../assets/shops/mogumogu-fushimi/ai-third-chirimen-zip-pouch.png';
import thirdArt14 from '../assets/shops/mogumogu-fushimi/ai-third-chirimen-drawstring.png';
import thirdArt15 from '../assets/shops/mogumogu-fushimi/ai-third-jacquard-boat.png';
import thirdArt16 from '../assets/shops/mogumogu-fushimi/ai-third-jacquard-wire.png';
import thirdArt17 from '../assets/shops/mogumogu-fushimi/ai-third-jacquard-pochette.png';
import thirdArt18 from '../assets/shops/mogumogu-fushimi/ai-third-frame-magnet.png';
import thirdArt19 from '../assets/shops/mogumogu-fushimi/ai-third-lantern-magnet.png';

// One row per product line, with optional editorial art distinct from the product design.
type Illustration = { src: ImageMetadata; alt: string };
type Line = [name: string, yen: number, detail?: string, release?: string, illustration?: Illustration];
type Collection = {
  title: string;
  date: string;
  source: string;
  exclusive: Line[];
  shared: Line[];
};

export const fushimiCollections: Collection[] = [
  {
    title: '3周年記念',
    date: '2026-11-13',
    source: 'https://www.chiikawamogumogu.jp/products/product-2649/',
    exclusive: [
      ['舞妓さんなみんなのマスコット', 2530, '全3種', undefined,
        { src: maikoMascot, alt: '紺・ピンク・水色の和装を着て、顔に「う」「ち」「ハ」と書かれた3体のマスコットのイメージ' }],
      ['舞妓さんなみんなの3連アクリルチャーム', 1320, 'ちいかわ・ハチワレ・うさぎ', undefined,
        { src: maikoAcrylic, alt: '金色の輪に「う」「ち」「ハ」の文字入りの和装姿が3点ついたアクリルチャームのイメージ' }],
      ['舞妓さんなみんなのまるい巾着', 1320, undefined, undefined,
        { src: maikoPouch, alt: '「う」「ち」「ハ」の文字入りの和装姿が描かれた薄ピンク色の丸い巾着のイメージ' }],
      ['舞妓さんなみんなの手触りのいいクリアファイル', 440, undefined, undefined,
        { src: thirdArt0, alt: '淡い紫色のクリアファイルに「う」「ち」「ハ」の和装姿が描かれたイメージ' }],
      ['舞妓さんなみんなのマスキングテープ', 605, undefined, undefined,
        { src: thirdArt1, alt: 'ピンク色のマスキングテープと引き出したテープのイメージ' }],
      ['舞妓さんなみんなのパタパタふせん', 715, undefined, undefined,
        { src: thirdArt2, alt: '淡い色の4面に開くふせん帳のイメージ' }],
      ['舞妓さんなみんなの4枚セットステッカー', 770, undefined, undefined,
        { src: thirdArt3, alt: '3種類の丸い柄と扇形の4枚セットステッカーのイメージ' }],
      ['舞妓さんなみんなの大きめ缶バッジ', 385, undefined, undefined,
        { src: thirdArt4, alt: '和装姿を描いた白い丸型缶バッジのイメージ' }],
      ['舞妓さんなみんなのポケッタブルエコバッグ', 1650, undefined, undefined,
        { src: thirdArt5, alt: '淡い紫色の折りたたみエコバッグのイメージ' }],
      ['Tシャツ 稲荷なみんな', 3850, 'M・L・XL', undefined,
        { src: thirdArt6, alt: '青い丸模様を並べた白いTシャツのイメージ' }],
      ['Tシャツ 舞妓さんなみんな', 3850, 'M・L・XL', undefined,
        { src: thirdArt7, alt: 'ピンクの鳥居と和装姿を描いた黒いTシャツのイメージ' }],
      ['ジップパーカー 舞妓さんなみんな', 6600, 'M・L・XL', undefined,
        { src: thirdArt8, alt: 'ピンクの鳥居と和装姿を描いた黒いパーカーの背面イメージ' }],
      ['巾着ショルダーバッグ 舞妓さんなみんな', 2750, undefined, undefined,
        { src: thirdArt9, alt: '赤い肩ひもが付いた紺色の巾着ショルダーのイメージ' }],
      ['トートバッグ 舞妓さんなみんな', 3300, undefined, undefined,
        { src: thirdArt10, alt: 'ピンクの鳥居と和装姿を描いたグレーのトートバッグのイメージ' }],
    ],
    shared: [
      ['和装なみんなのマスコット', 2310, '全8種', undefined,
        { src: thirdArt11, alt: '黄色・ピンク・水色の和装を着た3体のマスコットのイメージ' }],
      ['ちりめんがま口', 1540, '全3種', undefined,
        { src: thirdArt12, alt: '黄色・ピンク・水色のちりめんがま口のイメージ' }],
      ['ちりめんポーチ', 1430, '全3種', undefined,
        { src: thirdArt13, alt: '黄色・ピンク・水色の半円形のちりめんポーチのイメージ' }],
      ['ちりめん巾着', 1870, '全3種', undefined,
        { src: thirdArt14, alt: '黄色・ピンク・水色のちりめん巾着のイメージ' }],
      ['ふくれジャガード 舟形ポーチ', 1760, '全3種', undefined,
        { src: thirdArt15, alt: '黄色・ピンク・水色の舟形ポーチのイメージ' }],
      ['ふくれジャガード ワイヤーポーチ', 2860, '全3種', undefined,
        { src: thirdArt16, alt: '黄色・ピンク・水色のワイヤーポーチのイメージ' }],
      ['ふくれジャガード ポシェット', 3630, '全3種', undefined,
        { src: thirdArt17, alt: '黄色・ピンク・水色の肩ひも付きポシェットのイメージ' }],
      ['和装なみんなのミニフレームマグネット', 495, undefined, undefined,
        { src: thirdArt18, alt: '和装姿を描いた白い小さなフレームのマグネットのイメージ' }],
      ['和装なみんなのミニ提灯マグネット', 770, undefined, undefined,
        { src: thirdArt19, alt: '鈴と赤紫の房が付いたピンクのミニ提灯マグネットのイメージ' }],
    ],
  },
  {
    title: '秋のおいしい季節',
    date: '2026-09-18',
    source: 'https://www.chiikawamogumogu.jp/products/product-2324/',
    exclusive: [],
    shared: [
      ['おいしい季節のシャカシャカキーホルダー', 1320, '全4種'],
      ['おいしい季節のトレーディング箸置き', 935, '全6種・単品価格／BOXは5,610円'],
      ['おいしい季節のフレークシール', 660],
      ['おいしい季節のほどよいサイズの巾着', 1320],
      ['おいしい季節の大きめステッカー', 440, '全4種'],
      ['おいしい季節のパタパタメモ', 660],
      ['おいしい季節のランチサイズトートバッグ', 2640],
    ],
  },
  {
    title: '夏の新商品',
    date: '2026-08-07',
    source: 'https://www.chiikawamogumogu.jp/products/product-2253/',
    exclusive: [
      ['抹茶クリーム大福', 1058, '宇治抹茶入り・店頭販売のみ'],
      ['扇子 舞妓なみんな', 1650],
    ],
    shared: [
      ['おにぎりなマスコット', 2200, '全8種'],
      ['キラキラ琥珀糖', 950, '店頭販売のみ'],
      ['ぺこりソーラー', 2200, '全3種'],
      ['ちいかわミニ缶マグネット', 660],
      ['刺繍入り 今治産ハンカチタオル', 1320, '全3種'],
      ['Tシャツ 和装なみんな', 3850, 'M・L・XL'],
      ['ポケット付きトートバッグ', 3190],
      ['保冷エコバッグ', 4400],
    ],
  },
  {
    title: '春の新商品',
    date: '2026-04-24',
    source: 'https://www.chiikawamogumogu.jp/products/product-1708/',
    exclusive: [['おみやげクッキー', 1296, '舞妓さん柄・個包装12枚・店頭販売のみ']],
    shared: [
      ['ちいかわばうむ', 2400, 'ステッカー付き・店頭販売のみ'],
      ['やわらか竹タオル', 990],
      ['和装なみんなカードセット', 935],
      ['和装なみんなの天削箸', 1320, '全8種'],
      ['金ピカお守り', 990],
      ['和装なみんなのほどよいサイズの巾着', 1320],
      ['和装なみんなのフレークシール', 660],
      ['和装なみんなのパタパタメモ', 660],
      ['和装なみんなのマスキングテープ', 605],
      ['和装なみんなの手触りのいいクリアファイル', 440],
      ['スマホに貼れるサイズの和紙ステッカー', 330],
    ],
  },
  {
    title: '2月の新商品',
    date: '2026-02-13',
    source: 'https://www.chiikawamogumogu.jp/products/product-1661/',
    exclusive: [
      ['竹炭焙煎珈琲缶', 1296, '舞妓さん柄・店頭販売のみ'],
      ['ボールペン', 825],
      ['缶バッジ in カプセル', 300, '稲荷なみんな・店頭販売のみ'],
    ],
    shared: [['おかおクッキー', 2160, 'プレーンとココア各6枚・店頭販売のみ', '2026-02-20']],
  },
  {
    title: 'ちりめんの和風マスコット',
    date: '2025-12-13',
    source: 'https://www.chiikawamogumogu.jp/products/product-1410/',
    exclusive: [],
    shared: [['ちりめんマスコット', 1760, '全3種']],
  },
  {
    title: '2周年記念',
    date: '2025-11-14',
    source: 'https://www.chiikawamogumogu.jp/products/product-1411/',
    exclusive: [
      ['カステラまんじゅう 抹茶＆チョコ', 1296, '店頭販売のみ'],
      ['金平糖 きつね', 810, '京都伏見限定缶・店頭販売のみ'],
      ['マグカップ', 1540, '伏見稲荷なみんな'],
    ],
    shared: [
      ['ちいかわミルクチョコクランチ', 1836, '店頭販売のみ'],
      ['焼きかま', 350, '全5種・店頭販売のみ'],
      ['小風呂敷', 1320, '全4種'],
      ['のれん', 3850],
      ['スマホに貼れるサイズのステッカー', 330, 'ロゴ柄'],
      ['手触りのいいクリアファイル', 440],
      ['お箸', 1100],
      ['スプーン＆フォークセット', 1650],
      ['大きめ缶バッジ', 385, 'ロゴ柄'],
      ['ガーゼハンドタオル', 825],
      ['鈴付きキーホルダー', 880],
      ['ピンバッジ', 990, 'ロゴ柄'],
      ['ほどよいサイズの巾着', 1320, 'ロゴ柄'],
      ['ガラス爪切り', 660],
    ],
  },
];

type AdditionalGood = {
  name: string;
  price: number;
  scope?: 'exclusive' | 'shared';
  detail: string;
  release?: string;
  onlinePrice?: boolean;
  onlineRelease?: boolean;
  source: string;
};

export const fushimiAdditionalGoods: AdditionalGood[] = [
  {
    name: '箸 総柄 文様 生成り', scope: 'shared', price: 1100, onlinePrice: true,
    release: '2024-11-14', onlineRelease: true, detail: '長さ21cm・天然木、和紙',
    source: 'https://chiikawamogumogu.shop/products/cmh037-02',
  },
  {
    name: '伏見店限定 稲荷だるまぬいぐるみ（うさぎ）', scope: 'exclusive', price: 2420, onlinePrice: true,
    release: '2025-03-20', onlineRelease: true, detail: '約 高さ12.5×幅11.5×奥行13cm',
    source: 'https://chiikawamogumogu.shop/products/chgs-0188',
  },
  {
    name: '伏見店限定 稲荷だるまぬいぐるみ（くりまんじゅう）', scope: 'exclusive', price: 2420, onlinePrice: true,
    release: '2025-03-20', onlineRelease: true, detail: '約 高さ12.5×幅11.5×奥行13cm',
    source: 'https://chiikawamogumogu.shop/products/chgs-0190',
  },
  {
    name: '抹茶ゴーフレット', scope: 'exclusive', price: 1188, release: '2025-03-07',
    detail: '祇園辻利の抹茶を使用・発売時は店頭のみ',
    source: 'https://x.com/chiikawamgmg/status/1895272220534153496',
  },
  {
    name: '伏見店限定 ミニフレームマグネット 伏見稲荷な3人', scope: 'exclusive', price: 495, onlinePrice: true,
    release: '2025-04-25', onlineRelease: true, detail: '伏見稲荷のきつねをモチーフにしたデザイン',
    source: 'https://chiikawamogumogu.shop/collections/new2025-04-25',
  },
  {
    name: '不織布バッグ もぐもぐ', price: 880, onlinePrice: true,
    detail: '幅40×高さ40×マチ20cm',
    source: 'https://chiikawamogumogu.shop/products/cmh018',
  },
  {
    name: 'ミニ絵馬根付け 開運招福（ラッコ）', price: 495, release: '2024-05-27',
    detail: '木製・幅4×高さ15.5cm',
    source: 'https://www.chiikawamogumogu.jp/2024/05/27/01/',
  },
  {
    name: "ほどよいサイズの巾着（あんみつ）", price: 1320, onlinePrice: true,
    detail: "ポリエステル・約H205×W180mm",
    source: "https://chiikawamogumogu.shop/products/chgs-0222",
  },
  {
    name: "ほどよいサイズの巾着（みんなもぐもぐ）", price: 1320, onlinePrice: true,
    detail: "ポリエステル・約H205×W180mm",
    source: "https://chiikawamogumogu.shop/products/chgs-0221",
  },
  {
    name: "小風呂敷（あんみつ）", price: 1320, onlinePrice: true,
    detail: "綿100％・約H500×W500mm",
    source: "https://chiikawamogumogu.shop/products/chgs-0216",
  },
  {
    name: "小風呂敷（みんなもぐもぐ）", price: 1320, onlinePrice: true,
    detail: "綿100％・約H500×W500mm",
    source: "https://chiikawamogumogu.shop/products/chgs-0215",
  },
  {
    name: "スマホに貼れるサイズのステッカー（ちいかわ KYOTO）", price: 330, onlinePrice: true,
    scope: "exclusive",
    detail: "PET・約60×60mm以内",
    source: "https://chiikawamogumogu.shop/products/chgs-0046",
  },
  {
    name: "スマホに貼れるサイズのステッカー（うさぎ KYOTO）", price: 330, onlinePrice: true,
    scope: "exclusive",
    detail: "PET・約60×60mm以内",
    source: "https://chiikawamogumogu.shop/products/chgs-0048",
  },
  {
    name: "スマホに貼れるサイズのステッカー（モモンガ KYOTO）", price: 330, onlinePrice: true,
    scope: "exclusive",
    detail: "PET・約60×60mm以内",
    source: "https://chiikawamogumogu.shop/products/chgs-0049",
  },
  {
    name: "スマホに貼れるサイズのステッカー（くりまんじゅう KYOTO）", price: 330, onlinePrice: true,
    scope: "exclusive",
    detail: "PET・約60×60mm以内",
    source: "https://chiikawamogumogu.shop/products/chgs-0050",
  },
  {
    name: "スマホに貼れるサイズのステッカー（ラッコ KYOTO）", price: 330, onlinePrice: true,
    scope: "exclusive",
    detail: "PET・約60×60mm以内",
    source: "https://chiikawamogumogu.shop/products/chgs-0052",
  },
  {
    name: "スマホに貼れるサイズのステッカー（あのこ KYOTO）", price: 330, onlinePrice: true,
    scope: "exclusive",
    detail: "PET・約60×60mm以内",
    source: "https://chiikawamogumogu.shop/products/chgs-0053",
  },
];

// 公式投稿で柄・キャラクターまで指定された場合は、対象をカードに併記する。
export const fushimiStockVariants = [
  { product: "ちりめんがま口", reportName: "ちりめんがま口（ちいかわ）", variant: "ちいかわ" },
  { product: "ちりめんがま口", reportName: "ちりめんがま口（ハチワレ）", variant: "ハチワレ" },
  { product: "ちりめんポーチ", reportName: "ちりめんポーチ（うさぎ）", variant: "うさぎ" },
  { product: "ちりめんポーチ", reportName: "ちりめんポーチ（ちいかわ）", variant: "ちいかわ" },
  { product: "ちりめん巾着", reportName: "ちりめん巾着（うさぎ）", variant: "うさぎ" },
  { product: "のれん", reportName: "のれん（和装なみんな）", variant: "和装なみんな" },
  { product: "ふくれジャガード ポシェット", reportName: "ふくれジャガード ポシェット（うさぎ）", variant: "うさぎ" },
  { product: "ふくれジャガード ワイヤーポーチ", reportName: "ふくれジャガード ワイヤーポーチ（うさぎ）", variant: "うさぎ" },
  { product: "ふくれジャガード ワイヤーポーチ", reportName: "ふくれジャガード ワイヤーポーチ（ちいかわ）", variant: "ちいかわ" },
  { product: "ふくれジャガード ワイヤーポーチ", reportName: "ふくれジャガード ワイヤーポーチ（ハチワレ）", variant: "ハチワレ" },
  { product: "ふくれジャガード 舟形ポーチ", reportName: "ふくれジャガード 舟形ポーチ（うさぎ）", variant: "うさぎ" },
  { product: "ふくれジャガード 舟形ポーチ", reportName: "ふくれジャガード 舟形ポーチ（ちいかわ）", variant: "ちいかわ" },
  { product: "ぺこりソーラー", reportName: "ぺこりソーラー（うさぎ）", variant: "うさぎ" },
  { product: "ぺこりソーラー", reportName: "ぺこりソーラー（ちいかわ）", variant: "ちいかわ" },
  { product: "ぺこりソーラー", reportName: "ぺこりソーラー（ハチワレ）", variant: "ハチワレ" },
  { product: "やわらか竹タオル", reportName: "やわらか竹タオル（ちいかわ）", variant: "ちいかわ" },
  { product: "やわらか竹タオル", reportName: "やわらか竹タオル（ハチワレ）", variant: "ハチワレ" },
  { product: "ガーゼハンドタオル", reportName: "ガーゼハンドタオル（ロゴ）", variant: "ロゴ" },
  { product: "スマホに貼れるサイズの和紙ステッカー", reportName: "スマホに貼れるサイズの和紙ステッカー （和装なちいかわ）", variant: "和装なちいかわ" },
  { product: "スマホに貼れるサイズの和紙ステッカー", reportName: "スマホに貼れるサイズの和紙ステッカー（和装なうさぎ）", variant: "和装なうさぎ" },
  { product: "スマホに貼れるサイズの和紙ステッカー", reportName: "スマホに貼れるサイズの和紙ステッカー（和装なくりまんじゅう）", variant: "和装なくりまんじゅう" },
  { product: "スマホに貼れるサイズの和紙ステッカー", reportName: "スマホに貼れるサイズの和紙ステッカー（和装なシーサー）", variant: "和装なシーサー" },
  { product: "スマホに貼れるサイズの和紙ステッカー", reportName: "スマホに貼れるサイズの和紙ステッカー（和装なハチワレ）", variant: "和装なハチワレ" },
  { product: "スマホに貼れるサイズの和紙ステッカー", reportName: "スマホに貼れるサイズの和紙ステッカー（和装なモモンガ）", variant: "和装なモモンガ" },
  { product: "スマホに貼れるサイズの和紙ステッカー", reportName: "スマホに貼れるサイズの和紙ステッカー（和装なラッコ）", variant: "和装なラッコ" },
  { product: "刺繍入り 今治産ハンカチタオル", reportName: "刺繍入り 今治産ハンカチタオル（和装なちいかわ）", variant: "和装なちいかわ" },
  { product: "刺繍入り 今治産ハンカチタオル", reportName: "刺繍入り 今治産ハンカチタオル（和装なハチワレ）", variant: "和装なハチワレ" },
  { product: "和装なみんなのマスコット", reportName: "和装なみんなのマスコット（うさぎ）", variant: "うさぎ" },
  { product: "和装なみんなのマスコット", reportName: "和装なみんなのマスコット（くりまんじゅう）", variant: "くりまんじゅう" },
  { product: "和装なみんなのマスコット", reportName: "和装なみんなのマスコット（ちいかわ）", variant: "ちいかわ" },
  { product: "和装なみんなのマスコット", reportName: "和装なみんなのマスコット（シーサー）", variant: "シーサー" },
  { product: "和装なみんなのマスコット", reportName: "和装なみんなのマスコット（モモンガ）", variant: "モモンガ" },
  { product: "和装なみんなのマスコット", reportName: "和装なみんなのマスコット（ラッコ）", variant: "ラッコ" },
  { product: "和装なみんなのマスコット", reportName: "和装なみんなのマスコット（古本屋）", variant: "古本屋" },
  { product: "小風呂敷", reportName: "小風呂敷（くりまんじゅうとシーサー）", variant: "くりまんじゅうとシーサー" },
  { product: "小風呂敷", reportName: "小風呂敷（和装なくりまんじゅうとシーサー）", variant: "和装なくりまんじゅうとシーサー" },
  { product: "小風呂敷", reportName: "小風呂敷（和装なハチワレとラッコ）", variant: "和装なハチワレとラッコ" },
  { product: "小風呂敷", reportName: "小風呂敷（和装なモモンガと古本屋）", variant: "和装なモモンガと古本屋" },
  { product: "焼きかま", reportName: "焼きかま（うさぎ）", variant: "うさぎ" },
  { product: "焼きかま", reportName: "焼きかま（くりまんじゅう）", variant: "くりまんじゅう" },
  { product: "焼きかま", reportName: "焼きかま（ちいかわ）", variant: "ちいかわ" },
  { product: "焼きかま", reportName: "焼きかま（ハチワレ）", variant: "ハチワレ" },
  { product: "焼きかま", reportName: "焼きかま（モモンガ）", variant: "モモンガ" },
  { product: "焼きかま", reportName: "焼きかま（和装なうさぎ）", variant: "和装なうさぎ" },
  { product: "焼きかま", reportName: "焼きかま（和装なくりまんじゅう）", variant: "和装なくりまんじゅう" },
  { product: "焼きかま", reportName: "焼きかま（和装なちいかわ）", variant: "和装なちいかわ" },
  { product: "焼きかま", reportName: "焼きかま（和装なハチワレ）", variant: "和装なハチワレ" },
  { product: "焼きかま", reportName: "焼きかま（和装なモモンガ）", variant: "和装なモモンガ" },
  { product: "舞妓さんなみんなのマスコット", reportName: "舞妓さんなみんなのマスコット（うさぎ）", variant: "うさぎ" },
  { product: "舞妓さんなみんなのマスコット", reportName: "舞妓さんなみんなのマスコット（ちいかわ）", variant: "ちいかわ" },
  { product: "舞妓さんなみんなのマスコット", reportName: "舞妓さんなみんなのマスコット（ハチワレ）", variant: "ハチワレ" },
  { product: "金ピカお守り", reportName: "金ピカお守り（和装なくりまんじゅうとシーサー）", variant: "和装なくりまんじゅうとシーサー" },
  { product: "金ピカお守り", reportName: "金ピカお守り（和装なちいかわとうさぎ）", variant: "和装なちいかわとうさぎ" },
  { product: "金ピカお守り", reportName: "金ピカお守り（和装なハチワレとラッコ）", variant: "和装なハチワレとラッコ" },
  { product: "金ピカお守り", reportName: "金ピカお守り（和装なモモンガと古本屋）", variant: "和装なモモンガと古本屋" },
  { product: 'ふくれジャガード 舟形ポーチ', reportName: 'ふくれジャガード 舟形ポーチ（ハチワレ）', variant: 'ハチワレ' },
  { product: '刺繍入り 今治産ハンカチタオル', reportName: '刺繍入り 今治産ハンカチタオル 和装なうさぎ', variant: '和装なうさぎ' },
  { product: 'スマホに貼れるサイズの和紙ステッカー', reportName: 'スマホに貼れるサイズの和紙ステッカー（和装なちいかわ）', variant: '和装なちいかわ' },
  { product: 'ピンバッジ', reportName: 'ピンバッジ（ロゴ）', variant: 'ロゴ柄' },
];
