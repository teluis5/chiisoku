import directory from './shop-master.json' with { type: 'json' };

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
  /** The name used by the existing distance cache, without floor information. */
  locationKey?: string;
  temporary?: boolean;
  endsOn?: string;
  handles?: string[];
  aliases?: string[];
  visit?: {
    checkedAt: string;
    /** An address point from the GSI address search. This can be a whole block. */
    point?: { lat: number; lng: number; area: string };
    mapKey?: string;
    admissionUntil?: string;
    address: string;
    access: string;
    accessUrl?: string;
    tip: string;
    tipUrl?: string;
    admission?: string;
    admissionUrl?: string;
    nearby?: string[];
    eventId?: string;
  };
};

// Confirmed independently for both restaurants. A different rule belongs on the individual store.
export const restaurantShopping = 'ちいかわレストランの併設ショップは、食事用の予約整理券がなくても利用できます。混雑時はショップ用の入場整理券が発行される場合があります。';
const restaurantAdmission = '食事を予約するときは、ローソンチケットで会場名と来店日を確認しましょう。' + restaurantShopping;

// Shared with the local collectors. Store identifiers stay stable across name changes.
const day = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
  && new Date(value).toISOString().slice(0, 10) === value;
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
const records = directory as ShopItem[];
export const shops = records.filter(shop => !shop.endsOn || shop.endsOn >= today);

const aliasOwner = new Map<string, string>();
const shopIds = new Set<string>();
for (const shop of records) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(shop.id) || !shop.name || !shop.place || !shop.officialUrl) {
    throw new Error('Incomplete shop record: ' + shop.id);
  }
  if (shopIds.has(shop.id)) throw new Error(`Duplicate permanent shop id: ${shop.id}`);
  if (shop.officialUrl && new URL(shop.officialUrl).protocol !== 'https:') throw new Error(`Permanent shop official URL must use HTTPS: ${shop.id}`);
  for (const date of [shop.openedOn, shop.endsOn, shop.visit?.admissionUntil]) {
    if (date && !day(date)) throw new Error('Invalid store date: ' + shop.id);
  }
  if (shop.endsOn && (!shop.temporary || shop.endsOn < (shop.openedOn ?? ''))) throw new Error('Invalid closing date: ' + shop.id);
  if (['もぐもぐ本舗', 'ちいかわらんど'].includes(shop.brand) && (!shop.handles?.length || !shop.aliases?.length)) {
    throw new Error('Missing stock source for ' + shop.id);
  }
  for (const handle of shop.handles ?? []) {
    if (!/^\w{1,15}$/.test(handle)) throw new Error('Invalid X handle for ' + shop.id);
    for (const name of [shop.name, ...shop.aliases ?? []]) {
      const key = handle.toLowerCase() + '/' + name.normalize('NFKC').toLowerCase().replace(/\s+/gu, '');
      const other = aliasOwner.get(key);
      if (!name.trim() || (other && other !== shop.id)) throw new Error('Ambiguous store alias: ' + key);
      aliasOwner.set(key, shop.id);
    }
  }
  if (shop.visit) {
    if (shop.id === 'chiikawa-restaurant-ikebukuro' || shop.id === 'chiikawa-restaurant-okinawa') {
      shop.visit.admission ??= restaurantAdmission;
    }
    const point = shop.visit.point;
    if (point && (!point.area.startsWith(shop.prefecture) || !(point.lat > 20 && point.lat < 46 && point.lng > 122 && point.lng < 154))) {
      throw new Error('Invalid address point for ' + shop.id);
    }
    if (!day(shop.visit.checkedAt) || !shop.openingHours || !shop.officialUrl || shop.temporary || !shop.visit.address.startsWith(shop.prefecture)
      || !shop.visit.access || !shop.visit.tip) throw new Error('Incomplete shop guide: ' + shop.id);
    for (const url of [shop.visit.accessUrl, shop.visit.tipUrl, shop.visit.admissionUrl]) {
      if (url && new URL(url).protocol !== 'https:') throw new Error('Invalid shop source: ' + shop.id);
    }
  }
  shopIds.add(shop.id);
}

export const shopIndex = new Map(shops.map(shop => [shop.id, shop]));
export function getShopPath(id: string): string | undefined {
  if (id === 'chiikawa-park-ikebukuro') return '/chiikawa-park/';
  if (shopIndex.get(id)?.visit) return '/shops/' + id + '/';
}
export function getStockStorePath(id: string): string {
  return shopIndex.get(id)?.visit ? '/shops/' + id + '/#stock' : '/stock/stores/' + id + '/';
}
export function getShopMap(shop: ShopItem): string {
  const place = shop.visit?.address ?? shop.prefecture + ' ' + shop.place;
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(shop.name + ' ' + place);
}
for (const shop of shops) {
  for (const nearby of shop.visit?.nearby ?? []) {
    if (!getShopPath(nearby) || nearby === shop.id) throw new Error('Invalid nearby shop: ' + nearby);
  }
}
