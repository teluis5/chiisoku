import { applicationPeriods } from './ticket-application-periods';
import { getCollectedTicketLinks } from './collected-ticket-links';
import { addObservedReceptions, getObservedLineTickets, getStandaloneLineTicketEvents } from './line-ticket-observations';
import { venueEvents, type VenueEventRecord } from './event-catalog';
import { outingRegionFor } from './outing-regions';
import { clinicLandEntries, includesClinicPouch, landDecember18Entries, type StoreEntryEvent } from './clinic-store-entries';
import { clinicSecondReleaseReservations, getEventXTicketNotices, getTicketStatusPeriods, isClinicDailyReceptionVenue, nineZeroNineZeroSecondReception, shibuyaRamenReservation } from './events';
import { shops } from './shops';
import { getVenueCoordinates } from './venue-locations';
import reminders from './ticket-reminders.json';
import { isTicketReminderDay } from './ticket-reminder-dates.js';
import type { NavigatorEvent, Reception } from './ticket-navigator-view';

function storeReceptionNote(entry: StoreEntryEvent['storeEntry']) {
  return (entry.receptions ?? []).map(reception => {
    const start = reception.day.slice(5).replace('-', '/') + ' ' + reception.at;
    const end = reception.deadline ? '〜' + reception.deadline.slice(5, 10).replace('-', '/') + ' ' + reception.deadline.slice(11, 16) : 'から';
    return reception.label + 'は' + start + end + '。';
  }).join('');
}

export const storeTicketEvents = [...clinicLandEntries, ...landDecember18Entries].map((event: StoreEntryEvent) => ({
  ...event,
  ticketApplicationUrl: event.storeEntry.entryUrl,
  relatedSeries: includesClinicPouch(event.storeEntry) ? ['ちいかわクリニック'] : undefined,
  ticketPeriods: [{ start: event.start, end: event.end }],
  participationNote: `対象は${event.storeEntry.scope}。${event.storeEntry.endTime ? `最終日の入店制限は${event.storeEntry.endTime}まで。 ` : ''}${includesClinicPouch(event.storeEntry) ? 'クリニックのトレーディング巾着ポーチも対象です。' : ''}${storeReceptionNote(event.storeEntry)}対象時間やフリー入場への切り替えは公式案内をご確認ください。`,
}));

