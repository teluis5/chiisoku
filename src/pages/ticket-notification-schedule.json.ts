import type { APIRoute } from 'astro';
import { japanDate } from '../data/event-title';
import { getNavigatorEvents } from '../data/ticket-navigator';

export const GET: APIRoute = () => {
  const today = japanDate();
  const receptions = getNavigatorEvents(today).flatMap(event => event.receptions
    .filter(reception => reception.day >= today && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(reception.at))
    .map(reception => ({
      id: event.id,
      title: event.venue && !event.title.includes(event.venue) ? event.title + ' ' + event.venue : event.title,
      day: reception.day,
      at: reception.at,
      description: [reception.label, reception.slot].filter(Boolean).join('・'),
    })));
  return Response.json({ receptions });
};
