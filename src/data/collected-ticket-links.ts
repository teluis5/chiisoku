import data from './collected-ticket-links.json' with { type: 'json' };
import { getTicketStatus, type CalendarEvent } from './events.ts';
import { nextCalendarDate } from './ticket-reminder-dates.js';

export type CollectedTicketLink = { start: string; end: string; url: string };

const linksByEvent = data as Record<string, CollectedTicketLink[]>;
const lineEventUrl = /^https:\/\/miniapp\.line\.me\/(2007306327-qpN4VkXk|2006571323-Ve6JEwbq)\/event\/([a-zA-Z0-9]+)\/booth\/\?(?:eventID=\2|spa=1)$/;
const calendarDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

// Recheck dates at build time so changes to the common event data also apply to stored links.
export function getCollectedTicketLinks(event: CalendarEvent, today: string): CollectedTicketLink[] {
  const result: CollectedTicketLink[] = [];
  for (const link of linksByEvent[event.id] ?? []) {
    if (!lineEventUrl.test(link.url) || !calendarDate(link.start) || !calendarDate(link.end)
      || link.start > link.end || link.start < event.start || link.end > event.end || link.end < today) continue;
    let valid = true;
    for (let day = link.start; day <= link.end; day = nextCalendarDate(day)) {
      if (getTicketStatus(event, day) !== 'required' || event.freeEntryFrom?.[day]) {
        valid = false;
        break;
      }
    }
    if (valid) result.push(link);
  }
  return result;
}
