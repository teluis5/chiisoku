import feed from './mogumogu-reservations.json' with { type: 'json' };
import type { CalendarEvent } from './events.ts';
import { shops } from './shops.ts';
import type { Reception } from './ticket-navigator-view.ts';

type Notice = {
  store: string; source: string; lineUrl: string; publishedOn: string; start: string; end: string; at: string;
} & ({ method: 'previous-day' } | { method: 'lottery'; opens: string; closes: string; closesAt: string });

const notices = feed as Notice[];
const kamakura = 'mogumogu-kamakura';
const kamakuraLotterySource = 'https://www.chiikawamogumogu.jp/2026/12/10/post-2908/';
const kamakuraVacancySource = 'https://www.chiikawamogumogu.jp/2026/12/23/post-3003/';
const shiftDay = (day: string, amount: number) =>
  new Date(Date.parse(day + 'T00:00:00Z') + amount * 86400000).toISOString().slice(0, 10);

function receptions(notice: Notice): Reception[] {
  const { start, end, at, source } = notice;
  const result: Reception[] = [];
  if (notice.method === 'lottery') {
    result.push({ day: notice.opens, at, visit: start, visitEnd: end, lastReceptionDay: notice.closes,
      deadline: notice.closes + 'T' + notice.closesAt + ':00+09:00', label: 'LINE抽選', sourceUrl: source,
      notify: source === kamakuraLotterySource ? undefined : false });
  }
  // The Dec 23 notice confirms vacancy releases for the current Kamakura lottery period.
  const vacancy = notice.store === kamakura && source === kamakuraLotterySource;
  if (notice.method === 'previous-day' || vacancy) {
    for (let visit = start; visit <= end; visit = shiftDay(visit, 1)) {
      const day = shiftDay(visit, -1);
      if (vacancy && day < '2026-12-23') continue;
      result.push({
        day, at: vacancy ? '20:00' : at, visit,
        label: vacancy ? 'LINE先着（空きが出た場合）' : 'LINE先着',
        sourceUrl: vacancy ? kamakuraVacancySource : source, conditional: vacancy, notify: false,
      });
    }
  }
  return result;
}

export const mogumoguReservationEvents = [...new Set(notices.map(notice => notice.store))].map((store): CalendarEvent => {
  const shop = shops.find(item => item.id === store);
  if (!shop) throw new Error('Unknown Mogumogu Honpo store: ' + store);
  const periods = notices.filter(notice => notice.store === store).sort((a, b) => a.start.localeCompare(b.start));
  const latest = periods.reduce((mostRecent, notice) => notice.publishedOn >= mostRecent.publishedOn ? notice : mostRecent);
  const id = store === kamakura ? 'chiikawa-mogumogu-kamakura-2026' : store + '-reservations';
  return {
    id, title: shop.name + ' 入店予約', category: 'イベント', seriesLabel: 'ちいかわもぐもぐ本舗',
    start: periods[0].start, end: periods[periods.length - 1].end,
    url: store === kamakura ? '/news/chiikawa-mogumogu-kamakura-2026/' : '/tickets/#event=' + id,
    officialUrl: latest.source, prefecture: shop.prefecture,
    venueLabel: store === kamakura ? '二の鳥居ビル1F 鎌倉店' : shop.name,
    openingHours: shop.openingHours,
    ticketApplicationUrl: latest.lineUrl,
    ticketPeriods: periods.map(({ start, end }) => ({ start, end })),
    ticketReceptions: periods.flatMap(receptions),
    participationCheckedAt: latest.publishedOn,
    participationNote: '公式LINEのトーク画面で店舗を選ぶと、その店舗の申込案内が表示されます。'
      + (latest.method === 'previous-day' ? '対象日は来店前日の' + latest.at + 'から先着受付です。' : '')
      + (store === kamakura && periods.some(notice => notice.source === kamakuraLotterySource)
        ? '事前抽選の対象日は、空き枠があれば来店前日20:00に先着で取得できます。' : '')
      + (store !== kamakura && latest.end === '2027-01-11'
        ? '年末年始の公式案内では、対象期間外の土・日・祝日も先着のデジタルチケットが必要と案内されています。' : ''),
  };
});
