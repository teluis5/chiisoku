import { formatClosedDates, getTicketStatus } from '../data/events';
import type { StoreEntryEvent, TimelineEvent } from '../data/clinic-store-entries';
import { clinicRange, clinicRows, periodEnded, storeSegments, type TimelineRow } from '../data/clinic-timeline';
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
const now = new Date();
const jst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
const dayMs = 86400000;
const today = Date.parse(`${jst}T00:00:00Z`);
const events = JSON.parse(root.dataset.events || '[]') as TimelineEvent[];
const fullPeriod = root.dataset.fullPeriod === 'true' && events.length > 0;
const dateMs = (date: string) => Date.parse(`${date}T00:00:00Z`);
const { start, end } = fullPeriod ? clinicRange(events, today) : { start: today - dayMs, end: today + 60 * dayMs };
const days = Math.round((end - start) / dayMs) + 1;
const dateText = (time: number) => new Date(time).toISOString().slice(0, 10);
const jstTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
const ended = (event: TimelineEvent) => fullPeriod && periodEnded(event, jst, jstTime);
if (root && rangeLabel && content && seriesChips && sortChips && count) {
  root.hidden = false;
  rangeLabel.textContent = `${fullPeriod ? '表示範囲　' : ''}${dateText(start).replaceAll('-', '/')} 〜 ${dateText(end).replaceAll('-', '/')}${fullPeriod ? '' : '（昨日から60日後まで）'}`;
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
    const historyButton = root.querySelector<HTMLButtonElement>('[data-gantt="history"]');
    const todayButton = root.querySelector<HTMLButtonElement>('[data-gantt="today"]');
    let showHistory = false;
    const shortDate = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8))}`;
    const dayIndex = (date: string) => (dateMs(date) - start) / dayMs;
    // A one-day bar can be narrower than its caption. Hide the text with the bar
    // when it passes behind the sticky store column, without changing row heights.
    const captionEnds = new Map<HTMLElement, number>();
    const saleLabels = new Map<HTMLElement, { from: number; to: number; full: string; short: string }>();
    const updateCaptions = () => {
      if (scroll.hidden || (!captionEnds.size && !saleLabels.size)) return;
      const dayWidth = dates.offsetWidth / days;
      const left = scroll.scrollLeft;
      const right = left + scroll.clientWidth - label.offsetWidth;
      for (const [caption, endColumn] of captionEnds) {
        caption.style.visibility = endColumn * dayWidth - 1 <= left ? 'hidden' : '';
      }
      // A long sale can have just one day visible next to an admission.
      for (const [text, { from, to, full, short }] of saleLabels) {
        const width = Math.min(right, to * dayWidth - 1) - Math.max(left, from * dayWidth + 1);
        const value = width >= 148 ? full : width >= 60 ? full.slice(0, 4) : width >= 30 ? short : '';
        if (text.textContent !== value) text.textContent = value;
      }
    };
    const appendSale = (event: StoreEntryEvent, track: HTMLElement, from: number, to: number) => {
      const { salesStart, salesEnd, campaign } = event.storeEntry;
      const past = !!salesEnd && salesEnd < jst;
      const product = campaign === 'dec18' ? 'トレーディング巾着ポーチ' : 'ちいかわクリニック記念商品';
      const range = salesEnd ? `${shortDate(salesStart)}〜${shortDate(salesEnd)}` : `${shortDate(salesStart)}から。終了日は未発表です`;
      const description = `${event.venueLabel}　${product}の販売期間は${range}。商品の在庫は店舗により異なります。`;
      const bar = document.createElement('button');
      bar.type = 'button';
      bar.className = 'gantt-sale-bar gantt-status-bar';
      bar.classList.toggle('is-open-ended', !salesEnd && to === days);
      bar.classList.toggle('is-ended', past);
      bar.style.gridColumn = `${from + 1} / ${to + 1}`;
      bar.setAttribute('aria-label', description);
      bar.setAttribute('aria-haspopup', 'dialog');
      const text = document.createElement('span');
      text.className = 'gantt-status-label';
      const full = past ? '販売終了' : salesEnd ? '販売期間' : '販売期間（終了日未定）';
      saleLabels.set(text, { from, to, full, short: past ? '終了' : '販売' });
      bar.append(text);
      bar.addEventListener('click', () => {
        dialogText.textContent = description;
        dialogLink.hidden = false;
        dialogLink.textContent = '販売の公式案内';
        dialogLink.href = campaign === 'dec18' ? event.url : 'https://chiikawa-info.jp/p26/chiikawaclinic/';
        dialog.showModal();
      });
      track.append(bar);
    };
    const appendStorePeriod = (event: StoreEntryEvent, name: HTMLElement, track: HTMLElement, from: number, to: number) => {
      const { scope, endTime, campaign, entryUrl, clinicPouchExcluded } = event.storeEntry;
      const past = ended(event);
      const range = event.start === event.end ? shortDate(event.start) : `${shortDate(event.start)}〜${shortDate(event.end)}`;
      const windowText = range + (endTime ? ` ${endTime}まで` : '');
      if (clinicPouchExcluded) {
        const notice = document.createElement('small');
        notice.className = 'gantt-exclusion';
        notice.textContent = '巾着は特設会場で販売';
        name.append(notice);
      }

      const release = campaign === 'dec18' ? '12/18 新商品・再販' : '12/11 クリニック第2弾';
      const note = clinicPouchExcluded ? 'クリニック巾着ポーチは特設会場で販売します。' : '予約は商品の購入を保証しません。';
      const description = `${event.venueLabel}　${release}。入店制限（${scope}）${windowText}${past ? '（終了）' : ''}。${note}`;
      const bar = document.createElement('button');
      bar.type = 'button';
      bar.className = 'gantt-store-bar gantt-status-bar';
      bar.classList.toggle('is-ended', past);
      bar.style.gridColumn = `${from + 1} / ${to + 1}`;
      bar.setAttribute('aria-label', description);
      bar.setAttribute('aria-haspopup', 'dialog');
      const barLabel = document.createElement('span');
      barLabel.className = 'gantt-status-label';
      barLabel.textContent = past ? '終了' : event.start === event.end ? '制限' : '入店制限';
      barLabel.setAttribute('aria-hidden', 'true');
      bar.append(barLabel);
      bar.addEventListener('click', () => {
        dialogText.textContent = description;
        dialogLink.hidden = false;
        dialogLink.textContent = entryUrl ? 'LINE入店チケット案内（受付終了の場合あり）' : 'ちいかわらんど公式案内';
        dialogLink.href = entryUrl || event.officialUrl || event.url;
        dialog.showModal();
      });
      const caption = document.createElement('small');
      caption.className = 'gantt-store-caption';
      caption.style.gridColumn = bar.style.gridColumn;
      captionEnds.set(caption, to);
      caption.setAttribute('aria-hidden', 'true');
      const details = document.createElement('span');
      details.textContent = scope;
      if (endTime) {
        const until = event.start === event.end ? '' : '最終日';
        details.append(document.createElement('br'), `${until}${endTime}まで`);
      }
      caption.append(details);
      track.append(bar, caption);
    };

    const renderRow = (timelineRow: TimelineRow) => {
      const { event, periods } = timelineRow;
      const row = document.createElement('div'); row.className = 'gantt-row';
      const name = document.createElement('div'); name.className = 'gantt-name';
      const link = document.createElement('a');
      link.href = periods.find(period => !ended(period))?.url || event.url;
      const venueName = event.venueLabel || event.title.replace(/^ちいかわPOP UP STORE\s*/, '');
      link.textContent = 'storeEntry' in event ? venueName.replace(/^ちいかわらんど\s*/, '') : venueName;
      if ('storeEntry' in event) link.setAttribute('aria-label', venueName);
      const place = document.createElement('span'); place.className = 'gantt-prefecture'; place.textContent = event.prefecture || '都道府県未登録';
      if (fullPeriod || event.seriesLabel) { const chip = document.createElement('span'); chip.className = `gantt-series ${fullPeriod ? ('storeEntry' in event ? 'store-type' : 'venue-type') : ''}`; chip.textContent = fullPeriod ? ('storeEntry' in event ? 'ちいかわらんど' : '特設会場') : event.seriesLabel || ''; place.append(' ', chip); }
      name.append(place, link);
      const track = document.createElement('div'); track.className = 'gantt-track';
      dayTypes.forEach((kind, i) => { if (kind) { const shade = document.createElement('span'); shade.className = `gantt-day ${kind}`; shade.style.gridColumn = String(i + 1); shade.style.gridRow = '1 / -1'; track.append(shade); } });
      row.append(name, track);
      if ('storeEntry' in event) {
        track.classList.add('gantt-store-track');
        for (const { from, to, admission } of storeSegments(timelineRow, dayIndex, days)) {
          if (admission) appendStorePeriod(admission, name, track, from, to);
          else appendSale(event, track, from, to);
        }
        return row;
      }
      const closedText = formatClosedDates(event);
      if (!fullPeriod) {
        const period = document.createElement('small');
        const dateRange = `${event.start.replaceAll('-', '/')}〜${event.end.replaceAll('-', '/')}`;
        period.textContent = closedText ? `${dateRange}（休館：${closedText}）` : dateRange;
        name.append(period);
      } else if (closedText) {
        const closure = document.createElement('small');
        closure.textContent = `休館日　${closedText}`;
        name.append(closure);
      }
      if (ended(event)) {
        const badge = document.createElement('small');
        badge.className = 'gantt-ended';
        badge.textContent = '開催終了';
        name.append(badge);
      }
      const first = Math.max(0, dayIndex(event.start));
      const last = Math.min(days - 1, dayIndex(event.end));
      const stateFor = (date: string) => getTicketStatus(event, date);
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
      return row;
    };
    scroll.append(inner); content.append(scroll);
    const empty = document.createElement('p'); empty.className = 'gantt-empty'; empty.textContent = '条件に合う会場はありません。条件を変更してください。'; empty.hidden = true; content.append(empty);
    for (const series of [...new Set(items.map(event => event.seriesLabel).filter((label): label is string => Boolean(label) && label !== 'ちいかわ'))]) {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.value = series; button.setAttribute('aria-pressed', 'false'); button.textContent = series; seriesChips.append(button);
    }
    const jumpTo = (time: number) => {
      if (!fullPeriod || scroll.hidden) return;
      const day = Math.max(0, Math.min(days - 1, (time - start) / dayMs));
      scroll.scrollLeft = day * dates.getBoundingClientRect().width / days;
    };
    todayButton?.addEventListener('click', () => jumpTo(today));
    if (fullPeriod) {
      scroll.addEventListener('scroll', updateCaptions, { passive: true });
      // Keep the leftmost date on screen when switching between desktop and mobile widths.
      let width = dates.getBoundingClientRect().width;
      const observer = new ResizeObserver(() => {
        const next = dates.getBoundingClientRect().width;
        if (width && next && width !== next) scroll.scrollLeft *= next / width;
        width = next;
        updateCaptions();
      });
      observer.observe(dates);
      observer.observe(scroll);
    }

    const applyFilters = (focus: 'current' | 'past' | 'keep' = 'current') => {
      const selected = Array.from(seriesChips.querySelectorAll<HTMLButtonElement>('button[aria-pressed="true"]'))
        .map(button => button.dataset.value).filter(Boolean);
      const matches = items.filter(event => !selected.length || selected.includes(event.seriesLabel));
      const { rows, finished, storeCount } = fullPeriod
        ? clinicRows(matches, jst, jstTime, showHistory)
        : {
            rows: matches.map((event): TimelineRow => ({ event, periods: [], start: event.start, end: event.end, past: false })),
            finished: [],
            storeCount: 0,
          };
      if (historyButton) {
        historyButton.hidden = !finished.length;
        historyButton.setAttribute('aria-expanded', String(showHistory));
        historyButton.textContent = `終了済みを${showHistory ? '隠す' : '表示'}（${finished.length}件）`;
      }
      const byDate = sortChips.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.dataset.value === 'date';
      rows.sort((a, b) => {
        const dateOrder = a.start.localeCompare(b.start);
        const regionOrder = orderFor(a.event.prefecture) - orderFor(b.event.prefecture);
        return Number(a.past) - Number(b.past) ||
          (byDate ? dateOrder || regionOrder : regionOrder || dateOrder) || a.event.title.localeCompare(b.event.title, 'ja');
      });
      const body = document.createDocumentFragment();
      captionEnds.clear();
      saleLabels.clear();
      let lastRegion = '';
      for (const row of rows) {
        const region = `${row.past ? '終了・' : ''}${regionFor(row.event.prefecture)}`;
        if (!byDate && region !== lastRegion) {
          const heading = document.createElement('div');
          heading.className = 'gantt-region';
          const text = document.createElement('span');
          text.textContent = region;
          heading.append(text);
          body.append(heading);
          lastRegion = region;
        }
        body.append(renderRow(row));
      }
      inner.replaceChildren(axis, body);
      scroll.hidden = rows.length === 0;
      empty.hidden = rows.length !== 0;
      if (todayButton) todayButton.hidden = !rows.length || today < start || today > end;
      if (!fullPeriod) {
        count.textContent = `${rows.length}件を表示（全${items.length}件）・バーを押すと詳細を表示`;
        return;
      }
      empty.textContent = finished.length ? 'この条件の日程はすべて終了しました。「終了済みを表示」で確認できます。' : '条件に合う会場はありません。';
      const venues = rows.length - storeCount;
      const summary = [venues && `特設${venues}会場`, storeCount && `ちいかわらんど${storeCount}店舗`].filter(Boolean);
      count.textContent = rows.length ? `${summary.join('・')}　バーを押すと詳細を表示` : '';
      if (focus !== 'keep' && rows.length) {
        const firstDay = Math.min(...rows.map(row => dateMs(row.start)));
        const lastDay = Math.max(...rows.map(row => row.end ? dateMs(row.end) : end));
        const current = Math.max(firstDay, Math.min(today, lastDay));
        const past = Math.max(...finished.map(event => dateMs(event.start)));
        jumpTo(focus === 'past' && finished.length ? past : current);
        scroll.scrollTop = 0;
      }
      updateCaptions();
    };
    historyButton?.addEventListener('click', () => {
      showHistory = !showHistory;
      applyFilters(showHistory ? 'past' : 'current');
    });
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
      applyFilters('keep');
    });
    applyFilters();
  }
}
});
