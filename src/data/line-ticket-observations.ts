import data from './line-ticket-observations.json' with { type: 'json' };
import venues from './line-ticket-venues.json' with { type: 'json' };
import { getTicketStatus, type CalendarEvent } from './events.ts';
import type { Reception } from './ticket-navigator-view';

type LineSlot = { slot: string; startsAt?: string };
export type ObservedLineTicket = {
  day: string;
  url: string;
  method: '整理券' | '先着' | '抽選';
  slots: LineSlot[];
};

const byEvent = data as Record<string, ObservedLineTicket[]>;
const publicFoundation = /^\/(2007306327-qpN4VkXk|2006571323-Ve6JEwbq)\/event\/([A-Za-z0-9]+)\/booth\/$/;
const boothGroup = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const clock = '(?:[01]\\d|2[0-3]):[0-5]\\d';
const slotPattern = new RegExp(`^${clock}(?:-${clock})?$`);
const startPattern = new RegExp(`^\\d{4}-\\d{2}-\\d{2}T${clock}\\+09:00$`);
const isDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;

export function publicLineTicketKey(value: string): string | undefined {
  try {
    const url = new URL(value);
    const path = publicFoundation.exec(url.pathname);
    if (url.origin !== 'https://miniapp.line.me' || url.username || url.password || url.hash || !path) return;
    const group = url.searchParams.get('boothGroupItemID');
    const event = url.searchParams.get('eventID');
    const spa = url.searchParams.get('spa');
    if ([...url.searchParams.keys()].some(key => !['boothGroupItemID', 'eventID', 'spa'].includes(key))
      || new Set(url.searchParams.keys()).size !== url.searchParams.size
      || (event !== null && event !== path[2]) || (spa !== null && (spa !== '1' || !path[1].startsWith('2006571323-')))) return;
    if (group !== null && !boothGroup.test(group)) return;
    return `${url.pathname}${group ?? ''}`;
  } catch {
    return;
  }
}

export function getObservedLineTickets(event: CalendarEvent, today: string): ObservedLineTicket[] {
  return (byEvent[event.id] ?? []).flatMap(ticket => {
    if (!isDay(ticket.day) || ticket.day < today || ticket.day < event.start || ticket.day > event.end
      || !publicLineTicketKey(ticket.url) || !['整理券', '先着', '抽選'].includes(ticket.method)) return [];
    const status = getTicketStatus(event, ticket.day);
    if (status === 'free' || status === 'closed') return [];
    const free = event.freeEntryFrom?.[ticket.day];
    const slots = ticket.slots.filter(({ slot }) => slotPattern.test(slot) && (!free || slot.split('-').at(-1)! < free));
    return slots.length ? [{ ...ticket, slots }] : [];
  });
}

export const lineTicketVenues = venues;

export function getStandaloneLineTicketEvents(today: string, { includeObserved = true } = {}): (CalendarEvent & { place: string })[] {
  return venues.flatMap(venue => {
    const tickets = includeObserved ? byEvent[venue.id] ?? [] : [];
    const days = tickets.map(ticket => ticket.day).filter(day => isDay(day) && day >= today);
    const ticketReceptions: Reception[] = [];
    const rules = (venue.receptionRules ?? []).filter(rule => rule.last >= today);
    for (const rule of rules) {
      for (let stamp = Date.parse(rule.first); stamp <= Date.parse(rule.last); stamp += 86400000) {
        const visit = new Date(stamp).toISOString().slice(0, 10);
        if (visit < today) continue;
        days.push(visit);
        const at = rule.previousDayAt ?? '';
        ticketReceptions.push({
          day: at ? new Date(stamp - 86400000).toISOString().slice(0, 10) : visit,
          at, visit, label: 'LINE整理券', sourceUrl: rule.source, notify: false,
          minutesBeforeEntry: rule.minutesBeforeEntry,
          note: rule.minutesBeforeEntry ? '各回の入場時刻の1時間前' : undefined,
        });
      }
    }
    days.sort();
    if (!days.length) return [];
    return [{
      id: venue.id, title: venue.venue, seriesLabel: venue.sourceTitle, venueLabel: venue.venue, place: venue.place,
      prefecture: venue.prefecture, officialUrl: venue.officialUrl, url: venue.officialUrl,
      category: 'イベント' as const, start: days[0], end: days[days.length - 1], ticketReceptions,
      ticketPeriods: rules.map(rule => ({ start: rule.first < today ? today : rule.first, end: rule.last })),
    }];
  });
}

export function addObservedReceptions(existing: Reception[], tickets: ObservedLineTicket[]): Reception[] {
  const rows = new Map<string, Reception>();
  for (const ticket of tickets) {
    for (const { startsAt, slot } of ticket.slots) {
      if (!startsAt || !startPattern.test(startsAt) || !Number.isFinite(Date.parse(startsAt))
        || !isDay(startsAt.slice(0, 10)) || startsAt.slice(0, 10) > ticket.day) continue;
      const [day, at] = [startsAt.slice(0, 10), startsAt.slice(11, 16)];
      if (existing.some(reception => reception.day === day && reception.at === at
        && reception.visit && reception.visit <= ticket.day && (reception.visitEnd ?? reception.visit) >= ticket.day
        && reception.label.startsWith('LINE' + ticket.method) && (!reception.slot || reception.slot === slot))) continue;
      const key = `${day}/${at}/${ticket.day}`;
      const prior = rows.get(key);
      const label = `LINE${ticket.method}`;
      rows.set(key, { day, at, visit: ticket.day, label: prior && prior.label !== label ? 'LINE整理券' : label, notify: false });
    }
  }
  return [...existing, ...rows.values()];
}
