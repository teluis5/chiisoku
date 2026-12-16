import { formatClosedDates, getTicketStatus, type CalendarEvent } from '../data/events';
import type { TimelineEvent } from '../data/clinic-store-entries';
import holidays from '../data/holidays.json';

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

document.querySelectorAll<HTMLElement>('.ticket-gantt').forEach(root => {
const rangeLabel = root.querySelector<HTMLElement>('[data-gantt="range"]');
const content = root.querySelector<HTMLElement>('[data-gantt="content"]');
const seriesChips = root.querySelector<HTMLElement>('[data-gantt="series-filter"]');
const sortChips = root.querySelector<HTMLElement>('[data-gantt="sort"]');
const count = root.querySelector<HTMLElement>('[data-gantt="count"]');
const jst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const dayMs = 86400000;
const today = Date.parse(`${jst}T00:00:00Z`);
const events = JSON.parse(root.dataset.events || '[]') as TimelineEvent[];
const fullPeriod = root.dataset.fullPeriod === 'true' && events.length > 0;
const dateMs = (date: string) => Date.parse(`${date}T00:00:00Z`);
const start = fullPeriod ? Math.min(...events.map(event => dateMs(event.start))) : today - dayMs;
const end = fullPeriod ? Math.max(...events.map(event => dateMs(event.end))) : today + 60 * dayMs;
const days = Math.round((end - start) / dayMs) + 1;
const dateText = (time: number) => new Date(time).toISOString().slice(0, 10);
const jstTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
const ended = (event: TimelineEvent) => fullPeriod && (event.end < jst || (event.end === jst && 'storeEntry' in event && !!event.storeEntry.endTime && jstTime >= event.storeEntry.endTime));
if (root && rangeLabel && content && seriesChips && sortChips && count) {
  root.hidden = false;
  rangeLabel.textContent = `${dateText(start).replaceAll('-', '/')} 〜 ${dateText(end).replaceAll('-', '/')}${fullPeriod ? '' : '（昨日から60日後まで）'}`;
  const items = events.filter(event => event.start <= dateText(end) && event.end >= dateText(start)).sort((a,b) => Number(ended(a)) - Number(ended(b)) || orderFor(a.prefecture) - orderFor(b.prefecture) || a.start.localeCompare(b.start) || a.title.localeCompare(b.title, 'ja'));
  if (!items.length) { const p = document.createElement('p'); p.textContent = 'この期間の会場は登録されていません。'; content.append(p); }
  else {
    const dialog = document.createElement('dialog'); dialog.className = 'gantt-status-dialog';
    const dialogText = document.createElement('p');
      const dialogLink = document.createElement('a'); dialogLink.className = 'gantt-dialog-link'; dialogLink.textContent = '整理券の詳細と通知'; dialogLink.hidden = true;
    const close = document.createElement('button'); close.type = 'button'; close.textContent = '閉じる'; close.addEventListener('click', () => dialog.close());
    dialog.append(dialogText, dialogLink, close); root.append(dialog);
    const scroll = document.createElement('div'); scroll.className = 'gantt-scroll'; scroll.tabIndex = 0; scroll.setAttribute('role', 'region'); scroll.setAttribute('aria-label', '開催期間と整理券情報。横にスクロールできます');
    const inner = document.createElement('div'); inner.className = 'gantt-inner'; inner.style.setProperty('--days', String(days));
    const axis = document.createElement('div'); axis.className = 'gantt-axis'; axis.setAttribute('aria-hidden', 'true');
    const label = document.createElement('div'); label.className = 'gantt-axis-label'; label.textContent = '会場 / 整理券';
    const dates = document.createElement('div'); dates.className = 'gantt-dates';
    const dayTypes: string[] = [];
    for (let i = 0; i < days; i++) { const date = new Date(start + i * dayMs); const weekday = date.getUTCDay(); const holiday = holidayNames[dateText(date.getTime())]; const kind = holiday || weekday === 0 ? 'holiday' : weekday === 6 ? 'saturday' : ''; const isToday = dateText(date.getTime()) === jst; dayTypes.push([kind, isToday ? 'today' : ''].filter(Boolean).join(' ')); const span = document.createElement('span'); span.className = [kind, isToday ? 'today' : ''].filter(Boolean).join(' '); span.textContent = `${date.getUTCMonth() + 1}/${date.getUTCDate()}`; const dayLabel = document.createElement('i'); dayLabel.textContent = `（${'日月火水木金土'[weekday]}）`; span.append(dayLabel); if (holiday) span.title = holiday; dates.append(span); }
    axis.append(label, dates); inner.append(axis);
    const rows: { row: HTMLElement; event: typeof items[number]; region: string }[] = [];
    const headings = new Map<string, HTMLElement>();
    let previousRegion = '';
    for (const event of items) {
      const region = `${ended(event) ? '終了・' : ''}${regionFor(event.prefecture)}`;
      if (region !== previousRegion) { const heading = document.createElement('div'); heading.className = 'gantt-region'; const text = document.createElement('span'); text.textContent = region; heading.append(text); inner.append(heading); headings.set(region, heading); previousRegion = region; }
      const row = document.createElement('div'); row.className = 'gantt-row';
      rows.push({ row, event, region });
      const name = document.createElement('div'); name.className = 'gantt-name';
      const link = document.createElement('a'); link.href = event.url; link.textContent = event.venueLabel || event.title.replace(/^ちいかわPOP UP STORE\s*/, '');
      const place = document.createElement('span'); place.className = 'gantt-prefecture'; place.textContent = event.prefecture || '都道府県未登録';
      if (fullPeriod || event.seriesLabel) { const chip = document.createElement('span'); chip.className = `gantt-series ${fullPeriod ? ('storeEntry' in event ? 'store-type' : 'venue-type') : ''}`; chip.textContent = fullPeriod ? ('storeEntry' in event ? 'ちいかわらんど' : '特設会場') : event.seriesLabel || ''; place.append(' ', chip); }
      const period = document.createElement('small');
      const closedText = formatClosedDates(event);
      const dateRange = `${event.start.replaceAll('-', '/')}〜${event.end.replaceAll('-', '/')}`;
      period.textContent = 'storeEntry' in event
        ? `入店制限 ${dateRange}${event.storeEntry.endTime ? ` ${event.storeEntry.endTime}まで` : ''}（${event.storeEntry.scope}）`
        : closedText ? `${dateRange}（休館：${closedText}）` : dateRange;
      if (ended(event)) { const badge = document.createElement('small'); badge.className = 'gantt-ended'; badge.textContent = 'storeEntry' in event ? '入店制限終了' : '開催終了'; name.append(badge); }
      name.append(place, link, period);
      if ('storeEntry' in event) {
        const sales = document.createElement('small');
        sales.textContent = event.storeEntry.campaign === 'dec18'
          ? '12/18新商品・再販' + (event.storeEntry.clinicPouchExcluded ? '・クリニック巾着は催事会場で販売' : '')
          : `記念商品販売開始 ${event.storeEntry.salesStart.replaceAll('-', '/')}・販売終了日未発表`;
        name.append(sales);
      }
      const track = document.createElement('div'); track.className = 'gantt-track';
      dayTypes.forEach((kind, i) => { if (kind) { const shade = document.createElement('span'); shade.className = `gantt-day ${kind}`; shade.style.gridColumn = String(i + 1); shade.style.gridRow = '1 / 3'; track.append(shade); } });
      const first = Math.max(0, Math.round((Date.parse(`${event.start}T00:00:00Z`) - start) / dayMs));
      const last = Math.min(days - 1, Math.round((Date.parse(`${event.end}T00:00:00Z`) - start) / dayMs));
      if ('storeEntry' in event) {
        const description = event.storeEntry.campaign === 'dec18'
          ? `${event.venueLabel || event.title}　12/18新商品・再販。 ${period.textContent}。${event.storeEntry.clinicPouchExcluded ? 'クリニック巾着ポーチは催事会場で販売します。' : '予約は商品の購入を保証しません。'}`
          : `${event.venueLabel || event.title}　${period.textContent}。記念商品販売開始 ${event.storeEntry.salesStart}。販売終了日は未発表です。`;
        const bar = document.createElement('button'); bar.type = 'button'; bar.className = 'gantt-store-bar gantt-status-bar';
        bar.style.gridColumn = `${first + 1} / ${last + 2}`; bar.style.gridRow = '1'; bar.setAttribute('aria-label', description);
        const label = document.createElement('span'); label.className = 'gantt-status-label'; label.textContent = '入店制限'; label.setAttribute('aria-hidden', 'true'); bar.append(label);
        bar.addEventListener('click', () => { dialogText.textContent = description; dialogLink.hidden = false; dialogLink.textContent = event.storeEntry.entryUrl ? 'LINE入店チケット案内（受付終了の場合あり）' : 'ちいかわらんど公式案内'; dialogLink.href = event.storeEntry.entryUrl || event.officialUrl || event.url; dialog.showModal(); });
        track.append(bar); row.append(name, track); inner.append(row); continue;
      }
      const stateFor = (date: string) => getTicketStatus(event as CalendarEvent, date);
      const stateInfo = { required: { label: '整理券：必要', short: '必要', className: 'gantt-ticket-bar' }, 'entry-required': { label: '施設入場券が必要', short: '入場券', className: 'gantt-entry-bar' }, free: { label: '整理券：不要', short: '不要', className: 'gantt-free-bar' }, closed: { label: '休館日（お休み）', short: '休館', className: 'gantt-closed-bar' }, unknown: { label: '整理券：未定', short: '未定', className: 'gantt-bar' } } as const;
      const ticketInfo = document.createElement('small'); ticketInfo.className = 'gantt-sr-only';
      const details: string[] = [];
      let runStart = first;
      let state = stateFor(dateText(start + first * dayMs));
      for (let day = first + 1; day <= last + 1; day++) {
        const next = day <= last ? stateFor(dateText(start + day * dayMs)) : null;
        if (next !== state) {
          const info = stateInfo[state];
          const statusAtRun = state;
          const firstDate = dateText(start + runStart * dayMs); const lastDate = dateText(start + (day - 1) * dayMs);
          const periodText = firstDate === lastDate ? firstDate : `${firstDate}〜${lastDate}`;
          const description = `${event.venueLabel || event.title}　${periodText}　${info.label}`;
          const bar = document.createElement('button'); bar.type = 'button'; bar.className = `${info.className} gantt-status-bar`; bar.style.gridColumn = `${runStart + 1} / ${day + 1}`; bar.style.gridRow = '1'; bar.setAttribute('aria-label', description); bar.addEventListener('click', () => { dialogText.textContent = description; dialogLink.hidden = statusAtRun !== 'required' && statusAtRun !== 'entry-required'; dialogLink.textContent = statusAtRun === 'entry-required' ? '施設の参加案内' : '整理券の詳細と通知'; if (statusAtRun === 'required' || statusAtRun === 'entry-required') dialogLink.href = `/tickets/${event.id}/`; dialog.showModal(); });
          const label = document.createElement('span'); label.className = 'gantt-status-label'; label.textContent = info.short; label.setAttribute('aria-hidden', 'true'); bar.append(label); track.append(bar);
          if (state === 'required' || state === 'entry-required') {
            const linkArea = document.createElement('span');
            linkArea.className = 'gantt-detail-area';
            linkArea.style.gridColumn = `${runStart + 1} / ${day + 1}`;
            linkArea.style.gridRow = '2';
            const ticketLink = document.createElement('a');
            ticketLink.className = 'gantt-detail-link';
            ticketLink.href = `/tickets/${event.id}/`;
            ticketLink.textContent = state === 'entry-required' ? '入場案内' : day - runStart <= 2 ? '詳細' : '整理券の詳細と通知';
            ticketLink.setAttribute('aria-label', state === 'entry-required' ? `${event.venueLabel || event.title}の施設入場案内` : `${event.venueLabel || event.title}の整理券の詳細と通知`);
            linkArea.append(ticketLink);
            track.append(linkArea);
          }
          details.push(`${info.label} ${dateText(start + runStart * dayMs)}〜${dateText(start + (day - 1) * dayMs)}`);
          if (next) { runStart = day; state = next; }
        }
      }
      ticketInfo.textContent = details.join('、'); name.append(ticketInfo);
      row.append(name, track); inner.append(row);
    }
    scroll.append(inner); content.append(scroll);
    const empty = document.createElement('p'); empty.className = 'gantt-empty'; empty.textContent = '条件に合う会場はありません。条件を変更してください。'; empty.hidden = true; content.append(empty);
    for (const series of [...new Set(rows.map(item => item.event.seriesLabel).filter((label): label is string => Boolean(label) && label !== 'ちいかわ'))]) {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.value = series; button.setAttribute('aria-pressed', 'false'); button.textContent = series; seriesChips.append(button);
    }
    const applyFilters = () => {
      const selectedSeries = Array.from(seriesChips.querySelectorAll<HTMLButtonElement>('button[aria-pressed="true"][data-value]:not([data-value=""])')).map(button => button.dataset.value);
      let visible = 0;
      const visibleRegions = new Set<string>();
      for (const item of rows) {
        const event = item.event;
        const matches = selectedSeries.length === 0 || selectedSeries.includes(event.seriesLabel);
        item.row.hidden = !matches;
        if (matches) { visible++; visibleRegions.add(item.region); }
      }
      const byDate = sortChips.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.dataset.value === 'date';
      const sorted = [...rows].sort((a, b) => Number(ended(a.event)) - Number(ended(b.event)) || (byDate ? a.event.start.localeCompare(b.event.start) || orderFor(a.event.prefecture) - orderFor(b.event.prefecture) || a.event.title.localeCompare(b.event.title, 'ja') : orderFor(a.event.prefecture) - orderFor(b.event.prefecture) || a.event.start.localeCompare(b.event.start) || a.event.title.localeCompare(b.event.title, 'ja')));
      let lastRegion = '';
      for (const item of sorted) {
        if (!byDate && item.region !== lastRegion) { const heading = headings.get(item.region); if (heading) { heading.hidden = !visibleRegions.has(item.region); inner.append(heading); } lastRegion = item.region; }
        inner.append(item.row);
      }
      if (byDate) for (const heading of headings.values()) heading.hidden = true;
      scroll.hidden = visible === 0; empty.hidden = visible !== 0;
      count.textContent = `${visible}件を表示（全${items.length}件）・バーを押すと詳細を表示`;
    };
    seriesChips.addEventListener('click', event => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-value]');
      if (!button || !seriesChips.contains(button)) return;
      const all = seriesChips.querySelector<HTMLButtonElement>('button[data-value=""]');
      if (!button.dataset.value) seriesChips.querySelectorAll<HTMLButtonElement>('button[data-value]:not([data-value=""])').forEach(item => item.setAttribute('aria-pressed', 'false'));
      else button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
      const any = Boolean(seriesChips.querySelector('button[aria-pressed="true"][data-value]:not([data-value=""])'));
      all?.setAttribute('aria-pressed', String(!any));
      applyFilters();
    });
    sortChips.addEventListener('click', event => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-value]');
      if (!button || !sortChips.contains(button)) return;
      sortChips.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      applyFilters();
    });
    applyFilters();
  }
}
});
