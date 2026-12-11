import { events, type CalendarEvent } from './events';
import { communityEvents, describeParticipation, type CommunityEvent } from './community-events';
import { shops } from './shops';

/** Shared read models for pages that consume event data. */
export type VenueEventRecord = CalendarEvent & {
  officialUrl?: string;
  participationNote?: string;
  ticketState?: 'required' | 'free' | 'unknown';
  communityDetails?: CommunityEvent;
};

export type PlannedOuting = {
  id: string;
  title: string;
  start?: string;
  end?: string;
  href: string;
  external: boolean;
  kindLabel: string;
  place?: string;
};

const isCalendarDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

/** Validate the source records before converting them to page read models. */
function validateCommunityEventSource(source: CommunityEvent[]): void {
  const seenIds = new Set<string>();
  for (const event of source) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event.id)) {
      throw new Error(`Community event has an invalid stable id: "${event.id}".`);
    }
    if (seenIds.has(event.id)) throw new Error(`Community events contain duplicate id "${event.id}".`);
    seenIds.add(event.id);

    if (!event.title.trim() || !event.prefecture.trim() || !event.venueLabel.trim()) {
      throw new Error(`Community event "${event.id}" is missing its title, prefecture, or venue.`);
    }
    if (!isCalendarDate(event.start) || !isCalendarDate(event.end) || event.start > event.end) {
      throw new Error(`Community event "${event.id}" has an invalid date range: ${event.start}–${event.end}.`);
    }

    let officialUrl: URL;
    try {
      officialUrl = new URL(event.officialUrl);
    } catch {
      throw new Error(`Community event "${event.id}" has an invalid official URL.`);
    }
    if (officialUrl.protocol !== 'https:') {
      throw new Error(`Community event "${event.id}" official URL must use HTTPS.`);
    }

    if (event.fee.type === 'fixed' && (!Number.isFinite(event.fee.amountYen) || (event.fee.amountYen ?? -1) < 0)) {
      throw new Error(`Community event "${event.id}" has a fixed fee without a valid yen amount.`);
    }
    if (event.fee.type !== 'fixed' && event.fee.amountYen !== undefined) {
      throw new Error(`Community event "${event.id}" has a yen amount but its fee type is not fixed.`);
    }
    if (['conditional', 'varied'].includes(event.fee.type) && !event.fee.condition?.trim()) {
      throw new Error(`Community event "${event.id}" must describe its conditional or varied fee.`);
    }
    if (event.admission.ticket === 'same-day' && !event.admission.distributionNote?.trim()) {
      throw new Error(`Community event "${event.id}" has same-day tickets but no distribution note.`);
    }
  }
}

validateCommunityEventSource(communityEvents);

const communityEventRecords: VenueEventRecord[] = communityEvents.map(event => {
  const ticketState = event.admission.ticket === 'same-day' || event.admission.ticket === 'required-entry' ? 'required' : event.admission.ticket === 'none' ? 'free' : 'unknown';
  return {
    id: event.id,
    title: event.title,
    category: 'イベント',
    start: event.start,
    end: event.end,
    url: `/tickets/${event.id}/`,
    officialUrl: event.officialUrl,
    prefecture: event.prefecture,
    venueLabel: event.venueLabel,
    seriesLabel: '地域イベント',
    openingHours: event.openingHours,
    participationNote: describeParticipation(event),
    ticketState,
    entryRequired: event.admission.ticket === 'required-entry',
    communityDetails: event,
    ticketPeriods: event.admission.ticket === 'same-day' ? [{ start: event.start, end: event.end }] : undefined,
    ticketNotRequiredPeriods: ticketState === 'free' ? [{ start: event.start, end: event.end }] : undefined,
  };
});

