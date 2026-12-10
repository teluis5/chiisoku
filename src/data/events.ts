/** 日付は日本時間の暦日。終了日は開催最終日を含む。 */
export type CalendarCategory = '発売' | 'イベント';
export type TicketStatus = 'required' | 'free' | 'closed' | 'unknown';
export type CalendarEvent = { id: string; title: string; category: CalendarCategory; start: string; end: string; url: string; prefecture?: string; venueLabel?: string; seriesLabel?: string; openingHours?: string; closedDates?: string[]; ticketPeriods?: { start: string; end: string }[]; ticketNotRequiredPeriods?: { start: string; end: string }[]; ticketApplicationUrl?: string };

export function getTicketStatus(event: CalendarEvent, date: string): TicketStatus {
  if (event.closedDates?.includes(date)) return 'closed';
  const required = event.ticketPeriods || [];
  const contains = (periods: { start: string; end: string }[]) => periods.some(period => period.start <= date && date <= period.end);
  if (contains(required)) return 'required';
  if (contains(event.ticketNotRequiredPeriods || [])) return 'free';
  return 'unknown';
}

export function formatShortDate(date: string): string {
  return `${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日`;
}

export function formatClosedDates(event?: Pick<CalendarEvent, 'closedDates'>): string {
  if (!event?.closedDates?.length) return '';
  return event.closedDates.map(formatShortDate).join('・');
}
export function getTicketStatusPeriods(event: CalendarEvent): { start: string; end: string; status: TicketStatus }[] {
  const periods: { start: string; end: string; status: TicketStatus }[] = [];
  const end = Date.parse(`${event.end}T00:00:00Z`);
  for (let day = Date.parse(`${event.start}T00:00:00Z`); day <= end; day += 86400000) {
    const date = new Date(day).toISOString().slice(0, 10);
    const status = getTicketStatus(event, date);
    const last = periods[periods.length - 1];
    if (last && last.status === status) last.end = date;
    else periods.push({ start: date, end: date, status });
  }
  return periods;
}
export const events: CalendarEvent[] = [
  { id: 'chiikawa-sushi-chitose-2026', title: 'むちゃうま!!ちいかわ寿司 POP UP STORE 新千歳空港', category: 'イベント', start: '2026-11-27', end: '2026-12-20', url: '/news/chiikawa-sushi-chitose-2026/', prefecture: '北海道', venueLabel: '新千歳空港', seriesLabel: 'ちいかわ寿司', openingHours: '10:00〜19:00', ticketPeriods: [{ start: '2026-11-27', end: '2026-12-20' }] },
  { id: 'taichung-popup-2026', title: 'ちいかわPOP UP STORE 臺中驛鐵道文化園區 A2', category: 'イベント', start: '2026-12-12', end: '2027-02-14', url: '/news/taichung-popup-2026/', prefecture: '台湾' },
  { id: "hanyu-popup-2026", title: "ちいかわPOP UP STORE イオンモール羽生", category: 'イベント', start: "2026-11-28", end: "2026-12-13", url: "/news/hanyu-popup-2026/", prefecture: "埼玉県" },
  { id: "narita-popup-2026", title: "ちいかわPOP UP STORE イオンモール成田", category: 'イベント', start: "2026-11-27", end: "2026-12-14", url: "/news/narita-popup-2026/", prefecture: "千葉県" },
  { id: "kyoto-popup-2026", title: "ちいかわPOP UP STORE エキマル ア・ラ・モードJR京都駅西口店", category: 'イベント', start: "2026-11-26", end: "2026-12-10", url: "/news/kyoto-popup-2026/", prefecture: "京都府" , ticketPeriods: [{ start: '2026-11-26', end: '2026-11-29' }] },
  { id: "ikebukuro-popup-2026", title: "ちいかわPOP UP STORE JR池袋駅", category: 'イベント', start: "2026-11-24", end: "2026-12-07", url: "/news/ikebukuro-popup-2026/", prefecture: "東京都" , ticketPeriods: [{ start: '2026-11-24', end: '2026-12-07' }] },
  { id: "asahikawa-popup-2026", title: "ちいかわPOP UP STORE イオンモール旭川駅前", category: 'イベント', start: "2026-11-21", end: "2026-12-06", url: "/news/asahikawa-popup-2026/", prefecture: "北海道" },
  { id: "hamamatsu-popup-2026", title: "ちいかわPOP UP STORE イオンモール浜松市野", category: 'イベント', start: "2026-11-20", end: "2026-12-07", url: "/news/hamamatsu-popup-2026/", prefecture: "静岡県" },
  { id: "ota-popup-2026", title: "ちいかわPOP UP STORE イオンモール太田", category: 'イベント', start: "2026-11-20", end: "2026-12-07", url: "/news/ota-popup-2026/", prefecture: "群馬県" },
  { id: "naha-popup-2026", title: "ちいかわPOP UP STORE 0%NAHA", category: 'イベント', start: "2026-08-13", end: "2027-02-14", url: "/news/naha-popup-2026/", prefecture: "沖縄県" },
  { id: 'shinrifu-popup-2026', title: 'ちいかわPOP UP STORE イオンモール新利府', category: 'イベント', start: '2026-12-18', end: '2027-01-05', url: '/news/shinrifu-popup-2026/', prefecture: '宮城県' , ticketPeriods: [{ start: '2026-12-18', end: '2026-12-20' }] },
  { id: 'takasaki-popup-2026', title: 'ちいかわPOP UP STORE 高崎髙島屋', category: 'イベント', start: '2026-12-16', end: '2027-01-04', url: '/news/takasaki-popup-2026/', prefecture: '群馬県' , ticketPeriods: [{ start: '2026-12-16', end: '2026-12-20' }] },
  { id: 'kisarazu-popup-2026', title: 'ちいかわPOP UP STORE イオンモール木更津', category: 'イベント', start: '2026-12-16', end: '2026-12-27', url: '/news/kisarazu-popup-2026/', prefecture: '千葉県' , ticketPeriods: [{ start: '2026-12-16', end: '2026-12-20' }] },
  { id: 'tsukuccho-2026', title: 'アニメちいかわ つくっチョ発売', category: '発売', start: '2026-12-07', end: '2026-12-07', url: '/news/tsukuccho-2026/' },
  { id: 'chocolate-pouch-2027', title: 'ちいかわポーチギフト発売', category: '発売', start: '2027-01-11', end: '2027-01-11', url: '/news/chocolate-pouch-2027/' },
  { id: 'chocolate-wrapping-tin-2027', title: 'ちいかわチョコラッピング缶発売', category: '発売', start: '2027-01-11', end: '2027-01-11', url: '/news/chocolate-wrapping-tin-2027/' },
  { id: 'shimoda-popup-2026', title: 'ちいかわPOP UP STORE イオンモール下田', category: 'イベント', start: '2026-12-11', end: '2026-12-27', url: '/news/shimoda-popup-2026/', prefecture: '青森県' , ticketPeriods: [{ start: '2026-12-11', end: '2026-12-13' }] },
  { id: 'mizonokuchi-popup-2026', title: 'ちいかわPOP UP STORE マルイファミリー溝口', category: 'イベント', start: '2026-12-11', end: '2027-01-10', url: '/news/mizonokuchi-popup-2026/', prefecture: '神奈川県', openingHours: '10:30〜19:00（12/31〜1/3は休館日）', closedDates: ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'], ticketApplicationUrl: 'https://miniapp.line.me/2007306327-qpN4VkXk/event/Q033zIW3jyxhCeIx3SNo/booth/?eventID=Q033zIW3jyxhCeIx3SNo', ticketPeriods: [{ start: '2026-12-11', end: '2026-12-13' }] },
  { id: 'sano-popup-2026', title: 'ちいかわPOP UP STORE イオンモール佐野新都市', category: 'イベント', start: '2026-12-11', end: '2026-12-27', url: '/news/sano-popup-2026/', prefecture: '栃木県', openingHours: '10:00〜19:00（最終日18:00まで）', ticketPeriods: [{ start: '2026-12-11', end: '2026-12-13' }] },
  { id: 'anime-chiikawa-carddass-2026', title: 'カードダス アニメちいかわ（パック）発売', category: '発売', start: '2026-12-04', end: '2026-12-04', url: '/news/anime-chiikawa-carddass-2026/' },
  { id: 'mito-popup-2026', title: 'ちいかわPOP UP STORE 水戸エクセル本館', category: 'イベント', start: '2026-12-04', end: '2026-12-20', url: '/news/mito-popup-2026/', prefecture: '茨城県' , ticketPeriods: [{ start: '2026-12-04', end: '2026-12-06' }] },
  { id: 'chiikawa-pocket5-ikebukuro-2026', title: 'ちいかわぽけっと POP UP STORE 第5弾 西武池袋本店', category: 'イベント', start: '2026-12-19', end: '2027-01-17', url: '/news/chiikawa-pocket5-ikebukuro-2026/', prefecture: '東京都', venueLabel: '西武池袋本店', seriesLabel: 'ちいぽけ第5弾', closedDates: ['2027-01-01'], ticketApplicationUrl: 'https://miniapp.line.me/2006571323-Ve6JEwbq/event/FYby6KU9RDAw7FehSuom/booth/?spa=1', ticketPeriods: [{ start: '2026-12-19', end: '2026-12-31' }, { start: '2027-01-02', end: '2027-01-11' }] },
  { id: 'chiikawa-pocket5-sendai-2026', title: 'ちいかわぽけっと POP UP STORE 第5弾 仙台PARCO', category: 'イベント', start: '2026-12-25', end: '2027-01-11', url: '/news/chiikawa-pocket5-sendai-2026/', prefecture: '宮城県', venueLabel: '仙台PARCO', seriesLabel: 'ちいぽけ第5弾', closedDates: ['2027-01-01'], ticketApplicationUrl: 'https://miniapp.line.me/2006571323-Ve6JEwbq/event/4yFb7KMZvjkuxuKOlDag/booth/?spa=1', ticketPeriods: [{ start: '2026-12-25', end: '2026-12-31' }, { start: '2027-01-02', end: '2027-01-03' }] },
  { id: 'chiikawa-pocket5-tennoji-2026', title: 'ちいかわぽけっと POP UP STORE 第5弾 天王寺ミオ', category: 'イベント', start: '2026-12-26', end: '2027-01-12', url: '/news/chiikawa-pocket5-tennoji-2026/', prefecture: '大阪府', venueLabel: '天王寺ミオ', seriesLabel: 'ちいぽけ第5弾', closedDates: ['2026-12-31', '2027-01-01'], ticketApplicationUrl: 'https://miniapp.line.me/2006571323-Ve6JEwbq/event/5DggzXBFylULDgQKS2BA/booth/?spa=1', ticketPeriods: [{ start: '2026-12-26', end: '2026-12-30' }, { start: '2027-01-02', end: '2027-01-05' }] },
  { id: 'chiikawa-pocket5-nagoya-2027', title: 'ちいかわぽけっと POP UP STORE 第5弾 名古屋PARCO', category: 'イベント', start: '2027-01-16', end: '2027-01-31', url: '/news/chiikawa-pocket5-nagoya-2027/', prefecture: '愛知県', venueLabel: '名古屋PARCO', seriesLabel: 'ちいぽけ第5弾', ticketApplicationUrl: 'https://miniapp.line.me/2006571323-Ve6JEwbq/event/waft4u0ZFmwstMOBdO5r/booth/?spa=1', ticketPeriods: [{ start: '2027-01-16', end: '2027-01-24' }] },
  { id: 'chiikawa-pocket5-hakata-2027', title: 'ちいかわぽけっと POP UP STORE 第5弾 博多マルイ', category: 'イベント', start: '2027-01-29', end: '2027-02-14', url: '/news/chiikawa-pocket5-hakata-2027/', prefecture: '福岡県', venueLabel: '博多マルイ', seriesLabel: 'ちいぽけ第5弾', ticketApplicationUrl: 'https://miniapp.line.me/2006571323-Ve6JEwbq/event/nNvVGgHN8hAjqIl3VEQF/booth/?spa=1', ticketPeriods: [{ start: '2027-01-29', end: '2027-02-07' }] },
  { id: 'omiya-popup-2026', title: 'ちいかわPOP UP STORE そごう大宮店', category: 'イベント', start: '2026-12-18', end: '2027-01-12', url: '/news/omiya-popup-2026/', prefecture: '埼玉県', venueLabel: 'そごう大宮店', openingHours: '10:00〜19:00（1/1休館・1/2は9:30〜18:30・最終日17:00まで）', closedDates: ['2027-01-01'], ticketPeriods: [{ start: '2026-12-18', end: '2026-12-20' }] },
  { id: 'nara-popup-2026', title: 'ちいかわPOP UP STORE 近鉄百貨店奈良店', category: 'イベント', start: '2026-12-18', end: '2027-01-04', url: '/news/nara-popup-2026/', prefecture: '奈良県', venueLabel: '近鉄百貨店奈良店', openingHours: '10:00〜19:00（12/31・1/2は18:00まで・1/1休館・最終日16:00まで）', closedDates: ['2027-01-01'], ticketPeriods: [{ start: '2026-12-18', end: '2026-12-20' }] },
  { id: 'chiikawa-sushi-kawagoe-2026', title: 'むちゃうま!!ちいかわ寿司 POP UP STORE まるひろ川越店', category: 'イベント', start: '2026-12-23', end: '2027-01-11', url: '/news/chiikawa-sushi-kawagoe-2026/', prefecture: '埼玉県', venueLabel: 'まるひろ川越店', seriesLabel: 'ちいかわ寿司', openingHours: '10:00〜19:00（12/30・31は9:00〜18:00、1/1店休日、1/2・3は10:00〜18:00、最終日17:00まで）', closedDates: ['2027-01-01'], ticketPeriods: [{ start: '2026-12-23', end: '2026-12-31' }, { start: '2027-01-02', end: '2027-01-11' }] },
  { id: 'chiikawa-sushi-kyoto-takashimaya-2026', title: 'むちゃうま!!ちいかわ寿司 POP UP STORE 京都髙島屋S.C.', category: 'イベント', start: '2026-12-23', end: '2027-01-06', url: '/news/chiikawa-sushi-kyoto-takashimaya-2026/', prefecture: '京都府', venueLabel: '京都髙島屋S.C.', seriesLabel: 'ちいかわ寿司', openingHours: '10:00〜20:00（12/31は18:00閉場、1/1・1/2全館休業日、最終日17:00閉場）', closedDates: ['2027-01-01', '2027-01-02'] },
];
