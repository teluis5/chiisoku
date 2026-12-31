import type { Listing, ProductLine } from './store-database';

export const normal = (name: string) => name.normalize('NFKC').replace(/\s+/gu, '').toLowerCase();
type Alias = { product: string; reportName: string; variant: string };
const FUSHIMI = 'mogumogu-fushimi';
const DARUMA = '伏見店限定 稲荷だるまぬいぐるみ';

// Same charm and inscription in the two stores' own posts, with different punctuation.
const otaruEma = new Map([
  ['ミニ絵馬根付け健康ちいかわ', 'ミニ絵馬根付け（健康 ちいかわ）'],
  ['ミニ絵馬根付け縁結び(古本屋)', 'ミニ絵馬根付け（縁結び 古本屋）'],
  ['ミニ絵馬根付け開運招福ラッコ', 'ミニ絵馬根付け 開運招福（ラッコ）'],
]);

// Only these observed styles are equivalent. Never strip all parenthesized
// suffixes: a design, flavour, size or price may differ by branch.
function matchedVariant(name: string, pattern: RegExp, product: string) {
  const match = name.match(pattern);
  return match && { name: product, variant: match[1] };
}

function forLand(raw: string): {name: string; variant?: string} | null | undefined {
  const compact = raw.normalize('NFKC').replace(/\s+/gu, '');
  const line = matchedVariant(compact, /^ふわふわヘアバンド\((ちいかわ|ハチワレ|うさぎ|モモンガ)\)$/, 'ふわふわヘアバンド')
    ?? matchedVariant(compact, /^クリスマスの精マスコット\((ちいかわ|ハチワレ|うさぎ)\)$/, 'クリスマスの精マスコット')
    ?? matchedVariant(compact, /^ラバーストラップキーホルダー\((ちいかわ|ハチワレ|うさぎ|モモンガ|くりまんじゅう|ラッコ|シーサー|古本屋)\)$/, 'ラバーストラップキーホルダー')
    ?? matchedVariant(compact, /^ラバーストラップキーホルダー(くりまんじゅう)$/, 'ラバーストラップキーホルダー')
    ?? matchedVariant(compact, /^ちいかわクリニック歯なみんなのマスコット\(([^()]+)\)$/, 'ちいかわクリニック 歯なみんなのマスコット')
    ?? matchedVariant(compact, /^ちいかわクリニックみんなでみがこう歯なみんなのマルチスタンド\((ちいかわ|ハチワレ|うさぎ)\)$/, 'ちいかわクリニック みんなでみがこう 歯なみんなのマルチスタンド');
  if (line) return line;
  if (/^(ちいかわ)?マスコットセット\(福の神なくりまんじゅう・おかめ\)$/.test(compact))
    return { name: 'マスコットセット（福の神なくりまんじゅう・おかめ）' };
  if (/^ちいかわクリニック巾着ポーチ(\(全5種\))?$/.test(compact)) return { name: 'ちいかわクリニック 巾着ポーチ' };
  if (['ツリーなうさぎマスコット', '動く!?ツリーなうさぎぬいぐるみ', '優しくなったうさぎとお守りセット',
       'mitamemoカップコースター', 'ちいかわおちょこ3(全6種)'].includes(compact) || raw.startsWith('ちいかわクリニック ')) return { name: raw };
}

