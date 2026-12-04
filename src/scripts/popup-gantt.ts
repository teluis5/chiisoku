import { events } from '../data/events';
import { news } from '../data/news';
import holidays from '../data/holidays.json';
import ticketReminders from '../data/ticket-reminders.json';

const regions = [
  ['北海道・東北', '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'],
  ['関東', '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県'],
  ['中部', '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県'],
  ['近畿', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'],
  ['中国', '鳥取県', '島根県', '岡山県', '広島県', '山口県'],
  ['四国', '徳島県', '香川県', '愛媛県', '高知県'],
  ['九州・沖縄', '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県'],
  ['海外', '台湾'],
];
const prefectures = regions.flatMap(region => region.slice(1));
const regionFor = (prefecture?: string) => regions.find(region => region.slice(1).includes(prefecture || ''))?.[0] || '地域未登録';
const orderFor = (prefecture?: string) => { const index = prefectures.indexOf(prefecture || ''); return index < 0 ? prefectures.length : index; };
const holidayNames: Record<string, string> = holidays;

const root = document.querySelector<HTMLElement>('#popup-gantt');
const rangeLabel = document.querySelector<HTMLElement>('#gantt-range');
const content = document.querySelector<HTMLElement>('#gantt-content');
const statusChips = document.querySelector<HTMLElement>('#gantt-status');
const seriesChips = document.querySelector<HTMLElement>('#gantt-series-filter');
const sortSelect = document.querySelector<HTMLSelectElement>('#gantt-sort');
const count = document.querySelector<HTMLElement>('#gantt-count');
const jst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const dayMs = 86400000;
const today = Date.parse(`${jst}T00:00:00Z`);
const start = today - dayMs;
const end = today + 90 * dayMs;
const days = Math.round((end - start) / dayMs) + 1;
const dateText = (time: number) => new Date(time).toISOString().slice(0, 10);
const popupIds = new Set(news.filter(item => item.category === 'ポップアップ').map(item => item.slug));
const remindersById = new Map(ticketReminders.map(reminder => [reminder.id, reminder]));
if (root && rangeLabel && content && statusChips && seriesChips && sortSelect && count) {
  root.hidden = false;
  rangeLabel.textContent = `${dateText(start).replaceAll('-', '/')} 〜 ${dateText(end).replaceAll('-', '/')}（昨日から90日後まで）`;
  const items = events.filter(event => event.category === 'イベント' && (popupIds.has(event.id) || /POP\s*UP\s*STORE/i.test(event.title)) && event.start <= dateText(end) && event.end >= dateText(start)).sort((a,b) => orderFor(a.prefecture) - orderFor(b.prefecture) || a.start.localeCompare(b.start) || a.title.localeCompare(b.title, 'ja'));
  if (!items.length) { const p = document.createElement('p'); p.textContent = 'この期間のポップアップは登録されていません。'; content.append(p); }
  else {
    const scroll = document.createElement('div'); scroll.className = 'gantt-scroll'; scroll.tabIndex = 0; scroll.setAttribute('role', 'region'); scroll.setAttribute('aria-label', 'ポップアップ開催期間。横にスクロールできます');
    const inner = document.createElement('div'); inner.className = 'gantt-inner'; inner.style.setProperty('--days', String(days));
    const axis = document.createElement('div'); axis.className = 'gantt-axis'; axis.setAttribute('aria-hidden', 'true');
    const label = document.createElement('div'); label.className = 'gantt-axis-label'; label.textContent = '会場 / 開催期間';
    const dates = document.createElement('div'); dates.className = 'gantt-dates';
    const dayTypes: string[] = [];
    for (let i = 0; i < days; i++) { const date = new Date(start + i * dayMs); const weekday = date.getUTCDay(); const holiday = holidayNames[dateText(date.getTime())]; const kind = holiday || weekday === 0 ? 'holiday' : weekday === 6 ? 'saturday' : ''; const isToday = dateText(date.getTime()) === jst; dayTypes.push([kind, isToday ? 'today' : ''].filter(Boolean).join(' ')); const span = document.createElement('span'); span.className = [kind, isToday ? 'today' : ''].filter(Boolean).join(' '); span.textContent = `${date.getUTCMonth() + 1}/${date.getUTCDate()}`; const dayLabel = document.createElement('i'); dayLabel.textContent = `（${'日月火水木金土'[weekday]}）`; span.append(dayLabel); if (isToday) { const todayLabel = document.createElement('b'); todayLabel.textContent = '今日'; span.append(todayLabel); } if (holiday) span.title = holiday; dates.append(span); }
    axis.append(label, dates); inner.append(axis);
    const rows: { row: HTMLElement; event: typeof items[number]; region: string }[] = [];
    const headings = new Map<string, HTMLElement>();
    let previousRegion = '';
    for (const event of items) {
      const region = regionFor(event.prefecture);
      if (region !== previousRegion) { const heading = document.createElement('div'); heading.className = 'gantt-region'; const text = document.createElement('span'); text.textContent = region; heading.append(text); inner.append(heading); headings.set(region, heading); previousRegion = region; }
      const row = document.createElement('div'); row.className = 'gantt-row';
      rows.push({ row, event, region });
      const name = document.createElement('div'); name.className = 'gantt-name';
      const link = document.createElement('a'); link.href = event.url; link.textContent = event.venueLabel || event.title.replace(/^ちいかわPOP UP STORE\s*/, '');
      const place = document.createElement('span'); place.className = 'gantt-prefecture'; place.textContent = event.prefecture || '都道府県未登録';
      if (event.seriesLabel) { const chip = document.createElement('span'); chip.className = 'gantt-series'; chip.textContent = event.seriesLabel; place.append(' ', chip); }
      const period = document.createElement('small'); period.textContent = `${event.start.replaceAll('-', '/')}〜${event.end.replaceAll('-', '/')}`; name.append(place, link, period);
      const reminder = remindersById.get(event.id);
      const ticketDetails = [
        ...(event.ticketPeriods || []).map(ticket => `要整理券：${ticket.start.replaceAll('-', '/')}〜${ticket.end.replaceAll('-', '/')}、受付案内：${ticket.applicationHint || reminder?.description || '受付時刻未確認'}`),
        ...(event.ticketNotRequiredPeriods || []).map(ticket => `整理券不要：${ticket.start.replaceAll('-', '/')}〜${ticket.end.replaceAll('-', '/')}`),
        ...(event.ticketNotRequiredPlannedPeriods || []).map(ticket => `整理券不要予定：${ticket.start.replaceAll('-', '/')}〜${ticket.end.replaceAll('-', '/')}`),
      ];
      const ticketInfo = document.createElement('small'); ticketInfo.className = ticketDetails.length ? 'gantt-sr-only' : 'gantt-ticket-info'; ticketInfo.textContent = ticketDetails.length ? ticketDetails.join('、') : '整理券：未定'; name.append(ticketInfo);
      const track = document.createElement('div'); track.className = 'gantt-track';
      dayTypes.forEach((kind, i) => { if (kind) { const shade = document.createElement('span'); shade.className = `gantt-day ${kind}`; shade.style.gridColumn = String(i + 1); shade.style.gridRow = '1 / 3'; track.append(shade); } });
      const first = Math.max(0, Math.round((Date.parse(`${event.start}T00:00:00Z`) - start) / dayMs));
      const last = Math.min(days - 1, Math.round((Date.parse(`${event.end}T00:00:00Z`) - start) / dayMs));
      const knownPeriods = [...(event.ticketPeriods || []), ...(event.ticketNotRequiredPeriods || []), ...(event.ticketNotRequiredPlannedPeriods || [])];
      let unknownFirst: number | null = null;
      for (let day = first; day <= last + 1; day++) {
        const date = dateText(start + day * dayMs);
        const unknown = day <= last && !knownPeriods.some(period => period.start <= date && date <= period.end);
        if (unknown && unknownFirst === null) unknownFirst = day;
        if (!unknown && unknownFirst !== null) {
          const bar = document.createElement('span'); bar.className = 'gantt-bar gantt-status-bar'; bar.style.gridColumn = `${unknownFirst + 1} / ${day + 1}`; bar.style.gridRow = '1';
          const label = document.createElement('span'); label.className = 'gantt-status-label'; label.textContent = '未定'; bar.append(label); track.append(bar); unknownFirst = null;
        }
      }
      if (reminder && reminder.lastReminderDate >= jst) {
        const reminderLink = document.createElement('a');
        reminderLink.className = 'gantt-reminder-link';
        reminderLink.href = `/notifications/#reminder-${encodeURIComponent(reminder.id)}`;
        reminderLink.textContent = '整理券の通知設定';
        reminderLink.setAttribute('aria-label', `${event.venueLabel || event.title}の整理券の通知設定`);
        reminderLink.style.gridColumn = `${first + 1} / ${last + 2}`;
        reminderLink.style.gridRow = '2';
        track.append(reminderLink);
      }
      for (const ticket of event.ticketPeriods || []) {
        if (ticket.end < dateText(start) || ticket.start > dateText(end)) continue;
        const ticketFirst = Math.max(0, Math.round((Date.parse(`${ticket.start}T00:00:00Z`) - start) / dayMs));
        const ticketLast = Math.min(days - 1, Math.round((Date.parse(`${ticket.end}T00:00:00Z`) - start) / dayMs));
        const ticketBar = document.createElement('span'); ticketBar.className = 'gantt-ticket-bar'; ticketBar.style.gridColumn = `${ticketFirst + 1} / ${ticketLast + 2}`; ticketBar.style.gridRow = '1';
        const ticketLabel = document.createElement('span'); ticketLabel.className = 'gantt-ticket-label'; ticketLabel.textContent = '要整理券'; ticketLabel.setAttribute('aria-hidden', 'true'); ticketBar.append(ticketLabel); track.append(ticketBar);
      }
      for (const { ticket, planned } of [...(event.ticketNotRequiredPeriods || []).map(ticket => ({ ticket, planned: false })), ...(event.ticketNotRequiredPlannedPeriods || []).map(ticket => ({ ticket, planned: true }))]) {
        if (ticket.end < dateText(start) || ticket.start > dateText(end)) continue;
        const firstDay = Math.max(0, Math.round((Date.parse(`${ticket.start}T00:00:00Z`) - start) / dayMs));
        const lastDay = Math.min(days - 1, Math.round((Date.parse(`${ticket.end}T00:00:00Z`) - start) / dayMs));
        const freeBar = document.createElement('span'); freeBar.className = `gantt-free-bar gantt-status-bar${planned ? ' planned' : ''}`; freeBar.style.gridColumn = `${firstDay + 1} / ${lastDay + 2}`; freeBar.style.gridRow = '1';
        const freeLabel = document.createElement('span'); freeLabel.className = 'gantt-status-label'; freeLabel.textContent = planned ? '整理券不要予定' : '整理券不要'; freeLabel.setAttribute('aria-hidden', 'true'); freeBar.append(freeLabel); track.append(freeBar);
      }
      row.append(name, track); inner.append(row);
    }
    scroll.append(inner); content.append(scroll);
    const empty = document.createElement('p'); empty.className = 'gantt-empty'; empty.textContent = '条件に合う会場はありません。条件を変更してください。'; empty.hidden = true; content.append(empty);
    for (const series of [...new Set(rows.map(item => item.event.seriesLabel || 'ちいかわ'))]) {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.value = series; button.setAttribute('aria-pressed', 'false'); button.textContent = series; seriesChips.append(button);
    }
    const applyFilters = () => {
      const selectedStatus = statusChips.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.dataset.value || '';
      const selectedSeries = seriesChips.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.dataset.value || '';
      let visible = 0;
      const visibleRegions = new Set<string>();
      for (const item of rows) {
        const event = item.event;
        const status = event.start > jst ? 'upcoming' : event.end < jst ? 'ended' : 'open';
        const matches = (!selectedStatus || status === selectedStatus) && (!selectedSeries || (event.seriesLabel || 'ちいかわ') === selectedSeries);
        item.row.hidden = !matches;
        if (matches) { visible++; visibleRegions.add(item.region); }
      }
      const byDate = sortSelect.value === 'date';
      const sorted = [...rows].sort((a, b) => byDate ? a.event.start.localeCompare(b.event.start) || orderFor(a.event.prefecture) - orderFor(b.event.prefecture) || a.event.title.localeCompare(b.event.title, 'ja') : orderFor(a.event.prefecture) - orderFor(b.event.prefecture) || a.event.start.localeCompare(b.event.start) || a.event.title.localeCompare(b.event.title, 'ja'));
      let lastRegion = '';
      for (const item of sorted) {
        if (!byDate && item.region !== lastRegion) { const heading = headings.get(item.region); if (heading) { heading.hidden = !visibleRegions.has(item.region); inner.append(heading); } lastRegion = item.region; }
        inner.append(item.row);
      }
      if (byDate) for (const heading of headings.values()) heading.hidden = true;
      scroll.hidden = visible === 0; empty.hidden = visible !== 0;
      count.textContent = `${visible}件を表示（対象期間の全${items.length}件）`;
    };
    for (const group of [statusChips, seriesChips]) group.addEventListener('click', event => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-value]');
      if (!button || !group.contains(button)) return;
      group.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      applyFilters();
    });
    sortSelect.addEventListener('change', applyFilters);
    applyFilters();
  }
}
