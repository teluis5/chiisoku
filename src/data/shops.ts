export type ShopItem = {
  id: string;
  brand: 'ちいかわらんど' | 'カフェ・飲食' | 'もぐもぐ本舗' | 'まじかるちいかわ' | 'その他公式店' | '海外公式店';
  area: '北海道・東北' | '関東' | '北陸・東海' | '関西' | '中国・九州・沖縄' | '海外';
  prefecture: string;
  name: string;
  place: string;
  openedOn?: string;
  openingHours?: string;
  note?: string;
  officialUrl?: string;
};

export const shops: ShopItem[] = [
  // 北海道・東北
  { id: 'chiikawa-land-sapporo', brand: 'ちいかわらんど', area: '北海道・東北', prefecture: '北海道', name: 'ちいかわらんど 札幌パルコ店', place: '札幌PARCO' },
  { id: 'mogumogu-otaru', brand: 'もぐもぐ本舗', area: '北海道・東北', prefecture: '北海道', name: 'ちいかわもぐもぐ本舗 小樽店', place: '北海道小樽市' },
  { id: 'chiikawa-land-sendai', brand: 'ちいかわらんど', area: '北海道・東北', prefecture: '宮城県', name: 'ちいかわらんど 仙台パルコ店', place: '仙台PARCO' },
  // 関東
  { id: 'chiikawa-land-koshigaya', brand: 'ちいかわらんど', area: '関東', prefecture: '埼玉県', name: 'ちいかわらんど 越谷レイクタウン店', place: 'イオンレイクタウン', note: '2026年6月オープン' },
  { id: 'mogumogu-kawagoe', brand: 'もぐもぐ本舗', area: '関東', prefecture: '埼玉県', name: 'ちいかわもぐもぐ本舗 川越店', place: '川越 菓子屋横丁' },
  { id: 'chiikawa-land-harajuku', brand: 'ちいかわらんど', area: '関東', prefecture: '東京都', name: 'ちいかわらんど 原宿店', place: 'キデイランド原宿店' },
  { id: 'chiikawa-land-shinjuku', brand: 'ちいかわらんど', area: '関東', prefecture: '東京都', name: 'ちいかわらんど 新宿店', place: '新宿オカダヤビル等・新宿エリア' },
  { id: 'chiikawa-land-ikebukuro', brand: 'ちいかわらんど', area: '関東', prefecture: '東京都', name: 'ちいかわらんど 池袋パルコ店', place: '池袋PARCO', note: '2026年4月オープン' },
  { id: 'chiikawa-land-tokyo-station', brand: 'ちいかわらんど', area: '関東', prefecture: '東京都', name: 'ちいかわらんど TOKYO Station', place: '東京駅一番街 東京キャラクターストリート' },
  { id: 'chiikawa-land-solamachi', brand: 'ちいかわらんど', area: '関東', prefecture: '東京都', name: 'ちいかわらんど 東京スカイツリータウン・ソラマチ店', place: '東京ソラマチ' },
  { id: 'magical-shinjuku', brand: 'まじかるちいかわ', area: '関東', prefecture: '東京都', name: 'まじかるちいかわストア 新宿マルイ本館店', place: '新宿マルイ 本館' },
  { id: 'chiikawa-restaurant-ikebukuro', brand: 'カフェ・飲食', area: '関東', prefecture: '東京都', name: 'ちいかわレストラン 池袋パルコ店', place: '池袋PARCO', note: '事前予約制の場合あり' },
  { id: 'chiikawa-ramen-ikebukuro', brand: 'カフェ・飲食', area: '関東', prefecture: '東京都', name: 'ちいかわラーメン 豚 池袋パルコ店', place: '池袋PARCO', note: '営業形態は公式要確認' },
  { id: 'chiikawa-bakery-omokado', brand: 'カフェ・飲食', area: '関東', prefecture: '東京都', name: 'ちいかわベーカリー', place: '東急プラザ表参道「オモカド」', note: '事前予約制の場合あり' },
  { id: 'chiikawa-park-ikebukuro', brand: 'その他公式店', area: '関東', prefecture: '東京都', name: 'ちいかわパーク', place: 'サンシャインシティ アネックス B1F・1F', note: '体験型施設・チケット要確認' },
  { id: 'chiikawa-land-yokohama', brand: 'ちいかわらんど', area: '関東', prefecture: '神奈川県', name: 'ちいかわらんど 横浜店', place: 'マルイシティ横浜エリア' },
  // 北陸・東海
  { id: 'chiikawa-land-kanazawa', brand: 'ちいかわらんど', area: '北陸・東海', prefecture: '石川県', name: 'ちいかわらんど 金沢フォーラス店', place: '金沢フォーラス' },
  { id: 'chiikawa-land-nagoya', brand: 'ちいかわらんど', area: '北陸・東海', prefecture: '愛知県', name: 'ちいかわらんど 名古屋パルコ店', place: '名古屋PARCO 東館3F' },
  { id: 'magical-nagoya', brand: 'まじかるちいかわ', area: '北陸・東海', prefecture: '愛知県', name: 'まじかるちいかわストア 名古屋パルコ店', place: '名古屋PARCO 東館B1F' },
  // 関西
  { id: 'chiikawa-land-kyoto', brand: 'ちいかわらんど', area: '関西', prefecture: '京都府', name: 'ちいかわらんど 京都四条河原町店', place: '京都河原町エリア' },
  { id: 'mogumogu-fushimi', brand: 'もぐもぐ本舗', area: '関西', prefecture: '京都府', name: 'ちいかわもぐもぐ本舗 京都伏見店', place: '伏見稲荷エリア' },
  { id: 'chiikawa-land-umeda', brand: 'ちいかわらんど', area: '関西', prefecture: '大阪府', name: 'ちいかわらんど 大阪梅田店', place: 'キデイランド大阪梅田店' },
  { id: 'chiikawa-land-shinsaibashi', brand: 'ちいかわらんど', area: '関西', prefecture: '大阪府', name: 'ちいかわらんど 心斎橋パルコ店', place: '心斎橋PARCO' },
  { id: 'magical-umeda', brand: 'まじかるちいかわ', area: '関西', prefecture: '大阪府', name: 'まじかるちいかわストア 梅田HEP FIVE店', place: 'HEP FIVE' },
  { id: 'chiikawa-ramen-shinsaibashi', brand: 'カフェ・飲食', area: '関西', prefecture: '大阪府', name: 'ちいかわラーメン 豚 心斎橋パルコ店', place: '心斎橋PARCO', note: '営業形態は公式要確認' },
  // 中国・九州・沖縄
  { id: 'chiikawa-land-hiroshima', brand: 'ちいかわらんど', area: '中国・九州・沖縄', prefecture: '広島県', name: 'ちいかわらんど 広島パルコ店', place: '広島PARCO' },
  { id: 'chiikawa-land-fukuoka', brand: 'ちいかわらんど', area: '中国・九州・沖縄', prefecture: '福岡県', name: 'ちいかわらんど 福岡パルコ店', place: '福岡PARCO' },
  { id: 'chiikawa-restaurant-okinawa', brand: 'カフェ・飲食', area: '中国・九州・沖縄', prefecture: '沖縄県', name: 'ちいかわレストラン 沖縄PARCO CITY店', place: 'サンエー浦添西海岸 PARCO CITY' },
  { id: 'shisa-omiyage', brand: 'その他公式店', area: '中国・九州・沖縄', prefecture: '沖縄県', name: 'シーサーのおみやげやさん', place: 'サンエー浦添西海岸 PARCO CITY・那覇空港など' },
  // 海外の常設公式店。営業時間・入店方法は訪問前に運営元の案内を確認する。
  { id: 'chiikawa-shop-yongsan-seoul', brand: '海外公式店', area: '海外', prefecture: '韓国・ソウル', name: 'ちいかわショップ 龍山店', place: 'アイパークモール龍山店 リビングパーク3F ドーパミンステーション', note: '営業時間 10:30〜22:00（現地時間）', officialUrl: 'https://korean.visitseoul.net/shopping/ChiikawaShop/KOPkptqaw' },
  { id: 'chiikawa-shop-hong-kong-moko', brand: '海外公式店', area: '海外', prefecture: '香港・旺角', name: 'CHIIKAWA SHOP in HONG KONG', place: 'MOKO 新世紀廣場 MTR階 M10號舖', note: '営業時間 11:30〜21:30（現地時間）', officialUrl: 'https://www.moko.com.hk/zh-hans/shoppings/chiikawa-shop-in-hong-kong/' },
  { id: 'chiikawa-shop-taipei', brand: '海外公式店', area: '海外', prefecture: '台湾・台北', name: 'CHIIKAWA SHOP in TAIPEI', place: '台北市中山區長安西路19號', note: '営業時間・入店方法は公式案内をご確認ください', officialUrl: 'https://linktr.ee/0percent.taipei' },
  { id: 'chiikawa-obanyaki-taipei', brand: '海外公式店', area: '海外', prefecture: '台湾・台北', name: 'CHIIKAWA OBANYAKI in TAIPEI', place: '台北市大同區赤峰街41巷9號', note: '2026年11月21日オープン。営業時間 12:00〜20:00（現地時間）', officialUrl: 'https://prtimes.jp/main/html/rd/p/000000004.000187317.html/' },
  // 中国本土の開店済み旗艦店。営業時間・入店方法は訪問前に公式案内を確認する。
  { id: 'chiikawa-shop-shanghai', brand: '海外公式店', area: '海外', prefecture: '中国・上海', name: 'ちいかわ 上海旗艦店', place: '上海黄浦区南京东路139号', openedOn: '2025-09-27', openingHours: '10:00〜22:00（現地時間）', officialUrl: 'https://weibo.com/7963282024/Q50dMf72A' },
  { id: 'chiikawa-shop-hangzhou', brand: '海外公式店', area: '海外', prefecture: '中国・杭州', name: 'ちいかわ 杭州旗艦店', place: '湖滨in77（杭州市上城区东坡路2号）', openedOn: '2026-04-26', note: '営業時間・入店方法は公式案内をご確認ください', officialUrl: 'https://weibo.com/7963282024' },
  { id: 'chiikawa-shop-nanjing', brand: '海外公式店', area: '海外', prefecture: '中国・南京', name: 'ちいかわ 南京旗艦店', place: '南京新百中心（南京市中山南路1号）', openedOn: '2026-07-24', note: '営業時間・入店方法は公式案内をご確認ください', officialUrl: 'https://weibo.com/7963282024' },
  { id: 'chiikawa-shop-guangzhou', brand: '海外公式店', area: '海外', prefecture: '中国・広州', name: 'ちいかわ 広州旗艦店', place: '天河城购物中心1层108铺（广州市天河区天河路208号）', openedOn: '2026-09-24', openingHours: '10:00〜22:00（現地時間）', officialUrl: 'https://weibo.com/7963282024' },
  { id: 'chiikawa-shop-shenzhen', brand: '海外公式店', area: '海外', prefecture: '中国・深圳', name: 'ちいかわ 深圳旗艦店', place: '海岸城购物中心L2 290-291铺（深圳市南山区文心五路33号）', openedOn: '2026-09-25', openingHours: '10:00〜22:00（現地時間）', officialUrl: 'https://weibo.com/7963282024' },
];

const shopIds = new Set<string>();
for (const shop of shops) {
  if (!shop.id.trim()) throw new Error('A permanent shop record has an empty id.');
  if (shopIds.has(shop.id)) throw new Error(`Duplicate permanent shop id: ${shop.id}`);
  if (shop.officialUrl && new URL(shop.officialUrl).protocol !== 'https:') throw new Error(`Permanent shop official URL must use HTTPS: ${shop.id}`);
  if (shop.openedOn && !/^\d{4}-\d{2}-\d{2}$/.test(shop.openedOn)) throw new Error(`Permanent shop openedOn must use YYYY-MM-DD: ${shop.id}`);
  shopIds.add(shop.id);
}
