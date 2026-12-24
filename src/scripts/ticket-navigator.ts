import { japanDate } from '../data/event-title';
import { outingRegionFor } from '../data/outing-regions';
import { watchChoice, matchesWatchChoice } from '../data/ticket-watch-choice.js';
import { individualStarts } from '../data/ticket-notification-times';
import { showNotificationTimes } from './ticket-notification-times';
import { createTicketPreferences } from './ticket-preferences';
import { admissionFilters, choiceHint, dateLabel, filteredVisitDay, fullDateLabel, renderResults, rowsFor, ticketSeriesKey, ticketWatchDeadline, ticketWatchLabel, type Filters, type NavigatorEvent } from '../data/ticket-navigator-view';

type SortOrder = 'near' | 'time';

const root = document.querySelector<HTMLElement>('[data-ticket-navigator]');
const payload = document.querySelector<HTMLScriptElement>('#ticket-data');
if (root && payload?.textContent) setup(root, JSON.parse(payload.textContent) as NavigatorEvent[]);

function setup(root: HTMLElement, events: NavigatorEvent[]) {
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const stickyHeader = find<HTMLElement>('.ticket-sticky-header');
  const siteHeader = document.querySelector<HTMLElement>('.site-header');
  // Keep scroll targets below both fixed sections as their heights change.
  const updateHeaderSizes = () => {
    if (!siteHeader) return;
    const style = document.documentElement.style;
    style.setProperty('--ticket-site-header', `${siteHeader.getBoundingClientRect().height}px`);
    style.setProperty('--ticket-sticky-height', `${stickyHeader.getBoundingClientRect().height}px`);
  };
  if (siteHeader) {
    updateHeaderSizes();
    const observer = new ResizeObserver(updateHeaderSizes);
    observer.observe(siteHeader);
    observer.observe(stickyHeader);
  }
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-ticket-day]')];
  const date = find<HTMLInputElement>('#ticket-date');
  const region = find<HTMLSelectElement>('#ticket-region');
  const results = find<HTMLElement>('#ticket-results');
  const admissionGroup = find<HTMLElement>('.ticket-admission-filters');
  const admissionButtons = [...admissionGroup.querySelectorAll<HTMLButtonElement>('button')];
  const only = find<HTMLInputElement>('#ticket-only');
  const title = find<HTMLHeadingElement>('#ticket-result-title');
  const count = find<HTMLElement>('#ticket-count');
  const list = find<HTMLElement>('#ticket-list');
  const empty = find<HTMLElement>('#ticket-empty');
  const clear = find<HTMLButtonElement>('#ticket-clear');
  const otherMode = find<HTMLButtonElement>('#ticket-other-mode');
  const visitPreview = find<HTMLButtonElement>('#ticket-visit-preview');
  const near = find<HTMLButtonElement>('#ticket-near');
  const timeOrder = find<HTMLButtonElement>('#ticket-time-order');
  const locationInfo = find<HTMLElement>('#ticket-location-info');
  const dialog = find<HTMLDialogElement>('#ticket-series-dialog');
  const modes = [...root.querySelectorAll<HTMLButtonElement>('[data-ticket-mode]')];
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-ticket-series]')];
  const seriesOpen = find<HTMLButtonElement>('[data-ticket-series-open]');
  const dayNames = ['今日', '明日', '明後日'];
  const addDays = (value: string, delta: number) =>
    new Date(Date.parse(value + 'T00:00:00Z') + delta * 86400000).toISOString().slice(0, 10);
  let today = japanDate();
  let filters: Filters = { day: today, mode: 'reception', admission: 'all', region: '', series: '', required: false };
  const firstDay = (mode: Filters['mode']) => mode === 'visit' ? today : events.reduce((earliest, event) => {
    if (event.end < today) return earliest;
    return event.receptions.reduce((first, item) => item.day < first ? item.day : first, earliest);
  }, today);
  const inQuickDates = (day: string) => today <= day && day <= addDays(today, 2);
  let sort: SortOrder = 'near';
  if (performance.getEntriesByType('navigation').some(entry => (entry as PerformanceNavigationTiming).type === 'back_forward')) {
    const saved = history.state?.ticketNavigator as (Filters & { sort?: SortOrder }) | undefined;
    if (saved) {
      const savedRegion = [...region.options].some(option => option.value === saved.region)
        ? saved.region : outingRegionFor(saved.region) ?? '';
      const minimum = firstDay(saved.mode);
      const admission = Object.hasOwn(admissionFilters, saved.admission) ? saved.admission : 'all';
      filters = { admission, day: saved.day >= minimum ? saved.day : today, mode: saved.mode, region: savedRegion, series: ticketSeriesKey(saved.series), required: saved.required };
      if (saved.sort === 'time') sort = 'time';
    }
  }
  let coordinates: GeolocationCoordinates | undefined;
  let locationError = '';
  let locating = false;
  let locationRequested = false;
  let locationDenied = false;
  let token = 0;
  const listNoticeSlot = find<HTMLElement>('[data-watch-notice-slot]');
  const notice = find<HTMLElement>('[data-preference-notice]');
  const retryButton = notice.querySelector<HTMLButtonElement>('[data-preference-retry]')!;
  const viewer = find<HTMLDialogElement>('[data-ticket-viewer]');
  const eventsById = new Map(events.map(event => [event.id, event]));
  const notificationSelector = 'button[data-ticket-notification]';
  let savingScope: string | undefined;
  const preferences = createTicketPreferences(updateNotificationButtons);

  function updateNotificationButtons() {
    const detail = viewer.querySelector<HTMLElement>('.ticket-watch');
    const event = detail && eventsById.get(detail.dataset.event!);
    const visit = new URLSearchParams(location.hash.slice(1)).get('visit');
    const visitDay = visit && /^\d{4}-\d{2}-\d{2}$/.test(visit) ? visit : undefined;
    const detailUntil = event && ticketWatchDeadline(event, visitDay);
    const detailEligible = !!detailUntil && detailUntil > Date.now();
    const loading = preferences.availability === 'loading' && !preferences.blocked;
    const ready = preferences.availability === 'ready' && preferences.supportsWatches && !preferences.blocked;
    const detailSlot = viewer.querySelector<HTMLElement>('[data-watch-notice-slot]');
    const slot = viewer.open && detailSlot ? detailSlot : listNoticeSlot;
    if (notice.parentElement !== slot) slot.append(notice);
    const message = preferences.notice(false);
    notice.hidden = !message || (viewer.open ? !detailEligible : !list.querySelector(notificationSelector));
    if (notice.firstElementChild!.textContent !== message) notice.firstElementChild!.textContent = message;
    retryButton.hidden = !preferences.canRetry;

    if (detail && event) {
      detail.hidden = !detailEligible || (!ready && !loading);
      const picker = detail.querySelector<HTMLElement>('[data-watch-picker]')!;
      const date = picker.querySelector('input')!;
      picker.hidden = !!visitDay || !ready;
      date.min = today > event.start ? today : event.start;
      date.max = event.end;
      const selected = visitDay || date.value;
      const available = selected && ticketWatchDeadline(event, selected) > Date.now();
      const button = detail.querySelector<HTMLButtonElement>(notificationSelector)!;
      button.dataset.watchVisit = available ? selected : '';
      const hint = detail.querySelector<HTMLElement>('[data-watch-hint]')!;
      hint.hidden = !ready;
      const times = detail.querySelector<HTMLElement>('[data-notification-times]')!;
      times.hidden = !ready || !available;
      if (available) {
        const choice = watchChoice(selected, event.applicationPeriods);
        hint.textContent = choiceHint(choice);
        const starts = individualStarts(event, event.receptions.filter(row => matchesWatchChoice(choice, row, event.applicationPeriods)));
        if (ready) showNotificationTimes(times, starts, Date.now());
      } else {
        hint.textContent = selected ? 'この日の通知受付は終了しているか、対象外です。' : '来場日を選ぶと通知予定を確認できます。';
      }
    }
    for (const button of root.querySelectorAll<HTMLButtonElement>(notificationSelector)) {
      const scope = button.dataset.ticketNotification!;
      const until = detail?.contains(button) ? detailUntil : Number(button.dataset.notificationUntil);
      button.hidden = !until || until <= Date.now() || (!ready && !loading);
      const cardTime = button.closest('article')?.querySelector<HTMLElement>('[data-card-notification-time]');
      if (cardTime) cardTime.hidden = !ready || button.hidden;
      button.toggleAttribute('data-watch-pending', loading);
      button.disabled = !ready || button.hidden || !button.dataset.watchVisit;
      button.setAttribute('aria-disabled', String(button.disabled || preferences.saving));
      button.setAttribute('aria-busy', String(savingScope === scope && preferences.saving));
      if (!ready) {
        button.removeAttribute('aria-pressed');
        button.setAttribute('aria-hidden', 'true');
        continue;
      }
      button.removeAttribute('aria-hidden');
      const source = eventsById.get(scope.slice(6))!;
      const saved = preferences.savedTickets.find(ticket => ticket.scope === scope);
      const selected = button.dataset.watchVisit;
      const choice = selected && watchChoice(selected, source.applicationPeriods);
      const on = !!choice && saved?.choice === choice;
      const hint = button.closest('[data-event]')?.querySelector<HTMLElement>('[data-watch-hint]');
      if (choice && hint) {
        const previous = !saved || on ? '' : saved.choice ? '現在の登録は' + fullDateLabel(saved.choice.slice(0, 10)) + '入場分です。' : '現在は従来の全日程通知です。';
        hint.textContent = previous + (saved && !on ? '変更後は、' : '') + choiceHint(choice);
      }
      button.setAttribute('aria-pressed', String(on));
      button.querySelector<HTMLElement>('[data-watch-label]')!.textContent = saved && !on ? 'この来場日に変更' : ticketWatchLabel(on);
    }
  }

  viewer.addEventListener('input', event => {
    if ((event.target as HTMLElement).matches('[data-watch-date]')) updateNotificationButtons();
  });
  retryButton.addEventListener('click', () => void preferences.retry());
  viewer.addEventListener('close', updateNotificationButtons);
  root.addEventListener('ticket-detail-opened', updateNotificationButtons);
  root.addEventListener('click', async event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(notificationSelector);
    if (!button || button.disabled || preferences.saving) return;
    updateNotificationButtons();
    if (button.disabled) return;
    const enabled = button.getAttribute('aria-pressed') === 'true';
    if (!enabled && Number(button.dataset.notificationUntil) <= Date.now()) {
      updateNotificationButtons();
      return;
    }
    const scope = button.dataset.ticketNotification!;
    const card = button.closest<HTMLElement>('[data-event]')!;
    const eventId = card.dataset.event;
    const feedback = card.querySelector<HTMLElement>('[data-ticket-notification-status]')!;
    feedback.textContent = '';
    savingScope = scope;
    const source = eventsById.get(eventId!)!;
    const message = await preferences.save(scope, !enabled, watchChoice(button.dataset.watchVisit, source.applicationPeriods), source.title);
    savingScope = undefined;
    if (!message) return;
    const current = card.isConnected ? card : [...list.querySelectorAll<HTMLElement>('[data-event]')].find(row =>
      row.dataset.event === eventId && [...row.querySelectorAll<HTMLButtonElement>(notificationSelector)]
        .some(control => control.dataset.ticketNotification === scope));
    const status = current?.querySelector<HTMLElement>('[data-ticket-notification-status]');
    if (status) status.textContent = message;
  });

  function paint() {
    const now = new Date();
    const latestDay = japanDate(now);
    if (latestDay !== today) {
      if (filters.day === today) filters.day = latestDay;
      today = latestDay;
    }
    const minimum = firstDay(filters.mode);
    if (filters.day < minimum) filters.day = today;
    const immediate = inQuickDates(filters.day);
    date.min = minimum;
    date.value = filters.day;
    region.value = filters.region;
    only.checked = filters.required;
    const visit = filters.mode === 'visit';
    find('#ticket-only-label').hidden = !visit;
    admissionGroup.hidden = visit;
    for (const button of admissionButtons) button.setAttribute('aria-pressed', String(button.dataset.admissionFilter === filters.admission));
    const admissionDay = filteredVisitDay(filters, today);
    for (const [index, tab] of tabs.entries()) {
      const day = immediate ? addDays(today, index) : addDays(filters.day, index - 1);
      tab.dataset.ticketDay = day;
      const active = filters.day === day;
      tab.disabled = day < minimum;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      tab.setAttribute('aria-label', (immediate ? dayNames[index] + ' ' : '') + fullDateLabel(day));
      tab.firstElementChild!.textContent = immediate ? dayNames[index] : dateLabel(day).split('(')[0];
      tab.lastElementChild!.textContent = immediate ? dateLabel(day) : new Intl.DateTimeFormat('ja-JP', { timeZone: 'UTC', weekday: 'long' }).format(new Date(day + 'T00:00:00Z'));
      if (active) results.setAttribute('aria-labelledby', tab.id);
    }
    for (const mode of modes) mode.setAttribute('aria-pressed', String(mode.dataset.ticketMode === filters.mode));
    for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.ticketSeries === filters.series));

    const origin = sort === 'near' ? coordinates : undefined;
    const result = renderResults(events, filters, today, now.getTime(), origin);
    const dateName = immediate ? dayNames[tabs.findIndex(tab => tab.dataset.ticketDay === filters.day)] : dateLabel(filters.day);
    const label = dateName + (visit ? 'の入場案内' : 'の受付予定');
    const quantity = result.count + (visit ? '件の会場案内' : '件');
    const countLabel = [label, admissionDay && admissionFilters[filters.admission], quantity].filter(Boolean).join('、');
    if (count.textContent !== countLabel) {
      title.replaceChildren(label + ' ', Object.assign(document.createElement('span'), { textContent: result.count + '件' }));
      count.textContent = countLabel;
    }
    if (listMarkup !== result.markup) {
      const focused = list.contains(document.activeElement) ? document.activeElement as HTMLElement : undefined;
      list.innerHTML = result.markup;
      updateNotificationButtons();
      if (focused) {
        const href = focused.getAttribute('href');
        const scope = focused.dataset.ticketNotification;
        const eventId = focused.closest<HTMLElement>('[data-event]')?.dataset.event;
        const selector = scope ? notificationSelector : 'a';
        const replacement = [...list.querySelectorAll<HTMLElement>(selector)].find(control =>
          control.closest<HTMLElement>('[data-event]')?.dataset.event === eventId &&
          (scope ? control.dataset.ticketNotification === scope : control.getAttribute('href') === href));
        replacement?.focus({ preventScroll: true });
      }
      listMarkup = result.markup;
    } else updateNotificationButtons();
    empty.hidden = result.count > 0;
    empty.querySelector('p')!.textContent = visit ? 'この日に該当する会場案内の掲載はありません。'
      : admissionDay ? dateLabel(filters.day) + 'の受付予定に、' + admissionFilters[filters.admission] + 'の掲載はありません。'
      : 'この日に該当する受付開始予定の掲載はありません。';
    clear.hidden = !filters.region && !filters.series && !(visit && filters.required) && !admissionDay;
    const visitCount = !visit && filters.series === 'ちいかわクリニック'
      ? rowsFor(events, { ...filters, day: admissionDay ?? filters.day, mode: 'visit' }, today).length : 0;
    const visitAction = admissionDay ? dateLabel(admissionDay) + 'の来場案内を見る' : '来場日で見る';
    const visitLabel = visitCount ? visitAction + '（' + visitCount + '会場）' : visitAction;
    otherMode.textContent = visit ? '受付日で見る' : visitLabel;
    visitPreview.hidden = !result.count || visitCount <= result.count;
    if (!visitPreview.hidden) visitPreview.textContent = visitLabel;
    near.setAttribute('aria-pressed', String(Boolean(origin)));
    timeOrder.setAttribute('aria-pressed', String(!origin));
    near.setAttribute('aria-busy', String(locating));
    const timeMessage = (visit && result.count ? '前日受付も含め、受付開始の早い順に表示しています。' : '')
      + (result.count && result.untimed ? '受付時刻が未確認の会場は最後に表示しています。' : '');
    const message = locating ? '近い順に並べるため、現在地を取得しています。' : locationError || (origin
      ? result.count && result.missing === result.count
        ? 'この一覧では距離を計算できる会場がありません。'
        : '距離は直線距離の目安です。' + (result.missing ? '距離が分からない会場は最後に表示しています。' : '')
      : timeMessage);
    if (locationInfo.textContent !== message) locationInfo.textContent = message;
    find('#ticket-location-credits').hidden = !origin || result.missing === result.count;
  }

  let listMarkup = '';
  const rememberView = () => {
    // Only retain viewing preferences in the browser entry, never the visitor location.
    history.replaceState({ ...history.state, ticketNavigator: { ...filters, sort } }, '');
  };
  const setFilters = (patch: Partial<Filters>) => {
    filters = { ...filters, ...patch };
    paint();
    rememberView();
  };
  const setHeaderFilters = (patch: Partial<Filters>) => {
    const resultsAboveHeader = results.getBoundingClientRect().top < stickyHeader.getBoundingClientRect().bottom;
    setFilters(patch);
    if (resultsAboveHeader) {
      updateHeaderSizes();
      results.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  };
  const selectDay = (day: string, keyboard = false) => {
    if (!day || day < firstDay(filters.mode)) return;
    setHeaderFilters({ day });
    if (keyboard) tabs.find(tab => tab.dataset.ticketDay === day)?.focus({ preventScroll: true });
  };
  for (const tab of tabs) tab.addEventListener('click', () => selectDay(tab.dataset.ticketDay!));
  find('.ticket-tabs').addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home') return;
    event.preventDefault();
    selectDay(event.key === 'Home' ? today : addDays(filters.day, event.key === 'ArrowLeft' ? -1 : 1), true);
  });
  let finger: { x: number; y: number } | undefined;
  const dateTabs = find('.ticket-tabs');
  dateTabs.addEventListener('touchstart', event => {
    const touch = event.touches[0];
    finger = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : undefined;
  }, { passive: true });
  dateTabs.addEventListener('touchcancel', () => { finger = undefined; });
  dateTabs.addEventListener('touchend', event => {
    if (!finger) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - finger.x;
    const dy = touch.clientY - finger.y;
    finger = undefined;
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
    if (event.cancelable) event.preventDefault();
    const forward = inQuickDates(filters.day) ? addDays(today, 3) : addDays(filters.day, 1);
    selectDay(dx < 0 ? forward : addDays(filters.day, -1));
  }, { passive: false });

  date.addEventListener('change', () => selectDay(date.value));
  date.addEventListener('click', () => { try { date.showPicker?.(); } catch { /* native date control stays available */ } });
  region.addEventListener('change', () => setHeaderFilters({ region: region.value }));
  only.addEventListener('change', () => setFilters({ required: only.checked }));
  for (const button of admissionButtons) button.addEventListener('click', () =>
    setFilters({ admission: button.dataset.admissionFilter as Filters['admission'] }));
  for (const mode of modes) mode.addEventListener('click', () => setHeaderFilters({ mode: mode.dataset.ticketMode === 'visit' ? 'visit' : 'reception' }));
  for (const chip of chips) chip.addEventListener('click', () => {
    const label = chip.dataset.ticketSeries!;
    setFilters({ series: filters.series === label ? '' : label });
    if (dialog.open) dialog.close();
    root.querySelector('.ticket-chip-scroll [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  seriesOpen.addEventListener('click', () => dialog.showModal());
  clear.addEventListener('click', () => {
    setFilters({ region: '', series: '', required: false, admission: 'all' });
    find<HTMLButtonElement>('.ticket-chip-row [data-ticket-series=""]').focus();
  });
  const switchView = () => {
    setHeaderFilters({ mode: filters.mode === 'visit' ? 'reception' : 'visit', day: filteredVisitDay(filters, today) ?? filters.day });
    modes.find(mode => mode.dataset.ticketMode === filters.mode)?.focus();
  };
  otherMode.addEventListener('click', switchView);
  visitPreview.addEventListener('click', switchView);
  function requestLocation() {
    locationRequested = true;
    locationDenied = false;
    const request = ++token;
    locationError = '';
    if (!window.isSecureContext || !navigator.geolocation) {
      locationError = 'この環境では位置情報を利用できません。地域を選んでお探しください。';
      paint();
      return;
    }
    locating = true;
    paint();
    const fail = (code?: number) => {
      if (request !== token) return;
      locating = false;
      locationDenied = code === 1;
      locationError = locationDenied
        ? ''
        : (code === 3 ? '現在地の取得に時間がかかっています。' : '現在地を取得できませんでした。') + '「近い順」から再試行するか、地域を選べます。';
      paint();
    };
    try {
      navigator.geolocation.getCurrentPosition(position => {
        if (request !== token) return;
        if (!Number.isFinite(position.coords.latitude) || !Number.isFinite(position.coords.longitude)) { fail(); return; }
        locating = false;
        coordinates = position.coords;
        paint();
      }, error => fail(error.code), { timeout: 20000, maximumAge: 120000, enableHighAccuracy: false });
    } catch {
      fail();
    }
  }
  function requestLocationOnOpen() {
    if (sort === 'near' && !locationRequested && !document.hidden) requestLocation();
  }
  near.addEventListener('click', () => {
    sort = 'near';
    rememberView();
    if (!coordinates && !locating) requestLocation();
    else paint();
  });
  timeOrder.addEventListener('click', () => {
    sort = 'time';
    token++;
    locating = false;
    locationDenied = false;
    locationError = '';
    paint();
    rememberView();
  });
  // Drop coordinates on navigation, including when history preserves the page.
  window.addEventListener('pagehide', () => {
    token++;
    coordinates = undefined;
    locating = false;
    locationRequested = false;
    locationDenied = false;
    locationError = '';
  });
  const showPage = () => {
    if (document.hidden) return;
    paint();
    requestLocationOnOpen();
  };
  window.addEventListener('pageshow', showPage);
  document.addEventListener('visibilitychange', showPage);
  function refreshAtNextTick() {
    window.setTimeout(() => {
      if (!document.hidden) paint();
      refreshAtNextTick();
    }, 15_000 - Date.now() % 15_000);
  }
  refreshAtNextTick();
  root.querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLSelectElement>('[disabled]:not([data-ticket-notification])').forEach(control => { control.disabled = false; });
  paint();
  requestLocationOnOpen();
  if (navigator.permissions) {
    void navigator.permissions.query({ name: 'geolocation' }).then(permission => {
      permission.addEventListener('change', () => {
        if (permission.state !== 'granted' && coordinates) {
          coordinates = undefined;
          locationDenied = sort === 'near' && permission.state === 'denied';
          locationError = '';
          paint();
        } else if (permission.state === 'granted' && locationDenied && sort === 'near') {
          locationRequested = false;
          requestLocationOnOpen();
        }
      });
    }).catch(() => { /* The manual location control remains available. */ });
  }
  if (events.some(event => event.watchUntil)) void preferences.start();
}
