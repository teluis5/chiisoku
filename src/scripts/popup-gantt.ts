import { events } from '../data/events';
import { news } from '../data/news';

const root = document.querySelector<HTMLElement>('#popup-gantt');
const rangeLabel = document.querySelector<HTMLElement>('#gantt-range');
const content = document.querySelector<HTMLElement>('#gantt-content');
const jst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const dayMs = 86400000;
const today = Date.parse(`${jst}T00:00:00Z`);
const start = today - dayMs;
const end = today + 90 * dayMs;
const days = Math.round((end - start) / dayMs) + 1;
const dateText = (time: number) => new Date(time).toISOString().slice(0, 10);
const popupIds = new Set(news.filter(item => item.category === 'ポップアップ').map(item => item.slug));
if (root && rangeLabel && content) {
  root.hidden = false;
  rangeLabel.textContent = `${dateText(start).replaceAll('-', '/')} 〜 ${dateText(end).replaceAll('-', '/')}（昨日から90日後まで）`;
  const items = events.filter(event => popupIds.has(event.id) && event.start <= dateText(end) && event.end >= dateText(start)).sort((a,b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title, 'ja'));
  if (!items.length) { const p = document.createElement('p'); p.textContent = 'この期間のポップアップは登録されていません。'; content.append(p); }
  else {
    const scroll = document.createElement('div'); scroll.className = 'gantt-scroll'; scroll.tabIndex = 0; scroll.setAttribute('role', 'region'); scroll.setAttribute('aria-label', 'ポップアップ開催期間。横にスクロールできます');
    const inner = document.createElement('div'); inner.className = 'gantt-inner'; inner.style.setProperty('--days', String(days));
    const axis = document.createElement('div'); axis.className = 'gantt-axis'; axis.setAttribute('aria-hidden', 'true');
    const label = document.createElement('div'); label.className = 'gantt-axis-label'; label.textContent = '会場 / 開催期間';
    const dates = document.createElement('div'); dates.className = 'gantt-dates';
    for (let i = 0; i < days; i++) { const date = new Date(start + i * dayMs); const span = document.createElement('span'); span.textContent = `${date.getUTCMonth() + 1}/${date.getUTCDate()}`; dates.append(span); }
    axis.append(label, dates); inner.append(axis);
    for (const event of items) {
      const row = document.createElement('div'); row.className = 'gantt-row';
      const name = document.createElement('div'); name.className = 'gantt-name';
      const link = document.createElement('a'); link.href = event.url; link.textContent = event.title.replace(/^ちいかわPOP UP STORE\s*/, '');
      const period = document.createElement('small'); period.textContent = `${event.start.replaceAll('-', '/')}〜${event.end.replaceAll('-', '/')}`; name.append(link, period);
      const track = document.createElement('div'); track.className = 'gantt-track'; track.setAttribute('aria-hidden', 'true');
      const first = Math.max(0, Math.round((Date.parse(`${event.start}T00:00:00Z`) - start) / dayMs));
      const last = Math.min(days - 1, Math.round((Date.parse(`${event.end}T00:00:00Z`) - start) / dayMs));
      const bar = document.createElement('span'); bar.className = 'gantt-bar'; bar.style.gridColumn = `${first + 1} / ${last + 2}`; track.append(bar); row.append(name, track); inner.append(row);
    }
    scroll.append(inner); content.append(scroll);
  }
}
