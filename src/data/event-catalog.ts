import { events, type CalendarEvent } from './events';
import { communityEvents, describeParticipation, type CommunityEvent } from './community-events';
import { shops } from './shops';
import { getVenueCoordinates } from './venue-locations';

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
  prefecture?: string;
  region?: string;
  openingHours?: string;
  participationNote?: string;
  officialUrl?: string;
  mapUrl?: string;
  ticketApplicationUrl?: string;
  ticketState?: 'required' | 'free' | 'unknown';
  closedDates?: string[];
  latitude?: number;
  longitude?: number;
};

const regionByPrefecture: Record<string, string> = {
  '北海道': '北海道・東北', '青森県': '北海道・東北', '岩手県': '北海道・東北', '宮城県': '北海道・東北', '秋田県': '北海道・東北', '山形県': '北海道・東北', '福島県': '北海道・東北',
  '茨城県': '関東', '栃木県': '関東', '群馬県': '関東', '埼玉県': '関東', '千葉県': '関東', '東京都': '関東', '神奈川県': '関東',
  '新潟県': '北陸・甲信越', '富山県': '北陸・甲信越', '石川県': '北陸・甲信越', '福井県': '北陸・甲信越', '山梨県': '北陸・甲信越', '長野県': '北陸・甲信越',
  '岐阜県': '東海', '静岡県': '東海', '愛知県': '東海', '三重県': '東海',
  '滋賀県': '近畿', '京都府': '近畿', '大阪府': '近畿', '兵庫県': '近畿', '奈良県': '近畿', '和歌山県': '近畿',
  '鳥取県': '中国・四国', '島根県': '中国・四国', '岡山県': '中国・四国', '広島県': '中国・四国', '山口県': '中国・四国', '徳島県': '中国・四国', '香川県': '中国・四国', '愛媛県': '中国・四国', '高知県': '中国・四国',
  '福岡県': '九州・沖縄', '佐賀県': '九州・沖縄', '長崎県': '九州・沖縄', '熊本県': '九州・沖縄', '大分県': '九州・沖縄', '宮崎県': '九州・沖縄', '鹿児島県': '九州・沖縄', '沖縄県': '九州・沖縄',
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

/** Unified event and permanent-place records used by saved plans and the outing planner. */
export const plannedOutings: PlannedOuting[] = [
  ...venueEvents.map(event => {
    const coordinates = event.prefecture && event.venueLabel ? getVenueCoordinates(event.prefecture, event.venueLabel) : undefined;
    const hasTicketPeriod = Boolean(event.ticketPeriods?.some(period => period.end >= event.start && period.start <= event.end));
    const hasNoTicketPeriod = Boolean(event.ticketNotRequiredPeriods?.some(period => period.end >= event.start && period.start <= event.end));
    return {
      id: event.id,
      title: event.title,
      start: event.start,
      end: event.end,
      href: `/tickets/${event.id}/`,
      external: false,
      kindLabel: 'イベント',
      place: event.venueLabel,
      prefecture: event.prefecture,
      region: event.locationScope === 'national' ? '全国' : event.prefecture ? regionByPrefecture[event.prefecture] ?? '海外' : undefined,
      openingHours: event.openingHours,
      participationNote: event.participationNote,
      officialUrl: event.officialUrl,
      mapUrl: event.locationScope !== 'national' && event.venueLabel
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([event.venueLabel, event.prefecture].filter(Boolean).join(' '))}`
        : undefined,
      ticketApplicationUrl: event.ticketApplicationUrl,
      ticketState: event.ticketState ?? (event.entryRequired || hasTicketPeriod ? 'required' : hasNoTicketPeriod ? 'free' : 'unknown'),
      closedDates: event.closedDates,
      latitude: coordinates?.latitude,
      longitude: coordinates?.longitude,
    };
  }),
  ...shops.map(shop => {
    const coordinates = getVenueCoordinates(shop.prefecture, shop.place);
    return {
      id: shop.id,
      title: shop.name,
      start: undefined as string | undefined,
      end: undefined as string | undefined,
      href: `/events/?q=${encodeURIComponent(shop.name)}#venues`,
      external: false,
      kindLabel: '常設店・カフェ',
      place: shop.place,
      prefecture: shop.prefecture,
      region: regionByPrefecture[shop.prefecture] ?? '海外',
      openingHours: shop.openingHours,
      officialUrl: shop.officialUrl,
      mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([shop.name, shop.place, shop.prefecture].filter(Boolean).join(' '))}`,
      latitude: coordinates?.latitude,
      longitude: coordinates?.longitude,
    };
  }),
];

const plannedOutingIds = new Set<string>();
for (const outing of plannedOutings) {
  if (plannedOutingIds.has(outing.id)) throw new Error(`Planned outing id is duplicated: "${outing.id}".`);
  plannedOutingIds.add(outing.id);
}
