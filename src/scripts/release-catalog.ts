const pageSize = 9;
const filterKeys = ['series', 'place', 'sort', 'all'] as const;

function readCatalogQuery() {
  return new URLSearchParams(window.location.search);
}

export function catalogReturnQuery() {
  const current = readCatalogQuery();
  const next = new URLSearchParams();
  for (const key of filterKeys) {
    const value = current.get(key);
    if (value) next.set(key, value);
  }
  return next.size ? `?${next}` : '';
}

export function mountReleaseCatalog(root: HTMLElement) {
  const list = root.querySelector<HTMLUListElement>('#release-products');
  const count = root.querySelector<HTMLElement>('[data-result-count]');
  const sort = root.querySelector<HTMLSelectElement>('[data-release-sort]');
  const more = root.querySelector<HTMLButtonElement>('[data-release-more]');
  const empty = root.querySelector<HTMLElement>('[data-release-empty]');
  const clearSeries = root.querySelector<HTMLButtonElement>('[data-series-clear]');
  const clearAll = root.querySelector<HTMLButtonElement>('[data-clear-filters]');
  if (!list || !count || !sort || !more || !empty || !clearSeries || !clearAll) return;

  const seriesButtons = [...root.querySelectorAll<HTMLButtonElement>('button[data-series]')];
  const channelButtons = [...root.querySelectorAll<HTMLButtonElement>('button[data-channel]')];
  const features = [...root.querySelectorAll<HTMLElement>('[data-feature]')];
  const cards = [...list.querySelectorAll<HTMLLIElement>('[data-product]')].map(element => {
    const link = element.querySelector<HTMLAnchorElement>('[data-product-link]')!;
    return {
      element,
      link,
      path: link.pathname,
      date: element.dataset.releaseDate ?? '',
      series: element.dataset.seriesId,
      channels: (element.dataset.saleChannels ?? '').split(' '),
    };
  });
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
    for (const feature of features) feature.hidden = feature.dataset.feature !== series;
    clearSeries!.hidden = !series;
    sort!.value = oldest ? 'oldest' : 'newest';

    const ordered = oldest ? [...cards].sort((a, b) => a.date.localeCompare(b.date)) : cards;
    const matches = ordered.filter(card => (!series || card.series === series) && (!place || card.channels.includes(place)));
    const visible = new Set(showAll ? matches : matches.slice(0, pageSize));
    const query = catalogReturnQuery();
    for (const card of ordered) {
      card.element.hidden = !visible.has(card);
      card.link.href = card.path + query;
      list!.append(card.element);
    }
    count!.textContent = `${matches.length}件`;
    empty!.hidden = matches.length > 0;
    more!.hidden = showAll || matches.length <= pageSize;
    if (!more!.hidden) more!.textContent = `残り${matches.length - pageSize}件を見る`;
    return matches;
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
    refresh()[pageSize]?.link.focus();
  });
  window.addEventListener('popstate', () => {
    restoreFilters();
    refresh();
  });
  restoreFilters();
  refresh();
  for (const control of root.querySelectorAll<HTMLElement>('.release-series, .release-channels, [data-sort-control]')) {
    control.hidden = false;
  }
}
