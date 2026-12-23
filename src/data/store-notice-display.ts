type Notice = { date: string; tag: string; title: string; showUntil?: string };

/** Calendar date in the store's time zone, independent of the visitor's location. */
export function tokyoDate(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
}

/** Daily notices expire at midnight in Japan. An explicit end date is inclusive. */
export function splitStoreNotices<T extends Notice>(notices: readonly T[], today = tokyoDate()) {
  const ordered = [...notices].sort((a, b) => b.date.localeCompare(a.date));
  const latestDaily = new Set<string>();
  const current: T[] = [];
  const archive: T[] = [];
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  for (const notice of ordered) {
    const age = (todayMs - Date.parse(`${notice.date}T00:00:00Z`)) / 86400000;
    const duplicateDaily = notice.tag === '当日限り' && latestDaily.has(notice.title);
    if (notice.tag === '当日限り' && age === 0) latestDaily.add(notice.title);
    const stillRelevant = notice.showUntil && today <= notice.showUntil;
    const expired = notice.showUntil && today > notice.showUntil;
    const otherDay = notice.tag === '当日限り' && age !== 0;
    if (!Number.isFinite(age) || expired || otherDay || (age >= 30 && !stillRelevant) || duplicateDaily) archive.push(notice);
    else current.push(notice);
  }
  const priority = (notice: T) => {
    if (notice.tag === '当日限り') return 0;
    if (notice.tag === '入店予約' || notice.tag === '営業時間') return 1;
    if (notice.tag === '配布終了' || notice.tag === '期間終了') return 3;
    return 2;
  };
  current.sort((a, b) => priority(a) - priority(b) || b.date.localeCompare(a.date));
  return { current, archive };
}
