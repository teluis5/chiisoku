import { readItem, writeItem } from './reader-storage';
import { track } from './analytics';
import type { TicketStatus } from '../data/events';
import { japanDate as today } from '../data/event-title';
import { straightLineDistanceKm } from '../data/distance';

const planKey = 'chiisoku:outing-plan:v1';
const savedOutingsKey = 'chiisoku:event-plans:v1';

type PlanState = {
  date: string;
  region: string;
  itemIds: string[];
  checkedTicketIds: string[];
  checkedPackingIds: string[];
  notes: string;
};

const root = document.querySelector<HTMLElement>('[data-outing-planner]');
if (root) {
  track('planner_open');
  const knownIds = new Set(Array.from(root.querySelectorAll<HTMLElement>('[data-outing-record]'), record => record.dataset.outingRecord || ''));
  const itinerary = root.querySelector<HTMLOListElement>('[data-itinerary-list]');
  // Keep detached stops available after replaceChildren(), including after an empty first visit.
  const stops = new Map(Array.from(root.querySelectorAll<HTMLElement>('[data-itinerary-row]'),
    row => [row.dataset.itineraryRow!, row] as const));
  const admission = new Map<string, { start: string; end: string; status: TicketStatus }[]>();
  root.querySelectorAll<HTMLElement>('[data-admission-periods]').forEach(card => {
    admission.set(card.dataset.outingRecord!, JSON.parse(card.dataset.admissionPeriods!));
  });
  const candidateList = root.querySelector<HTMLElement>('[data-candidate-list]');
  const dateInput = root.querySelector<HTMLInputElement>('#outing-date');
  const visitOption = root.querySelector<HTMLElement>('[data-visit-option]');
  const useVisitDate = root.querySelector<HTMLButtonElement>('[data-use-visit-date]');
  const selectedOuting = root.querySelector<HTMLElement>('[data-requested-outing]');
  const selectedOutingTitle = root.querySelector<HTMLElement>('[data-requested-title]');
  const selectedOutingStatus = root.querySelector<HTMLElement>('[data-requested-status]');
  const selectedOutingButton = root.querySelector<HTMLButtonElement>('[data-requested-add]');
  const validDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date)
    && date.slice(0, 4) !== '0000' && !isNaN(Date.parse(date)) && new Date(date).toISOString().startsWith(date);
  function readSelection() {
    // Keep the saved place and visit date in the fragment of new links.
    const selection = new URLSearchParams(location.hash.slice(1));
    const date = selection.get('date') || new URLSearchParams(location.search).get('date') || '';
    const id = selection.get('outing') || '';
    const record = knownIds.has(id)
      ? root.querySelector<HTMLElement>(`[data-outing-record="${CSS.escape(id)}"]`)
      : null;
    const todayInJapan = today();
    const nextOpen = admission.get(id)?.find(period => period.end >= todayInJapan && period.status !== 'closed');
    const nextDate = nextOpen ? (nextOpen.start > todayInJapan ? nextOpen.start : todayInJapan) : '';
    return { id, record, date: validDate(date) ? date : nextDate };
  }
  let request = readSelection();
  const regionInput = root.querySelector<HTMLSelectElement>('#outing-region');
  const searchInput = root.querySelector<HTMLInputElement>('#outing-search');
  const kindInput = root.querySelector<HTMLSelectElement>('#outing-kind');
  const notesInput = root.querySelector<HTMLTextAreaElement>('#outing-notes');
  const status = root.querySelector<HTMLElement>('[data-plan-status]');
  const emptyPlan = (): PlanState => ({ date: today(), region: '', itemIds: [], checkedTicketIds: [], checkedPackingIds: [], notes: '' });

  function readStringArray(key: string): string[] {
    try {
      const value: unknown = JSON.parse(readItem(key) || '[]');
      return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }

  function readPlan(): PlanState {
    try {
      const value: unknown = JSON.parse(readItem(planKey) || 'null');
      if (!value || typeof value !== 'object') return emptyPlan();
      const saved = value as Partial<PlanState>;
      return {
        date: typeof saved.date === 'string' && validDate(saved.date) ? saved.date : today(),
        region: typeof saved.region === 'string' ? saved.region : '',
        itemIds: Array.isArray(saved.itemIds) ? [...new Set(saved.itemIds.filter((id): id is string => typeof id === 'string' && knownIds.has(id)))] : [],
        checkedTicketIds: Array.isArray(saved.checkedTicketIds) ? saved.checkedTicketIds.filter((id): id is string => typeof id === 'string' && knownIds.has(id)) : [],
        checkedPackingIds: Array.isArray(saved.checkedPackingIds) ? saved.checkedPackingIds.filter((id): id is string => typeof id === 'string') : [],
        notes: typeof saved.notes === 'string' ? saved.notes : '',
      };
    } catch {
      return emptyPlan();
    }
  }

  let plan = readPlan();
  try {
    if (!readItem(planKey) && (request.date || request.record)) {
      if (request.date) plan.date = request.date;
      const region = request.record?.dataset.region;
      if (region && region !== '全国') plan.region = region;
    } else if (!readItem(planKey)) {
      const earliestSavedEvent = readStringArray(savedOutingsKey)
        .map(id => root.querySelector<HTMLElement>(`[data-outing-record="${CSS.escape(id)}"]`))
        .filter((record): record is HTMLElement => Boolean(record && record.dataset.kind === 'event' && record.dataset.end && record.dataset.end >= plan.date))
        .sort((a, b) => (a.dataset.start || '').localeCompare(b.dataset.start || '', 'ja'))[0];
      if (earliestSavedEvent) {
        plan.date = (earliestSavedEvent.dataset.start || '') < plan.date ? plan.date : earliestSavedEvent.dataset.start || plan.date;
        if (earliestSavedEvent.dataset.region && earliestSavedEvent.dataset.region !== '全国') plan.region = earliestSavedEvent.dataset.region;
      }
    }
  } catch { if (request.date) plan.date = request.date; }

  function save(message = 'この端末に保存しました。', action?: 'planner_add' | 'planner_remove' | 'planner_reorder', count = 1) {
    try {
      writeItem(planKey, JSON.stringify(plan));
      if (action) track(action, { item_count: count });
      if (status) status.textContent = message;
    } catch {
      if (status) status.textContent = '保存できませんでした。ブラウザの保存設定をご確認ください。';
    }
  }

  function saveAsFavorite(id: string) {
    const saved = readStringArray(savedOutingsKey);
    if (!saved.includes(id)) {
      try { writeItem(savedOutingsKey, JSON.stringify([...saved, id])); } catch { /* The itinerary still works if the separate saved list is unavailable. */ }
    }
  }

  function admissionFor(id: string) {
    return admission.get(id)?.find(period => period.start <= plan.date && plan.date <= period.end)?.status;
  }

  function showAdmission(row: HTMLElement, id: string) {
    const label = row.querySelector<HTMLElement>('[data-admission]');
    if (!label) return;
    const labels: Record<TicketStatus, string> = {
      required: '整理券・チケットの対象日です。受付方法をご確認ください。',
      'reservation-priority': '事前予約が優先されます。整理券の受付方法をご確認ください。',
      'entry-required': '施設の入場券が必要です。',
      free: '整理券は不要です。参加条件や料金は別途ご確認ください。',
      unknown: 'この日の入場方法は未確認です。会場の案内をご確認ください。',
      closed: '選んだ日は休館・休業日です。',
    };
    const status = admissionFor(id);
    const unavailable = !status || status === 'closed';
    label.textContent = status ? labels[status] : '選んだ日は開催期間外です。';
    label.classList.toggle('closed-warning', unavailable);
    const note = row.querySelector<HTMLElement>('[data-participation]');
    if (note) note.hidden = unavailable;
    const check = row.querySelector<HTMLInputElement>('[data-ticket-check]');
    if (check) {
      check.disabled = unavailable;
      check.checked = !unavailable && plan.checkedTicketIds.includes(id);
    }
  }

  function coordinate(record: HTMLElement, key: 'latitude' | 'longitude') {
    const value = record.dataset[key];
    if (!value) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  function savedIdsThatFit() {
    return [...new Set(readStringArray(savedOutingsKey))].filter(id => {
      if (!knownIds.has(id) || plan.itemIds.includes(id)) return false;
      const record = root?.querySelector<HTMLElement>(`[data-outing-record="${CSS.escape(id)}"]`);
      if (!record) return false;
      const isEvent = record.dataset.kind === 'event';
      const start = record.dataset.start || '';
      const end = record.dataset.end || '';
      const happensOnDate = !isEvent || (start <= plan.date && plan.date <= end);
      const inRegion = !plan.region || record.dataset.region === plan.region || record.dataset.region === '全国';
      return happensOnDate && inRegion && (!isEvent || admissionFor(id) !== 'closed');
    });
  }

  function selectedEventRecords() {
    return plan.itemIds
      .filter(id => admissionFor(id) && admissionFor(id) !== 'closed')
      .map(id => root?.querySelector<HTMLElement>(`[data-outing-record="${CSS.escape(id)}"]`))
      .filter((record): record is HTMLElement => Boolean(record && record.dataset.kind === 'event'));
  }

  function renderItinerary() {
    if (!itinerary) return;
    const rows = plan.itemIds
      .map(id => stops.get(id))
      .filter((row): row is HTMLElement => Boolean(row));
    itinerary.replaceChildren(...rows);
    rows.forEach((row, index) => {
      row.hidden = false;
      const number = row.querySelector<HTMLElement>('[data-stop-number]');
      if (number) number.textContent = String(index + 1);
      const up = row.querySelector<HTMLButtonElement>(`[data-move-up="${CSS.escape(row.dataset.itineraryRow || '')}"]`);
      const down = row.querySelector<HTMLButtonElement>(`[data-move-down="${CSS.escape(row.dataset.itineraryRow || '')}"]`);
      if (up) up.disabled = index === 0;
      if (down) down.disabled = index === rows.length - 1;
      showAdmission(row, row.dataset.itineraryRow!);
    });
    const count = root.querySelector<HTMLElement>('[data-itinerary-count]');
    const empty = root.querySelector<HTMLElement>('[data-itinerary-empty]');
    if (count) count.textContent = String(rows.length);
    if (empty) empty.hidden = rows.length > 0;
    const dateLabel = root.querySelector<HTMLElement>('[data-plan-date-label]');
    if (dateLabel) {
      const localDate = new Date(`${plan.date}T12:00:00+09:00`);
      dateLabel.textContent = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(localDate);
    }
  }

  function renderCandidates() {
    if (!candidateList) return;
    const search = searchInput?.value.trim().toLocaleLowerCase('ja-JP') || '';
    const region = regionInput?.value || '';
    const kind = kindInput?.value || '';
    const savedIds = readStringArray(savedOutingsKey);
    const selectedIds = new Set(plan.itemIds);
    const origin = selectedEventRecords().find(record => coordinate(record, 'latitude') !== undefined && coordinate(record, 'longitude') !== undefined);
    const originLat = origin ? coordinate(origin, 'latitude') : undefined;
    const originLon = origin ? coordinate(origin, 'longitude') : undefined;
    const rows = Array.from(candidateList.querySelectorAll<HTMLElement>('[data-outing-record]'));
    const visible: { row: HTMLElement; saved: boolean; nearby: boolean; distance?: number }[] = [];

    for (const row of rows) {
      const id = row.dataset.outingRecord || '';
      const isEvent = row.dataset.kind === 'event';
      const start = row.dataset.start || '';
      const end = row.dataset.end || '';
      const happensOnDate = !isEvent || (start <= plan.date && plan.date <= end);
      const inRegion = !region || row.dataset.region === region || row.dataset.region === '全国';
      const matches = !selectedIds.has(id)
        && happensOnDate
        && inRegion
        && (!kind || row.dataset.kind === kind)
        && (!search || (row.dataset.search || '').includes(search));
      row.hidden = !matches;
      if (matches && isEvent) showAdmission(row, id);
      const addButton = row.querySelector<HTMLButtonElement>('[data-add-outing]');
      if (addButton) addButton.disabled = isEvent && (!happensOnDate || admissionFor(id) === 'closed');
      const distanceLabel = row.querySelector<HTMLElement>('[data-distance]');
      const lat = coordinate(row, 'latitude');
      const lon = coordinate(row, 'longitude');
      const canMeasure = originLat !== undefined && originLon !== undefined && lat !== undefined && lon !== undefined;
      const distance = canMeasure ? straightLineDistanceKm(originLat, originLon, lat, lon) : undefined;
      if (distanceLabel) {
        distanceLabel.hidden = distance === undefined || row.dataset.kind !== 'shop';
        if (distance !== undefined && row.dataset.kind === 'shop') distanceLabel.textContent = distance === 0 ? '会場と同じ地図上の地点' : `会場から直線で約${distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`}`;
      }
      if (matches) visible.push({ row, saved: savedIds.includes(id), nearby: Boolean(region && row.dataset.region === region), distance });
    }

    visible.sort((a, b) => (a.row.dataset.kind === 'shop' && a.distance !== undefined ? 0 : 1) - (b.row.dataset.kind === 'shop' && b.distance !== undefined ? 0 : 1)
      || ((a.row.dataset.kind === 'shop' && a.distance !== undefined && b.row.dataset.kind === 'shop' && b.distance !== undefined) ? a.distance - b.distance : 0)
      || Number(b.nearby) - Number(a.nearby)
      || Number(b.saved) - Number(a.saved)
      || (a.row.dataset.kind === b.row.dataset.kind ? 0 : a.row.dataset.kind === 'event' ? -1 : 1)
      || (a.row.dataset.title || '').localeCompare(b.row.dataset.title || '', 'ja'));
    candidateList.append(...visible.map(item => item.row));
    const count = root?.querySelector<HTMLElement>('[data-candidate-count]');
    const empty = root?.querySelector<HTMLElement>('[data-candidate-empty]');
    if (count) count.textContent = `${visible.length}件の候補`;
    if (empty) empty.hidden = visible.length > 0;
    const addSaved = root?.querySelector<HTMLButtonElement>('[data-add-saved]');
    if (addSaved) addSaved.disabled = savedIdsThatFit().length === 0;
  }

  function render() {
    if (dateInput) dateInput.value = plan.date;
    if (visitOption) visitOption.hidden = !request.date || request.date === plan.date;
    if (useVisitDate) useVisitDate.textContent = request.date ? `${request.date.replaceAll('-', '/')}に変更` : '';
    if (regionInput) regionInput.value = plan.region;
    if (notesInput && notesInput.value !== plan.notes) notesInput.value = plan.notes;
    root?.querySelectorAll<HTMLInputElement>('[data-packing-check]').forEach(input => {
      input.checked = plan.checkedPackingIds.includes(input.dataset.packingCheck || '');
    });
    const packingCount = root?.querySelector<HTMLElement>('[data-packing-count]');
    if (packingCount) packingCount.textContent = `${plan.checkedPackingIds.length} / ${root?.querySelectorAll('[data-packing-check]').length || 0} 完了`;
    renderItinerary();
    renderCandidates();
    if (selectedOuting) selectedOuting.hidden = !request.record;
    if (request.record && selectedOutingTitle && selectedOutingStatus && selectedOutingButton) {
      const state = admissionFor(request.id);
      const dated = request.record.dataset.kind === 'event';
      const added = plan.itemIds.includes(request.id);
      selectedOutingTitle.textContent = request.record.querySelector('h3')?.textContent?.trim() ?? '';
      selectedOutingButton.disabled = added || (dated && (!state || state === 'closed'));
      selectedOutingStatus.textContent = added ? '訪問予定に追加済みです。'
        : !dated ? '' : state === 'closed' ? '選んだ日は休館・休業日です。'
        : !state ? 'この日は会期外です。日付を変更すると追加できます。' : '';
    }
  }

  function changeDate(nextDate: string) {
    if (nextDate !== plan.date) plan.checkedTicketIds = [];
    plan.date = nextDate;
    save();
    render();
  }
  dateInput?.addEventListener('change', () => changeDate(dateInput.value || today()));
  useVisitDate?.addEventListener('click', () => {
    if (request.date) changeDate(request.date);
  });
  regionInput?.addEventListener('change', () => {
    plan.region = regionInput.value;
    save();
    renderCandidates();
  });
  searchInput?.addEventListener('input', renderCandidates);
  kindInput?.addEventListener('change', renderCandidates);
  notesInput?.addEventListener('input', () => {
    plan.notes = notesInput.value;
    save('メモを保存しました。');
  });

  root.addEventListener('change', event => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.matches('[data-ticket-check]')) {
      const id = target.dataset.ticketCheck || '';
      plan.checkedTicketIds = target.checked ? [...new Set([...plan.checkedTicketIds, id])] : plan.checkedTicketIds.filter(value => value !== id);
      save();
    }
    if (target.matches('[data-packing-check]')) {
      const id = target.dataset.packingCheck || '';
      plan.checkedPackingIds = target.checked ? [...new Set([...plan.checkedPackingIds, id])] : plan.checkedPackingIds.filter(value => value !== id);
      save();
      render();
    }
  });

  root.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const addOne = target.closest<HTMLButtonElement>('[data-add-outing], [data-requested-add]');
    if (addOne) {
      const id = addOne.dataset.addOuting || request.id;
      const record = knownIds.has(id) ? root.querySelector<HTMLElement>(`[data-outing-record="${CSS.escape(id)}"]`) : null;
      const state = admissionFor(id);
      if (record && !plan.itemIds.includes(id) && (record.dataset.kind !== 'event' || (state && state !== 'closed'))) {
        plan.itemIds.push(id);
        saveAsFavorite(id);
        if (!plan.region && record?.dataset.region && record.dataset.region !== '全国') plan.region = record.dataset.region;
        save('予定に追加し、この端末に保存しました。', 'planner_add');
        render();
      }
      return;
    }
    if (target.closest('[data-add-saved]')) {
      const saved = savedIdsThatFit();
      if (saved.length) {
        plan.itemIds.push(...saved);
        save(`${saved.length}件をこの日の予定に追加しました。`, 'planner_add', saved.length);
        render();
      } else if (status) status.textContent = 'この日・地域に合う保存済みの行き先はありません。日付や地域を変更してください。';
      return;
    }
    const remove = target.closest<HTMLButtonElement>('[data-remove]');
    if (remove) {
      plan.itemIds = plan.itemIds.filter(id => id !== remove.dataset.remove);
      plan.checkedTicketIds = plan.checkedTicketIds.filter(id => id !== remove.dataset.remove);
      save('予定から外しました。「行きたい」の保存は残っています。', 'planner_remove');
      render();
      return;
    }
    const moveUp = target.closest<HTMLButtonElement>('[data-move-up]');
    const moveDown = target.closest<HTMLButtonElement>('[data-move-down]');
    if (moveUp || moveDown) {
      const id = (moveUp || moveDown)?.dataset.moveUp || (moveUp || moveDown)?.dataset.moveDown || '';
      const index = plan.itemIds.indexOf(id);
      const nextIndex = index + (moveUp ? -1 : 1);
      if (index >= 0 && nextIndex >= 0 && nextIndex < plan.itemIds.length) {
        [plan.itemIds[index], plan.itemIds[nextIndex]] = [plan.itemIds[nextIndex], plan.itemIds[index]];
        save('訪問順を保存しました。', 'planner_reorder');
        render();
      }
      return;
    }
    if (target.closest('[data-print]')) {
      window.print();
      return;
    }
    if (target.closest('[data-reset]')) {
      if (window.confirm('訪問予定、チェック、メモをリセットしますか？「行きたい」の保存は残ります。')) {
        plan = emptyPlan();
        save('計画をリセットしました。');
        render();
      }
    }
  });

  window.addEventListener('reader:refresh', () => { plan = readPlan(); render(); });
  window.addEventListener('storage', event => {
    if (event.key === planKey) plan = readPlan();
    if (event.key === planKey || event.key === savedOutingsKey) render();
  });
  window.addEventListener('hashchange', () => {
    request = readSelection();
    render();
  });

  render();
}