const clinicOverseasReceptions: Record<string, Reception> = {
  'chiikawa-clinic-taipei-2026': {
    day: '2026-12-16', at: '19:00', visit: '2026-12-18', visitEnd: '2026-12-20',
    label: 'LINE整理券', note: '台湾時間18:00。3日分を一括受付',
  },
  'chiikawa-clinic-seoul-2026': {
    day: '2026-12-07', at: '14:00', visit: '2026-12-11', visitEnd: '2027-01-10',
    label: '2次事前予約', note: 'POPcondPLAYで受付。1月1日は休業',
  },
};
const reminderById = new Map(reminders.map(reminder => [reminder.id, reminder]));
// The venue notices below confirm these hours for these specific admission dates.
const announcedPopups = new Map([
  ['shimoda-popup-2026', '2026-12-18'],
  ['sano-popup-2026', '2026-12-18'],
  ['takasaki-popup-2026', '2026-12-16'],
  ['kisarazu-popup-2026', '2026-12-16'],
  ['shinrifu-popup-2026', '2026-12-18'],
  ['nara-popup-2026', '2026-12-18'],
]);
const naraTicketSource = 'https://x.com/chiikawa_popup/status/2133054862615355424';
const clock = (hour: number, minute: number) => `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
const jstDateAt = (day: string, at: string) => day + 'T' + at + ':00+09:00';
function previousDay(day: string, days = 1) {
  return new Date(Date.parse(day + 'T00:00:00Z') - days * 86400000).toISOString().slice(0, 10);
}

function receptions(event: VenueEventRecord, periods: ReturnType<typeof getTicketStatusPeriods>, today: string): Reception[] {
  const result: Reception[] = (event.ticketReceptions ?? []).filter(row =>
    !event.ongoingTicketGuide || (row.lastReceptionDay ?? row.day) >= today);
  const push = (day: string, at: string, visit: string | undefined, label: string, options: Partial<Reception> = {}) => {
    result.push({ day, at, visit, label, ...options });
  };
  const reminder = reminderById.get(event.id);
  const announcedFrom = announcedPopups.get(event.id);
  for (const period of periods.filter(period => period.status === 'required')) {
    for (let day = period.start; day <= period.end; day = new Date(Date.parse(day + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10)) {
      if (day < today) continue;
      const eve = previousDay(day);
      if (reminder && isTicketReminderDay(event.id, eve, reminder.firstReminderDate, reminder.lastReminderDate)) {
        for (const slot of reminder.entryRules.slots) {
          if (slot.useReminderTime) {
            push(eve, clock(reminder.hour, reminder.minute), day, 'LINE整理券', { slot: slot.entry, notify: true });
          } else if (slot.application) {
            push(day, '', day, 'LINE整理券', { slot: slot.entry, note: slot.application });
          }
        }
      } else if (announcedFrom && day >= announcedFrom && day <= '2026-12-20') {
        const sourceUrl = event.id === 'nara-popup-2026' ? naraTicketSource : undefined;
        const notify = sourceUrl ? false : undefined;
        push(eve, '19:00', day, 'LINE整理券', { slot: '12:30入場まで', sourceUrl, notify });
        if (!event.freeEntryFrom?.[day]) {
          push(day, '', day, 'LINE整理券', {
            slot: '13:00入場から', note: '各回の入場時刻の1時間前', sourceUrl, minutesBeforeEntry: 60, notify,
          });
        }
      } else if (isClinicDailyReceptionVenue(event) && day >= clinicSecondReleaseReservations.firstComeFrom) {
        push(eve, clinicSecondReleaseReservations.startsAt, day, 'LINE先着');
      }
      if (event.communityDetails?.admission.ticket === 'same-day') {
        const note = event.communityDetails.admission.distributionNote;
        // Approximate or conditional times remain text in the card.
        const exact = note?.match(/^(\d{1,2}:[0-5]\d)(?:$|から|、)/)?.[1] ?? '';
        push(day, exact ? exact.padStart(5, '0') : '', day, '当日会場で配布', { note });
      }
    }
  }
  if (event.id === shibuyaRamenReservation.eventId) {
    for (const batch of shibuyaRamenReservation.batches) {
      push(batch.start, batch.at, batch.visitStart, 'LivePocket先着・無料', {
        visitEnd: batch.visitEnd,
        lastReceptionDay: previousDay(batch.visitEnd, 2), deadlineDaysBeforeVisit: 2,
        note: '締切は各来店日の2日前。空き状況はLivePocketで確認',
      });
    }
  }
  if (event.seriesLabel === '9090×ちいかわ' && event.ticketApplicationUrl === 'https://lin.ee/N1YaqvK') {
    // https://yz-store.com/en/pages/9090-chiikawa
    push('2026-12-08', '13:00', event.start, 'LINE抽選', { visitEnd: event.end, deadline: jstDateAt('2026-12-14', '13:59') });
    const second = nineZeroNineZeroSecondReception;
    if (event.id === second.eventId) push(second.day, second.at, undefined, '2次先着', { note: second.note });
  }
  const overseas = clinicOverseasReceptions[event.id];
  if (overseas) result.push(overseas);
  return result;
}

function eventSeries(event: VenueEventRecord): string {
  if (event.seriesLabel === 'ちいぽけ第5弾') return 'ちいぽけ';
  if (event.communityDetails && event.title.includes('フォトパーティ')) return '撮影会';
  if (event.seriesLabel) return event.seriesLabel;
  if (event.title.includes('ちいかわベーカリー')) return 'ちいかわベーカリー';
  if (event.title.includes('もぐもぐ本舗')) return 'ちいかわもぐもぐ本舗';
  return /POP\s*UP/i.test(event.title) ? 'POP UP STORE' : 'その他';
}

function cardImage(event: VenueEventRecord): NavigatorEvent['image'] {
  // Use press images only for the events covered by the linked release.
  // Sources are recorded in docs/home-feature-image-sources.md.
  if (event.seriesLabel === 'ちいかわクリニック' && event.url === 'https://chiikawa-info.jp/p26/chiikawaclinic/') {
    return {
      src: '/ticket-images/chiikawa-clinic.png',
      credit: 'キデイランド／©nagano',
      source: 'https://prtimes.jp/main/html/rd/p/000000412.000001117.html',
    };
  }
  if (event.id === 'omiya-popup-2026') return { src: '/home-features/omiya-popup.jpg', credit: 'そごう・西武／©nagano', source: 'https://prtimes.jp/main/html/rd/p/000002578.000031382.html' };
  if (event.id === 'chiikawa-bakery-nagoya-2026') return { src: '/home-features/bakery-nagoya.jpg', credit: 'エルティーアール／©nagano', source: 'https://prtimes.jp/main/html/rd/p/000000339.000086964.html' };
  return undefined;
}

export function getNavigatorEvents(today: string, { includeObserved = true } = {}): NavigatorEvent[] {
  const standalone = getStandaloneLineTicketEvents(today, { includeObserved });
  const historicalVenues = new Map(getStandaloneLineTicketEvents('2000-01-01', { includeObserved }).map(event => [event.id, event]));
  const standaloneIds = new Set(standalone.map(event => event.id));
  const records: (VenueEventRecord & { storeEntry?: StoreEntryEvent['storeEntry']; relatedSeries?: string[]; place?: string })[] =
    [...venueEvents, ...storeTicketEvents, ...standalone];
  return records.filter(event => event.end >= today || event.ongoingTicketGuide).map(event => {
    const community = event.communityDetails;
    const venue = event.venueLabel ?? '';
    const shop = shops.find(shop => event.storeEntry ? shop.id === event.storeEntry.shopId
      : shop.name === venue && shop.prefecture === event.prefecture);
    const place = shop?.place ?? event.place ?? venue;
    const locationOptions = { includeAddressPoints: true };
    const coordinates = event.prefecture && place
      ? getVenueCoordinates(event.prefecture, venue, locationOptions)
        ?? (venue !== place ? getVenueCoordinates(event.prefecture, place, locationOptions) : undefined)
      : undefined;
    const history = historicalVenues.get(event.id) ?? event;
    const links = applicationPeriods(history.start, history.end, includeObserved ? getObservedLineTickets(history, history.start) : [],
      getCollectedTicketLinks(history, history.start), event.ticketApplicationUrl);
    const periods = getTicketStatusPeriods(event);
    if (event.ongoingTicketGuide) {
      // Keep published closures after the last confirmed admission day visible in the visit view.
      for (const day of event.closedDates ?? []) {
        if (day > event.end) periods.push({ start: day, end: day, status: 'closed' });
      }
    }
    const series = eventSeries(event);
    const observed = includeObserved ? getObservedLineTickets(event, today) : [];
    const observedVisitDays = [...new Set(observed.map(ticket => ticket.day))];
    // Authored rules and LINE slots retain precedence. X notices do not create reminders.
    const knownReceptions = addObservedReceptions([
      ...receptions(event, getTicketStatusPeriods(event, false), today), ...(event.storeEntry?.receptions ?? []),
    ], observed);
    const xReceptions = getEventXTicketNotices(event, today).flatMap((notice): Reception[] => {
      const visit = notice.visitOn;
      if (event.freeEntryFrom?.[visit] || observedVisitDays.includes(visit)
        || knownReceptions.some(reception => reception.visit
          ? reception.visit <= visit && (reception.visitEnd ?? reception.visit) >= visit
          : reception.day <= visit)) return [];
      const sourceUrl = notice.sourceUrl;
      if (notice.sameDayAt) {
        return [{ day: visit, at: notice.sameDayAt, visit, label: 'Airウェイト整理券', sourceUrl, notify: false }];
      }
      if (!notice.previousDayAt) return [];
      return [
        { day: previousDay(visit), at: notice.previousDayAt, visit, label: 'LINE整理券', slot: '12:30入場まで',
          sourceUrl, notify: false },
        { day: visit, at: '', visit, label: 'LINE整理券', slot: '13:00入場から',
          sourceUrl, minutesBeforeEntry: notice.laterSlotMinutes, note: '各回の入場時刻の1時間前', notify: false },
      ];
    });
    return {
      id: event.id, title: event.title, venue, series, relatedSeries: event.relatedSeries, start: event.start, end: event.end,
      prefecture: event.prefecture ?? '', region: outingRegionFor(event.prefecture), nationwide: event.locationScope === 'national',
      coordinates, image: cardImage(event),
      officialUrl: event.officialUrl ?? reminderById.get(event.id)?.lineUrl
        ?? (event.url.startsWith('https://') ? event.url : event.ticketApplicationUrl),
      hasApplication: Boolean(event.ticketApplicationUrl || reminderById.has(event.id)),
      ongoingTicketGuide: event.ongoingTicketGuide,
      collectedLinkPeriods: [
        ...getCollectedTicketLinks(event, today).map(({ start, end }) => ({ start, end })),
        ...observedVisitDays.map(day => ({ start: day, end: day })),
      ],
      applicationPeriods: links, observedVisitDays,
      observedOnly: standaloneIds.has(event.id),
      detail: (series === 'ちいかわクリニック' ? '/clinic/#ticket' : event.url.startsWith('/news/') ? event.url : undefined),
      periods, receptions: [...knownReceptions, ...xReceptions], freeEntryFrom: event.freeEntryFrom,
      admissionLabel: community?.admission.ticket === 'same-day' ? '当日整理券が必要'
        : event.id === 'chiikawa-christmas-market-2026' ? '有料入場券が必要' : undefined,
      note: community?.admission.distributionNote ?? (event.ongoingTicketGuide || event.storeEntry || event.id === 'chiikawa-christmas-market-2026' ? event.participationNote : undefined),
    };
  });
}
