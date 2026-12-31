import holidays from './holidays.json' with { type: 'json' };
import type { NavigatorEvent } from './ticket-navigator-view.ts';

type Entry = { method: string; reception: string; tone: 'normal' | 'required' | 'alert' | 'unknown' };
type VisitEvent = Pick<NavigatorEvent, 'periods' | 'receptions' | 'observedVisitDays' | 'freeEntryFrom'> & {
  scope?: string;
  endTime?: string;
  end: string;
};
export type VisitNotice = { date: string; title: string; url: string; announcedAt?: string };
export type VisitPlan = {
  shopId: string;
  days: Record<string, Entry>;
  notices: VisitNotice[];
};

const date = (day: string) => new Date(day + 'T00:00:00Z');
const shift = (day: string, offset: number) =>
  new Date(date(day).getTime() + offset * 86400000).toISOString().slice(0, 10);
const short = (day: string) => Number(day.slice(5, 7)) + '/' + Number(day.slice(8, 10));
const clock = (at: string) => at.endsWith(':00') ? Number(at.slice(0, 2)) + '時' : at;
const opening = (day: string, at: string) => short(day) + ' ' + clock(at) + '〜';
const normal: Entry = { method: '通常入店', reception: '—', tone: 'normal' };
const closed: Entry = { method: '休業', reception: '—', tone: 'alert' };
const unknown: Entry = { method: '未確認', reception: '—', tone: 'unknown' };
const reservation = (day: string, at: string): Entry =>
  ({ method: '予約制', reception: opening(shift(day, -1), at), tone: 'required' });

// Monday through Sunday, in the shop's calendar. A Sunday still includes tomorrow.
export function visitDays(today: string) {
  const sunday = (7 - date(today).getUTCDay()) % 7;
  return [...new Set([0, 1, sunday - 1, sunday])].filter(n => n >= 0).map(n => shift(today, n));
}

// Regular rules confirmed 2026-12-23. A special dated notice takes precedence.
// Sources: the three linked shop notices, and https://www.chiikawa-yaki.com/#reserve-info1.
export const weekendRules: Record<string, { start: string; at: string; weekdays?: boolean; source: string }> = {
  'mogumogu-fushimi': { start: '2026-10-31', at: '20:00', weekdays: true, source: 'https://www.chiikawamogumogu.jp/2026/10/23/post-2472/' },
  'mogumogu-kawagoe': { start: '2026-10-31', at: '20:00', weekdays: true, source: 'https://www.chiikawamogumogu.jp/2026/10/23/post-2486/' },
  'mogumogu-otaru': { start: '2026-12-05', at: '20:00', source: 'https://www.chiikawamogumogu.jp/2026/11/27/post-2850/' },
  'chiikawa-yaki-nagoya': { start: '2026-12-23', at: '10:00', source: 'https://www.chiikawa-yaki.com/#reserve-info1' },
};
const knownHolidayYears = new Set(Object.keys(holidays).map(day => day.slice(0, 4)));
function regularEntry(shopId: string, day: string): Entry {
  const rule = weekendRules[shopId];
  if (!rule || day < rule.start) return unknown;
  if ([0, 6].includes(date(day).getUTCDay()) || Object.hasOwn(holidays, day)) return reservation(day, rule.at);
  return rule.weekdays && knownHolidayYears.has(day.slice(0, 4)) ? normal : unknown;
}

function ticketEntry(event: VisitEvent, day: string): Entry | undefined {
  const status = event.periods.find(p => p.start <= day && day <= p.end)?.status;
  if (status === 'closed') return closed;
  if (status === 'free') return normal;
  if ((!status || status === 'unknown') && !event.observedVisitDays?.includes(day)) return;
  const slots = event.receptions.filter(r => r.visit && r.visit <= day && day <= (r.visitEnd ?? r.visit));
  const lottery = slots.find(r => r.label.includes('抽選'));
  const secondary = slots.find(r => r.conditional && r.at);
  const partial = event.scope?.endsWith('エリア');
  let method = partial ? '一部売場のみ' : status === 'reservation-priority' ? '予約優先'
    : status === 'entry-required' ? '入場券必要' : lottery ? '抽選制'
    : slots.some(r => r.label.includes('先着')) ? '予約制' : '整理券必要';
  if (event.freeEntryFrom?.[day]) method += '（' + event.freeEntryFrom[day] + 'から自由入店）';
  else if (event.endTime && day === event.end) method += '（' + event.endTime + 'まで）';
  let reception = '未確認';
  if (secondary) {
    reception = '空き枠のみ ' + opening(secondary.day, secondary.at);
  } else if (lottery?.deadline && lottery.deadline.slice(0, 10) < day) {
    reception = '抽選締切 ' + short(lottery.deadline) + ' ' + clock(lottery.deadline.slice(11, 16));
  } else if (slots.length) {
    const times = new Set(slots.map(r => r.at ? opening(r.day, r.at) : ''));
    reception = times.size === 1 ? [...times][0] || '未確認' : '時間帯別';
  }
  return { method, reception, tone: 'required' };
}

