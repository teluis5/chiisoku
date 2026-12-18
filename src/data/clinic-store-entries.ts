import type { CalendarEvent } from './events';
import { shops } from './shops';
import { getShopCampaigns } from './shop-campaigns';
import type { Reception } from './ticket-navigator-view';

export type StoreEntryEvent = CalendarEvent & {
  storeEntry: {
    shopId: string;
    scope: '入店チケット' | '店舗全体' | '新商品エリア' | '対象商品エリア';
    endTime?: string;
    salesStart: string;
    salesEnd?: string;
    entryUrl?: string;
    campaign?: 'dec18';
    clinicPouchExcluded?: boolean;
    receptions?: Reception[];
  };
};

export type TimelineEvent = CalendarEvent | StoreEntryEvent;

export function includesClinicPouch(entry?: StoreEntryEvent['storeEntry']) {
  return entry?.campaign === 'dec18' && entry.clinicPouchExcluded === false;
}

const clinicCampaign = (shopId: string) => getShopCampaigns(shopId).find(item =>
  item.id === (shopId === 'chiikawa-land-umeda' ? 'chiikawa-clinic-umeda-2026' : 'chiikawa-clinic-2026')
);

// ちいかわらんど公式Xの入店チケット案内（2026年12月3日）。
// 終了日は入場制限の最終日。商品の販売終了日は発表されていない。
export const clinicLandEntries: StoreEntryEvent[] = [
  { shopId: 'chiikawa-land-harajuku', end: '2026-12-12', scope: '新商品エリア' },
  { shopId: 'chiikawa-land-solamachi', end: '2026-12-13', scope: '入店チケット' },
  { shopId: 'chiikawa-land-yokohama', end: '2026-12-13', scope: '新商品エリア' },
  { shopId: 'chiikawa-land-shinjuku', end: '2026-12-14', scope: '新商品エリア', endTime: '14:00' },
  { shopId: 'chiikawa-land-ikebukuro', end: '2026-12-14', scope: '新商品エリア', endTime: '14:00' },
  { shopId: 'chiikawa-land-koshigaya', end: '2026-12-14', scope: '新商品エリア' },
  { shopId: 'chiikawa-land-umeda', end: '2026-12-16', scope: '入店チケット' },
  { shopId: 'chiikawa-land-kyoto', end: '2026-12-13', scope: '新商品エリア' },
  { shopId: 'chiikawa-land-shinsaibashi', end: '2026-12-13', scope: '入店チケット' },
  { shopId: 'chiikawa-land-kanazawa', end: '2026-12-13', scope: '新商品エリア' },
  { shopId: 'chiikawa-land-sapporo', end: '2026-12-15', scope: '入店チケット' },
  { shopId: 'chiikawa-land-fukuoka', end: '2026-12-14', scope: '新商品エリア', endTime: '14:00' },
].map(({ shopId, end, scope, endTime }): StoreEntryEvent => {
  const shop = shops.find(item => item.id === shopId);
  if (!shop || shop.brand !== 'ちいかわらんど') throw new Error(`Invalid clinic store: ${shopId}`);
  const campaign = clinicCampaign(shopId);
  if (!campaign) throw new Error(`Missing clinic sales record: ${shopId}`);
  return {
    id: `clinic-entry-${shopId}`,
    title: `${shop.name} ちいかわクリニック入店制限`,
    category: 'イベント',
    start: '2026-12-11',
    end,
    url: 'https://x.com/chiikawa_land/status/2128400422360760582',
    officialUrl: 'https://x.com/chiikawa_land/status/2128400422360760582',
    prefecture: shop.prefecture,
    venueLabel: shop.name,
    seriesLabel: 'ちいかわクリニック',
    storeEntry: { shopId, scope: scope as StoreEntryEvent['storeEntry']['scope'], endTime, salesStart: campaign.startsOn, salesEnd: campaign.endsOn },
  };
});

