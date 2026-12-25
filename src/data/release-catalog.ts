import { releaseImages } from './release-catalog-images.ts';

export const releaseCatalogPath = '/guides/releases/';
export const releaseCatalogChecked = '2026-12-17';

export const salesChannels = {
  online: '公式通販',
  stores: '常設店',
  popup: '期間限定店',
  convenience: 'コンビニ',
} as const;

type SalesChannel = keyof typeof salesChannels;
type SalesListing = { channel: SalesChannel; name: string; url: string; timing?: string };

const pocketAnnouncement = 'https://prtimes.jp/main/html/rd/p/000000049.000156996.html';
const pocketNote = 'アプリボット／©nagano / chiikawa committee Developed by Applibot, Inc.';
const bakeryAnnouncement = 'https://prtimes.jp/main/html/rd/p/000000339.000086964.html';
const clinicAnnouncement = 'https://prtimes.jp/main/html/rd/p/000000083.000168561.html';
const sevenAnnouncement = 'https://prtimes.jp/main/html/rd/p/000001373.000155396.html';

export const releaseSeries = {
  'snow-white': {
    label: '白雪姫',
    title: 'ちいかわぽけっと 第5弾｜白雪姫',
    description: '白雪姫の衣装やりんごをモチーフにしたグッズ。全7種のマスコットや、りんごの形のマグカップが登場します。',
    cover: releaseImages['snow-mascot'],
    source: pocketAnnouncement,
    credit: pocketNote,
    guide: '/events/chiikawa-pocket-5/',
    guideLabel: '第5弾の会場・商品一覧を見る',
  },
  circus: {
    label: 'サーカス',
    title: 'ちいかわぽけっと 第5弾｜サーカス',
    description: 'サーカス衣装のちいかわたちが、アクリルスタンドやクリアファイルに登場します。',
    cover: releaseImages['circus-stand'],
    source: pocketAnnouncement,
    credit: pocketNote,
    guide: '/events/chiikawa-pocket-5/',
    guideLabel: '第5弾の会場・商品一覧を見る',
  },
  'bakery-nagoya': {
    label: 'ベーカリー',
    title: 'ちいかわベーカリー 名古屋',
    description: '名古屋PARCOの期間限定ショップ。小豆のコンポートとマーガリンチップを使った名古屋限定の食パンも登場しました。',
    cover: releaseImages['nagoya-bread'],
    source: bakeryAnnouncement,
    credit: 'エルティーアール／©nagano',
    guide: '/news/chiikawa-bakery-nagoya-2026/',
    guideLabel: '名古屋会場の営業時間・入店案内を見る',
  },
  clinic: {
    label: 'クリニック',
    title: 'ちいかわクリニック 第1弾',
    description: 'ナース姿のマスコットや、レントゲン・おくすり袋をモチーフにした雑貨を掲載しています。',
    cover: releaseImages['clinic-mascot'],
    source: clinicAnnouncement,
    credit: 'グレイ・パーカー・サービス／©nagano',
    guide: '/clinic/',
    guideLabel: 'ちいかわクリニックの会場・入店案内を見る',
  },
  seven: {
    label: 'セブンコラボ',
    title: '冬もちいかわとワクワクしよっ！',
    description: 'セブン‐イレブンの冬コラボ。作中に登場したオムライスや、ちいかわデザインのカフェラテカップを掲載しています。',
    cover: releaseImages['seven-campaign'],
    source: sevenAnnouncement,
    credit: 'セブン‐イレブン・ジャパン／©nagano',
    guide: '/news/chiikawa-seven-eleven-winter-2026/',
    guideLabel: 'セブン‐イレブンのコラボ企画を見る',
  },
} as const;

type ReleaseSeriesId = keyof typeof releaseSeries;
type ReleaseProduct = {
  id: keyof typeof releaseImages;
  series: ReleaseSeriesId;
  name: string;
  category: string;
  date: string;
  dateLabel?: string;
  price: string;
  description: string;
  sales: readonly SalesListing[];
  mercariKeyword?: string;
};

