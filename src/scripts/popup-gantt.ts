import { events } from '../data/events';
import { news } from '../data/news';

const root = document.querySelector<HTMLElement>('#popup-gantt');
const monthLabel = document.querySelector<HTMLElement>('#gantt-month');
const content = document.querySelector<HTMLElement>('#gantt-content');
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
let [year, month] = today().split('-').map(Number); month--;
const popupIds = new Set(news.filter(item => item.category === 'ポップアップ').map(item => item.slug));
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
function render() {
  if (!root || !monthLabel || !content) return;
  root.hidden = false; monthLabel.textContent = `${year}年${month + 1}月`; content.replaceChildren();
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const start = iso(year, month, 1), end = iso(year, month, last);
  const items = events.filter(e => popupIds.has(e.id) && e.start <= end && e.end >= start).sort((a,b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title, 'ja'));
  if (!items.length) { const p = document.createElement('p'); p.textContent = 'この月のポップアップは登録されていません。'; content.append(p); return; }
  const scroll = document.createElement('div'); scroll.className = 'gantt-scroll'; scroll.tabIndex = 0; scroll.setAttribute('role', 'region'); scroll.setAttribute('aria-label', `${year}年${month + 1}月のポップアップ開催期間。横にスクロールできます`);
  const inner = document.createElement('div'); inner.className = 'gantt-inner'; inner.style.setProperty('--days', String(last));
  const axis = document.createElement('div'); axis.className = 'gantt-axis'; axis.setAttribute('aria-hidden', 'true');
  const label = document.createElement('div'); label.className = 'gantt-axis-label'; label.textContent = '会場 / 開催期間';
  const dates = document.createElement('div'); dates.className = 'gantt-dates';
  for(let day=1;day<=last;day++){const s=document.createElement('span');s.textContent=String(day);dates.append(s);} axis.append(label, dates);inner.append(axis);
  for (const event of items) {
    const row = document.createElement('div'); row.className = 'gantt-row';
    const name = document.createElement('div'); name.className = 'gantt-name';
    const link = document.createElement('a'); link.href = event.url; link.textContent = event.title.replace(/^ちいかわPOP UP STORE\s*/, '');
    const period = document.createElement('small'); period.textContent = `${event.start.replaceAll('-', '/')}〜${event.end.replaceAll('-', '/')}`; name.append(link, period);
    const track = document.createElement('div'); track.className = 'gantt-track'; track.setAttribute('aria-hidden','true');
    const bar = document.createElement('span'); bar.className = 'gantt-bar'; const firstDay = event.start < start ? 1 : Number(event.start.slice(8)); const lastDay = event.end > end ? last : Number(event.end.slice(8)); bar.style.gridColumn = `${firstDay} / ${lastDay + 1}`; track.append(bar); row.append(name, track); inner.append(row);
  }
  scroll.append(inner); content.append(scroll);
}
document.querySelector('#gantt-prev')?.addEventListener('click', () => { if (--month < 0) { month=11; year--; } render(); });
document.querySelector('#gantt-next')?.addEventListener('click', () => { if (++month > 11) { month=0; year++; } render(); });
document.querySelector('#gantt-today')?.addEventListener('click', () => { [year, month] = today().split('-').map(Number); month--; render(); });
render();
