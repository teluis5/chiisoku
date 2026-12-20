export type ClinicStockStatus =
  | 'available-reported' | 'selling-reported' | 'limited-reported' | 'sold-out-reported'
  | 'sale-ended' | 'restock-announced' | 'restock-confirmed' | 'uncertain';

export type ClinicVenue = { id: string; name: string; kind: string };
type LegacyReport = { reportedAt: string; timing?: string; sourceUrl: string; soldOutProducts: string[] };
type ImageSnapshot = {
  storeId: string; reportedAt: string; sourceUrl: string; keywords?: string[];
  items: { name: string; status: string }[];
};
export type ClinicStockData = {
  clinicInventory?: Record<string, LegacyReport>;
  clinicInventoryHistory?: Record<string, LegacyReport[]>;
  imageStockSnapshots?: ImageSnapshot[];
  reports?: { storeId: string; reportedAt: string; sourceUrl: string; status: string; products: string[] }[];
};
export type ClinicObservation = {
  name: string; venue: ClinicVenue; reportedAt: string; sourceUrl: string;
  status: ClinicStockStatus; timing?: string; sources?: string[];
};
export type ClinicObservationGroup = {
  name: string; latest: ClinicObservation; latestStatuses: ClinicStockStatus[];
  observations: ClinicObservation[]; venueCount: number;
};

export const clinicStatusLabels: Record<ClinicStockStatus, string> = {
  'available-reported': '在庫あり',
  'selling-reported': '販売中',
  'limited-reported': '残りわずか',
  'sold-out-reported': '品切れ',
  'sale-ended': '販売終了',
  'restock-announced': '再入荷の告知',
  'restock-confirmed': '再入荷の報告',
  uncertain: '状態未確認',
};

const key = (value: string) => value.normalize('NFKC').replace(/\s+/gu, '').toLowerCase();
const withoutSeries = (value: string) => value.replace(/^ちいかわクリニック[\s　]*/u, '').trim();
const baseName = (value: string) => key(withoutSeries(value)).split(/[（(]/u)[0];
const officialSource = /^https:\/\/x\.com\/(?:chiikawa_land|kiddyevent|chiikawa_kouhou)\/status\/\d+$/i;
const validStatuses = new Set<ClinicStockStatus>([
  'available-reported', 'selling-reported', 'limited-reported', 'sold-out-reported',
  'sale-ended', 'restock-announced', 'restock-confirmed',
]);
const selling = new Set<ClinicStockStatus>([
  'selling-reported', 'available-reported', 'limited-reported', 'restock-confirmed',
]);

function conflictingStatuses(statuses: Set<ClinicStockStatus>): boolean {
  if (statuses.has('sale-ended') && statuses.size > 1) return true;
  if (statuses.has('sold-out-reported') && [...selling].some(status => statuses.has(status))) return true;
  return statuses.has('restock-announced') && statuses.has('restock-confirmed');
}

export function formatClinicObservationTime(value: string): string {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(value));
  return parts.replace(/^(\d{4})-(\d{2})-(\d{2})/u, '$1/$2/$3');
}

