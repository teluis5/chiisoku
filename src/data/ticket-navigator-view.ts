import { admissionLabel, nextCalendarDate } from './ticket-reminder-dates.js';
import { watchChoice, matchesWatchChoice } from './ticket-watch-choice.js';
import type { ApplicationPeriod } from './ticket-application-periods';
import { individualStarts, upcomingNotificationTimes, notificationDayLabels, noNotificationTime } from './ticket-notification-times';
import { straightLineDistanceKm } from './distance';
import type { TicketStatus } from './events';

type Coordinates = { latitude: number; longitude: number };
export type Reception = {
  day: string; at: string; visit?: string; label: string;
  visitEnd?: string; deadline?: string; lastReceptionDay?: string; slot?: string; note?: string; notify?: boolean; conditional?: boolean;
  sourceUrl?: string; minutesBeforeEntry?: number; deadlineDaysBeforeVisit?: number;
};
export type NavigatorEvent = {
  id: string; title: string; venue: string; series: string; start: string; end: string;
  relatedSeries?: string[];
  prefecture: string; region?: string; nationwide: boolean; coordinates?: Coordinates;
  officialUrl?: string;
  hasApplication: boolean; collectedLinkPeriods?: { start: string; end: string }[]; detail?: string; note?: string; admissionLabel?: string;
  watchUntil?: number;
  applicationPeriods?: ApplicationPeriod[];
  observedVisitDays?: string[]; observedOnly?: boolean;
  ongoingTicketGuide?: boolean;
  image?: { src: string; credit: string; source: string };
  freeEntryFrom?: Record<string, string>;
  periods: { start: string; end: string; status: TicketStatus }[]; receptions: Reception[];
};
export const admissionFilters = { all: 'すべての入場分', today: '今日の入場分', tomorrow: '明日の入場分' } as const;
export type Filters = {
  admission: keyof typeof admissionFilters;
  day: string; mode: 'reception' | 'visit'; region: string; series: string; required: boolean;
};
type Row = {
  event: NavigatorEvent; status?: TicketStatus; reception?: Reception;
  relevant: Reception[]; time: number; distance?: number;
  hasObservedSlot?: boolean; filteredVisit?: string;
};

