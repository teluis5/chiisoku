import type { StoreEntryEvent, TimelineEvent } from './clinic-store-entries';

export type TimelineRow = {
  event: TimelineEvent;
  periods: StoreEntryEvent[];
  start: string;
  end?: string;
  past: boolean;
};

// Same-day admissions take the place of the light sale segment. Grid intervals
// are half-open so adjacent buttons never compete for the same tap.
export function storeSegments(row: TimelineRow, dayIndex: (date: string) => number, days: number) {
  const segments: { from: number; to: number; admission?: StoreEntryEvent }[] = [];
  let cursor = dayIndex(row.start);
  const limit = row.end ? dayIndex(row.end) + 1 : days;
  for (const admission of [...row.periods].sort((a, b) => a.start.localeCompare(b.start))) {
    const from = Math.max(cursor, dayIndex(admission.start));
    const to = Math.min(limit, dayIndex(admission.end) + 1);
    if (from >= to) continue;
    if (cursor < from) segments.push({ from: cursor, to: from });
    segments.push({ from, to, admission });
    cursor = to;
  }
  if (cursor < limit) segments.push({ from: cursor, to: limit });
  return segments;
}

// The last visible day is a scrolling boundary, never a substitute sales end date.
export function clinicRange(events: TimelineEvent[], today: number) {
  const starts = events.map(event => Date.parse(event.start));
  const ends = events.map(event => Date.parse(event.end));
  for (const event of events) {
    if (!('storeEntry' in event)) continue;
    const { salesStart, salesEnd } = event.storeEntry;
    starts.push(Date.parse(salesStart));
    ends.push(salesEnd ? Date.parse(salesEnd) : today + 14 * 86400000);
  }
  return { start: Math.min(...starts), end: Math.max(...ends) };
}

export function periodEnded(event: TimelineEvent, date: string, time: string) {
  const until = 'storeEntry' in event && event.storeEntry.endTime;
  return event.end < date || (event.end === date && !!until && time >= until);
}

// Group the selected releases before hiding past admissions. A store can have
// a sales bar and no admission bars, even when all its ticket windows have ended.
export function clinicRows(events: TimelineEvent[], date: string, time: string, history: boolean) {
  const rows: TimelineRow[] = [];
  const stores = new Map<string, TimelineRow>();
  const finished: TimelineEvent[] = [];
  for (const event of events) {
    const ended = periodEnded(event, date, time);
    if (!('storeEntry' in event)) {
      if (ended) finished.push(event);
      if (history || !ended) rows.push({ event, periods: [], start: event.start, end: event.end, past: ended });
      continue;
    }
    const { shopId, salesStart, salesEnd } = event.storeEntry;
    const past = !!salesEnd && salesEnd < date;
    if (ended || past) finished.push(event);
    if (past && !history) continue;
    let row = stores.get(shopId);
    if (!row) {
      row = { event, periods: [], start: salesStart, end: salesEnd, past };
      rows.push(row);
      stores.set(shopId, row);
    } else if (salesStart < row.start) {
      row.start = salesStart;
      row.event = event;
    }
    if (history || !ended) row.periods.push(event);
  }
  return { rows, finished, storeCount: stores.size };
}
