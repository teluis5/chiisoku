const rows = [...document.querySelectorAll<HTMLElement>('[data-upcoming-start]')];
const empty = document.querySelector<HTMLElement>('#upcoming-empty');
const dateText = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const dateParts = dateText.split('-').map(Number);
const today = Date.UTC(dateParts[0], dateParts[1] - 1, dateParts[2]);
let visible = 0;
for (const row of rows) {
  const start = row.dataset.upcomingStart || '';
  const end = row.dataset.upcomingEnd || '';
  const days = Math.round((Date.parse(`${start}T00:00:00Z`) - today) / 86400000);
  const current = start <= dateText && end >= dateText;
  row.hidden = !(current || (days >= 0 && days <= 14));
  if (!row.hidden) {
    visible++;
    const label = row.querySelector<HTMLElement>('[data-upcoming-label]');
    if (label) label.textContent = days === 0 ? '今日から' : days === 1 ? '明日から' : days > 1 ? `あと${days}日` : '開催中';
  }
}
if (empty) empty.hidden = visible > 0;
