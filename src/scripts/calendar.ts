import { events, type CalendarCategory } from '../data/events';

const root = document.querySelector<HTMLElement>('#calendar');
const monthLabel = document.querySelector<HTMLElement>('#calendar-month');
const days = document.querySelector<HTMLElement>('#calendar-days');
const list = document.querySelector<HTMLElement>('#calendar-list');
const listTitle = document.querySelector<HTMLElement>('#calendar-list-title');
const filters = document.querySelectorAll<HTMLButtonElement>('[data-category]');
const jstToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
let [year, month] = jstToday().split('-').map(Number); month--;
let category: CalendarCategory = 'イベント';
let selected: string | null = null;
function render() {
  if (!root || !monthLabel || !days || !list || !listTitle) return;
  root.hidden = false;
  monthLabel.textContent = `${year}年${month + 1}月`;
  days.replaceChildren(); list.replaceChildren();
  const firstDay = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthStart = iso(year, month, 1), monthEnd = iso(year, month, lastDay);
  const filtered = events.filter(event => event.category === category);
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === category)));
  for (let offset = 0; offset < Math.ceil((firstDay + lastDay) / 7) * 7; offset += 7) {
    const row = document.createElement('tr');
    for (let i = 0; i < 7; i++) {
      const cell = document.createElement('td'); const day = offset + i - firstDay + 1;
      if (day < 1 || day > lastDay) cell.className = 'empty';
      else {
        const date = iso(year, month, day);
        const count = filtered.filter(event => event.start <= date && event.end >= date).length;
        const button = document.createElement('button'); button.type = 'button'; button.className = 'calendar-day'; button.dataset.date = date;
        button.setAttribute('aria-label', `${month + 1}月${day}日、${count}件の予定${date === jstToday() ? '、今日' : ''}`);
        button.setAttribute('aria-pressed', String(selected === date));
        if (date === jstToday()) button.classList.add('is-today');
        const number = document.createElement('span'); number.className = 'day-number'; number.textContent = String(day); button.append(number);
        if (count) { const marker = document.createElement('span'); marker.className = 'dot'; marker.textContent = `${count}件`; button.append(marker); }
        button.addEventListener('click', () => { selected = selected === date ? null : date; render(); days.querySelector<HTMLButtonElement>(`[data-date="${date}"]`)?.focus(); });
        cell.append(button);
      }
      row.append(cell);
    }
    days.append(row);
  }
  listTitle.textContent = selected ? `${month + 1}月${Number(selected.slice(8))}日の予定` : 'この月の予定';
  const matching = filtered.filter(event => selected ? event.start <= selected && event.end >= selected : event.start <= monthEnd && event.end >= monthStart).sort((a,b) => a.start.localeCompare(b.start));
  if (!matching.length) { const p = document.createElement('p'); p.textContent = selected ? 'この日の登録予定はありません。' : 'この月の登録予定はありません。'; list.append(p); }
  for (const event of matching) {
    const item = document.createElement('article'); item.className = 'event-row';
    const when = document.createElement('time'); when.dateTime = event.start; when.textContent = event.start === event.end ? event.start.replaceAll('-', '/') : `${event.start.replaceAll('-', '/')}〜${event.end.replaceAll('-', '/')}`;
    const title = document.createElement('a'); title.href = event.url; title.textContent = event.title;
    item.append(when, title); list.append(item);
  }
}
document.querySelector('#calendar-prev')?.addEventListener('click', () => { if (--month < 0) { month = 11; year--; } selected = null; render(); });
document.querySelector('#calendar-next')?.addEventListener('click', () => { if (++month > 11) { month = 0; year++; } selected = null; render(); });
document.querySelector('#calendar-today')?.addEventListener('click', () => { [year, month] = jstToday().split('-').map(Number); month--; selected = null; render(); });
filters.forEach(button => button.addEventListener('click', () => { if (button.dataset.category === '発売' || button.dataset.category === 'イベント') { category = button.dataset.category; selected = null; render(); } }));
render();
