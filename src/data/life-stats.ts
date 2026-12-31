import type { StockProductEvent, StockStatus } from './stock-reports';

type DailyNotice = {storeId: string; kind: string; sourceUrl: string; announcedAt: string};
export type Series = {
  name: string; id: string;
  stores: {id: string; variants: {name: string; events: StockProductEvent[]}[]}[];
};
export type Post = {id: string; shop: string; at: string; status: StockStatus; characters: string[]; source: string};
export type ChangePair = { shop: string; item: string; name: string; characters: string[]; from: string; to: string; days: number; restocked: boolean };
export type Stop = {shop: string; at: string; source: string; minutes: number; limitedAt?: string; limitedSource?: string};
const dayStart = (at: string) => Date.parse(at.slice(0,10));
const minutes = (at: string) => Number(at.slice(11,13)) * 60 + Number(at.slice(14,16));
export const mid = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a,b) => a-b);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
};
export const clock = (value: number | null) => value === null ? '—' :
  String(Math.floor(Math.round(value)/60)).padStart(2,'0') + ':' + String(Math.round(value) % 60).padStart(2,'0');
export const weekday = (at: string) => new Date(dayStart(at)).getUTCDay();

export function productLabel(name: string, variant: string) {
  const normalized = (s: string) => s.normalize('NFKC').replace(/\s+/g,'');
  if (normalized(variant).includes(normalized(name))) return variant;
  if (normalized(name).includes(normalized(variant))) return name;
  return name + '（' + variant + '）';
}

export function productChanges(items: Series[], charactersFor: (text: string) => string[]) {
  const charactersByReport = new Map<string,Set<string>>();
  const pairs: ChangePair[] = [];
  for (const item of items) for (const store of item.stores) for (const variant of store.variants) {
    const characters = charactersFor(variant.name);
    let first: StockProductEvent | undefined;
    for (const event of [...variant.events].sort((a,b) => a.reportedAt.localeCompare(b.reportedAt))) {
      const names = charactersByReport.get(event.reportId) ?? new Set<string>();
      for (const name of characters) names.add(name);
      charactersByReport.set(event.reportId, names);
      if (event.status === 'restock-announced' || first?.status === event.status) continue;
      if (first && first.reportedAt < event.reportedAt) {
        pairs.push({
          shop: store.id, item: item.id, name: productLabel(item.name, variant.name),
          characters, from: first.reportId, to: event.reportId, days: (dayStart(event.reportedAt)-dayStart(first.reportedAt))/86400000,
          restocked: event.status === 'restock-confirmed',
        });
      }
      first = event;
    }
  }
  return {pairs, charactersByReport};
}

// Use the first distribution-end post per store and local date. Other kinds of
// cutoff do not establish that numbered tickets ran out.
export function ticketStops(notices: DailyNotice[]) {
  const starts = new Map<string,DailyNotice>();
  const stops = new Map<string,Stop>();
  for (const row of [...notices].sort((a,b) => a.announcedAt.localeCompare(b.announcedAt))) {
    const key = row.storeId + '/' + row.announcedAt.slice(0,10);
    if (row.kind === 'ticket-limit' && !starts.has(key)) starts.set(key, row);
    if (row.kind !== 'tickets-ended' || stops.has(key)) continue;
    const before = starts.get(key);
    stops.set(key, { shop: row.storeId, at: row.announcedAt, source: row.sourceUrl, minutes: minutes(row.announcedAt),
      limitedAt: before?.announcedAt, limitedSource: before?.sourceUrl });
  }
  return [...stops.values()].reverse();
}
export function summarizeStops(rows: Stop[]) {
  const times = rows.map(row => row.minutes);
  return {
    count: rows.length, paired: rows.filter(row => row.limitedAt).length,
    early: clock(times.length ? Math.min(...times) : null), late: clock(times.length ? Math.max(...times) : null),
    median: clock(mid(times)),
  };
}
export function groupCounts<T>(rows: T[], key: (row:T) => string) {
  const counts = new Map<string,number>();
  for (const row of rows) counts.set(key(row), (counts.get(key(row)) ?? 0) + 1);
  return [...counts].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0],'ja'));
}
