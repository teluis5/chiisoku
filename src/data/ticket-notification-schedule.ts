import { createHash } from 'node:crypto';
import { individualReceptionIsTimed } from './ticket-notification-times';
import { getNavigatorEvents } from './ticket-navigator';
import type { NavigatorEvent } from './ticket-navigator-view';

export type TicketPreferenceGroup = {
  id: string;
  prefecture: string;
  venue: string;
  series: string;
  advance: boolean;
  sameDays: Record<string, string>;
  events: string[];
};

function watchableTickets(today: string, events: NavigatorEvent[]) {
  return events.filter(event => !event.periods.length || event.periods.some(period =>
    period.end >= today && period.status !== 'free' && period.status !== 'closed'
  ) || event.receptions.some(row => row.day >= today)).map(event => ({
    id: event.id, start: event.start, end: event.end, links: event.applicationPeriods ?? [],
    excluded: event.periods.filter(period => period.status === 'free' || period.status === 'closed'),
    title: event.venue && !event.title.includes(event.venue) ? event.title + ' ' + event.venue : event.title,
  }));
}

export function getTicketNotificationSchedule(today: string, events = getNavigatorEvents(today)) {
  const tickets = watchableTickets(today, events);
  const titles = new Map(tickets.map(ticket => [ticket.id, ticket.title]));
  // Individual opt-ins also cover confirmed LINE/X and on-site times. Keep the existing
  // group/global feed separate so expanding coverage never opts another subscriber in.
  const individualReceptions = events.flatMap(event => {
    const title = titles.get(event.id);
    if (!title) return [];
    return event.receptions.filter(row => row.day >= today && individualReceptionIsTimed(event, row)).map(row => ({
        id: event.id, title, day: row.day, at: row.at, visit: row.visit, visitEnd: row.visitEnd,
        description: [row.label, row.slot].filter(Boolean).join('・'),
      }));
  });
  const groups = new Map<string, TicketPreferenceGroup>();
  const receptions = events.flatMap(event => {
    const series = event.series === '地域イベント' && /^ちいかわ\s*わーくしょっぷのじかん[（(]/.test(event.title)
      ? 'ちいかわ わーくしょっぷのじかん'
      : ['その他', '地域イベント'].includes(event.series) ? event.title : event.series;
    const key = [event.prefecture, event.venue, series].map(value => value.normalize('NFKC').trim().replace(/\s+/g, ' '));
    const groupId = key[0] && key[1] && key[2] ? createHash('sha256').update(JSON.stringify(key)).digest('hex').slice(0, 32) : null;
    const rows = event.receptions.filter(reception => reception.notify !== false && reception.day >= today
      && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(reception.at));
    return rows.map(reception => {
      const advance = reception.day < (reception.visit ?? event.start);
      if (groupId) {
        const group = groups.get(groupId) ?? {
          id: groupId, venue: event.venue, prefecture: event.prefecture, series, advance: false, sameDays: {}, events: [],
        };
        if (!group.events.includes(event.id)) group.events.push(event.id);
        if (advance) group.advance = true;
        if (!advance && (group.sameDays[reception.day] ?? '') < reception.at) group.sameDays[reception.day] = reception.at;
        groups.set(groupId, group);
      }
      return {
        id: event.id,
        title: event.venue && !event.title.includes(event.venue) ? event.title + ' ' + event.venue : event.title,
        day: reception.day,
        at: reception.at, visit: reception.visit, visitEnd: reception.visitEnd,
        description: [reception.label, reception.slot].filter(Boolean).join('・'),
        advance,
        scope: groupId ? groupId + '/' + (advance ? 'advance' : reception.day) : null,
      };
    });
  });
  const options = [...groups.values()].sort((a, b) => (a.venue + a.series).localeCompare(b.venue + b.series, 'ja'));
  return { version: 2, datedWatches: true, receptions, groups: options, tickets, individualReceptions };
}

export function getNavigatorEventsWithNotificationControls(today: string): NavigatorEvent[] {
  const events = getNavigatorEvents(today);
  const tickets = watchableTickets(today, events);
  const untilByEvent = new Map(tickets.map(ticket => [ticket.id, Date.parse(ticket.end + 'T23:59:59.999+09:00')]));
  return events.map(event => ({ ...event, watchUntil: untilByEvent.get(event.id) }));
}
