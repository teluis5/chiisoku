import type { TimelineEvent } from './clinic-store-entries';
import noticeData from './clinic-benefit-notices.json' with { type: 'json' };

export const benefitsUpdatedOn = noticeData.updatedOn;
export const clinicBenefits = [
  { id: 'card', label: 'カード', name: 'プラスチックカード', amount: '3,300円' },
  { id: 'pen', label: 'ボールペン', name: 'サラサクリップボールペン', amount: '5,500円' },
  { id: 'badge', label: 'バッジ', name: 'ぬいぐるみおかおバッジ', amount: '8,800円' },
] as const;

type Benefit = typeof clinicBenefits[number]['id'];
type EndNotice = { announcedOn: string; url: string };

// 告知日（日本時間）と公式の配布終了告知。特設会場のイベントIDと常設店の店舗IDを区別する。
// 告知のない特典は未確認。入店制限の終了や商品在庫から配布状況を推測しない。
const endNotices: Record<string, Partial<Record<Benefit, EndNotice>>> = noticeData.notices;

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

export function clinicBenefitRow(event: TimelineEvent, today = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date())) {
  const store = 'storeEntry' in event ? event.storeEntry : undefined;
  const id = store?.shopId ?? event.id;
  const end = store ? store.salesEnd : event.end;
  const name = shortNames[id] ?? (event.venueLabel ?? event.title).replace(/^ちいかわらんど\s*/, '');
  const notices = endNotices[id] ?? {};
  return {
    id, name, prefecture: event.prefecture, kind: store ? 'ちいかわらんど' : '特設会場',
    endsOn: end,
    endedOn: end && end < today ? end : undefined,
    notices, hasNotice: Object.keys(notices).length > 0,
  };
}
