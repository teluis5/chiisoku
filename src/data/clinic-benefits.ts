import type { TimelineEvent } from './clinic-store-entries';

export const benefitsCheckedOn = '2026-12-17';
export const clinicBenefits = [
  { id: 'card', label: 'カード', name: 'プラスチックカード', amount: '3,300円' },
  { id: 'pen', label: 'ボールペン', name: 'サラサクリップボールペン', amount: '5,500円' },
  { id: 'badge', label: 'バッジ', name: 'ぬいぐるみおかおバッジ', amount: '8,800円' },
] as const;

type Benefit = typeof clinicBenefits[number]['id'];
type EndNotice = { announcedOn: string; url: string };

// 告知日（日本時間）と公式の配布終了告知。特設会場のイベントIDと常設店の店舗IDを区別する。
// 告知のない特典は未確認。入店制限の終了や商品在庫から配布状況を推測しない。
const endNotices: Record<string, Partial<Record<Benefit, EndNotice>>> = {
  'chiikawa-land-sapporo': {
    badge: { announcedOn: '2026-12-13', url: 'https://x.com/chiikawa_land/status/2131988185085612085' },
  },
  'chiikawa-land-koshigaya': {
    pen: { announcedOn: '2026-12-12', url: 'https://x.com/chiikawa_land/status/2131729521544192262' },
    badge: { announcedOn: '2026-12-13', url: 'https://x.com/chiikawa_land/status/2131944422346776921' },
  },
  'chiikawa-land-shinjuku': {
    pen: { announcedOn: '2026-12-16', url: 'https://x.com/chiikawa_land/status/2133035832206602654' },
    badge: { announcedOn: '2026-12-17', url: 'https://x.com/chiikawa_land/status/2133417577321996583' },
  },
  'chiikawa-land-ikebukuro': {
    pen: { announcedOn: '2026-12-16', url: 'https://x.com/chiikawa_land/status/2133107108749123859' },
  },
  'chiikawa-land-kanazawa': {
    pen: { announcedOn: '2026-12-13', url: 'https://x.com/chiikawa_land/status/2131991421674782882' },
    badge: { announcedOn: '2026-12-15', url: 'https://x.com/chiikawa_land/status/2132694389323694405' },
  },
  'chiikawa-land-umeda': {
    pen: { announcedOn: '2026-12-13', url: 'https://x.com/chiikawa_land/status/2132066802478051719' },
    badge: { announcedOn: '2026-12-13', url: 'https://x.com/chiikawa_land/status/2132011939060687183' },
  },
  'chiikawa-land-fukuoka': {
    pen: { announcedOn: '2026-12-14', url: 'https://x.com/chiikawa_land/status/2132388694472716320' },
  },
};

const shortNames: Record<string, string> = {
  'chiikawa-clinic-sapporo-2026': '札幌アピア',
  'chiikawa-clinic-sendai-2026': '仙台PARCO',
  'chiikawa-clinic-tokyo-2026': '東京駅 いちばんプラザ',
  'chiikawa-clinic-ginza-2026': 'ギンザミライミュージアム',
  'chiikawa-clinic-nagoya-2026': '名古屋PARCO',
  'chiikawa-clinic-osaka-2026': 'キデイランド大阪梅田店',
  'chiikawa-clinic-hiroshima-2026': 'キデイランド広島パルコ店',
  'chiikawa-clinic-kumamoto-2026': 'アミュプラザくまもと',
  'chiikawa-land-solamachi': '東京ソラマチ店',
};

export function clinicBenefitRow(event: TimelineEvent) {
  const store = 'storeEntry' in event ? event.storeEntry : undefined;
  const id = store?.shopId ?? event.id;
  const end = store ? store.salesEnd : event.end;
  const name = shortNames[id] ?? (event.venueLabel ?? event.title).replace(/^ちいかわらんど\s*/, '');
  const notices = endNotices[id] ?? {};
  return {
    id, name, prefecture: event.prefecture, kind: store ? 'ちいかわらんど' : '特設会場',
    endedOn: end && end < benefitsCheckedOn ? end : undefined,
    notices, hasNotice: Object.keys(notices).length > 0,
  };
}