export function clinicObservationGroups(
  data: ClinicStockData, venues: ClinicVenue[], knownNames: string[],
): ClinicObservationGroup[] {
  const venueMap = new Map(venues.map(venue => [venue.id, venue]));
  const known = new Set(knownNames.map(baseName).filter(Boolean));
  const observations = new Map<string, Map<ClinicStockStatus, ClinicObservation>>();
  const add = (venue: ClinicVenue | undefined, name: string, status: ClinicStockStatus,
    reportedAt: string, sourceUrl: string, timing?: string) => {
    if (!venue || typeof name !== 'string' || !name.trim() || !officialSource.test(sourceUrl)
      || typeof reportedAt !== 'string' || !/T.*(?:Z|[+-]\d{2}:\d{2})$/u.test(reportedAt)
      || !Number.isFinite(Date.parse(reportedAt)) || !validStatuses.has(status)) return;
    const displayName = withoutSeries(name);
    if (!displayName) return;
    const identity = venue.id + '\u0000' + key(displayName) + '\u0000' + Date.parse(reportedAt);
    const row = { name: displayName, venue, status, reportedAt, sourceUrl, timing };
    const statuses = observations.get(identity) ?? new Map<ClinicStockStatus, ClinicObservation>();
    const existing = statuses.get(status);
    if (!existing) statuses.set(status, row);
    else if (existing.sourceUrl !== sourceUrl) {
      existing.sources = [...new Set([...(existing.sources ?? [existing.sourceUrl]), sourceUrl])];
    }
    observations.set(identity, statuses);
  };
  const legacyIds = new Set([...Object.keys(data.clinicInventory ?? {}), ...Object.keys(data.clinicInventoryHistory ?? {})]);
  for (const id of legacyIds) {
    const report = data.clinicInventory?.[id];
    for (const entry of [...(report ? [report] : []), ...(data.clinicInventoryHistory?.[id] ?? [])]) {
      for (const name of entry.soldOutProducts ?? []) {
        add(venueMap.get(id), name, 'sold-out-reported', entry.reportedAt, entry.sourceUrl, entry.timing);
      }
    }
  }
  for (const report of data.reports ?? []) {
    if (!validStatuses.has(report.status as ClinicStockStatus) || !Array.isArray(report.products)) continue;
    for (const name of report.products) {
      if (typeof name === 'string' && /^ちいかわクリニック[\s　]/u.test(name)) {
        add(venueMap.get(report.storeId), name, report.status as ClinicStockStatus, report.reportedAt, report.sourceUrl);
      }
    }
  }
  for (const snapshot of data.imageStockSnapshots ?? []) {
    const venue = venueMap.get(snapshot.storeId);
    if (!venue || !Array.isArray(snapshot.items)) continue;
    const clinicContext = snapshot.storeId.startsWith('chiikawa-clinic-')
      || (snapshot.keywords ?? []).some(word => key(word) === 'ちいかわクリニック');
    for (const item of snapshot.items) {
      if (typeof item.name !== 'string' || !validStatuses.has(item.status as ClinicStockStatus)) continue;
      const explicitName = /^ちいかわクリニック[\s　]/u.test(item.name);
      if (!explicitName && !(clinicContext && (snapshot.storeId.startsWith('chiikawa-clinic-')
        || known.has(baseName(item.name))))) continue;
      add(venue, item.name, item.status as ClinicStockStatus, snapshot.reportedAt, snapshot.sourceUrl);
    }
  }
  const groups = new Map<string, ClinicObservation[]>();
  for (const statuses of observations.values()) {
    const entries = [...statuses.values()];
    const rowsToAdd = conflictingStatuses(new Set(statuses.keys()))
      ? [{ ...entries[0], status: 'uncertain' as const,
        sources: [...new Set(entries.flatMap(row => row.sources ?? [row.sourceUrl]))] }]
      : entries;
    for (const row of rowsToAdd) {
      const id = key(row.name);
      const rows = groups.get(id) ?? [];
      rows.push(row);
      groups.set(id, rows);
    }
  }
  const byTime = (a: ClinicObservation, b: ClinicObservation) =>
    Date.parse(b.reportedAt) - Date.parse(a.reportedAt) || a.venue.name.localeCompare(b.venue.name, 'ja');
  return [...groups.values()].map(rows => {
    rows.sort(byTime);
    const latest = rows[0];
    const latestStatuses = [...new Set(rows.filter(row => row.venue.id === latest.venue.id
      && Date.parse(row.reportedAt) === Date.parse(latest.reportedAt)).map(row => row.status))];
    return { name: latest.name, latest, latestStatuses, observations: rows,
      venueCount: new Set(rows.map(row => row.venue.id)).size };
  }).sort((a, b) => byTime(a.latest, b.latest) || a.name.localeCompare(b.name, 'ja'));
}