// Resolve public navigator records at build time. Ship only this shop's display fields.
export function buildVisitPlan(shopId: string, events: VisitEvent[], notices: VisitNotice[], today: string): VisitPlan {
  const days: Record<string, Entry> = {};
  for (const event of events) {
    for (let day = today; day <= event.end; day = shift(day, 1)) {
      const entry = ticketEntry(event, day);
      if (!entry || days[day]?.tone === 'alert' || (days[day] && entry.tone === 'normal')) continue;
      days[day] = entry;
    }
  }
  // Dated shop rules without a navigator event. See each shop's linked admission notice.
  if (shopId === 'chiikawa-yaki-makuhari') {
    // Official 12/24 notice and 12/25 press release: https://x.com/chiikawayaki/status/2136038913110372484
    // The website also lists reservation links for January 22–26, despite conflicting text for January 22–25.
    for (let day = '2026-11-27'; day <= '2027-01-11'; day = shift(day, 1)) days[day] ??= reservation(day, '10:00');
    days['2027-01-01'] = { method: '9〜10時 店頭整理券・10時以降 予約制', reception: '予約分 ' + opening('2026-12-31', '10:00'), tone: 'required' };
    for (let day = '2027-01-12'; day <= '2027-01-21'; day = shift(day, 1)) days[day] ??= normal;
    for (let day = '2027-01-22'; day <= '2027-01-25'; day = shift(day, 1)) {
      days[day] ??= { ...reservation(day, '10:00'), method: '予約制の案内あり（要公式確認）' };
    }
    days['2027-01-26'] ??= reservation('2027-01-26', '10:00');
  }
  if (shopId === 'chiikawa-yaki-yokohama') days['2026-12-23'] ??= normal;
  if (shopId === 'baby-castella-nishiki') {
    // Official announcement 2026-12-21, https://x.com/chiikawamgmg/status/2134846590195995087
    for (let day = '2027-01-04'; day <= '2027-01-31'; day = shift(day, 1)) days[day] ??= reservation(day, '20:00');
    // https://www.chiikawamogumogu.jp/2026/10/28/post-2535/
    for (let day = '2026-12-21'; day <= '2027-01-03'; day = shift(day, 1)) {
      const deadline = day <= '2026-12-27' ? '12/12' : '12/19';
      days[day] ??= { method: '抽選制', reception: '抽選締切 ' + deadline + ' 18時', tone: 'required' };
    }
  }
  // The complex has a special holiday calendar. No shop-specific admission confirmed.
  if (shopId === 'chiikawa-yaki-nagoya') days['2027-01-01'] ??= unknown;
  // Same year-end closures as the official opening-hours notices in store-news.ts.
  if (['chiikawa-bakery-omokado', 'chiikawa-bakery-osaka', 'chiikawa-bakery-mini'].includes(shopId)) days['2027-01-01'] = closed;
  if (shopId === 'chiikawa-bakery-mini') days['2027-01-02'] = closed;
  if (['magical-shinjuku', 'magical-nagoya', 'magical-umeda'].includes(shopId)) {
    days['2026-12-31'] = days['2027-01-01'] = closed;
    if (shopId === 'magical-shinjuku') days['2027-01-02'] = days['2027-01-03'] = closed;
  }
  for (const day of Object.keys(days)) if (day < today) delete days[day];
  return { shopId, days, notices: notices.filter(n => n.date >= today) };
}

const dateLabel = (day: string) => short(day) + '（' + '日月火水木金土'[date(day).getUTCDay()] + '）';

// Include intervening dates (e.g. a special Friday) without adding to the four visible rows.
export function moreVisitDates(plan: VisitPlan, today: string) {
  const shown = new Set(visitDays(today));
  const lines: string[] = [];
  for (let i = 2; i <= 7; i++) {
    const day = shift(today, i);
    if (shown.has(day)) continue;
    const entry = plan.days[day] ?? regularEntry(plan.shopId, day);
    if (entry.tone === 'unknown') continue;
    lines.push(dateLabel(day) + '　' + entry.method + (entry.reception === '—' ? '' : '　' + entry.reception));
  }
  return lines.length ? lines.join('\n') : '今後1週間で、表にない日の入店方法は未確認です。';
}

export function visitRows(plan: VisitPlan, today: string) {
  return visitDays(today).map((day, i) => {
    const daily = i === 0 ? plan.notices.filter(n => n.date === day) : [];
    const ended = daily.find(n => n.title.includes('終了'));
    const notice = ended ?? daily[0];
    const entry = plan.days[day] ?? regularEntry(plan.shopId, day);
    return {
      day, date: dateLabel(day), relative: ['今日', '明日'][i] ?? '',
      ...entry,
      ...(notice && {
        method: ended ? ended.title.includes('整理券') ? '整理券終了' : '受付終了' : '入場制限',
        tone: 'alert', reception: '—', notice,
      }),
    };
  });
}
