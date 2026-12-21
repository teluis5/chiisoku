const pageSize = 3;
const filterKeys = ['series', 'place', 'sort', 'all'] as const;

function readCatalogQuery() {
  return new URLSearchParams(window.location.search);
}

export function mountReleaseCatalog(root: HTMLElement) {
  const list = root.querySelector<HTMLElement>('#release-products');
  const count = root.querySelector<HTMLElement>('[data-result-count]');
  const sort = root.querySelector<HTMLSelectElement>('[data-release-sort]');
  const more = root.querySelector<HTMLButtonElement>('[data-release-more]');
  const empty = root.querySelector<HTMLElement>('[data-release-empty]');
  const clearSeries = root.querySelector<HTMLButtonElement>('[data-series-clear]');
  const clearAll = root.querySelector<HTMLButtonElement>('[data-clear-filters]');
  if (!list || !count || !sort || !more || !empty || !clearSeries || !clearAll) return;

  const seriesButtons = [...root.querySelectorAll<HTMLButtonElement>('button[data-series]')];
  const channelButtons = [...root.querySelectorAll<HTMLButtonElement>('button[data-channel]')];
  const groups = [...list.querySelectorAll<HTMLElement>('[data-group]')].map(element => ({
    element,
    id: element.dataset.group!,
    grid: element.querySelector('ul')!,
    cards: [...element.querySelectorAll<HTMLLIElement>('[data-product]')].map(row => ({
      row,
      details: row.querySelector('details')!,
      date: row.dataset.releaseDate!,
      channels: row.dataset.saleChannels!.split(' '),
    })),
  }));
  let series = '';
  let place = '';
  let showAll = false;
  let oldest = false;

  function restoreFilters() {
    const query = readCatalogQuery();
    series = seriesButtons.find(button => button.dataset.series === query.get('series'))?.dataset.series ?? '';
    place = channelButtons.find(button => button.dataset.channel === query.get('place'))?.dataset.channel ?? '';
    oldest = query.get('sort') === 'oldest';
    showAll = query.get('all') === '1';
  }

  function saveFilters() {
    const url = new URL(window.location.href);
    if (groups.some(group => group.cards.some(card => card.details.id === url.hash.slice(1)))) url.hash = '';
    const values = [series, place, oldest ? 'oldest' : '', showAll ? '1' : ''];
    filterKeys.forEach((key, index) => {
      if (values[index]) url.searchParams.set(key, values[index]);
      else url.searchParams.delete(key);
    });
    history.replaceState(history.state, '', url);
  }

  function refresh() {
    for (const button of seriesButtons) button.setAttribute('aria-pressed', String(button.dataset.series === series));
    for (const button of channelButtons) button.setAttribute('aria-pressed', String(button.dataset.channel === place));
    clearSeries!.hidden = !series;
    sort!.value = oldest ? 'oldest' : 'newest';

    const compare = (a: { date: string }, b: { date: string }) =>
      oldest ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
    const ordered = groups.map(group => {
      const cards = group.cards.filter(card => (!series || group.id === series) && (!place || card.channels.includes(place))).sort(compare);
      for (const card of group.cards) {
        card.row.hidden = !cards.includes(card);
        if (card.row.hidden) card.details.open = false;
      }
      for (const card of cards) group.grid.append(card.row);
      group.element.hidden = cards.length === 0;
      return { ...group, cards, date: cards[0]?.date ?? '' };
    }).filter(group => group.cards.length).sort(compare);
    ordered.forEach((group, index) => {
      group.element.hidden = !showAll && index >= pageSize;
      list!.append(group.element);
    });
    count!.textContent = ordered.length + 'シリーズ・' + ordered.flatMap(group => group.cards).length + '商品';
    empty!.hidden = ordered.length > 0;
    more!.hidden = showAll || ordered.length <= pageSize;
    if (!more!.hidden) more!.textContent = '残りの' + (ordered.length - pageSize) + 'シリーズを見る';
    return ordered;
  }

  function applyFilters() {
    showAll = false;
    saveFilters();
    refresh();
  }

  for (const button of seriesButtons) {
    button.addEventListener('click', () => {
      series = series === button.dataset.series ? '' : button.dataset.series ?? '';
      applyFilters();
    });
  }
  for (const button of channelButtons) {
    button.addEventListener('click', () => {
      place = button.dataset.channel ?? '';
      applyFilters();
    });
  }
  clearSeries.addEventListener('click', () => {
    const selected = seriesButtons.find(button => button.dataset.series === series);
    series = '';
    applyFilters();
    selected?.focus();
  });
  clearAll.addEventListener('click', () => {
    series = '';
    place = '';
    applyFilters();
    channelButtons[0]?.focus();
  });
  sort.addEventListener('change', () => {
    oldest = sort.value === 'oldest';
    applyFilters();
  });
  more.addEventListener('click', () => {
    showAll = true;
    saveFilters();
    refresh()[pageSize]?.cards[0]?.details.querySelector('summary')?.focus();
  });
  function restoreView() {
    restoreFilters();
    const id = location.hash.slice(1);
    const group = groups.find(group => group.cards.some(card => card.details.id === id));
    const target = group?.cards.find(card => card.details.id === id);
    if (group && target) {
      series = group.id;
      if (!target.channels.includes(place)) place = '';
      target.details.open = true;
    }
    refresh();
    target?.details.scrollIntoView({ block: 'start' });
  }
  window.addEventListener('popstate', restoreView);
  window.addEventListener('hashchange', restoreView);
  restoreView();
  for (const control of root.querySelectorAll<HTMLElement>('.release-series, .release-channels, [data-sort-control]')) {
    control.hidden = false;
  }
}