const labels: Record<TicketStatus, string> = {
  required: '整理券・事前申込が必要', 'reservation-priority': '事前予約優先', 'entry-required': '施設の入場券が必要',
  free: '整理券不要', closed: '休館・休業', unknown: '入場方法は要確認',
};
const statusOrder: TicketStatus[] = ['required', 'reservation-priority', 'entry-required', 'free', 'unknown', 'closed'];
const chars: Record<string, string> = {
  'ちいかわクリニック': '＋', 'ちいかわ寿司': '🍣', '撮影会': '📷', 'ちいぽけ': '🎮',
  'ちいかわベーカリー': '🥐', 'ちいかわもぐもぐ本舗': '🍵',
};
const dateFormat = new Intl.DateTimeFormat('ja-JP', { timeZone: 'UTC', month: 'numeric', day: 'numeric', weekday: 'short' });
const fullFormat = new Intl.DateTimeFormat('ja-JP', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
const timeFormat = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const ticketSeriesKey = (series: string) => series === 'ちいかわPOP UP STORE' ? 'POP UP STORE' : series;
export function ticketSeriesLabel(series: string) {
  if (series === '冬もちいかわとワクワクしよっ！') return 'セブン‐イレブン';
  return series.replace(/^ちいかわ(?:\s*×)?\s*|\s*×\s*ちいかわ$/g, '') || series;
}
function ticketEventTitle({ title, venue }: NavigatorEvent) {
  const venuePrefix = venue + ' ';
  const label = venue.includes('ちいかわ') && title.startsWith(venuePrefix) ? title.slice(venuePrefix.length) : title;
  return label
    .replace(/^ちいかわ＆ハチワレ＆うさぎ\s*/, '3キャラクター')
    .replaceAll('ちいかわぽけっと', 'ちいぽけ')
    .replaceAll('ちいかわとかくれんぼ', 'かくれんぼ')
    .replace(/(?:「ちいかわ」|ちいかわ)\s*[×＆]\s*|\s*[×＆]\s*(?:「ちいかわ」|ちいかわ)/g, '')
    .replace(/「ちいかわ」|ちいかわ/g, '')
    .trim() || 'イベント';
}
export const dateLabel = (day: string) => dateFormat.format(new Date(day + 'T00:00:00Z'));
export const fullDateLabel = (day: string) => fullFormat.format(new Date(day + 'T00:00:00Z'));
const timestamp = (r: Reception) => {
  const value = r.at ? Date.parse(r.day + 'T' + r.at + ':00+09:00') : NaN;
  return Number.isFinite(value) ? value : Infinity;
};

export function filteredVisitDay(filters: Filters, today: string) {
  if (filters.mode !== 'reception') return undefined;
  if (filters.admission === 'today') return today;
  if (filters.admission === 'tomorrow') return nextCalendarDate(today);
}

export function rowsFor(events: NavigatorEvent[], filters: Filters, today: string, origin?: Coordinates): Row[] {
  const filteredVisit = filteredVisitDay(filters, today);
  if (filteredVisit && filteredVisit < filters.day) return [];
  const receptionDayStart = Date.parse(filters.day + 'T00:00:00+09:00');
  const rows: Row[] = [];
  const selectedSeries = ticketSeriesKey(filters.series);
  for (const event of events) {
    const nationwideMatch = event.nationwide && filters.region !== '海外';
    if (filters.region && filters.region !== event.region && !nationwideMatch) continue;
    if (selectedSeries && selectedSeries !== ticketSeriesKey(event.series)
      && !event.relatedSeries?.some(series => ticketSeriesKey(series) === selectedSeries)) continue;
    if (filters.mode === 'reception') {
      if (filteredVisit && event.periods.some(period => period.start <= filteredVisit && filteredVisit <= period.end
        && (period.status === 'free' || period.status === 'closed'))) continue;
      for (const reception of event.receptions.filter(item => item.day === filters.day
        || (item.lastReceptionDay && item.day < filters.day && filters.day <= item.lastReceptionDay))) {
        if (filteredVisit && (!reception.visit || filteredVisit < reception.visit || filteredVisit > (reception.visitEnd ?? reception.visit)
          || receptionDeadline(reception, filteredVisit) <= receptionDayStart)) continue;
        const time = reception.day === filters.day ? timestamp(reception) : Infinity;
        rows.push({ event, reception, relevant: [reception], time, filteredVisit });
      }
      continue;
    }
    const day = filters.day;
    if (day < event.start || (day > event.end && !event.ongoingTicketGuide)) continue;
    const status = event.periods.find(period => period.start <= day && period.end >= day)?.status ?? 'unknown';
    const hasObservedSlot = event.observedVisitDays?.includes(day);
    if (event.observedOnly && status === 'unknown' && !hasObservedSlot) continue;
    if (filters.required && status !== 'required' && status !== 'reservation-priority' && !hasObservedSlot) continue;
    const relevant = status === 'closed' || status === 'free' ? [] : event.receptions.filter(reception =>
      reception.visit && reception.visit <= day && (reception.visitEnd ?? reception.visit) >= day);
    rows.push({ event, status, relevant, hasObservedSlot, time: Math.min(...relevant.map(timestamp)) });
  }
  if (origin) {
    for (const row of rows) {
      const target = row.event.coordinates;
      if (target) row.distance = straightLineDistanceKm(origin.latitude, origin.longitude, target.latitude, target.longitude);
    }
  }
  rows.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || a.time - b.time
    || statusOrder.indexOf(a.status ?? 'unknown') - statusOrder.indexOf(b.status ?? 'unknown'));
  return rows;
}

