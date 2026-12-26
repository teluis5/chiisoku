import ticketEvents from './ticket-reminders.json';
import archivedTicketPages from './ticket-pages.json';
import { reminderDescription } from './ticket-reminders';
import { news } from './news';
import { getCollectedTicketLinks } from './collected-ticket-links';
import { getObservedLineTickets, getStandaloneLineTicketEvents, lineTicketVenues, publicLineTicketKey,
  type ObservedLineTicket } from './line-ticket-observations';
import { japanDate } from './event-title';
import { events, formatClosedDates, getEventXTicketNotices } from './events';
import { storeTicketEvents } from './ticket-navigator';
import { communityEvents } from './community-events';
import { bakeryMiniId } from './x-ticket-notices';
export function ticketDetails() {
  const pages = new Map(archivedTicketPages.map(page => [page.id, page]));
  for (const entry of events.filter(event => event.category === 'イベント')) pages.set(entry.id, { id: entry.id, title: entry.venueLabel || entry.title, articleUrl: entry.url });
  for (const entry of storeTicketEvents) pages.set(entry.id, { id: entry.id, title: entry.title, articleUrl: '/clinic/#ticket' });
  for (const entry of communityEvents) pages.set(entry.id, { id: entry.id, title: entry.title, articleUrl: '/events/#venues' });
  for (const entry of lineTicketVenues) pages.set(entry.id, { id: entry.id, title: entry.venue, articleUrl: '/tickets/' });
  for (const entry of ticketEvents) if (!pages.has(entry.id)) pages.set(entry.id, { id: entry.id, title: entry.title, articleUrl: entry.articleUrl });
  const today = japanDate();
  const standalone = getStandaloneLineTicketEvents(today);
  return [...pages.values()].map(page => {
    const standaloneVenue = lineTicketVenues.find(entry => entry.id === page.id);
    const calendarEvent = events.find(entry => entry.id === page.id) ?? storeTicketEvents.find(entry => entry.id === page.id)
      ?? standalone.find(entry => entry.id === page.id);
    const communityEvent = communityEvents.find(entry => entry.id === page.id);
    const reminder = ticketEvents.find(entry => entry.id === page.id);
    const observed = calendarEvent ? getObservedLineTickets(calendarEvent, today) : [];
    const collectedLinks: { start: string; end: string; url: string; observed?: ObservedLineTicket }[] = [
      ...observed.map(ticket => ({ start: ticket.day, end: ticket.day, url: ticket.url, observed: ticket })),
      ...(calendarEvent ? getCollectedTicketLinks(calendarEvent, today) : []),
    ];
    const xNotices = calendarEvent ? getEventXTicketNotices(calendarEvent, today) : [];
    const event = {
      id: page.id,
      title: reminder?.title || (calendarEvent?.reservationPriority || calendarEvent?.ongoingTicketGuide ? calendarEvent.title : page.title),
      description: calendarEvent?.ongoingTicketGuide ? '来店日の整理券の実施状況は、公式Xでご確認ください。' : standaloneVenue ? '公式案内で最新の入場方法をご確認ください。' : communityEvent
        ? `${communityEvent.start}${communityEvent.end !== communityEvent.start ? `〜${communityEvent.end}` : ''}開催。会場での参加方法をご案内します。`
        : calendarEvent && !reminder
          ? `${calendarEvent.start}${calendarEvent.end !== calendarEvent.start ? `〜${calendarEvent.end}` : ''}開催。参加方法や最新の案内は公式情報をご確認ください。`
          : reminderDescription(page.id),
      applicationUrl: calendarEvent?.ticketApplicationUrl || reminder?.lineUrl,
      collectedLinks,
      xNotices,
      receptionSources: page.id === bakeryMiniId
        ? calendarEvent?.ticketReceptions?.filter(row => row.day >= today && row.sourceUrl
          && !xNotices.some(notice => notice.visitOn === row.day)) ?? []
        : [],
      isLineFriendUrl: Boolean(calendarEvent?.ticketApplicationUrl?.startsWith('https://lin.ee/') || calendarEvent?.ticketApplicationUrl?.startsWith('https://page.line.me/')),
      participationNote: calendarEvent?.participationNote,
      participationCheckedAt: calendarEvent?.participationCheckedAt,
      officialUrl: (calendarEvent?.reservationPriority ? calendarEvent.officialUrl : undefined)
        || news.find(item => item.slug === page.id)?.source || communityEvent?.officialUrl || calendarEvent?.officialUrl
        || standaloneVenue?.officialUrl,
      reminder,
      // A permanent store's application page remains available after the last announced date.
      end: standaloneVenue || calendarEvent?.ongoingTicketGuide ? undefined : communityEvent?.end || calendarEvent?.end,
      archived: !standaloneVenue && !calendarEvent && !communityEvent && !reminder,
      showOfficialConfirmation: Boolean(collectedLinks.length || reminder || communityEvent || calendarEvent?.ticketApplicationUrl),
      hasArticle: Boolean(reminder?.articleUrl || news.some(item => item.slug === page.id) || page.articleUrl?.startsWith('/news/')),
      articleUrl: reminder?.articleUrl || page.articleUrl,
      closedText: calendarEvent?.ongoingTicketGuide
        ? formatClosedDates({ closedDates: calendarEvent.closedDates?.filter(day => day >= today) })
        : formatClosedDates(calendarEvent),
      communityEvent,
    };
    return event;
  });
}

export type TicketDetail = ReturnType<typeof ticketDetails>[number];
