import type { StockItem } from './store-database';
import type { ClinicStockData } from './clinic-stock-observations';
import { characterNames } from './store-stock-display.ts';

// Apply attribution only to the search URLs we build here. Do not alter externally issued URLs.
const ambassadorId = '6029139991';

export function mercariSearchUrl(keyword: string) {
  const encoded = encodeURIComponent(keyword).replaceAll('!', '%21');
  let url = 'https://jp.mercari.com/search?keyword=' + encoded + '&status=on_sale';
  if (keyword.includes('マスコット') && !keyword.includes('セット')) {
    const exclude = keyword === 'クリスマスの精 マスコット ちいかわ' ? 'セット ハチワレ うさぎ' : 'セット';
    url += '&exclude_keyword=' + encodeURIComponent(exclude);
  }
  return url + '&afid=' + ambassadorId;
}

export function releaseMercariUrl(product: {date: string; category: string; mercariKeyword?: string}, now = Date.now()) {
  const keyword = product.mercariKeyword?.trim();
  return keyword && product.category !== '食品' && Date.parse(product.date + 'T00:00:00+09:00') <= now
    ? mercariSearchUrl(keyword) : null;
}

const clinic = 'ちいかわクリニック';
const goods = /マスコット|ぬいぐるみ|チャーム|キーホルダー|ストラップ|ステッカー|お守り|がま口|箸|ポーチ|根付け|ハンカチ|タオル|手ぬぐい|ケース|巾着|ヘアゴム|ピン|マグネット|スタンド|ファイル|缶バッジ|ヘアバンド|アクスタ|Tシャツ|ソックス/u;
const names = characterNames.join('|');
const suffix = new RegExp('^(.+?)\\s+(' + names + ')$', 'u');
const design = new RegExp('^(?:ナースな|ドクターな|和装な|稲荷な|牛さん|健康|縁結び|必勝|心願成就|合格祈願|金運上昇|開運招福)?(' + names + ')$', 'u');
const norm = (text: string) => text.normalize('NFKC').replace(/\s+/gu, '').toLowerCase();
const brands = [
  ['chiikawa-clinic-', clinic], ['chiikawa-bakery-', 'ちいかわベーカリー'],
  ['mogumogu-', 'ちいかわもぐもぐ本舗'], ['baby-castella-', 'ちいかわベビーカステラ'],
  ['chiikawa-yaki-', 'ちいかわ焼き'],
];

// A series name or a list of characters is not evidence for a specific design.
function identify(shop: string, title: string, raw: string, variant: string) {
  let name = title.normalize('NFKC').trim();
  let token = variant.normalize('NFKC').trim();
  if (/食品|クッキー|焼きかま|アイスキャンディ|ノベルティ|購入特典|公式画像参照/u.test(raw)) return;
  if (!token) {
    const match = name.match(/^(.+?)\s*\(([^()]+)\)$/u) ?? name.match(suffix);
    if (match) [, name, token] = match;
    else if (shop === 'mogumogu-kamakura' && name === 'おいしい季節のシャカシャカキーホルダーくりまんじゅう') {
      name = 'おいしい季節のシャカシャカキーホルダー';
      token = 'くりまんじゅう';
    } else if (shop.startsWith('chiikawa-land-') &&
      ['ツリーなうさぎマスコット', '動く!?ツリーなうさぎぬいぐるみ', '優しくなったうさぎとお守りセット'].includes(name)) token = 'うさぎ';
  }
  const character = design.exec(norm(token))?.[1];
  if (!goods.test(name) || !character || !norm(raw).replaceAll(/ちいかわ(?:クリニック|焼き|ベーカリー|もぐもぐ本舗|らんど|パーク)/gu, '').includes(character)) return;
  if (shop.startsWith('chiikawa-clinic-') && !name.startsWith(clinic)) name = clinic + ' ' + name;
  return { name, token, character };
}

