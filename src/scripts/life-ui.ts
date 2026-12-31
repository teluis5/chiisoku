import { marked, type Mark } from './life-local';
import { reportLabel, momentLabel, yen } from '../data/life-dates';
import { japanDate } from '../data/event-title';
import { matchHistory } from '../data/store-stock-display';
import type { Product, ShopProduct, Report } from '../data/life-catalog';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
export function link(href: string, label: string, cls = '') {
  const a = el('a', cls, label);
  a.href = href;
  if (href.startsWith('https://')) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  return a;
}
// Separate labels so the existing language switcher can translate each field
// independently, without changing the values used for filtering.
export function fields(node: HTMLElement, values: (string | undefined | false)[], separator = '　') {
  for (const word of values) if (word) {
    if (node.childNodes.length) node.append(separator);
    node.append(el('span','',word));
  }
  return node;
}
export function action(label: string, handler: () => void, cls = 'life-btn') {
  const button = el('button', cls, label);
  button.type = 'button';
  button.addEventListener('click', handler);
  return button;
}
export function mark(group: Mark, id: string) {
  const button = el('button', 'life-btn');
  button.type = 'button';
  button.dataset.lifeMark = group;
  button.dataset.id = id;
  button.setAttribute('aria-pressed', String(marked(group, id)));
  return button;
}
export const productHref = (item: Product) => '/stock/items/#' + item.id;
export function plannerLink(id: string, date?: string) {
  const params = new URLSearchParams({ outing: id });
  if (date) params.set('date', date);
  return link('/planner/#' + params, '計画に追加', 'life-btn');
}

export function productDetails(item: Product, listing: ShopProduct, posts: Map<string, Report>, character = '') {
  const box = el('div', 'life-listing');
  const upcoming = listing.release && listing.release > japanDate();
  const info = [listing.exclusive && '店舗限定', listing.price && '発表時 ' + yen(listing.price),
    listing.release && listing.release.replaceAll('-', '/') + (upcoming ? ' 発売・取扱開始予定' : ' 発売・取扱開始')].filter(Boolean);
  if (info.length) box.append(fields(el('p','life-muted'),info));
  if (listing.detail) box.append(el('p','life-muted',listing.detail));
  if (listing.source) box.append(link(listing.source, '商品情報の出典 ↗', 'life-muted'));
  const reports = listing.reports.filter(row => matchHistory(row.variant, character));
  for (const row of reports) {
    const post = posts.get(row.id);
    if (!post) continue;
    const line = el('p', 'life-post');
    if (row.variant !== item.name) line.append(el('span', '', row.variant));
    line.append(el('b', 'life-state ' + post.status, reportLabel(post)),
      link(post.sourceUrl, momentLabel(post.reportedAt) + ' 投稿 ↗'));
    box.append(line);
  }
  if (!reports.length && !upcoming) box.append(el('p', 'life-muted',
    character ? '該当キャラクターの在庫告知は未確認' : '取扱記録あり・在庫告知は未確認'));
  return box;
}

export function retry(root: HTMLElement, load: () => void) {
  root.replaceChildren(el('p', '', '情報を読み込めませんでした。通信環境をご確認ください。'),
    action('もう一度読み込む', load));
}
