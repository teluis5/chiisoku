import feed from './x-ticket-notices.json' with { type: 'json' };

export const bakeryMiniId = 'chiikawa-bakery-mini-daimaru-tokyo-2026';

const reviewDates = (feed as { miniReviewDates?: unknown }).miniReviewDates;
export const bakeryMiniReviewDates = new Set(
  feed.version === 1 && Array.isArray(reviewDates)
    ? reviewDates.filter((day): day is string => typeof day === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(day))
    : [],
);

export type XTicketNotice = {
  eventId: string;
  visitOn: string;
  status: 'required';
  sourceUrl: string;
  postedAt: string;
  officialPage?: string;
  previousDayAt?: '19:00';
  laterSlotMinutes?: 60;
  sameDayAt?: '08:00';
};

function isNotice(value: unknown): value is XTicketNotice {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<XTicketNotice>;
  if (item.eventId === bakeryMiniId) {
    return !bakeryMiniReviewDates.has(item.visitOn ?? '') && item.status === 'required' && item.sameDayAt === '08:00'
      && item.previousDayAt === undefined && item.laterSlotMinutes === undefined && item.officialPage === undefined
      && typeof item.sourceUrl === 'string' && /^https:\/\/x\.com\/chiikawabakery\/status\/\d{1,25}$/.test(item.sourceUrl)
      && typeof item.postedAt === 'string' && /^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+09:00$/.test(item.postedAt)
      && Number.isFinite(Date.parse(item.postedAt))
      && item.visitOn === new Date(Date.parse(item.postedAt.slice(0, 10)) + 86400000).toISOString().slice(0, 10);
  }
  return typeof item.eventId === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.eventId)
    && item.sameDayAt === undefined
    && typeof item.visitOn === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(item.visitOn)
    && item.status === 'required'
    && typeof item.sourceUrl === 'string' && /^https:\/\/x\.com\/chiikawa_popup\/status\/\d{1,25}$/.test(item.sourceUrl)
    && typeof item.postedAt === 'string' && Number.isFinite(Date.parse(item.postedAt))
    && (item.officialPage === undefined || typeof item.officialPage === 'string'
      && /^https:\/\/chiikawa-info\.jp\/p2\d\/(?:pus_[a-z0-9_]+|muchauma-chiikawasushi\/[a-z0-9_]+)\/index\.html$/.test(item.officialPage))
    && ((item.previousDayAt === undefined && item.laterSlotMinutes === undefined)
      || (item.status === 'required' && item.previousDayAt === '19:00' && item.laterSlotMinutes === 60));
}

const byEvent = new Map<string, Map<string, XTicketNotice>>();
if (feed.version === 1) {
  for (const item of (feed.notices as unknown[]).filter(isNotice)) {
    const days = byEvent.get(item.eventId) ?? new Map<string, XTicketNotice>();
    days.set(item.visitOn, item);
    byEvent.set(item.eventId, days);
  }
}

export function getXTicketNotice(eventId: string, visitOn: string): XTicketNotice | undefined {
  return byEvent.get(eventId)?.get(visitOn);
}

export function getXTicketNotices(eventId: string): XTicketNotice[] {
  return [...(byEvent.get(eventId)?.values() ?? [])];
}