// 12月18日発売の新商品・再販商品。クリニック巾着の取扱いがない店舗も含む。
// 入店制限期間・対象範囲はちいかわらんど公式X（12月10日）の案内に基づく。
const december18Source = 'https://x.com/chiikawa_land/status/2130960525882503186';
// The dates and store groups are written on the official admission notice image.
const december18SecondRound = {
  '2026-12-14': ['sapporo', 'sendai', 'hiroshima', 'fukuoka'],
  '2026-12-15': ['nagoya', 'kyoto', 'umeda', 'shinsaibashi', 'kanazawa'],
  '2026-12-16': ['harajuku', 'tokyo-station', 'solamachi', 'yokohama', 'shinjuku', 'ikebukuro', 'koshigaya'],
} as const;

function december18Receptions(shopId: string, visitEnd: string): Reception[] {
  const visit = '2026-12-18';
  const round = Object.entries(december18SecondRound).find(([, shops]) => shops.some(shop => 'chiikawa-land-' + shop === shopId));
  return [
    {
      day: '2026-12-11', at: '10:00', visit, visitEnd, label: 'LINE抽選',
      lastReceptionDay: '2026-12-13', deadline: '2026-12-13T23:59:00+09:00', notify: false,
    },
    ...(round ? [{
      day: round[0], at: '20:00', visit, visitEnd, label: 'LINE二次先着（空きが出た場合）',
      note: '公式告知の予定時刻。空き枠が出た場合に実施。', conditional: true, notify: false,
    }] : []),
  ];
}
const december18Urls: Record<string, string> = {
  'chiikawa-land-ikebukuro': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/IuBZ2lm5wo7FqAMjdvUR/booth/?eventID=IuBZ2lm5wo7FqAMjdvUR&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73a9-884b-c95550cb6f7b',
  'chiikawa-land-koshigaya': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/IuBZ2lm5wo7FqAMjdvUR/booth/?eventID=IuBZ2lm5wo7FqAMjdvUR&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73aa-8fbf-e092011d5bbf',
  'chiikawa-land-sapporo': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/8LpBRPJPWbG5yaGbYlni/booth/?eventID=8LpBRPJPWbG5yaGbYlni&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73b0-aa35-96b1f1de36bf',
  'chiikawa-land-sendai': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/8LpBRPJPWbG5yaGbYlni/booth/?eventID=8LpBRPJPWbG5yaGbYlni&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73b1-9f92-27a962cdafa9',
  'chiikawa-land-hiroshima': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/8LpBRPJPWbG5yaGbYlni/booth/?eventID=8LpBRPJPWbG5yaGbYlni&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73b2-a71f-18b31586789f',
  'chiikawa-land-fukuoka': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/8LpBRPJPWbG5yaGbYlni/booth/?eventID=8LpBRPJPWbG5yaGbYlni&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73b3-84b7-f3177b169a7e',
  'chiikawa-land-nagoya': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/BVCRcVZPnLy1dM4L4bh6/booth/?eventID=BVCRcVZPnLy1dM4L4bh6&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73ab-bfd5-4a25154fe5f3',
  'chiikawa-land-kyoto': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/BVCRcVZPnLy1dM4L4bh6/booth/?eventID=BVCRcVZPnLy1dM4L4bh6&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73ac-ac21-4d747a19fcfb',
  'chiikawa-land-umeda': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/BVCRcVZPnLy1dM4L4bh6/booth/?eventID=BVCRcVZPnLy1dM4L4bh6&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73ad-b2d4-8c58441bce03',
  'chiikawa-land-shinsaibashi': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/BVCRcVZPnLy1dM4L4bh6/booth/?eventID=BVCRcVZPnLy1dM4L4bh6&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73ae-bc8f-b33f7dc0f09f',
  'chiikawa-land-kanazawa': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/BVCRcVZPnLy1dM4L4bh6/booth/?eventID=BVCRcVZPnLy1dM4L4bh6&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73af-805e-259d98d60a59',
  'chiikawa-land-harajuku': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/IuBZ2lm5wo7FqAMjdvUR/booth/?eventID=IuBZ2lm5wo7FqAMjdvUR&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73a4-ad2a-4859ef6a8765',
  'chiikawa-land-tokyo-station': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/IuBZ2lm5wo7FqAMjdvUR/booth/?eventID=IuBZ2lm5wo7FqAMjdvUR&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73a5-8631-fe92c3516da2',
  'chiikawa-land-solamachi': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/IuBZ2lm5wo7FqAMjdvUR/booth/?eventID=IuBZ2lm5wo7FqAMjdvUR&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73a6-a1cd-691a213681fb',
  'chiikawa-land-yokohama': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/IuBZ2lm5wo7FqAMjdvUR/booth/?eventID=IuBZ2lm5wo7FqAMjdvUR&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73a7-8052-35bf256c421f',
  'chiikawa-land-shinjuku': 'https://miniapp.line.me/2007306327-qpN4VkXk/event/IuBZ2lm5wo7FqAMjdvUR/booth/?eventID=IuBZ2lm5wo7FqAMjdvUR&boothGroupItemID=019ddcd5-f207-73a3-8583-93a37088ddc9%3A019ddcd5-f207-73a8-adc9-eb9668fc1f41',
};