function forBranch(id: string, name: string) {
  const text = name.normalize('NFKC').replace(/\s+/gu, '');
  if (id.startsWith('baby-castella-')) {
    return matchedVariant(text, /^メタルチャームキーホルダー\((ちいかわ|ハチワレ|うさぎ)\)$/, 'メタルチャームキーホルダー')
      ?? matchedVariant(text, /^アイスキャンディ(うさぎ|ちいかわ|ハチワレ)$/, 'アイスキャンディ');
  }
  if (id.startsWith('chiikawa-yaki-')) {
    return matchedVariant(text, /^ちいかわ焼きマスコット\((ちいかわ|ハチワレ|うさぎ|モモンガ|ラッコ|くりまんじゅう)\)$/, 'ちいかわ焼きマスコット');
  }
  if (id.startsWith('chiikawa-bakery-') && text === 'コロネなマスコット(古本屋)') {
    return { name: 'コロネなマスコット', variant: '古本屋' };
  }
  if (!id.startsWith('mogumogu-')) return;
  if (id === FUSHIMI) {
    if (text === '伏見店限定舞妓さんなみんなの4枚セットステッカー') return { name: '舞妓さんなみんなの4枚セットステッカー' };
    if (text === 'きゅーぶかすてら抹茶') return { name: 'きゅーぶかすてら（抹茶）' };
    if (text === '和装なみんなマスコットハチワレ') return { name: '和装なみんなのマスコット', variant: 'ハチワレ' };
    return;
  }
  const wasou = matchedVariant(text, /^和装な(?:みんなの?)?マスコット\(([^()]+)\)$/, '和装なみんなのマスコット');
  if (wasou) return wasou;
  if (id === 'mogumogu-kawagoe') {
    if (text === 'スマホに貼れるサイズの和紙ステッカー(和装な古本屋)') return { name: 'スマホに貼れるサイズの和紙ステッカー', variant: '和装な古本屋' };
    if (text === '川越店限定ポケット付きミニ小銭入れ総柄鯛だらけ') return { name: 'ポケット付きミニ小銭入れ', variant: '総柄 鯛だらけ' };
    if (text === '鯛だらけなパタパタメモ') return { name: 'パタパタメモ', variant: '鯛だらけ' };
    return matchedVariant(text, /^犬張り?子になっちゃったマスコット\(([^()]+)\)$/, '犬張り子になっちゃったマスコット')
      ?? matchedVariant(text, /^ふくれジャガード舟形ポーチ\((ちいかわ|ハチワレ|うさぎ)\)$/, 'ふくれジャガード 舟形ポーチ')
      ?? matchedVariant(text, /^ふくれジャガードワイヤーポーチ\((ちいかわ|ハチワレ|うさぎ)\)$/, 'ふくれジャガード ワイヤーポーチ')
      ?? matchedVariant(text, /^焼きかま\(([^()]+)\)$/, '焼きかま')
      ?? matchedVariant(text, /^ミニ提灯マグネット\(?(人力車|鯛だらけ)\)?$/, 'ミニ提灯マグネット');
  }
  if (id !== 'mogumogu-otaru') return;
  const ema = otaruEma.get(text);
  if (ema) return { name: ema };
  // These particular posts enumerate individual options. Other multi-character
  // names can describe a single design, so leave those names intact.
  if (text === 'シマエナガなOTARUのおみやげキーホルダー(ちいかわ・ハチワレ・うさぎ・モモンガ)')
    return { name: 'シマエナガなOTARUのおみやげキーホルダー', variants: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ'] };
  if (text === '小樽限定レトロ看板なスマホに貼れるステッカー(ちいかわ・うさぎ・シーサー・くりまんじゅう)')
    return { name: 'レトロ看板なスマホに貼れるサイズのステッカー', variants: ['ちいかわ', 'うさぎ', 'シーサー', 'くりまんじゅう'] };
  if (text === '小樽限定Tシャツレトロオートミール(M.L)')
    return { name: 'Tシャツ レトロ', variants: ['オートミールM', 'オートミールL'] };
  if (text === 'ミニフレームマグネット和装なちいかわ・ハチワレ・うさぎ') return { name: '和装なみんなのミニフレームマグネット' };
  if (text === 'ミニ提灯マグネット和装なみんな') return { name: '和装なみんなのミニ提灯マグネット' };
  if (text === '保冷エコバッグ和装なみんなネイビー') return { name: '保冷エコバッグ', variant: '和装なみんな ネイビー' };
  if (text === '小樽限定ステンドグラスなフレークシール') return { name: 'ステンドグラスなクリアフレークシール' };
  return matchedVariant(text, /^小樽限定シマエナガになっちゃった!ぬいぐるみ\(?(ちいかわ|ハチワレ|うさぎ)\)?$/, 'シマエナガになっちゃった！ ぬいぐるみ')
    ?? matchedVariant(text, /^小樽限定ステンドグラスなガラス箸置き\(?([^()]+)\)?$/, 'ステンドグラスなガラス箸置き')
    ?? matchedVariant(text, /^小樽限定ガラスタンブラー(レトロ|牛さん)$/, 'ガラスタンブラー')
    ?? matchedVariant(text, /^小樽限定ガラス豆皿(レトロ|牛さん)$/, 'ガラス豆皿')
    ?? matchedVariant(text, /^小樽限定耐熱ガラスマグカップ(レトロ|牛さん)$/, '耐熱ガラスマグカップ')
    ?? matchedVariant(text, /^小樽限定ミニキャンバスマグネット(牛さん|レトロ)$/, 'ミニキャンバスマグネット')
    ?? matchedVariant(text, /^小樽限定ミニフレームマグネット(牛さん|レトロ)$/, 'ミニフレームマグネット')
    ?? matchedVariant(text, /^小樽限定レトロなマスコット\(([^()]+)\)$/, '小樽 レトロなマスコット')
    ?? matchedVariant(text, /^小樽限定足袋ソックス(牛さん.+)$/, '足袋ソックス')
    ?? matchedVariant(text, /^小樽限定コレクションピンバッジ(牛さんな.+)$/, 'コレクションピンバッジ')
    ?? matchedVariant(text, /^小樽限定ランチサイズトートバッグ\((シマエナガ)\)$/, 'ランチサイズトートバッグ')
    ?? matchedVariant(text, /^小樽限定Tシャツレトロ(オートミール.+)$/, 'Tシャツ レトロ')
    ?? matchedVariant(text, /^小樽限定巾着ショルダーバッグ(レトロ.+)$/, '巾着ショルダーバッグ')
    ?? matchedVariant(text, /^ほどよいサイズの巾着\((シマエナガ)\)$/, 'ほどよいサイズの巾着')
    ?? matchedVariant(text, /^シマエナガなOTARUのおみやげキーホルダー\(?([^()]+)\)?$/, 'シマエナガなOTARUのおみやげキーホルダー')
    ?? matchedVariant(text, /^小樽限定レトロ看板なスマホに貼れるステッカー\(?([^()]+)\)?$/, 'レトロ看板なスマホに貼れるサイズのステッカー');
}

export function createIdentifier(listings: Listing[], aliases: Alias[]) {
  const directory = new Map(listings.map(row => [row.storeId + '/' + normal(row.name), row]));
  const fushimi = new Map(aliases.map(alias => [normal(alias.reportName), alias]));
  const oldShared = new Set(listings.filter(row => row.storeId === FUSHIMI && row.scope === 'shared').map(row => normal(row.name)));
  return (storeId: string, raw: string): ProductLine => {
    const alias = fushimi.get(normal(raw));
    const daruma = matchedVariant(raw, /^伏見店限定\s*稲荷だるまぬいぐるみ[（(]([^）)]+)[）)]$/u, DARUMA);
    const old = normal(alias?.product ?? daruma?.name ?? raw);
    const previousKey = oldShared.has(old) && storeId.startsWith('mogumogu-') ? old : old + '\0' + storeId;
    const land = storeId.startsWith('chiikawa-land-') ? forLand(raw) : undefined;
    const explicit = alias && (storeId === FUSHIMI || (storeId.startsWith('mogumogu-')
      && directory.get(storeId + '/' + normal(alias.product))?.scope === 'shared'));
    const line: Omit<ProductLine, 'key'> = land ?? (storeId === FUSHIMI && daruma ? daruma : null)
      ?? forBranch(storeId, raw) ?? (explicit ? { name: alias.product, variant: alias.variant } : { name: raw });
    const canonical = normal(line.name);
    const listing = directory.get(storeId + '/' + canonical);
    let key = canonical + '\0' + storeId;
    if (land) key = 'land/' + canonical;
    // Reports from each named branch can identify the same precise variant.
    // These IDs group only documented products. They do not create a store listing or copy a price.
    if (['chiikawa-bakery-omokado', 'chiikawa-bakery-osaka', 'chiikawa-bakery-mini'].includes(storeId)
        && /^(コーヒー入り巾着\(カフェインレス\)|紅茶缶\(アールグレイティー\)|キャンディ入り巾着|クッキー缶\((転んだ|パンなみんな)\)|スタッフさんなマスコット\(モモンガ\))$/u.test(canonical)) {
      key = 'bakery/' + canonical;
    }
    if (['mogumogu-otaru', 'mogumogu-fushimi', 'mogumogu-kawagoe'].includes(storeId)
        && /^(ちいかわばうむ|もぐもぐお守り\(ハチワレ\)|きゅーぶかすてら\((いちご|プレーン|抹茶)\)|ミニ絵馬根付け\((金運上昇くりまんじゅう|合格祈願シーサー)\))$/u.test(canonical)) {
      key = canonical;
    }
    if (['mogumogu-fushimi', 'mogumogu-otaru'].includes(storeId)
        && /^(ミニ絵馬根付け(\(健康ちいかわ\)|\(縁結び古本屋\)|開運招福\(ラッコ\))|小風呂敷\((あんみつ|みんなもぐもぐ)\))$/u.test(canonical)) {
      key = canonical;
    }
    if (['mogumogu-fushimi', 'mogumogu-kawagoe'].includes(storeId)
        && /^(湯呑み\(どんぐり\)|大きめトートバッグ\(もぐもぐ\)|かぶせティッシュケース\(うさぎ\)|2\.5丸がま口\(うさぎ\))$/u.test(canonical)) {
      key = canonical;
    }
    if (listing?.scope === 'exclusive') key = canonical + '\0' + storeId;
    if (listing?.scope === 'shared') key = listing.family === 'mogumogu' ? canonical : listing.family + '/' + canonical;
    const previousShared = land?.variant && canonical.includes('マルチスタンド') ? 'land/' + normal(raw) : undefined;
    return { ...line, key, previousKey, previousShared };
  };
}