const escape = (value: string) => value.replace(/[&<>"']/g, character => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!
));
const fact = (label: string, value: string) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`;
const distanceLabel = (distance?: number) => {
  if (distance === undefined) return '距離不明';
  if (distance < .01) return '10m未満';
  return distance < .9995 ? `約${Math.round(distance * 1000)}m` : `約${distance.toFixed(1)}km`;
};

function imageMarkup(event: NavigatorEvent) {
  const symbol = chars[event.series] ?? '';
  const placeholder = symbol
    ? `<span class="ticket-symbol" aria-hidden="true">${symbol}</span>`
    : '<img class="ticket-icon" src="/home-icons/ticket.webp" alt="" width="46" height="46" loading="lazy">';
  if (!event.image) return `<div class="ticket-art">${placeholder}</div>`;
  const image = event.image;
  return `<div class="ticket-art">
    <img class="press-image" src="${escape(image.src)}" alt="" width="100" height="62" loading="lazy" decoding="async">
    <a class="source-credit" href="${escape(image.source)}" target="_blank" rel="noopener noreferrer">${escape(image.credit)} ↗</a>
  </div>`;
}

function receptionText(reception: Reception) {
  const start = reception.at ? `${dateLabel(reception.day)} ${reception.at}から` : dateLabel(reception.day);
  const end = reception.deadline ? `（締切 ${timeFormat.format(new Date(reception.deadline))}）` : '';
  return [start + end, reception.note].filter(Boolean).join(' ／ ');
}
const dayMs = 86_400_000;
const endOfDay = (day: string) => Date.parse(day + 'T00:00:00+09:00') + dayMs;

function receptionDeadline(row: Reception, visit?: string) {
  if (row.deadline) return Date.parse(row.deadline);
  if (visit && row.deadlineDaysBeforeVisit !== undefined) return endOfDay(visit) - row.deadlineDaysBeforeVisit * dayMs;
  return row.lastReceptionDay ? endOfDay(row.lastReceptionDay) : Infinity;
}

// Only infer a final cutoff if the published windows account for every admission day.
function coversEvent(event: NavigatorEvent) {
  const ranges = [
    ...event.receptions.flatMap(row => row.visit ? [{ start: row.visit, end: row.visitEnd ?? row.visit }] : []),
    ...event.periods.filter(period => period.status === 'free' || period.status === 'closed'),
  ].sort((a, b) => a.start.localeCompare(b.start));
  let next = endOfDay(event.start) - dayMs;
  for (const range of ranges) {
    if (endOfDay(range.start) - dayMs > next) return false;
    next = Math.max(next, endOfDay(range.end));
    if (next >= endOfDay(event.end)) return true;
  }
  return false;
}

export function ticketWatchDeadline(event: NavigatorEvent, visit?: string) {
  if (!event.watchUntil) return 0;
  let until = event.watchUntil;
  if (visit) {
    const status = event.periods.find(period => period.start <= visit && visit <= period.end)?.status;
    if (visit < event.start || visit > event.end || status === 'closed' || status === 'free') return 0;
    until = Math.min(until, endOfDay(visit));
    if (event.freeEntryFrom?.[visit]) until = Math.min(until, Date.parse(visit + 'T' + event.freeEntryFrom[visit] + ':00+09:00'));
  }
  const rows = visit ? event.receptions.filter(row => !row.visit || (row.visit <= visit && visit <= (row.visitEnd ?? row.visit))) : event.receptions;
  if (!rows.length) return until;
  const finalCutoff = Math.max(...rows.map(row => receptionDeadline(row, visit)));
  return Number.isFinite(finalCutoff) && (visit || coversEvent(event)) ? Math.min(until, finalCutoff) : until;
}

export const ticketWatchLabel = (enabled: boolean) => enabled ? '✓ 通知オン' : '受付前に知らせる';
export function choiceHint(choice: string) {
  const [day, key] = choice.split('/');
  if (key === 'ended') return '申込先の変更により、前日受付の継続通知は終了しました。';
  return key === '-' ? '通知対象は' + fullDateLabel(day) + '入場分のみです。'
    : '前日受付は同じ申込先の間、毎回通知。当日受付は' + fullDateLabel(day) + '分のみ。';
}

export function ticketWatchButton(id: string, until: number, title: string, visit = '') {
  return `<button class="ticket-notify" type="button" data-ticket-notification="event/${escape(id)}" data-notification-until="${until}" data-watch-visit="${escape(visit)}" data-watch-pending aria-hidden="true" disabled><span data-watch-label>${ticketWatchLabel(false)}</span><span class="ticket-sr">（${escape(title)}）</span></button>`;
}

function renderCard(row: Row, filters: Filters, now: number, next: number, useDistance: boolean, displayDay?: string) {
  const { event, reception, status, relevant } = row;
  const eventTitle = ticketEventTitle(event);
  const visitDay = row.filteredVisit ?? (reception ? (reception.visitEnd && reception.visitEnd !== reception.visit ? undefined : reception.visit) : filters.day);
  const matchingLink = visitDay && event.collectedLinkPeriods?.some(period => period.start <= visitDay && period.end >= visitDay);
  const href = '/tickets/#event=' + encodeURIComponent(event.id) + (visitDay ? '&visit=' + encodeURIComponent(visitDay) : '');
  const ongoing = reception?.lastReceptionDay && reception.day < filters.day;
  const finished = reception && reception.deadline && Date.parse(reception.deadline) <= now;
  const starts = reception ? timestamp(reception) : Infinity;
  const started = starts <= now;
  const minutes = Math.ceil((starts - now) / 60000);
  const badge = reception && !reception.conditional && starts === next && minutes > 0 && Number.isFinite(next)
    ? (minutes === 1 ? 'まもなく受付' : `あと${Math.floor(minutes / 60) ? `${Math.floor(minutes / 60)}時間` : ''}${minutes % 60 ? `${minutes % 60}分` : ''}`)
    : reception?.label;
  const freeEntryFrom = status === 'required' ? event.freeEntryFrom?.[filters.day] : undefined;
  const startLabel = reception?.label === '当日会場で配布' ? '配布開始' : '受付開始';
  const windowHeading = reception?.lastReceptionDay && reception.deadline && started
    ? finished ? '受付終了' : '受付中'
    : undefined;
  const receptionHeading = reception?.conditional && reception.at ? `<b>${reception.at}</b> 受付予定`
    : windowHeading ?? (ongoing ? '事前受付期間' : reception?.at
    ? `<b>${reception.at}</b> ${finished ? '締切時刻を経過' : started ? '開始時刻を経過' : startLabel}`
    : '時刻は会場案内へ');
  const top = status
    ? `<span class="ticket-state ${status}">${escape(status === 'required' ? (freeEntryFrom ? `${freeEntryFrom}から整理券不要` : event.admissionLabel ?? labels[status]) : status === 'unknown' && row.hasObservedSlot ? 'LINEで入場枠を確認' : labels[status])}</span>`
    : `<span class="ticket-time">${receptionHeading}</span><span class="ticket-hint">${escape(badge ?? '')}</span>`;
  const admission = reception ? admissionLabel(visitDay ?? reception.visit, visitDay ?? reception.visitEnd, displayDay, reception.day) : '';
  const entry = reception ? (reception.slot ? fact('入場枠', reception.slot) : '') : fact('入場日', dateLabel(filters.day));
  const detailLink = status === 'free' || status === 'closed' ? event.detail ?? href : href;
  const action = status === 'free' || status === 'closed'
    ? event.detail ? 'イベント詳細' : '会場案内'
    : (matchingLink || event.hasApplication && (status !== 'unknown' || event.ongoingTicketGuide)) ? '申込先を見る' : '参加案内を見る';
  const watchUntil = Math.min(ticketWatchDeadline(event, visitDay), reception ? receptionDeadline(reception, visitDay) : Infinity);
  const choice = visitDay ? watchChoice(visitDay, event.applicationPeriods) : '';
  const watchButton = watchUntil > now && visitDay ? ticketWatchButton(event.id, watchUntil, event.title, visitDay) : '';
  const facts = status === 'closed' || status === 'free' ? '' : relevant.map(r =>
    fact(r === reception ? '受付' : r.slot ?? '受付', receptionText(r) + (r !== reception && r.label ? `（${r.label}）` : ''))
  ).join('') || (status === 'unknown' && event.ongoingTicketGuide && event.note ? fact('入店案内', event.note)
    : status === 'required' || row.hasObservedSlot ? fact('受付', event.note ?? (row.hasObservedSlot ? '受付時刻は公式LINEで確認' : '受付時刻は要確認')) : '');
  let notificationTime = '';
  if (watchButton) {
    const starts = individualStarts(event, event.receptions.filter(row => matchesWatchChoice(choice, row, event.applicationPeriods)));
    const times = upcomingNotificationTimes(starts, now);
    notificationTime = `<div data-card-notification-time hidden><dt>通知予定（日本時間）</dt>
      <dd>${escape(notificationDayLabels(times)[0] || noNotificationTime(starts))}<small data-watch-hint>${escape(choiceHint(choice))}</small></dd></div>`;
  }
  return `<article class="ticket-card" data-event="${escape(event.id)}">
    ${admission ? `<p class="ticket-admission">${escape(admission)}</p>` : ''}
    <div class="ticket-card-top">${top}</div>
    <div class="ticket-intro">${imageMarkup(event)}
      <div><p class="ticket-series">${escape(event.series === 'その他' ? 'イベント' : ticketSeriesLabel(event.series))}</p>
        <h3>${escape(event.venue || eventTitle)}</h3>
        ${event.venue && ![event.series, event.series + ' POP UP STORE', event.series + ' ' + event.venue].includes(event.title) ? `<p class="ticket-venue">${escape(eventTitle)}</p>` : ''}
        <p class="ticket-region">${escape(event.prefecture || (event.nationwide ? '全国' : '地域は要確認'))}${useDistance ? ` <span>${distanceLabel(row.distance)}</span>` : ''}</p>
      </div>
    </div>
    <dl>${entry}${facts}${notificationTime}</dl>
    <div class="ticket-actions">
      <a class="ticket-primary" href="${escape(detailLink)}">${action} <span aria-hidden="true">›</span></a>
      ${watchButton || (watchUntil > now && !visitDay ? `<a class="ticket-notify" href="${escape(href)}">来場日を選んで通知</a>` : '')}
    </div>
    ${watchButton ? `<p class="ticket-notify-status" data-ticket-notification-status role="status"></p>` : ''}
  </article>`;
}

export function renderResults(events: NavigatorEvent[], filters: Filters, today: string, now: number, origin?: Coordinates, relativeDates = true) {
  const rows = rowsFor(events, filters, today, origin);
  const next = filters.mode === 'reception' && filters.day === today
    ? Math.min(...rows.flatMap(row => row.reception && !row.reception.conditional && timestamp(row.reception) > now
      ? [timestamp(row.reception)] : []))
    : Infinity;
  return {
    count: rows.length,
    missing: origin ? rows.filter(row => row.distance === undefined).length : 0,
    untimed: rows.some(row => row.reception ? !Number.isFinite(timestamp(row.reception)) : !Number.isFinite(row.time)),
    markup: rows.map(row => renderCard(row, filters, now, next, !!origin, relativeDates ? today : undefined)).join(''),
  };
}
