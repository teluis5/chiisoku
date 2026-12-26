import { ticketAdmissionClosedDates } from './ticket-reminder-dates.js';
import { landNewYearTicketEvents } from './land-new-year-tickets.ts';
import type { Reception } from './ticket-navigator-view';
import { bakeryMiniId, bakeryMiniReviewDates, getXTicketNotice, getXTicketNotices } from './x-ticket-notices.ts';
import { mogumoguReservationEvents } from './mogumogu-reservations.ts';

/** 日付は日本時間の暦日。終了日は開催最終日を含む。 */
export type CalendarCategory = '発売' | 'イベント';
export type TicketStatus = 'required' | 'reservation-priority' | 'entry-required' | 'free' | 'closed' | 'unknown';
export type CalendarEvent = { id: string; title: string; category: CalendarCategory; dateLabel?: '予約開始'; start: string; end: string; url: string; officialUrl?: string; prefecture?: string; locationScope?: 'national'; venueLabel?: string; seriesLabel?: string; openingHours?: string; participationNote?: string; participationCheckedAt?: string; entryRequired?: boolean; reservationPriority?: boolean; closedDates?: string[]; ticketPeriods?: { start: string; end: string }[]; ticketNotRequiredPeriods?: { start: string; end: string }[]; freeEntryFrom?: Record<string, string>; ticketApplicationUrl?: string; ongoingTicketGuide?: boolean; ticketReceptions?: Reception[] };

function getBaseTicketStatus(event: CalendarEvent, date: string): TicketStatus {
  if (event.closedDates?.includes(date)) return 'closed';
  const required = event.ticketPeriods || [];
  const contains = (periods: { start: string; end: string }[]) => periods.some(period => period.start <= date && date <= period.end);
  if (contains(required)) return 'required';
  if (contains(event.ticketNotRequiredPeriods || [])) return 'free';
  if (event.entryRequired) return 'entry-required';
  if (event.reservationPriority && event.start <= date && date <= event.end) return 'reservation-priority';
  return 'unknown';
}

export function getTicketStatus(event: CalendarEvent, date: string, includeX = true): TicketStatus {
  const status = getBaseTicketStatus(event, date);
  if (!includeX || status !== 'unknown' || event.category !== 'イベント' || date < event.start || date > event.end) return status;
  return getXTicketNotice(event.id, date)?.status ?? status;
}

export function getEventXTicketNotices(event: CalendarEvent, today: string) {
  return getXTicketNotices(event.id).filter(notice => {
    if (event.category !== 'イベント' || notice.visitOn < today || notice.visitOn < event.start || notice.visitOn > event.end) return false;
    const status = getBaseTicketStatus(event, notice.visitOn);
    return status === 'unknown' || status === notice.status;
  });
}

export function formatShortDate(date: string): string {
  return `${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日`;
}

export function formatClosedDates(event?: Pick<CalendarEvent, 'closedDates'>): string {
  if (!event?.closedDates?.length) return '';
  return event.closedDates.map(formatShortDate).join('・');
}
export function getTicketStatusPeriods(event: CalendarEvent, includeX = true): { start: string; end: string; status: TicketStatus }[] {
  const periods: { start: string; end: string; status: TicketStatus }[] = [];
  const end = Date.parse(`${event.end}T00:00:00Z`);
  for (let day = Date.parse(`${event.start}T00:00:00Z`); day <= end; day += 86400000) {
    const date = new Date(day).toISOString().slice(0, 10);
    const status = getTicketStatus(event, date, includeX);
    const last = periods[periods.length - 1];
    if (last && last.status === status) last.end = date;
    else periods.push({ start: date, end: date, status });
  }
  return periods;
}
export const nineZeroNineZeroSecondReception = {
  eventId: 'chiikawa-9090-shinsaibashi-2027',
  day: '2026-12-17',
  at: '13:00',
  note: '大阪会場の一部日程のみ。対象枠はmogilyで確認。1次抽選の当選者は申込不可。',
};
const nineZeroNineZeroEntry = {
  participationNote: 'LINE「mogily」で事前申込制。1次抽選は受付終了。全枠が定員に達したため、この会場では2次受付を実施しません。',
  participationCheckedAt: '2026-12-17',
  ticketApplicationUrl: 'https://lin.ee/N1YaqvK',
};
export const clinicSecondReleaseReservations = {
  firstComeFrom: '2026-12-15',
  startsAt: '18:00',
  officialUrl: 'https://x.com/kiddyevent/status/2125874296228888727',
};
export function isClinicDailyReceptionVenue(event: Pick<CalendarEvent, 'seriesLabel' | 'officialUrl'>) {
  return event.seriesLabel === 'ちいかわクリニック' && event.officialUrl === clinicSecondReleaseReservations.officialUrl;
}
const clinicAdmission = {
  officialUrl: clinicSecondReleaseReservations.officialUrl,
  ticketApplicationUrl: 'https://page.line.me/786sasix?oat_content=url&openQrModal=true',
  participationNote: `${formatShortDate(clinicSecondReleaseReservations.firstComeFrom)}から最終日までの入店分は、入店希望日の前日${clinicSecondReleaseReservations.startsAt}からLINE先着受付。申込時に顔写真と本人確認書類と同じ表記の名前を登録し、当日は書類の原本を持参してください。当日の変更は主催者の案内をご確認ください。`,
  participationCheckedAt: '2026-12-15',
};
export const shibuyaRamenReservation = {
  eventId: 'chiikawa-ramen-buta-shibuya-closing-2027',
  applicationUrl: 'https://livepocket.jp/t/chiikawaramen_shibuya',
  batches: [
    { start: '2026-11-20', at: '12:00', visitStart: '2026-12-01', visitEnd: '2026-12-25' },
    { start: '2026-12-11', at: '12:00', visitStart: '2026-12-26', visitEnd: '2027-01-31' },
  ],
};
const bakeryMiniReceptions: Reception[] = [
  { day: '2026-12-18', visit: '2026-12-18', at: '08:00', label: 'Airウェイト整理券', sourceUrl: 'https://x.com/chiikawabakery/status/2133117429933072473' },
  { day: '2026-12-19', visit: '2026-12-19', at: '08:00', label: 'Airウェイト整理券', sourceUrl: 'https://x.com/chiikawabakery/status/2133517564848590982' },
  { day: '2026-12-23', visit: '2026-12-23', at: '08:00', label: 'Airウェイト整理券', sourceUrl: 'https://x.com/chiikawabakery/status/2135329521238745447' },
  { day: '2026-12-25', visit: '2026-12-25', at: '08:00', label: 'Airウェイト整理券', sourceUrl: 'https://x.com/chiikawabakery/status/2136054301671952513' },
  { day: '2026-12-26', visit: '2026-12-26', at: '08:00', label: 'Airウェイト整理券', sourceUrl: 'https://x.com/chiikawabakery/status/2136416666577666414' },
].filter(row => !bakeryMiniReviewDates.has(row.day));

