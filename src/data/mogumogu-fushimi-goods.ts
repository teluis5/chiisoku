import type { ImageMetadata } from 'astro';
import maikoMascot from '../assets/shops/mogumogu-fushimi/maiko-mascot-compact-ai.png';
import maikoAcrylic from '../assets/shops/mogumogu-fushimi/maiko-acrylic-compact-ai.png';
import maikoPouch from '../assets/shops/mogumogu-fushimi/maiko-pouch-compact-ai.png';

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
      ['舞妓さんなみんなの手触りのいいクリアファイル', 440],
      ['舞妓さんなみんなのマスキングテープ', 605],
      ['舞妓さんなみんなのパタパタふせん', 715],
      ['舞妓さんなみんなの4枚セットステッカー', 770],
      ['舞妓さんなみんなの大きめ缶バッジ', 385],
      ['舞妓さんなみんなのポケッタブルエコバッグ', 1650],
      ['Tシャツ 稲荷なみんな', 3850, 'M・L・XL'],
      ['Tシャツ 舞妓さんなみんな', 3850, 'M・L・XL'],
      ['ジップパーカー 舞妓さんなみんな', 6600, 'M・L・XL'],
      ['巾着ショルダーバッグ 舞妓さんなみんな', 2750],
      ['トートバッグ 舞妓さんなみんな', 3300],
    ],
    shared: [
      ['和装なみんなのマスコット', 2310, '全8種'],
      ['ちりめんがま口', 1540, '全3種'],
      ['ちりめんポーチ', 1430, '全3種'],
      ['ちりめん巾着', 1870, '全3種'],
      ['ふくれジャガード 舟形ポーチ', 1760, '全3種'],
      ['ふくれジャガード ワイヤーポーチ', 2860, '全3種'],
      ['ふくれジャガード ポシェット', 3630, '全3種'],
      ['和装なみんなのミニフレームマグネット', 495],
      ['和装なみんなのミニ提灯マグネット', 770],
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
      ['金平糖', 810, '京都伏見限定缶・店頭販売のみ'],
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
