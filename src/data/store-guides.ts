import { shops, type ShopItem } from './shops';
import { getVenueCoordinates } from './venue-locations';

const fushimi = shops.find(shop => shop.id === 'mogumogu-fushimi');
if (!fushimi) throw new Error('Missing Kyoto Fushimi shop record');

// 各店の公式案内で友だち追加先を確認（2026-12-23）。抽選の会場は整理券ナビで案内する。
const mogumoguLine = 'https://lin.ee/Di0FUyj';
const kyoto = {
  ...fushimi,
  checkedAt: fushimi.visit!.checkedAt,
  intro: '舞妓さんやきつねに扮したちいかわたちのグッズを扱うお店。京都伏見店限定のお菓子や雑貨のほか、記念撮影を楽しめるスポットもあります。',
  illustration: '/mogumogu-fushimi.svg',
  address: '〒612-0807 ' + fushimi.visit!.address,
  hours: fushimi.openingHours!,
  phone: '075-643-0050',
  servicePhone: '0120-975-316',
  serviceHours: '平日10:00〜17:00',
  facts: [
    ['営業日', '年中無休。季節や混雑状況などにより営業時間が変わることがあります。'],
    ['お支払い', '現金、クレジットカード、電子マネー、バーコード決済'],
    ['商品の取り置き', '取り置き・取り寄せともに受け付けていません。'],
    ['飲食スペース', 'お菓子や雑貨を販売する物販店です。カフェの営業はありません。'],
    ['駐車場・駐輪場', '専用スペースはありません。周辺の有料駐車場などを利用してください。'],
  ],
  map: { lat: 34.96799, lng: 135.77104 },
  landmark: '本町通と神幸道が交わる角。白い壁と格子、ピンクののれんが目印です。',
  routes: [
    { line: 'JR奈良線', stop: '稲荷駅', minutes: 5, directions: '改札を出て左へ。本町通を北に進み、神幸道との交差点を右に曲がるとすぐです。' },
    { line: '京阪本線', stop: '伏見稲荷駅', minutes: 10, directions: '伏見稲荷大社方面に向かい、稲荷橋とJRの踏切を渡ります。本町通を越えてすぐ左手です。' },
    { line: '京都市バス 南5系統', stop: '稲荷大社前', minutes: 5, directions: 'バス停から伏見稲荷大社方面へ。京阪の線路を越えたら、稲荷橋の方向へ進みます。' },
  ],
  officialUrl: fushimi.officialUrl!,
  faqUrl: 'https://www.chiikawamogumogu.jp/contact/',
  entry: [
    { when: '土・日・祝日', rule: '事前予約が必要', detail: '2026年10月31日からのルールです。予定枚数に達すると受付終了。予約したスマホを持参してください。' },
    { when: '2026年12月25日〜2027年1月11日', until: '2027-01-11', rule: '平日も事前予約が必要', detail: '12月25日（金）の来店分は12月24日（木）20時から受付。入店は1人1日1回までです。予定が変わったら取得後もキャンセルできます。' },
    { when: '上記以外の平日', rule: '混雑時は整理券を配布する場合あり', detail: '原則は通常入店です。混み具合によっては当日分の配布が終わることもあります。' },
  ],
  reservationLine: mogumoguLine,
  weekendGuide: 'https://www.chiikawamogumogu.jp/2026/10/23/post-2472/',
  reservation: '予約が必要な日は、来店前日の20時から「ちいかわもぐもぐ本舗」公式LINEでデジタルチケットを取得します。受付は先着順です。',
  conditions: 'チケットは1人1枚。小学生以下は同伴できます。会計は申込者のみ1回です。入店できても、希望の商品を購入できるとは限りません。',
  branch: '京都伏見店',
  goodsIntro: '「舞妓さんなみんな」のマスコットは全3種で各2,530円。1,000円以内のおみやげなら、京都伏見店限定の缶バッジやマスキングテープもあります。',
};

