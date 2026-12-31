import { japanDate } from '../data/event-title';
import { dayAfter, yen } from '../data/life-dates';
import { normalizeSearch } from '../data/store-stock-display';
import type { Catalogue, Product, Shop } from '../data/life-catalog';
import { dayRollover, getCatalogue, marked, onChange, refreshMarks } from './life-local';
import { action, el, fields, link, mark, plannerLink, productDetails, productHref, retry } from './life-ui';
import { inPeriod, visitLine, visitStopped } from './visit-card';

const get = (id: string) => document.getElementById(id)!;
const input = (id: string) => get(id) as HTMLInputElement;
const area = get('compare-pref') as HTMLSelectElement;
const date = input('compare-day');
const search = input('add-query');
const follow = input('compare-follow');
const all = input('compare-all');
const more = get('compare-more');

function compare(data: Catalogue) {
  const posts = new Map(data.reports.map(post => [post.id, post]));
  const ignored = new Set<string>();
  const index = data.items.map(item => ({ item, key: normalizeSearch([item.name, ...item.aliases, ...item.characters].join(' ')) }));
  const prefs = new Set(data.stores.filter(store => !store.archive).map(s => s.prefecture).filter(Boolean));
  area.append(...[...prefs].map(pref => new Option(pref, pref)));
  let limit = 8;
  function dates() {
    date.min = japanDate();
    date.max = dayAfter(date.min, 30);
    if (!date.value || !date.validity.valid) date.value = date.min;
  }
  dates();
  function suggestions() {
    const terms = search.value.trim().split(/\s+/).map(normalizeSearch).filter(Boolean);
    const target = get('add-results');
    target.replaceChildren();
    if (!terms.length) return;
    const hits = index.filter(row => !marked('want', row.item.id) && terms.every(term => row.key.includes(term)));
    for (const { item } of hits.slice(0, 6)) {
      const row = el('div', 'life-row');
      row.append(link(productHref(item), item.name), mark('want', item.id));
      target.append(row);
    }
    if (!hits.length) target.append(el('p', 'life-muted', 'まだ追加していない商品は見つかりませんでした。'));
    target.append(link('/collection/?q=' + encodeURIComponent(search.value), '図鑑で探す →'));
    refreshMarks();
  }
  function shopCard(shop: Shop, items: Product[], selected: number) {
    const node = el('article', 'life-card');
    const head = el('div', 'life-row');
    const title = el('h3');
    title.append(link(shop.path, shop.name));
    head.append(title, el('strong', 'life-state', items.length + '/' + selected + ' 品の記録'));
    node.append(head, fields(el('p','life-muted'), [shop.prefecture, shop.place]), visitLine(shop, date.value));
    let priced = 0;
    let subtotal = 0;
    const details = el('div');
    for (const item of items) {
      const listing = item.shops.find(s => s.id === shop.id)!;
      if (listing.price) { subtotal += listing.price; priced++; }
      const row = el('div', 'life-compare-item');
      row.append(link(productHref(item), item.name), productDetails(item, listing, posts));
      details.append(row);
    }
    if (priced) node.append(el('p', '', '価格判明 ' + priced + '品の小計　' + yen(subtotal)));
    const tools = el('div', 'life-actions');
    tools.append(mark('shop', shop.id), link(shop.path, 'お店の詳細', 'life-btn'));
    if (shop.outing && !visitStopped(shop.visit, date.value)) tools.append(plannerLink(shop.id, date.value));
    node.append(details, tools);
    return node;
  }
  function draw() {
    const selected = data.items.filter(item => marked('want', item.id) && !ignored.has(item.id));
    const results = get('compare-results');
    const summary = get('compare-summary');
    const past = get('past-list');
    const archive = get('past-shops');
    const stopped = get('stopped-shops') as HTMLDetailsElement;
    const delayed = get('stopped-list');
    const future = get('future-list');
    get('future-shops').hidden = true;
    future.replaceChildren();
    stopped.hidden = true;
    delayed.replaceChildren();
    results.replaceChildren();
    past.replaceChildren();
    archive.hidden = true;
    more.hidden = true;
    if (!selected.length || !date.validity.valid) {
      summary.textContent = !selected.length ? '比較するグッズを選んでください' : '来店日は今日から30日先まで選べます';
      return;
    }
    const shops = data.stores
      .filter(shop => (!area.value || area.value === shop.prefecture) && (!follow.checked || marked('shop', shop.id)));
    for (const item of selected) {
      const upcoming = new Map<string,Shop[]>();
      for (const listing of item.shops) {
        const shop = shops.find(s => s.id === listing.id);
        if (!shop || !listing.release || listing.release <= date.value || !inPeriod(shop, listing.release)) continue;
        const stores = upcoming.get(listing.release) ?? [];
        stores.push(shop);
        upcoming.set(listing.release,stores);
      }
      for (const [release, stores] of upcoming) {
        const line = el('div','life-compare-item');
        line.append(link(productHref(item),item.name), el('p','',release.replaceAll('-', '/') + ' 発売・取扱開始予定'));
        const detail = el('details');
        detail.append(el('summary','',stores.length + '店舗'));
        for (const store of stores) detail.append(el('p','',store.name));
        line.append(detail);
        if (release <= date.max) line.append(action('この日で比較', () => { date.value = release; limit = 8; draw(); }));
        future.append(line);
      }
    }
    get('future-shops').hidden = !future.childElementCount;
    const matches = shops
      .map(shop => ({shop, items: selected.filter(item => item.shops.some(row => row.id === shop.id && (!row.release || row.release <= date.value)))}))
      .filter(row => row.items.length && (!all.checked || row.items.length === selected.length))
      .sort((a,b) => b.items.length - a.items.length || Number(marked('shop', b.shop.id)) - Number(marked('shop', a.shop.id)));
    const scheduled = matches.filter(row => inPeriod(row.shop, date.value));
    const current = scheduled.filter(row => !visitStopped(row.shop.visit, date.value));
    const excluded = scheduled.filter(row => visitStopped(row.shop.visit, date.value));
    delayed.append(...excluded.map(row => shopCard(row.shop, row.items, selected.length)));
    stopped.hidden = !excluded.length;
    stopped.open = !current.length;
    summary.textContent = current.length ? selected.length + '品の比較　' + current.length + '店舗' : '条件に合うお店がありません';
    results.append(...current.slice(0, limit).map(row => shopCard(row.shop, row.items, selected.length)));
    more.hidden = current.length <= limit;
    for (const {shop, items} of matches.filter(row => !inPeriod(row.shop, date.value))) {
      const p = el('p');
      p.append(link(shop.path, shop.name), '　' + items.map(i => i.name).join('、'));
      past.append(p);
    }
    archive.hidden = !past.childElementCount;
    refreshMarks();
  }
  function refresh() {
    const choices = get('compare-choices');
    choices.replaceChildren();
    const wanted = data.items.filter(item => marked('want', item.id));
    for (const id of ignored) if (!wanted.some(item => item.id === id)) ignored.delete(id);
    if (!wanted.length) choices.append(link('/collection/', 'グッズ図鑑から「ほしい」を追加 →'));
    for (const item of wanted) {
      const label = el('label', 'life-check');
      const box = el('input');
      box.type = 'checkbox';
      box.checked = !ignored.has(item.id);
      box.onchange = () => {
        if (box.checked) ignored.delete(item.id); else ignored.add(item.id);
        limit = 8;
        draw();
      };
      label.append(box, item.name);
      choices.append(label);
    }
    suggestions();
    draw();
  }
  for (const control of [area, date, follow, all]) control.onchange = () => { limit = 8; draw(); };
  more.onclick = () => { limit += 8; draw(); };
  search.oninput = suggestions;
  onChange(refresh);
  dayRollover(() => { dates(); draw(); });
  refresh();
  get('compare').hidden = false;
}
async function load() {
  try {
    compare(await getCatalogue());
    get('compare-loading').hidden = true;
  } catch { retry(get('compare-loading'), load); }
}
void load();