export const events: CalendarEvent[] = [
  ...landNewYearTicketEvents,
  ...mogumoguReservationEvents,
  {
    id: shibuyaRamenReservation.eventId,
    title: 'ちいかわラーメン 豚 待機列整理券',
    category: 'イベント',
    start: '2026-12-01',
    end: '2027-01-31',
    url: `/news/${shibuyaRamenReservation.eventId}/`,
    officialUrl: shibuyaRamenReservation.applicationUrl + '#detail',
    prefecture: '東京都',
    venueLabel: '渋谷PARCO B1F',
    seriesLabel: 'ちいかわラーメン 豚',
    closedDates: ['2027-01-01', '2027-01-02'],
    reservationPriority: true,
    ticketApplicationUrl: shibuyaRamenReservation.applicationUrl,
    participationNote: '渋谷PARCO地下1階のちいかわラーメン 豚は事前予約優先です。LivePocketで無料の待機列整理券を先着で受け付け、締切は各来店日の2日前です。事前枠が定員に達した日は当日席の案内がありません。券面の集合時間内に店頭の待機列へお越しください。入店時刻は混雑状況により前後します。希望日の空き状況はLivePocketで確認してください。',
    participationCheckedAt: '2026-12-17',
  },
  {
    id: bakeryMiniId,
    title: 'ちいかわベーカリー mini 大丸東京店 地下1階',
    category: 'イベント', start: '2026-12-18',
    end: getXTicketNotices(bakeryMiniId).reduce((last, notice) =>
      notice.visitOn > last ? notice.visitOn : last, '2026-12-26'),
    url: '/news/chiikawa-bakery-mini-daimaru-tokyo-2026/',
    officialUrl: 'https://chiikawabakery.jp/information-mini/',
    prefecture: '東京都', venueLabel: '大丸東京店 地下1階', openingHours: '10:00〜20:00（12月23〜25日は20:30まで）',
    participationNote: '開店から当面はデジタル整理券で入店を案内しています。実施日は前日までに公式Xで告知されます。実施日の朝8時からAirウェイトで発券できます。呼び出しから15分以内に店頭へお越しください。発券後の日程変更はできません。',
    closedDates: ['2027-01-01', '2027-01-02'],
    participationCheckedAt: '2026-12-26',
    ticketApplicationUrl: 'https://airwait.jp/WCSP/storeDetail/?storeNo=AKR5313708840',
    ongoingTicketGuide: true,
    ticketPeriods: bakeryMiniReceptions.map(({ day }) => ({ start: day, end: day })),
    ticketReceptions: bakeryMiniReceptions,
  },

  { id: 'chiikawa-seven-eleven-stamp-rally-2026', title: 'セブン‐イレブン×ちいかわ LINEスタンプラリー', category: 'イベント', start: '2026-12-26', end: '2027-01-04', url: 'https://www.sej.co.jp/cmp/ck2612/', officialUrl: 'https://www.sej.co.jp/cmp/ck2612/', locationScope: 'national', venueLabel: '全国のセブン‐イレブン店舗', seriesLabel: '冬もちいかわとワクワクしよっ！', openingHours: '5:00〜21:59', participationNote: '参加無料。セブン‐イレブン公式LINEを友だち追加し、店舗を巡って二次元コードを読み取り。スタンプ2個でスマホ壁紙、4個でおみくじ券（引換・ダウンロード期限は2027年1月6日）', participationCheckedAt: '2026-12-12', ticketNotRequiredPeriods: [{ start: '2026-12-26', end: '2027-01-04' }] },
  { id: 'chiikawa-tokyo-banana-gransta-2026', title: '「ちいかわ」×「東京ばな奈」期間限定ショップ', category: 'イベント', start: '2026-11-24', end: '2026-12-13', url: 'https://prtimes.jp/main/html/rd/p/000002201.000025606.html', officialUrl: 'https://prtimes.jp/main/html/rd/p/000002201.000025606.html', prefecture: '東京都', venueLabel: 'グランスタ東京 1階 POP UP GRANSTA GREEN', seriesLabel: 'ちいかわ×東京ばな奈', openingHours: '月〜土 8:00〜22:00／日祝 8:00〜21:00（最終日は20:00まで）' },
  { id: 'chiikawa-tokyo-banana-ecute-omiya-2026', title: '「ちいかわ」×「東京ばな奈」期間限定ショップ', category: 'イベント', start: '2026-11-30', end: '2026-12-13', url: 'https://www.ecute.jp/omiya/limitedshop/7354', officialUrl: 'https://www.ecute.jp/omiya/limitedshop/7354', prefecture: '埼玉県', venueLabel: 'エキュート大宮 中央改札南 臨時販売（コモレビ広場）', seriesLabel: 'ちいかわ×東京ばな奈', openingHours: '月〜土 9:30〜21:00／日祝 9:30〜20:30' },
  { id: 'chiikawa-tokyo-banana-ueno-2026', title: '「ちいかわ」×「東京ばな奈」期間限定ショップ', category: 'イベント', start: '2026-12-01', end: '2026-12-21', url: 'https://prtimes.jp/main/html/rd/p/000002212.000025606.html', officialUrl: 'https://prtimes.jp/main/html/rd/p/000002212.000025606.html', prefecture: '東京都', venueLabel: 'JR上野駅 中央改札外 グランドコンコース催事', seriesLabel: 'ちいかわ×東京ばな奈', openingHours: '初日12:00〜21:00／12/2〜20 10:00〜21:00／最終日10:00〜17:00' },
  { id: 'chiikawa-restaurant-shizuoka-parco-2026', title: 'ちいかわレストラン「討伐フェア」ドリンクスタンド＆グッズショップ', category: 'イベント', start: '2026-11-06', end: '2026-12-13', url: 'https://cafe.parco.jp/event/menu/chiikawarestaurant_drinkT_shizuoka?area=031750', officialUrl: 'https://cafe.parco.jp/event/menu/chiikawarestaurant_drinkT_shizuoka?area=031750', prefecture: '静岡県', venueLabel: '静岡PARCO 1階 ぱるけカフェ・イベントスペース', seriesLabel: 'ちいかわレストラン', openingHours: '12/4〜13は20:00まで（通常の館営業時間と異なる場合あり）', participationNote: 'ドリンクは1オーダー制。混雑時に整理券を配布する場合があります', participationCheckedAt: '2026-12-12' },
  { id: 'chiikawa-9090-shibuya-2027', title: '9090×ちいかわ POPUP TOUR', category: 'イベント', start: '2027-01-08', end: '2027-01-17', url: '/news/chiikawa-9090-popup-2027/', officialUrl: 'https://yz-store.com/en/pages/9090-chiikawa', prefecture: '東京都', venueLabel: 'ZeroBase渋谷', seriesLabel: '9090×ちいかわ', openingHours: '11:00〜21:00', ...nineZeroNineZeroEntry, ticketPeriods: [{ start: '2027-01-08', end: '2027-01-17' }] },
  { id: 'chiikawa-9090-shinsaibashi-2027', title: '9090×ちいかわ POPUP TOUR', category: 'イベント', start: '2027-01-22', end: '2027-01-31', url: '/news/chiikawa-9090-popup-2027/', officialUrl: 'https://yz-store.com/en/pages/9090-chiikawa', prefecture: '大阪府', venueLabel: '心斎橋PARCO 9F', seriesLabel: '9090×ちいかわ', openingHours: '10:00〜20:00', ...nineZeroNineZeroEntry, participationNote: `LINE「mogily」で事前申込制。2次先着は${formatShortDate(nineZeroNineZeroSecondReception.day)} ${nineZeroNineZeroSecondReception.at}から。${nineZeroNineZeroSecondReception.note}`, ticketPeriods: [{ start: '2027-01-22', end: '2027-01-31' }] },
  { id: 'chiikawa-9090-fukuoka-2027', title: '9090×ちいかわ POPUP TOUR', category: 'イベント', start: '2027-02-05', end: '2027-02-28', url: '/news/chiikawa-9090-popup-2027/', officialUrl: 'https://yz-store.com/en/pages/9090-chiikawa', prefecture: '福岡県', venueLabel: '福岡PARCO 2F', seriesLabel: '9090×ちいかわ', openingHours: '10:00〜20:30', ...nineZeroNineZeroEntry, ticketPeriods: [{ start: '2027-02-05', end: '2027-02-28' }] },
  { id: 'chiikawa-9090-nagoya-2027', title: '9090×ちいかわ POPUP TOUR', category: 'イベント', start: '2027-02-10', end: '2027-02-21', url: '/news/chiikawa-9090-popup-2027/', officialUrl: 'https://yz-store.com/en/pages/9090-chiikawa', prefecture: '愛知県', venueLabel: '名古屋PARCO 西館8F', seriesLabel: '9090×ちいかわ', openingHours: '10:00〜20:00', closedDates: ['2027-02-17'], ...nineZeroNineZeroEntry, ticketPeriods: [{ start: '2027-02-10', end: '2027-02-21' }] },
  { id: 'chiikawa-bakery-nagoya-2026', title: 'ちいかわベーカリー NAGOYA POP UP SHOP', category: 'イベント', start: '2026-12-11', end: '2027-01-11', url: '/news/chiikawa-bakery-nagoya-2026/', officialUrl: 'https://chiikawabakery.jp/topics/20261124/', prefecture: '愛知県', venueLabel: '名古屋PARCO 西館8F イベントスペース', seriesLabel: 'ちいかわベーカリー', openingHours: '10:00〜20:00（12/31・1/1休館、1/2は9:00〜20:00）', closedDates: ['2026-12-31', '2027-01-01'], participationNote: 'オープン当初はデジタル整理券で案内。実施日や受付方法は前日までに公式Xで告知され、当日8:00から受付開始。来店日の案内をご確認ください', participationCheckedAt: '2026-12-12', ticketApplicationUrl: 'https://airwait.jp/WCSP/storeDetail/?storeNo=AKR7193893597' },
  { id: 'chiikawa-tokyoeki-stamp-rally-2026', title: 'ちいかわスタンプラリー 東京駅一番街', category: 'イベント', start: '2026-11-27', end: '2026-12-24', url: 'https://www.tokyoeki-1bangai.co.jp/event/detail/?cd=001281', officialUrl: 'https://www.tokyoeki-1bangai.co.jp/event/detail/?cd=001281', prefecture: '東京都', venueLabel: '東京駅一番街', seriesLabel: 'スタンプラリー', participationNote: '参加無料。館内3か所のQRコードを読み込むデジタルスタンプラリー', participationCheckedAt: '2026-12-12', ticketNotRequiredPeriods: [{ start: '2026-11-27', end: '2026-12-24' }] },
  { id: 'chiikawa-christmas-market-2026', title: 'ちいかわクリスマスマーケット', category: 'イベント', start: '2026-11-24', end: '2026-12-25', url: 'https://contents-abema.com/chiikawa-christmas-market/', officialUrl: 'https://contents-abema.com/chiikawa-christmas-market/', prefecture: '千葉県', venueLabel: '豊砂公園（イオンモール幕張新都心前）', seriesLabel: 'クリスマスイベント', openingHours: '11:00〜21:00（最終入場枠18:30〜19:00）', participationNote: 'チケット制（大人2,500〜2,800円、子ども1,200〜1,400円、4歳未満は大人1人につき1人までチケット不要）。2026年12月17日確認時点でチケット完売', participationCheckedAt: '2026-12-17', ticketPeriods: [{ start: '2026-11-24', end: '2026-12-25' }] },
  { id: 'chiikawa-clinic-tokyo-2026', title: 'ちいかわクリニック POP UP STORE', category: 'イベント', start: '2026-11-27', end: '2026-12-24', url: 'https://chiikawa-info.jp/p26/chiikawaclinic/', ...clinicAdmission, prefecture: '東京都', venueLabel: '東京駅一番街 東京キャラクターストリート いちばんプラザ', seriesLabel: 'ちいかわクリニック', openingHours: '10:00〜20:30（最終日は18:00まで）', ticketPeriods: [{ start: '2026-11-27', end: '2026-12-24' }] },
  { id: 'chiikawa-clinic-ginza-2026', title: 'ちいかわクリニック POP UP STORE', category: 'イベント', start: '2026-11-27', end: '2026-12-27', url: 'https://chiikawa-info.jp/p26/chiikawaclinic/', ...clinicAdmission, prefecture: '東京都', venueLabel: 'ギンザミライミュージアム', seriesLabel: 'ちいかわクリニック', openingHours: '11:00〜20:00（11/29・12/6・13・20は19:30、12/19・24は20:30、最終日は17:00閉店）', ticketPeriods: [{ start: '2026-11-27', end: '2026-12-27' }] },
  { id: 'chiikawa-clinic-nagoya-2026', title: 'ちいかわクリニック POP UP STORE', category: 'イベント', start: '2026-11-27', end: '2026-12-20', url: 'https://chiikawa-info.jp/p26/chiikawaclinic/', ...clinicAdmission, prefecture: '愛知県', venueLabel: '名古屋PARCO 東館B1F PARCO BOX', seriesLabel: 'ちいかわクリニック', openingHours: '10:00〜20:00（最終日は18:00まで）', ticketPeriods: [{ start: '2026-11-27', end: '2026-12-20' }] },
  { id: 'chiikawa-clinic-kumamoto-2026', title: 'ちいかわクリニック POP UP STORE', category: 'イベント', start: '2026-11-27', end: '2027-01-11', url: 'https://chiikawa-info.jp/p26/chiikawaclinic/', ...clinicAdmission, prefecture: '熊本県', venueLabel: 'アミュプラザくまもと 2階 特設会場', seriesLabel: 'ちいかわクリニック', openingHours: '10:00〜20:00', closedDates: ['2027-01-01'], ticketPeriods: [{ start: '2026-11-27', end: '2026-12-31' }, { start: '2027-01-02', end: '2027-01-11' }] },
  { id: 'chiikawa-clinic-sendai-2026', title: 'ちいかわクリニック POP UP STORE', category: 'イベント', start: '2026-11-27', end: '2026-12-20', url: 'https://chiikawa-info.jp/p26/chiikawaclinic/', ...clinicAdmission, prefecture: '宮城県', venueLabel: '仙台PARCO1 5F PARCO FACTORY SENDAI', seriesLabel: 'ちいかわクリニック', openingHours: '10:00〜20:00（最終日は18:00まで）', ticketPeriods: [{ start: '2026-11-27', end: '2026-12-20' }] },
  { id: 'chiikawa-clinic-sapporo-2026', title: 'ちいかわクリニック POP UP STORE', category: 'イベント', start: '2026-11-27', end: '2027-01-05', url: 'https://chiikawa-info.jp/p26/chiikawaclinic/', ...clinicAdmission, prefecture: '北海道', venueLabel: '札幌アピア B1F キデイランド POP UP SHOP', seriesLabel: 'ちいかわクリニック', openingHours: '10:00〜20:00（年末年始は変更あり）', closedDates: ['2026-12-31', '2027-01-01'], ticketPeriods: [{ start: '2026-11-27', end: '2026-12-30' }, { start: '2027-01-02', end: '2027-01-05' }] },
  { id: 'chiikawa-clinic-osaka-2026', title: 'ちいかわクリニック POP UP STORE', category: 'イベント', start: '2026-11-27', end: '2026-12-09', url: 'https://chiikawa-info.jp/p26/chiikawaclinic/', officialUrl: 'https://chiikawa-info.jp/p26/chiikawaclinic/', prefecture: '大阪府', venueLabel: 'キデイランド大阪梅田店 POP UP SHOP 1', seriesLabel: 'ちいかわクリニック' },
  { id: 'chiikawa-clinic-hiroshima-2026', title: 'ちいかわクリニック POP UP STORE', category: 'イベント', start: '2026-11-27', end: '2027-01-06', url: 'https://chiikawa-info.jp/p26/chiikawaclinic/', ...clinicAdmission, prefecture: '広島県', venueLabel: 'キデイランド広島パルコ店 POP UP SHOP', seriesLabel: 'ちいかわクリニック', closedDates: ['2027-01-01'], ticketPeriods: [{ start: '2026-11-27', end: '2026-12-31' }, { start: '2027-01-02', end: '2027-01-06' }] },
  { id: 'chiikawa-sushi-chitose-2026', title: 'むちゃうま!!ちいかわ寿司 POP UP STORE 新千歳空港', category: 'イベント', start: '2026-11-27', end: '2026-12-20', url: '/news/chiikawa-sushi-chitose-2026/', prefecture: '北海道', venueLabel: '新千歳空港', seriesLabel: 'ちいかわ寿司', openingHours: '10:00〜19:00', ticketPeriods: [{ start: '2026-11-27', end: '2026-12-20' }] },
  {
    id: 'chiikawa-clinic-taipei-2026',
    title: 'ちいかわクリニック POP UP STORE',
    category: 'イベント',
    start: '2026-12-18',
    end: '2027-01-10',
    url: 'https://chiikawa-info.jp/p26/chiikawaclinic/kazan.html',
    officialUrl: 'https://x.com/0percent_taipei/status/2131298305103859902',
    prefecture: '台湾・台北',
    venueLabel: '華山1914文化創意産業園区 中2館',
    seriesLabel: 'ちいかわクリニック',
    openingHours: '11:00〜21:00（台湾時間）',
    ticketPeriods: [{ start: '2026-12-18', end: '2026-12-20' }],
    ticketApplicationUrl: 'https://page.line.me/0percent.taipei',
    participationCheckedAt: '2026-12-18',
    participationNote: '12月18日〜20日入店分は12月16日18:00（台湾時間、日本時間19:00）から公式LINEで3日分を一括受付。3日間で1人1枠まで。12月21日以降は通常は自由入場で、混雑時は現地で整理券を配布する場合があります。',
  },
  {
    id: 'chiikawa-clinic-seoul-2026',
    title: 'ちいかわクリニック POP UP STORE',
    category: 'イベント',
    start: '2026-11-27',
    end: '2027-01-10',
    url: 'https://chiikawa-info.jp/p26/chiikawaclinic/seoul.html',
    officialUrl: 'https://www.popcondplay.com/ip/news/view/952',
    prefecture: '韓国・ソウル',
    venueLabel: 'ザ・現代ソウル 5階 WAVE SEOUL',
    seriesLabel: 'ちいかわクリニック',
    closedDates: ['2027-01-01'],
    ticketPeriods: [{ start: '2026-11-27', end: '2026-12-31' }, { start: '2027-01-02', end: '2027-01-10' }],
    ticketApplicationUrl: 'https://www.popcondplay.com/reserve/view/124',
    participationCheckedAt: '2026-12-18',
    participationNote: 'POPcondPLAYの事前予約制です。12月11日〜1月10日入店分の2次受付は12月7日14:00（韓国・日本時間）から。1月1日は休業です。申込条件と空き状況は公式予約ページをご確認ください。',
  },
  { id: 'taichung-popup-2026', title: 'ちいかわPOP UP STORE 臺中驛鐵道文化園區 A2', category: 'イベント', start: '2026-12-12', end: '2027-02-14', url: '/news/taichung-popup-2026/', officialUrl: 'https://chiikawa-info.jp/p26/pus_ticg/index.html', prefecture: '台湾', venueLabel: '臺中驛鐵道文化園區 A2', seriesLabel: 'ちいかわPOP UP STORE' },
  { id: "hanyu-popup-2026", title: "ちいかわPOP UP STORE イオンモール羽生", category: 'イベント', start: "2026-11-28", end: "2026-12-13", url: "/news/hanyu-popup-2026/", prefecture: "埼玉県" },
  { id: "narita-popup-2026", title: "ちいかわPOP UP STORE イオンモール成田", category: 'イベント', start: "2026-11-27", end: "2026-12-14", url: "/news/narita-popup-2026/", prefecture: "千葉県" },
  { id: "kyoto-popup-2026", title: "ちいかわPOP UP STORE エキマル ア・ラ・モードJR京都駅西口店", category: 'イベント', start: "2026-11-26", end: "2026-12-10", url: "/news/kyoto-popup-2026/", prefecture: "京都府" , ticketPeriods: [{ start: '2026-11-26', end: '2026-11-29' }] },
  { id: "ikebukuro-popup-2026", title: "ちいかわPOP UP STORE JR池袋駅", category: 'イベント', start: "2026-11-24", end: "2026-12-07", url: "/news/ikebukuro-popup-2026/", prefecture: "東京都" , ticketPeriods: [{ start: '2026-11-24', end: '2026-12-07' }] },
  { id: "asahikawa-popup-2026", title: "ちいかわPOP UP STORE イオンモール旭川駅前", category: 'イベント', start: "2026-11-21", end: "2026-12-06", url: "/news/asahikawa-popup-2026/", prefecture: "北海道" },
  { id: "hamamatsu-popup-2026", title: "ちいかわPOP UP STORE イオンモール浜松市野", category: 'イベント', start: "2026-11-20", end: "2026-12-07", url: "/news/hamamatsu-popup-2026/", prefecture: "静岡県" },
  { id: "ota-popup-2026", title: "ちいかわPOP UP STORE イオンモール太田", category: 'イベント', start: "2026-11-20", end: "2026-12-07", url: "/news/ota-popup-2026/", prefecture: "群馬県" },
  { id: "naha-popup-2026", title: "ちいかわPOP UP STORE 0%NAHA", category: 'イベント', start: "2026-08-13", end: "2027-02-14", url: "/news/naha-popup-2026/", prefecture: "沖縄県" },
  { id: 'shinrifu-popup-2026', title: 'ちいかわPOP UP STORE イオンモール新利府', category: 'イベント', venueLabel: 'イオンモール新利府', participationNote: 'LINE整理券の受付は12:30入場までが前日19:00、13:00以降は各回の1時間前。券は入場開始から1時間有効。対象期間中の入場は1人1回限り。', participationCheckedAt: '2026-12-13', ticketApplicationUrl: 'https://page.line.me/786sasix?oat_content=url&openQrModal=true', start: '2026-12-18', end: '2027-01-05', url: '/news/shinrifu-popup-2026/', prefecture: '宮城県' , ticketPeriods: [{ start: '2026-12-18', end: '2026-12-20' }] },
  { id: 'takasaki-popup-2026', title: 'ちいかわPOP UP STORE 高崎髙島屋', category: 'イベント', participationNote: 'LINE整理券の受付は12:30入場までが前日19:00、13:00以降は各回の1時間前。券は入場開始から1時間有効。対象期間中の入場は1人1回限り。12月16日〜20日の初回10:10入場枠は9:50に高崎髙島屋1階の東口玄関へ集合し、整理券番号順に案内する運用でした。6階催会場への入場は10:10からです。', participationCheckedAt: '2026-12-16', ticketApplicationUrl: 'https://page.line.me/786sasix?oat_content=url&openQrModal=true', start: '2026-12-16', end: '2027-01-04', url: '/news/takasaki-popup-2026/', prefecture: '群馬県', venueLabel: '高崎髙島屋', closedDates: ['2027-01-01', '2027-01-02'], ticketPeriods: [{ start: '2026-12-16', end: '2026-12-20' }] },
  { id: 'kisarazu-popup-2026', title: 'ちいかわPOP UP STORE イオンモール木更津', category: 'イベント', venueLabel: 'イオンモール木更津', participationNote: 'LINE整理券の受付は12:30入場までが前日19:00、13:00以降は各回の1時間前。券は入場開始から1時間有効。12/16〜17と12/18〜20の各期間につき1人1回ずつ入場可能。12/17は13:00からフリー入場（公式LINEの当日案内）。', participationCheckedAt: '2026-12-17', ticketApplicationUrl: 'https://page.line.me/786sasix?oat_content=url&openQrModal=true', freeEntryFrom: { '2026-12-17': '13:00' }, start: '2026-12-16', end: '2026-12-27', url: '/news/kisarazu-popup-2026/', prefecture: '千葉県' , ticketPeriods: [{ start: '2026-12-16', end: '2026-12-20' }] },
  { id: 'tsukuccho-2026', title: 'アニメちいかわ つくっチョ発売', category: '発売', start: '2026-12-07', end: '2026-12-07', url: '/news/tsukuccho-2026/' },
  { id: 'wafer-yell-card-2026', title: 'ちいかわ ウエハース エールカードコレクション発売', category: '発売', start: '2026-12-07', end: '2026-12-07', url: '/news/wafer-yell-card-2026/' },
  { id: 'chocolate-pouch-2027', title: 'ちいかわポーチギフト発売', category: '発売', start: '2027-01-11', end: '2027-01-11', url: '/news/chocolate-pouch-2027/' },
  { id: 'chocolate-wrapping-tin-2027', title: 'ちいかわチョコラッピング缶発売', category: '発売', start: '2027-01-11', end: '2027-01-11', url: '/news/chocolate-wrapping-tin-2027/' },
  { id: 'shimoda-popup-2026', title: 'ちいかわPOP UP STORE イオンモール下田', category: 'イベント', venueLabel: 'イオンモール下田', participationNote: '2026年12月11日は17:00からフリー入場（当日の案内）。2026年12月13日は15:30からフリー入場（当日の案内）。12月18日〜20日はLINE入場整理券を配布し、この期間の入場は1人1回限り。12:30入場までの整理券は前日19:00、13:00入場からは各回の1時間前に受付開始。券は入場開始時刻から1時間有効。', participationCheckedAt: '2026-12-16', ticketApplicationUrl: 'https://page.line.me/786sasix?oat_content=url&openQrModal=true', start: '2026-12-11', end: '2026-12-27', url: '/news/shimoda-popup-2026/', prefecture: '青森県' , ticketPeriods: [{ start: '2026-12-11', end: '2026-12-13' }, { start: '2026-12-18', end: '2026-12-20' }] },
  { id: 'mizonokuchi-popup-2026', title: 'ちいかわPOP UP STORE マルイファミリー溝口', category: 'イベント', participationNote: '2026年12月14日は13:00からフリー入場（当日の案内）。LINE整理券の受付は12:30入場までが前日19:00、13:00以降は各回の1時間前。券は入場開始から1時間有効。追加の12/18〜20は1人1回限り。初回受付は12/17 19:00。', participationCheckedAt: '2026-12-14', start: '2026-12-11', end: '2027-01-10', url: '/news/mizonokuchi-popup-2026/', prefecture: '神奈川県', venueLabel: 'マルイファミリー溝口', openingHours: '10:30〜19:00（12/31〜1/3は休館日）', closedDates: ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'], ticketApplicationUrl: 'https://page.line.me/786sasix?oat_content=url&openQrModal=true', ticketPeriods: [{ start: '2026-12-11', end: '2026-12-14' }, { start: '2026-12-18', end: '2026-12-20' }] },
  { id: 'sano-popup-2026', title: 'ちいかわPOP UP STORE イオンモール佐野新都市', category: 'イベント', ticketApplicationUrl: 'https://page.line.me/786sasix?oat_content=url&openQrModal=true', start: '2026-12-11', end: '2026-12-27', url: '/news/sano-popup-2026/', prefecture: '栃木県', venueLabel: 'イオンモール佐野新都市', openingHours: '10:00〜19:00（最終日18:00まで）', participationNote: '2026年12月12日は16:30からフリー入場（当日の案内）。2026年12月13日は15:30からフリー入場（当日の案内）。12月18日〜20日はLINE整理券を配布し、1人1回限りの入場。12:30入場までの整理券は前日19:00、13:00入場からは各回の1時間前に受付開始。券は入場開始時刻から1時間有効。最新の公式案内をご確認ください。', participationCheckedAt: '2026-12-16', ticketPeriods: [{ start: '2026-12-11', end: '2026-12-13' }, { start: '2026-12-18', end: '2026-12-20' }] },
  { id: 'anime-chiikawa-carddass-2026', title: 'カードダス アニメちいかわ（パック）発売', category: '発売', start: '2026-12-04', end: '2026-12-04', url: '/news/anime-chiikawa-carddass-2026/' },
  { id: 'mito-popup-2026', title: 'ちいかわPOP UP STORE 水戸エクセル本館', category: 'イベント', start: '2026-12-04', end: '2026-12-20', url: '/news/mito-popup-2026/', prefecture: '茨城県' , ticketPeriods: [{ start: '2026-12-04', end: '2026-12-06' }] },
  { id: 'chiikawa-pocket5-ikebukuro-2026', title: 'ちいかわぽけっと POP UP STORE 第5弾 西武池袋本店', category: 'イベント', start: '2026-12-19', end: '2027-01-17', url: '/news/chiikawa-pocket5-ikebukuro-2026/', prefecture: '東京都', venueLabel: '西武池袋本店', seriesLabel: 'ちいぽけ第5弾', closedDates: ticketAdmissionClosedDates('chiikawa-pocket5-ikebukuro-2026'), ticketApplicationUrl: 'https://miniapp.line.me/2006571323-Ve6JEwbq/event/FYby6KU9RDAw7FehSuom/booth/?spa=1', ticketPeriods: [{ start: '2026-12-19', end: '2026-12-31' }, { start: '2027-01-02', end: '2027-01-11' }] },
  { id: 'chiikawa-pocket5-sendai-2026', title: 'ちいかわぽけっと POP UP STORE 第5弾 仙台PARCO', category: 'イベント', start: '2026-12-25', end: '2027-01-11', url: '/news/chiikawa-pocket5-sendai-2026/', prefecture: '宮城県', venueLabel: '仙台PARCO', seriesLabel: 'ちいぽけ第5弾', closedDates: ticketAdmissionClosedDates('chiikawa-pocket5-sendai-2026'), ticketApplicationUrl: 'https://miniapp.line.me/2006571323-Ve6JEwbq/event/4yFb7KMZvjkuxuKOlDag/booth/?spa=1', ticketPeriods: [{ start: '2026-12-25', end: '2026-12-31' }, { start: '2027-01-02', end: '2027-01-03' }] },
  { id: 'chiikawa-pocket5-tennoji-2026', title: 'ちいかわぽけっと POP UP STORE 第5弾 天王寺ミオ', category: 'イベント', start: '2026-12-26', end: '2027-01-12', url: '/news/chiikawa-pocket5-tennoji-2026/', prefecture: '大阪府', venueLabel: '天王寺ミオ', seriesLabel: 'ちいぽけ第5弾', closedDates: ticketAdmissionClosedDates('chiikawa-pocket5-tennoji-2026'), ticketApplicationUrl: 'https://miniapp.line.me/2006571323-Ve6JEwbq/event/5DggzXBFylULDgQKS2BA/booth/?spa=1', ticketPeriods: [{ start: '2026-12-26', end: '2026-12-30' }, { start: '2027-01-02', end: '2027-01-05' }] },
  { id: 'chiikawa-pocket5-nagoya-2027', title: 'ちいかわぽけっと POP UP STORE 第5弾 名古屋PARCO', category: 'イベント', start: '2027-01-16', end: '2027-01-31', url: '/news/chiikawa-pocket5-nagoya-2027/', prefecture: '愛知県', venueLabel: '名古屋PARCO 西館8F イベントスペース', seriesLabel: 'ちいぽけ第5弾', ticketApplicationUrl: 'https://miniapp.line.me/2006571323-Ve6JEwbq/event/waft4u0ZFmwstMOBdO5r/booth/?spa=1', ticketPeriods: [{ start: '2027-01-16', end: '2027-01-24' }] },
  { id: 'chiikawa-pocket5-hakata-2027', title: 'ちいかわぽけっと POP UP STORE 第5弾 博多マルイ', category: 'イベント', start: '2027-01-29', end: '2027-02-14', url: '/news/chiikawa-pocket5-hakata-2027/', prefecture: '福岡県', venueLabel: '博多マルイ', seriesLabel: 'ちいぽけ第5弾', ticketApplicationUrl: 'https://miniapp.line.me/2006571323-Ve6JEwbq/event/nNvVGgHN8hAjqIl3VEQF/booth/?spa=1', ticketPeriods: [{ start: '2027-01-29', end: '2027-02-07' }] },
  { id: 'omiya-popup-2026', title: 'ちいかわPOP UP STORE そごう大宮店', category: 'イベント', start: '2026-12-18', end: '2027-01-12', url: '/news/omiya-popup-2026/', prefecture: '埼玉県', venueLabel: 'そごう大宮店', openingHours: '10:00〜19:00（1/1休館・1/2は9:30〜18:30・最終日17:00まで）', closedDates: ['2027-01-01'], participationNote: '2026年12月18日〜20日はLINE入場整理券を配布し、対象期間中は1人1回限りの入場。12:30入場までの整理券は前日19:00受付開始、13:00入場からは各回1時間前に受付開始。整理券は入場開始時刻から1時間有効。', participationCheckedAt: '2026-12-14', ticketApplicationUrl: 'https://page.line.me/786sasix?oat_content=url&openQrModal=true', ticketPeriods: [{ start: '2026-12-18', end: '2026-12-20' }] },
  { id: 'nara-popup-2026', title: 'ちいかわPOP UP STORE 近鉄百貨店奈良店', category: 'イベント', start: '2026-12-18', end: '2027-01-04', url: '/news/nara-popup-2026/', prefecture: '奈良県', venueLabel: '近鉄百貨店奈良店', openingHours: '10:00〜19:00（12/31・1/2は18:00まで・1/1休館・最終日16:00まで）', closedDates: ['2027-01-01'], participationNote: '12月18日〜20日入場分はLINE整理券を配布。12:30入場までの枠は前日19:00、13:00以降は各回の1時間前から受付。初回受付は12月17日19:00。3日間で入場は1人1回までで、整理券は入場開始から1時間有効でした。', participationCheckedAt: '2026-12-16', ticketPeriods: [{ start: '2026-12-18', end: '2026-12-20' }] },
  { id: 'chiikawa-sushi-kawagoe-2026', title: 'むちゃうま!!ちいかわ寿司 POP UP STORE まるひろ川越店', category: 'イベント', start: '2026-12-23', end: '2027-01-11', url: '/news/chiikawa-sushi-kawagoe-2026/', prefecture: '埼玉県', venueLabel: 'まるひろ川越店', seriesLabel: 'ちいかわ寿司', openingHours: '10:00〜19:00（12/30・31は9:00〜18:00、1/1店休日、1/2・3は10:00〜18:00、最終日17:00まで）', closedDates: ['2027-01-01'], participationCheckedAt: '2026-12-21', participationNote: '営業日はLINE整理券。12:30入場までの枠は前日19:00、13:00からの枠は各回の1時間前に受付開始。混雑状況によって途中からフリー入場に切り替わる場合があります。', ticketPeriods: [{ start: '2026-12-23', end: '2026-12-31' }, { start: '2027-01-02', end: '2027-01-11' }] },
  { id: 'chiikawa-sushi-kyoto-takashimaya-2026', title: 'むちゃうま!!ちいかわ寿司 POP UP STORE 京都髙島屋S.C.', category: 'イベント', start: '2026-12-23', end: '2027-01-06', url: '/news/chiikawa-sushi-kyoto-takashimaya-2026/', prefecture: '京都府', venueLabel: '京都髙島屋S.C. 7階 催会場', seriesLabel: 'ちいかわ寿司', openingHours: '10:30〜20:00（12/31は18:00閉場、1/1・1/2全館休業日、最終日17:00閉場）', closedDates: ['2027-01-01', '2027-01-02'], ticketPeriods: [{ start: '2026-12-23', end: '2026-12-31' }, { start: '2027-01-03', end: '2027-01-06' }], participationCheckedAt: '2026-12-21', officialUrl: 'https://www.takashimaya.co.jp/kyoto/departmentstore/topics/13_1_20261210112307/?category=event-campaign', ticketApplicationUrl: 'https://page.line.me/786sasix?oat_content=url&openQrModal=true', participationNote: '営業日はLINE整理券。12:30入場までの枠は前日19:00、13:00からの枠は各回の1時間前に受付開始。混雑状況によって途中からフリー入場に切り替わる場合があります。' },
];