const branches: Record<string, string> = {
  'chiikawa-bakery-omokado': '表参道店',
  'shisa-omiyage': '浦添店',
  'chiikawa-land-tokyo-station': 'TOKYO Station',
  'magical-umeda': '梅田HEP FIVE店',
  'chiikawa-park-store-osaka': '大阪・LUCUA SOUTH',
};
const descriptions: Record<string, [string, string]> = {
  'mogumogu-otaru': [
    '小樽の堺町通りで、シマエナガや小樽運河をモチーフにした限定品を探せます。同じ住所にベビーカステラの売り場もあります。',
    '小樽限定のバター飴は864円、北海道メロンクッキー缶は918円。雑貨はレトロなマスコットやガラスの豆皿などがあります。',
  ],
  'mogumogu-kawagoe': [
    '菓子屋横丁にある川越店。犬張り子のマスコットや、河越茶など、川越らしいおみやげを扱います。',
    '川越限定の犬張り子のマスコットは1,980円。お菓子は抹茶クリーム大福や12枚入りのおみやげクッキーもあります。',
  ],
  'mogumogu-kamakura': [
    '鶴岡八幡宮の二の鳥居前にあるお店。大仏や紫陽花、湘南の風景をモチーフにした鎌倉限定品を扱います。',
    '大仏なぬいぐるみは全4種、紫陽花アフロなマスコットは全3種。湘南ゴールドを使ったクッキー缶やレモンバターケーキもあります。',
  ],
};
const phones: Record<string, string> = { 'mogumogu-otaru': '0134-65-7172', 'mogumogu-kawagoe': '049-292-1960' };
export function getStoreGuide(shop: ShopItem) {
  const visit = shop.visit!;
  if (shop.id === kyoto.id) return { ...kyoto, visit, addressPoint: false, menu: false };
  const options = { includeAddressPoints: true };
  const coords = getVenueCoordinates(shop.prefecture, visit.mapKey ?? shop.name, options)
    ?? getVenueCoordinates(shop.prefecture, shop.locationKey ?? shop.place, options);
  const map = visit.point ?? (coords && { lat: coords.latitude, lng: coords.longitude });
  if (!map) throw new Error('Missing store location: ' + shop.id);
  const mogu = shop.brand === 'もぐもぐ本舗';
  const menu = shop.brand === 'カフェ・飲食';
  const hasServicePhone = shop.id === 'mogumogu-kawagoe' || shop.id === 'mogumogu-kamakura';
  const campaign = shop.brand === 'ちいかわらんど';
  const intro = descriptions[shop.id]?.[0] ?? visit.tip;
  const goodsIntro = descriptions[shop.id]?.[1]
    ?? (shop.id.startsWith('chiikawa-yaki-') ? 'グッズはちいかわ焼きと一緒に購入できます。1人各商品1点まで。味やキャラクターは時期によって変わります。'
    : shop.id.startsWith('baby-castella-') ? '持ち帰りのメニューと店頭グッズを紹介します。スーベニアはフード1点につき1点までです。'
    : shop.id.startsWith('chiikawa-restaurant-') ? 'レストランのメニューと併設ショップで発表されたグッズです。'
    : campaign ? 'この店舗を指定した公式告知から、商品やキャラクターごとの履歴を確認できます。'
    : '');
  return {
    ...shop, visit, branch: branches[shop.id] ?? shop.name.split(' ').slice(1).join(' '), intro,
    checkedAt: visit.checkedAt, address: visit.address, hours: shop.openingHours!, addressPoint: Boolean(visit.point),
    phone: phones[shop.id], servicePhone: hasServicePhone ? '0120-975-316' : undefined, serviceHours: hasServicePhone ? '平日10:00〜17:00' : undefined,
    facts: [] as string[][], routes: [] as typeof kyoto.routes, landmark: shop.place, map, menu,
    illustration: menu ? '/home-icons/cafe.webp' : '/home-icons/area.webp',
    officialUrl: shop.officialUrl!, faqUrl: mogu ? 'https://www.chiikawamogumogu.jp/contact/' : undefined,
    reservationLine: ['mogumogu-otaru', 'mogumogu-kawagoe'].includes(shop.id)
      && visit.admissionUntil === '2027-01-11' ? mogumoguLine : undefined,
    weekendGuide: undefined,
    entry: [] as typeof kyoto.entry, reservation: visit.admission, conditions: undefined, goodsIntro,
  };
}
