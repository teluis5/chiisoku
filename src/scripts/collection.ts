import { japanDate } from '../data/event-title';
import { matchHistory, normalizeSearch, searchedCharacter } from '../data/store-stock-display';
import { momentLabel, reportLabel, yen } from '../data/life-dates';
import type { Catalogue, Product, Report } from '../data/life-catalog';
import {
  budgetFor, feedback, getCatalogue, marked, onChange, purchases, refreshMarks, removePurchase,
  savePurchase, setBudget, updateMark, type Purchase,
} from './life-local';
import { action, el, fields, link, mark, productDetails, productHref, retry } from './life-ui';

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const status = byId('library-status');
const tabs = byId('library-tabs').querySelectorAll<HTMLAnchorElement>('a');
const dialog = byId<HTMLDialogElement>('receipt-dialog');
const receipt = byId<HTMLFormElement>('receipt-form');
const field = (name: string) => receipt.elements.namedItem(name) as HTMLInputElement;
const month = byId<HTMLInputElement>('book-month');
const budget = byId<HTMLInputElement>('budget');
const params = new URLSearchParams(location.search);
const view = params.get('view') || 'all';
const isBook = view === 'budget';
tabs.forEach(tab => {
  if (tab.dataset.view === view) tab.setAttribute('aria-current', 'page');
});
let editing: Pick<Product, 'id' | 'name'> | undefined;
let receiptId: string | undefined;
function openReceipt(item: Pick<Product, 'id' | 'name'>, previous?: Purchase) {
  editing = item;
  receiptId = previous?.id;
  byId('receipt-title').textContent = previous ? '購入記録を編集' : '購入を記録';
  byId('receipt-name').textContent = item.name;
  byId('custom-name').hidden = Boolean(item.id);
  byId('receipt-ownership').hidden = !item.id;
  field('title').required = !item.id;
  field('title').disabled = Boolean(item.id);
  field('title').value = item.id ? '' : item.name;
  field('date').max = japanDate();
  field('date').value = previous?.date ?? (isBook && month.value && month.value < japanDate().slice(0,7) ? month.value + '-01' : japanDate());
  field('quantity').value = String(previous?.quantity ?? 1);
  field('amount').value = previous ? String(previous.amount) : '';
  field('memo').value = previous?.memo ?? '';
  dialog.showModal();
}
byId('cancel-receipt').onclick = () => dialog.close();
byId('custom-purchase').onclick = () => openReceipt({id:'', name:''});
receipt.onsubmit = event => {
  event.preventDefault();
  if (!editing) return;
  const date = field('date').value;
  const record = {
    item: editing.id, name: editing.id ? editing.name : field('title').value.trim(), id: receiptId ?? crypto.randomUUID(),
    date, quantity: field('quantity').valueAsNumber, amount: field('amount').valueAsNumber,
    memo: field('memo').value.trim(),
  };
  if (!savePurchase(record)) {
    dialog.close();
    return;
  }
  const saved = receiptId || !editing.id || marked('own', editing.id) || updateMark('own', editing.id, true);
  dialog.close();
  month.value = date.slice(0, 7);
  window.dispatchEvent(new Event('life:change'));
  feedback(saved ? '購入記録を保存しました' : '購入記録を保存しました。所持マークの保存に失敗しました。');
};

function showBook() {
  if (!month.value || !month.checkValidity()) return;
  const records = purchases().filter(p => p.date.slice(0, 7) === month.value);
  const total = records.reduce((sum, row) => sum + row.amount, 0);
  const cap = budgetFor(month.value);
  budget.value = cap === null ? '' : String(cap);
  const metrics = [
    ['予算', cap === null ? '未設定' : yen(cap)],
    ['購入額', yen(total)],
    [cap !== null && total > cap ? '予算オーバー' : '残り', cap === null ? '—' : yen(Math.abs(cap - total))],
    ['個数', records.reduce((count, row) => count + row.quantity, 0) + '点'],
  ];
  byId('book-summary').replaceChildren(...metrics.map(([label, value]) => {
    const cell = el('div', '', label);
    cell.append(el('b', '', value));
    return cell;
  }));
  const rows = records.map(row => {
    const li = el('li');
    const label = el('h3', '', row.name);
    if (!row.item) label.translate = false;
    li.append(label, fields(el('p'), [row.date, row.quantity + '点', yen(row.amount)]));
    if (row.memo) {
      const note = el('p', 'life-muted', row.memo);
      note.translate = false;
      li.append(note);
    }
    const tools = el('div', 'life-actions');
    tools.append(action('編集', () => openReceipt({ id: row.item, name: row.name }, row)),
      action('削除', () => {
        if (confirm(row.name + ' の購入記録を削除しますか？') && removePurchase(row.id)) showBook();
      }, 'life-text'));
    li.append(tools);
    return li;
  });
  byId('receipts').replaceChildren(...rows.length ? rows : [el('li', 'life-empty', 'この月の購入記録はまだありません。')]);
}

