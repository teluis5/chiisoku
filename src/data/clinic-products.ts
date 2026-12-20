import { releaseProducts } from './release-catalog';
import clinicStockCatalog from './clinic-stock-catalog.json';
import { clinicInventoryHistory, clinicInventoryReports } from './stock-reports';

const market = 'https://chiikawamarket.jp';
export const clinicProductSource = market + '/collections/chiikawaclinic';

export interface ClinicProduct {
  name: string;
  category: string;
  variants?: readonly string[];
  infoUrl?: string;
}

const trio = ['ちいかわ', 'ハチワレ', 'うさぎ'];
const mascotCharacters = [...trio, 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー', '古本屋', 'ポシェットの鎧さん'];
const normalizeName = (name: string) => name.normalize('NFKC').replace(/\s+/gu, '').toLowerCase();
const reportedNames = new Set([
  ...Object.values(clinicInventoryReports).flatMap(report => report.soldOutProducts),
  ...Object.values(clinicInventoryHistory).flatMap(reports => reports.flatMap(report => report.soldOutProducts)),
].map(normalizeName));

const baseProducts: ClinicProduct[] = [
  {
    name: '歯なみんなのマスコット', category: 'マスコット', variants: mascotCharacters,
    infoUrl: market + '/collections/chiikawaclinic-toothgroup-mascot',
  },
  {
    name: 'お薬手帳＆診察券カバー', category: '雑貨',
    variants: ['ナースなみんな', 'まけるもんか～！！！'],
    infoUrl: market + '/collections/chiikawaclinic-medicinenotebook-cover',
  },
  ...releaseProducts.filter(product => product.series === 'clinic').map(product => ({
    name: product.name, category: product.category, infoUrl: '/guides/releases/' + product.id + '/',
    variants: product.id === 'clinic-mascot' ? [...mascotCharacters, 'オデ', 'カブトムシ', 'あのこ'] : undefined,
  })),
  {
    name: 'トレーディング巾着ポーチ', category: '雑貨',
    infoUrl: 'https://x.com/chiikawa_land/status/2130960525882503186',
  },
  {
    name: 'レントゲンなレンチキュラーキーホルダー', category: '雑貨', variants: trio,
    infoUrl: market + '/collections/20261211/products/4571609416548',
  },
  {
    name: 'みんなでみがこう 歯なみんなのマルチスタンド', category: '文房具', variants: trio,
    infoUrl: market + '/products/4571609412878',
  },
  {
    name: '食べるのが楽しいお茶碗とレンゲセット', category: 'キッチン',
    infoUrl: market + '/collections/chiikawaclinic-fun-eating-ricebowl-soup-spoon-set',
  },
  {
    name: 'ほどよく飲酒する時のステンレスタンブラー', category: 'キッチン',
    infoUrl: market + '/collections/tumbler/products/4571609416456',
  },
];

const baseNames = new Set(baseProducts.map(product => normalizeName(product.name)));
export const clinicProducts: ClinicProduct[] = [
  ...baseProducts,
  ...clinicStockCatalog.filter(product =>
    !baseNames.has(normalizeName(product.name)) && reportedNames.has(normalizeName(product.name))
  ),
];