export const landDecember18Entries: StoreEntryEvent[] = [
  { shopId: 'chiikawa-land-harajuku', end: '2026-12-18' },
  { shopId: 'chiikawa-land-tokyo-station', end: '2026-12-19', wholeStore: true },
  { shopId: 'chiikawa-land-solamachi', end: '2026-12-19', wholeStore: true },
  { shopId: 'chiikawa-land-yokohama', end: '2026-12-20' },
  { shopId: 'chiikawa-land-shinjuku', end: '2026-12-20', endTime: '14:00' },
  { shopId: 'chiikawa-land-ikebukuro', end: '2026-12-20', endTime: '14:00' },
  { shopId: 'chiikawa-land-koshigaya', end: '2026-12-18' },
  { shopId: 'chiikawa-land-nagoya', end: '2026-12-18' },
  { shopId: 'chiikawa-land-kyoto', end: '2026-12-19' },
  { shopId: 'chiikawa-land-umeda', end: '2026-12-21', wholeStore: true },
  { shopId: 'chiikawa-land-shinsaibashi', end: '2026-12-19' },
  { shopId: 'chiikawa-land-kanazawa', end: '2026-12-19' },
  { shopId: 'chiikawa-land-sapporo', end: '2026-12-19' },
  { shopId: 'chiikawa-land-sendai', end: '2026-12-21', wholeStore: true },
  { shopId: 'chiikawa-land-hiroshima', end: '2026-12-18' },
  { shopId: 'chiikawa-land-fukuoka', end: '2026-12-20' },
].map(({ shopId, end, endTime, wholeStore }): StoreEntryEvent => {
  const shop = shops.find(item => item.id === shopId);
  if (!shop || shop.brand !== 'ちいかわらんど') throw new Error(`Invalid December 18 store: ${shopId}`);
  return {
    id: `chiikawa-land-dec18-${shopId}`,
    title: `${shop.name} 12月18日新商品・再販 入店制限`,
    category: 'イベント',
    start: '2026-12-18',
    end,
    url: december18Source,
    officialUrl: december18Source,
    prefecture: shop.prefecture,
    venueLabel: shop.name,
    seriesLabel: 'ちいかわらんど 12/18新商品・再販',
    storeEntry: {
      shopId,
      scope: wholeStore ? '店舗全体' : '対象商品エリア',
      endTime,
      salesStart: '2026-12-18',
      salesEnd: clinicCampaign(shopId)?.endsOn,
      entryUrl: december18Urls[shopId],
      campaign: 'dec18',
      receptions: december18Receptions(shopId, end),
      clinicPouchExcluded: ['chiikawa-land-tokyo-station', 'chiikawa-land-nagoya', 'chiikawa-land-sendai', 'chiikawa-land-hiroshima'].includes(shopId),
    },
  };
});