function library(data: Catalogue) {
  const q = byId<HTMLInputElement>('library-query');
  const series = byId<HTMLSelectElement>('library-series');
  const kind = byId<HTMLSelectElement>('library-kind');
  const shop = byId<HTMLSelectElement>('library-shop');
  const character = byId<HTMLSelectElement>('library-character');
  const incomplete = byId<HTMLInputElement>('library-incomplete');
  const form = byId<HTMLFormElement>('library-form');
  const products = byId('products');
  const more = byId('library-more');
  const posts = new Map(data.reports.map(post => [post.id, post]));
  const shops = new Map(data.stores.map(store => [store.id, store]));
  const sorted = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'ja'));
  series.append(...sorted(data.items.flatMap(item => item.series)).map(name => new Option(name, name)));
  kind.append(...sorted(data.items.map(item => item.category)).map(name => new Option(name, name)));
  const available = new Set(data.items.flatMap(item => item.shops.map(row => row.id)));
  shop.append(...data.stores.filter(s => available.has(s.id)).map(s => new Option(s.name, s.id)));
  q.value = params.get('q') ?? '';
  for (const [control, key] of [[series, 'series'], [kind, 'kind'], [shop, 'shop'], [character, 'character']] as const) {
    control.value = params.get(key) ?? '';
    if (control.selectedIndex === -1) control.selectedIndex = 0;
  }
  byId<HTMLDetailsElement>('library-extra').open = [series,kind,shop,character].some(control => control.value !== '');
  const index = data.items.map(item => ({
    item, words: normalizeSearch([item.name, ...item.aliases, ...item.series, ...item.characters,
      ...item.shops.map(s => shops.get(s.id)?.name)].join(' ')),
  }));
  let limit = 24;
  function card(item: Product) {
    const node = el('article', 'life-card');
    node.dataset.product = item.id;
    const head = el('div', 'life-product-title');
    if (item.image) {
      const picture = el('div', 'life-art');
      const image = el('img');
      image.src = item.image.src;
      image.alt = '';
      image.loading = 'lazy';
      if ('x' in item.image) {
        image.style.width = '400%';
        image.style.transform = 'translate(-' + item.image.x + '%,-' + item.image.y + '%)';
      }
      picture.append(image, el('small', '', 'AI生成イメージ'));
      head.append(picture);
    }
    const heading = el('div');
    const title = el('h3');
    title.append(link(productHref(item), item.name));
    heading.append(el('small', '', [item.category, ...item.series].join(' ／ ')), title);
    head.append(heading);
    node.append(head);
    const listings = item.shops.filter(s => !shop.value || s.id === shop.value);
    const selected = character.value || searchedCharacter(q.value);
    const matches = listings.flatMap(row => row.reports.filter(event => matchHistory(event.variant, selected))
      .map(event => ({ event, post: posts.get(event.id) as Report })))
      .sort((a, b) => b.post.reportedAt.localeCompare(a.post.reportedAt));
    const latest = matches[0];
    if (latest) {
      const { post, event } = latest;
      const line = el('div', 'life-post');
      line.append(el('b', 'life-state ' + post.status, reportLabel(post)),
        el('span', '', shops.get(post.storeId)?.name),
        link(post.sourceUrl, momentLabel(post.reportedAt) + ' 投稿 ↗'));
      if (event.variant !== item.name) line.append(fields(el('span'), ['対象', event.variant]));
      node.append(line);
    } else {
      const dates = listings.flatMap(s => s.release ? [s.release] : []).sort();
      const future = dates.length === listings.length && dates[0] > japanDate();
      node.append(el('p', 'life-muted', future ? dates[0].replaceAll('-', '/') + ' 発売・取扱開始予定'
        : selected ? '該当キャラクターの在庫告知は未確認' : '取扱情報のみ・在庫告知は未確認'));
    }
    const tools = el('div', 'life-actions');
    tools.append(mark('want', item.id), mark('own', item.id), mark('star', item.id),
      action('購入を記録', () => openReceipt(item), 'life-text'));
    node.append(tools);
    const details = el('details');
    details.append(el('summary', '', '取扱記録 ' + listings.length + '店舗・発売日・価格'));
    details.ontoggle = () => {
      if (!details.open || details.childElementCount > 1) return;
      for (const row of listings) {
        const store = shops.get(row.id)!;
        const header = el('div', 'life-row listing-shop');
        header.append(link(store.path, store.name), store.archive ? el('small', '', '過去の記録') : mark('shop', store.id));
        details.append(header, productDetails(item, row, posts, selected));
      }
      details.append(link(productHref(item), '過去の告知と出典を確認 →'));
      refreshMarks();
    };
    node.append(details);
    return node;
  }
  function refresh() {
    const old = document.activeElement as HTMLElement | null;
    const parent = old?.closest<HTMLElement>('[data-product]')?.dataset.product;
    const opened = new Set([...products.querySelectorAll('details[open]')].map(d => d.parentElement!.dataset.product));
    const terms = normalizeSearchTerms(q.value);
    const all = index.filter(({ item, words }) =>
      (!character.value || item.characters.includes(character.value))
      && (!kind.value || item.category === kind.value)
      && (!series.value || item.series.includes(series.value))
      && (!shop.value || item.shops.some(row => row.id === shop.value))
      && terms.every(word => words.includes(word)));
    const owned = all.filter(({ item }) => marked('own', item.id)).length;
    byId('completion').hidden = !all.length;
    byId('completion-title').textContent = (series.value || character.value || '図鑑') + 'の収集率';
    byId('completion-text').textContent = owned + ' / ' + all.length + '品目　' + (all.length ? Math.floor(owned * 100 / all.length) : 0) + '%';
    const progress = byId<HTMLProgressElement>('progress');
    progress.max = all.length || 1;
    progress.value = owned;
    const matches = all.filter(({ item }) => (!incomplete.checked || !marked('own', item.id))
      && (view !== 'want' && view !== 'own' && view !== 'star' || marked(view, item.id)));
    const shown = matches.slice(0, limit);
    byId('library-count').textContent = matches.length + '品目のうち' + shown.length + '品目を表示';
    more.hidden = matches.length <= limit;
    products.replaceChildren(...shown.map(({ item }) => card(item)));
    if (!shown.length) {
      const empty = el('div', 'life-empty', view === 'all' ? '条件に合う商品がありません。' : 'この条件で保存された商品はありません。');
      empty.append(' ', link('/collection/', '図鑑をすべて見る'));
      products.append(empty);
    }
    refreshMarks();
    for (const row of products.querySelectorAll<HTMLElement>('[data-product]')) {
      if (opened.has(row.dataset.product)) row.querySelector('details')!.open = true;
      if (row.dataset.product === parent && old?.dataset.lifeMark) {
        row.querySelector<HTMLButtonElement>('[data-life-mark="' + old.dataset.lifeMark + '"]')?.focus({ preventScroll: true });
      }
    }
  }
  form.onsubmit = e => e.preventDefault();
  function filter() { limit = 24; refresh(); }
  form.oninput = filter;
  form.onreset = () => requestAnimationFrame(filter);
  more.onclick = () => { limit += 24; refresh(); };
  onChange(refresh);
  byId('library').hidden = false;
  refresh();
}

function normalizeSearchTerms(query: string) {
  return query.trim().split(/\s+/u).filter(Boolean).map(normalizeSearch);
}
async function load() {
  if (isBook) {
    month.value = japanDate().slice(0, 7);
    byId('account-book').hidden = false;
    month.onchange = showBook;
    byId<HTMLFormElement>('budget-form').onsubmit = event => {
      event.preventDefault();
      if (!month.reportValidity()) return;
      if (setBudget(month.value, budget.value === '' ? '' : String(budget.valueAsNumber))) { showBook(); feedback('予算を更新しました'); }
    };
    onChange(showBook);
    showBook();
  } else {
    try { library(await getCatalogue()); } catch { retry(status, load); return; }
  }
  status.hidden = true;
}
void load();
