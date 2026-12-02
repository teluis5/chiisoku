import { events, type CalendarCategory } from '../data/events';

const root = document.querySelector<HTMLElement>('#calendar');
const monthLabel = document.querySelector<HTMLElement>('#calendar-month');
const days = document.querySelector<HTMLElement>('#calendar-days');
const list = document.querySelector<HTMLElement>('#calendar-list');
const today = new Date();
let year = today.getFullYear();
let month = today.getMonth();
let category: CalendarCategory = 'イベント';
const filters = document.querySelectorAll<HTMLButtonElement>('[data-category]');
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
function render() {
  if (!root || !monthLabel || !days || !list) return;
  root.hidden = false;
  monthLabel.textContent = `${year}年${month + 1}月`;
  days.replaceChildren();
  list.replaceChildren();
  const firstDay = new Date(year, month, 1).getDay();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const monthStart = iso(year, month, 1);
  const monthEnd = iso(year, month, lastDay);
  const filtered = events.filter(event => event.category === category);
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === category)));
  for (let offset = 0; offset < Math.ceil((firstDay + lastDay) / 7) * 7; offset += 7) {
    const row = document.createElement('tr');
    for (let i = 0; i < 7; i++) {
      const cell = document.createElement('td');
      const day = offset + i - firstDay + 1;
      if (day < 1 || day > lastDay) cell.className = 'empty';
      else {
        const date = iso(year, month, day);
        const label = document.createElement('time'); label.dateTime = date; label.textContent = String(day); cell.append(label);
        const count = filtered.filter(event => event.start <= date && event.end >= date).length;
        if (count) { const marker = document.createElement('span'); marker.className = 'dot'; marker.textContent = `${count}件`; marker.setAttribute('aria-label', `${count}件の予定`); cell.append(marker); }
      }
      row.append(cell);
    }
    days.append(row);
  }
  const matching = filtered.filter(event => event.start <= monthEnd && event.end >= monthStart).sort((a, b) => a.start.localeCompare(b.start));
  if (!matching.length) { const p = document.createElement('p'); p.textContent = category === '発売' ? 'この月の発売予定はまだありません。' : 'この月のイベント予定はまだありません。'; list.append(p); }
  for (const event of matching) {
    const item = document.createElement('article'); item.className = 'event-row';
    const when = document.createElement('time'); when.dateTime = event.start; when.textContent = event.start === event.end ? event.start.replaceAll('-', '/') : `${event.start.replaceAll('-', '/')}〜${event.end.replaceAll('-', '/')}`;
    const title = document.createElement('a'); title.href = event.url; title.textContent = event.title;
    item.append(when, title); list.append(item);
  }
}
document.querySelector('#calendar-prev')?.addEventListener('click', () => { if (--month < 0) { month = 11; year--; } render(); });
document.querySelector('#calendar-next')?.addEventListener('click', () => { if (++month > 11) { month = 0; year++; } render(); });
document.querySelector('#calendar-today')?.addEventListener('click', () => { const now = new Date(); year = now.getFullYear(); month = now.getMonth(); render(); });
filters.forEach(button => button.addEventListener('click', () => { if (button.dataset.category === '発売' || button.dataset.category === 'イベント') { category = button.dataset.category; render(); } }));
render();
