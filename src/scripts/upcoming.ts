const rows = [...document.querySelectorAll<HTMLElement>('[data-upcoming-start]')];
const empty = document.querySelector<HTMLElement>('#upcoming-empty');
const dateText = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date());
const [year, month, day] = dateText.split('-').map(Number);
const today = Date.UTC(year, month - 1, day);
const maxVisible = 4;

const eligible = rows
  .map((row) => {
    const start = row.dataset.upcomingStart || '';
    const end = row.dataset.upcomingEnd || '';
    const days = Math.round((Date.parse(`${start}T00:00:00Z`) - today) / 86400000);
    const current = start <= dateText && end >= dateText;
    return { row, start, end, days, current };
  })
  .filter(({ current, days }) => current || (days >= 0 && days <= 14))
  .sort((a, b) => {
    if (a.current !== b.current) return a.current ? -1 : 1;
    if (a.current) return a.end.localeCompare(b.end) || a.start.localeCompare(b.start);
    return a.start.localeCompare(b.start);
  });

rows.forEach((row) => { row.hidden = true; });
const current = eligible.filter(item => item.current);
const future = eligible.filter(item => !item.current);
const futureCount = Math.min(2, future.length);
const currentCount = Math.min(current.length, maxVisible - futureCount);
const featured = [...current.slice(0, currentCount), ...future.slice(0, maxVisible - currentCount)];
featured.forEach(({ row, days }) => {
  row.hidden = false;
  row.parentElement?.append(row);
  const label = row.querySelector<HTMLElement>('[data-upcoming-label]');
  if (label) label.textContent = days === 0 ? '今日から' : days === 1 ? '明日から' : days > 1 ? `あと${days}日` : '開催中';
});

if (empty) empty.hidden = eligible.length > 0;