const pocketSales = [
  { channel: 'online', name: 'ちいかわぽけっとグッズストア', url: 'https://chiikawa-pocket-goods-store.com/', timing: '12月19日 11:00から' },
  { channel: 'popup', name: 'ちいかわぽけっと POP UP STORE 第5弾', url: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/', timing: '12月19日の池袋を皮切りに順次開催。会場によって日程が異なります。' },
] satisfies SalesListing[];

const bakerySales = [
  { channel: 'popup', name: 'ちいかわベーカリー NAGOYA POP UP SHOP', url: 'https://chiikawabakery.jp/topics/20261124/', timing: '名古屋PARCO 西館8F。12月11日〜2027年1月11日（休館日あり）。' },
] satisfies SalesListing[];

const clinicSales = [
  { channel: 'online', name: 'ちいかわマーケット', url: 'https://chiikawamarket.jp/pages/chiikawaclinic', timing: '第1弾は11月27日 11:00から' },
  { channel: 'stores', name: 'ちいかわらんどの対象店舗', url: clinicAnnouncement, timing: '発売時の対象店舗はメーカーの発表をご確認ください。' },
  { channel: 'popup', name: 'ちいかわクリニックの催事会場', url: clinicAnnouncement, timing: '会場ごとに会期・入店方法が異なります。' },
] satisfies SalesListing[];

const sevenSales = [
  { channel: 'convenience', name: '全国のセブン‐イレブン', url: 'https://www.sej.co.jp/cmp/ck2612/', timing: '発売日や取り扱いは店舗によって異なります。' },
] satisfies SalesListing[];

export const releaseProducts: readonly ReleaseProduct[] = [
  {
    id: 'snow-mascot', series: 'snow-white', name: '白雪姫なマスコット', category: 'マスコット',
    mercariKeyword: 'ちいぽけ 白雪姫 マスコット',
    date: '2026-12-19', price: '各2,200円', description: '白雪姫をモチーフにした衣装のマスコット。全7種です。',
    sales: pocketSales,
  },
  {
    id: 'circus-stand', series: 'circus', name: 'サーカスなトレーディングアクリルスタンド', category: '雑貨',
    mercariKeyword: 'ちいぽけ サーカス アクリルスタンド',
    date: '2026-12-19', price: '単品495円／BOX 3,465円', description: 'サーカス衣装のアクリルスタンド。全7種で、単品はランダムです。',
    sales: pocketSales,
  },
  {
    id: 'snow-mug', series: 'snow-white', name: '白雪姫なりんごのマグカップ', category: '食器',
    mercariKeyword: 'ちいぽけ 白雪姫 マグカップ',
    date: '2026-12-19', price: '各2,200円', description: 'りんごをモチーフにしたマグカップ。全3種です。',
    sales: pocketSales,
  },
  {
    id: 'snow-badge', series: 'snow-white', name: '白雪姫なトレーディング刺繍缶バッジ', category: '雑貨',
    mercariKeyword: 'ちいぽけ 白雪姫 刺繍缶バッジ',
    date: '2026-12-19', price: '単品385円／BOX 2,695円', description: '白雪姫モチーフの刺繍缶バッジ。全7種で、単品はランダムです。',
    sales: pocketSales,
  },
  {
    id: 'circus-file', series: 'circus', name: 'サーカスなクリアファイル', category: '文具',
    mercariKeyword: 'ちいぽけ サーカス クリアファイル',
    date: '2026-12-19', price: '440円', description: 'サーカスモチーフのイラストを使ったクリアファイルです。',
    sales: pocketSales,
  },
  {
    id: 'nagoya-bread', series: 'bakery-nagoya', name: 'ちいかわ食パン（名古屋）', category: '食品',
    date: '2026-12-11', dateLabel: '名古屋会場で販売開始', price: '950円', description: '小豆のコンポートとマーガリンチップを入れた名古屋会場限定のパンです。',
    sales: bakerySales,
  },
  {
    id: 'nagoya-momonga', series: 'bakery-nagoya', name: 'スタッフさんなマスコット（モモンガ）', category: 'マスコット',
    mercariKeyword: 'ちいかわベーカリー スタッフ モモンガ マスコット',
    date: '2026-12-11', dateLabel: '名古屋会場で販売開始', price: '2,200円', description: 'ベーカリースタッフの制服を着たモモンガのマスコットです。',
    sales: bakerySales,
  },
  {
    id: 'nagoya-sand', series: 'bakery-nagoya', name: 'サンドなマスコット（ハチワレ）', category: 'マスコット',
    mercariKeyword: 'ちいかわベーカリー サンド ハチワレ マスコット',
    date: '2026-12-11', dateLabel: '名古屋会場で販売開始', price: '2,200円', description: 'ハチワレがパンに挟まれたデザインのマスコットです。',
    sales: bakerySales,
  },
  {
    id: 'seven-latte', series: 'seven', name: 'セブンカフェ ホットカフェラテ（コラボカップ）', category: '食品',
    date: '2026-12-04', dateLabel: '順次発売', price: 'R 220.32円／L 280.80円', description: 'ホットカフェラテR・Lのカップにちいかわたちが登場。カフェラテ取扱店舗が対象で、デザインの切り替え時期は店舗ごとに異なります。',
    sales: sevenSales,
  },
  {
    id: 'seven-omelette', series: 'seven', name: 'ちいかわ 三ツ星のオムライス', category: '食品',
    date: '2026-12-01', dateLabel: '順次発売', price: '537.84円', description: '作中に登場したオムライスをイメージした商品。星形のチーズがのっています。',
    sales: sevenSales,
  },
  {
    id: 'clinic-mascot', series: 'clinic', name: 'ナースなマスコット', category: 'マスコット',
    mercariKeyword: 'ちいかわクリニック ナース マスコット',
    date: '2026-11-27', price: '1,650円〜', description: '全12種。ちいかわ・ハチワレ・うさぎなど9種は各1,980円、オデとポシェットの鎧さんは各1,870円、カブトムシは1,650円です。',
    sales: clinicSales,
  },
  {
    id: 'clinic-xray-pouch', series: 'clinic', name: 'ぬいぐるみも入る！レントゲンなクリアポーチ', category: '雑貨',
    mercariKeyword: 'ちいかわクリニック レントゲン ポーチ',
    date: '2026-11-27', price: '1,430円', description: 'レントゲン写真をモチーフにした、ぬいぐるみを入れられるポーチです。',
    sales: clinicSales,
  },
  {
    id: 'clinic-medicine-pouch', series: 'clinic', name: 'ぬいぐるみも入る！おくすり袋風なポーチ', category: '雑貨',
    mercariKeyword: 'ちいかわクリニック おくすり袋 ポーチ',
    date: '2026-11-27', price: '1,980円', description: 'おくすり袋をモチーフにした、ぬいぐるみを入れられるポーチです。',
    sales: clinicSales,
  },
];

export function releaseDateLabel(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return `${year}年${month}月${day}日`;
}