/** Fail the build early when source records cannot be safely joined across pages. */
function validateEventCatalog(records: VenueEventRecord[]): void {
  const seenIds = new Set<string>();

  for (const event of records) {
    if (!event.id.trim()) throw new Error('Event catalog contains a record with an empty id.');
    if (seenIds.has(event.id)) throw new Error(`Event catalog contains duplicate id "${event.id}".`);
    seenIds.add(event.id);

    if (!isCalendarDate(event.start) || !isCalendarDate(event.end) || event.start > event.end) {
      throw new Error(`Event "${event.id}" has an invalid date range: ${event.start}–${event.end}.`);
    }

    for (const period of [...(event.ticketPeriods ?? []), ...(event.ticketNotRequiredPeriods ?? [])]) {
      if (!isCalendarDate(period.start) || !isCalendarDate(period.end) || period.start > period.end) {
        throw new Error(`Event "${event.id}" has an invalid ticket period: ${period.start}–${period.end}.`);
      }
      if (period.start < event.start || period.end > event.end) {
        throw new Error(`Event "${event.id}" has a ticket period outside its event dates.`);
      }
    }
  }
}

validateEventCatalog([
  ...events,
  ...communityEventRecords,
]);

/** Full calendar source, including releases and one-off community activities. */
export const calendarEvents: CalendarEvent[] = [
  ...events.map(event => event.officialUrl ? { ...event, url: `/tickets/${event.id}/` } : event),
  ...communityEventRecords,
];

/** All venue events in the normalized shape consumed by discovery and search pages. */
export const venueEvents: VenueEventRecord[] = [
  ...events.filter(event => event.category === 'イベント'),
  ...communityEventRecords,
].sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title, 'ja'));

export type CommunityEventMonth = {
  key: string;
  year: number;
  month: number;
  events: CommunityEvent[];
};

const monthsBetween = (start: string, end: string): string[] => {
  const [startYear, startMonth] = start.slice(0, 7).split('-').map(Number);
  const [endYear, endMonth] = end.slice(0, 7).split('-').map(Number);
  const months: string[] = [];
  for (let cursor = startYear * 12 + startMonth - 1; cursor <= endYear * 12 + endMonth - 1; cursor += 1) {
    const year = Math.floor(cursor / 12);
    const month = cursor % 12 + 1;
    months.push(`${year}-${String(month).padStart(2, '0')}`);
  }
  return months;
};

/** Month landing pages are generated from the same one-record-per-occurrence source. */
export const communityEventMonths: CommunityEventMonth[] = (() => {
  const grouped = new Map<string, CommunityEvent[]>();
  for (const event of communityEvents) {
    for (const month of monthsBetween(event.start, event.end)) {
      const records = grouped.get(month) ?? [];
      records.push(event);
      grouped.set(month, records);
    }
  }
  return [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, monthEvents]) => ({
      key,
      year: Number(key.slice(0, 4)),
      month: Number(key.slice(5, 7)),
      events: [...monthEvents].sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title, 'ja')),
    }));
})();

/** Home page schedule ordered by start date. */
export const upcomingEvents = [...calendarEvents]
  .sort((a, b) => a.start.localeCompare(b.start))
  .map(event => ({
    ...event,
    href: event.category === 'イベント'
      ? `/tickets/${event.id}/`
      : event.url,
    external: false,
  }));

/** Event plan records rendered by the saved-list page. */
export const plannedEvents = [
  ...events.filter(event => event.category === 'イベント').map(event => ({
    id: event.id, title: event.title, start: event.start, end: event.end,
    href: `/tickets/${event.id}/`, external: false,
  })),
  ...communityEventRecords.map(event => ({
    id: event.id, title: event.title, start: event.start, end: event.end,
    href: `/tickets/${event.id}/`, external: false,
  })),
];

/** Unified event and permanent-place plans stored in the visitor's browser. */
export const plannedOutings: PlannedOuting[] = [
  ...plannedEvents.map(event => ({ ...event, kindLabel: 'イベント', place: undefined as string | undefined })),
  ...shops.map(shop => ({
    id: shop.id,
    title: shop.name,
    start: undefined as string | undefined,
    end: undefined as string | undefined,
    href: `/events/?q=${encodeURIComponent(shop.name)}#venues`,
    external: false,
    kindLabel: '常設店・カフェ',
    place: shop.place,
  })),
];

const plannedOutingIds = new Set<string>();
for (const outing of plannedOutings) {
  if (plannedOutingIds.has(outing.id)) throw new Error(`Planned outing id is duplicated: "${outing.id}".`);
  plannedOutingIds.add(outing.id);
}
