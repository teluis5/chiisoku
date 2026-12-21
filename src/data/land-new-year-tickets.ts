import type { CalendarEvent } from './events.ts';
import { shops } from './shops.ts';

const officialUrl = 'https://x.com/chiikawa_land/status/2133492734824775956';
const applicationUrl = 'https://lin.ee/ZkmtWxk';
const lottery = { day: '2026-12-18', at: '10:00', lastReceptionDay: '2026-12-20', deadline: '2026-12-20T23:59:00+09:00' };

// 2026-12-17の公式案内画像。初売り日、予約対象の最終日、二次先着の予定日を店舗別に保持する。
const stores = [
  { id: 'harajuku', firstDay: 2, lastDay: 2, secondDay: 23 },
  { id: 'tokyo-station', firstDay: 1, secondDay: 23 },
  { id: 'solamachi', firstDay: 1, secondDay: 23 },
  { id: 'yokohama', firstDay: 2, secondDay: 23 },
  { id: 'shinjuku', firstDay: 3, secondDay: 23 },
  { id: 'ikebukuro', firstDay: 2, secondDay: 23 },
  { id: 'koshigaya', firstDay: 1, secondDay: 23 },
  { id: 'nagoya', firstDay: 2, secondDay: 22 },
  { id: 'kyoto', firstDay: 2, secondDay: 22 },
  { id: 'umeda', firstDay: 2, secondDay: 22 },
  { id: 'shinsaibashi', firstDay: 3, secondDay: 22 },
  { id: 'kanazawa', firstDay: 1, secondDay: 22 },
  { id: 'sapporo', firstDay: 2, secondDay: 21 },
  { id: 'sendai', firstDay: 2, secondDay: 21 },
  { id: 'hiroshima', firstDay: 2, secondDay: 21 },
  { id: 'fukuoka', firstDay: 2, secondDay: 21 },
];

export const landNewYearTicketEvents = stores.map(({ id: suffix, firstDay, lastDay = 5, secondDay }): CalendarEvent => {
  const shop = shops.find(shop => shop.id === `chiikawa-land-${suffix}`);
  if (!shop) throw new Error(`Unknown New Year ticket venue: ${suffix}`);
  const id = `chiikawa-land-new-year-${suffix}-2027`;
  const start = `2027-01-0${firstDay}`;
  const end = `2027-01-0${lastDay}`;
  const secondReception = { day: `2026-12-${secondDay}`, at: '20:00' };
  return {
    id, title: 'ちいかわらんど 2027年初売り', category: 'イベント', seriesLabel: 'ちいかわらんど初売り',
    start, end, url: `/tickets/#event=${id}`, officialUrl, ticketApplicationUrl: applicationUrl,
    prefecture: shop.prefecture, venueLabel: shop.name, ticketPeriods: [{ start, end }],
    participationNote: `対象日は店舗全体が入店予約制です。LINE抽選は12月18日10:00から12月20日23:59まで。結果は12月21日中に公式LINEのマイチケットで確認できます。12月${secondDay}日20:00からの二次先着は空きが出た場合のみ実施されます。`,
    participationCheckedAt: '2026-12-19',
    ticketReceptions: [
      { ...lottery, visit: start, visitEnd: end, label: 'LINE抽選', notify: false },
      { ...secondReception, visit: start, visitEnd: end, label: 'LINE二次先着予定',
        note: '空きが出た場合のみ。実施の有無は公式LINEで確認', conditional: true, notify: false },
    ],
  };
});