function keywordFor(shop: string, {name, token, character}: NonNullable<ReturnType<typeof identify>>) {
  let prefix = brands.find(([id]) => shop.startsWith(id))?.[1] ?? 'ちいかわ';
  if (name.startsWith(clinic) || name.startsWith(prefix) || (prefix === 'ちいかわ' && token === 'ちいかわ')) prefix = '';
  const stem = name.replace('伏見店限定 ', '伏見稲荷 ').replace('伏見稲荷 伏見稲荷', '伏見稲荷')
    .replace(/^ラバーストラップキーホルダー$/u, 'ラバーストラップ キーホルダー')
    .replace(/^おいしい季節のシャカシャカキーホルダー$/u, 'おいしい季節 シャカシャカキーホルダー')
    .replace(/^和装なみんなのマスコット$/u, '和装 マスコット')
    .replace('歯なみんなのマスコット', '歯なみんな マスコット');
  if (name === 'クリスマスの精マスコット') return 'クリスマスの精 マスコット ' + token;
  if (character === 'うさぎ' && name.includes(character) && token === character) token = '';
  return [prefix, stem, token].join(' ').trim().replace(/\s+/gu, ' ');
}

type SearchChoice = { character: string; url: string; raw: string; time: number };
type Report = {
  id: string; name: string; raw: string; variant: string; time: number; sold: boolean;
  choice: ReturnType<typeof identify>;
};

// Resolve at build time from the same store records that supply the displayed timelines.
export function buildSoldOutSearch(items: StockItem[], source: ClinicStockData) {
  const stores = new Map<string, Report[]>();
  function add(shop: string, row: Omit<Report, 'choice'>) {
    if (!stores.has(shop)) stores.set(shop, []);
    stores.get(shop)!.push({ ...row, choice: identify(shop, row.name, row.raw, row.variant) });
  }
  for (const {id, name, stores} of items) for (const {storeId, variants} of stores) {
    for (const {raw, name: variant = '', events} of variants) {
      if (!events.length) continue;
      const time = Math.max(...events.map(e => Date.parse(e.reportedAt)));
      const sold = Number.isFinite(time) && events.filter(e => Date.parse(e.reportedAt) === time)
        .every(e => e.status === 'sold-out-reported' && /^https:\/\/x\.com\/\w+\/status\/\d+$/u.test(e.sourceUrl));
      add(storeId, {id, name, raw, variant, time, sold});
    }
  }
  // Images may rule out a previous notice but never create a product or a search by themselves.
  for (const board of source.imageStockSnapshots ?? []) for (const {name, status} of board.items) {
    if (status !== 'sold-out-reported') add(board.storeId, {
      id: '', name, raw: name, variant: '', time: Date.parse(board.reportedAt), sold: false,
    });
  }
  const links = new Map<string, SearchChoice[]>();
  for (const [shop, rows] of stores) {
    const family = (text: string) => {
      const value = norm(text).replace(/^ちいかわクリニック/u, '');
      return shop === 'mogumogu-kamakura' && value === '天削箸和装なうさぎ' ? '和装なみんなの天削箸うさぎ' : value;
    };
    for (const row of rows) {
      if (!row.sold || !row.choice) continue;
      const {name, token, character} = row.choice;
      const board = source.clinicInventory?.[shop];
      if (name.startsWith(clinic) && board) {
        const time = Date.parse(board.reportedAt);
        if (time > row.time || (time === row.time && !board.soldOutProducts.some(raw => family(raw) === family(row.raw)))) continue;
      }
      const same = [family(row.raw), family(name), family(name + '(' + token + ')')];
      const superseded = rows.some(other => {
        if (other === row || other.time < row.time || (other.time === row.time && other.sold)) return false;
        if (other.choice) {
          if (other.choice.character !== character) return false;
          if (family(other.choice.name) === family(name) && norm(other.choice.token) === norm(token)) return true;
        }
        if (other.variant && norm(other.variant) !== norm(token)) return false;
        return other.id === row.id || same.includes(family(other.raw)) || (!other.variant && same.includes(family(other.name)));
      });
      if (superseded) continue;
      const key = shop + '/' + row.id;
      const choices = links.get(key) ?? [];
      const url = mercariSearchUrl(keywordFor(shop, row.choice));
      if (!choices.some(c => c.url === url)) choices.push({ character, url, raw: row.raw, time: row.time });
      links.set(key, choices);
    }
  }
  return (shop: string, id: string, report?: { name: string; reportedAt: string }) => {
    const choices = links.get(shop + '/' + id) ?? [];
    // Temporary venues keep separate cards for each original announcement name.
    return report ? choices.filter(c => norm(c.raw) === norm(report.name) && c.time === Date.parse(report.reportedAt)) : choices;
  };
}
