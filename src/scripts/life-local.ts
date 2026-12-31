import { oshiCharacters } from '../data/oshi-characters';
import { japanDate } from '../data/event-title';
import type { Catalogue, Product } from '../data/life-catalog';

const prefix = 'chiisoku:life:v1:';
export const charactersKey = 'chiisoku:characters:v1';
const plansKey = 'chiisoku:event-plans:v1';
const itineraryKey = 'chiisoku:outing-plan:v1';
const groups = {
  want: ['♡ ほしい', '♥ ほしい'],
  own: ['持っている', '✓ 持っている'],
  star: ['☆ お気に入り', '★ お気に入り'],
  shop: ['お店をフォロー', '✓ フォロー中'],
};
export type Mark = keyof typeof groups;
export type Purchase = { id: string; item: string; name: string; date: string; amount: number; quantity: number; memo: string };

function stored(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function parsed(key: string) {
  try { return JSON.parse(stored(key) ?? 'null'); } catch { return null; }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch {
    feedback('保存できません。ブラウザの空き容量とサイトデータの設定をご確認ください。');
    return false;
  }
}
function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(item => typeof item === 'string') : [];
}
export const favorites = () => strings(parsed(charactersKey)).filter(name => oshiCharacters.includes(name));
export function setFavorites(names: string[]) {
  if (!write(charactersKey, JSON.stringify(names))) return false;
  window.dispatchEvent(new CustomEvent('chiisoku:characters', { detail: names }));
  return true;
}
export function plans() {
  const plan = parsed(itineraryKey);
  const ids = new Set([...strings(parsed(plansKey)), ...strings(plan?.itemIds)]);
  return { ids, date: typeof plan?.date === 'string' ? plan.date : '', itinerary: strings(plan?.itemIds) };
}
export const marked = (group: Mark, id: string) => stored(prefix + group + ':' + id) !== null;
export const markedAt = (group: Mark, id: string) => Number(stored(prefix + group + ':' + id)) || 0;
export function lastSeen() {
  const past = parsed(prefix + 'lastSeen');
  return { time: typeof past?.time === 'number' ? past.time : 0, ids: new Set(strings(past?.ids)) };
}
export function seen(time: number, ids: string[]) {
  if (lastSeen().time < time) write(prefix + 'lastSeen', JSON.stringify({time, ids}));
}
export const budgetFor = (month: string) => {
  const value = stored(prefix + 'budget:' + month);
  return value !== null && /^\d{1,9}$/.test(value) ? Number(value) : null;
};
export const setBudget = (month: string, value: string) => write(prefix + 'budget:' + month, value || null);
export const savePurchase = (purchase: Purchase) => write(prefix + 'purchase:' + purchase.id, JSON.stringify(purchase));
export const removePurchase = (id: string) => write(prefix + 'purchase:' + id, null);
export function purchases(): Purchase[] {
  let keys: string[] = [];
  try { keys = Object.keys(localStorage); } catch { return []; }
  return keys.filter(key => key.startsWith(prefix + 'purchase:')).map(parsed)
    .filter(item => item && typeof item.id === 'string' && typeof item.item === 'string'
      && typeof item.name === 'string' && typeof item.memo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
      && Number.isSafeInteger(item.amount) && item.amount >= 0 && Number.isSafeInteger(item.quantity) && item.quantity > 0)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function updateMark(group: Mark, id: string, on: boolean) {
  return write(prefix + group + ':' + id, on ? String(Date.now()) : null);
}

// Only migrate identifiers with an unambiguous successor.
function migrate(items: Product[]) {
  const current = new Set(items.map(item => item.id));
  const successors = new Map<string, string | null>();
  for (const item of items) for (const old of item.previous) {
    if (!current.has(old)) successors.set(old, successors.has(old) ? null : item.id);
  }
  for (const [old, id] of successors) {
    if (!id) continue;
    for (const group of ['want', 'own', 'star'] as const) {
      const key = prefix + group + ':';
      const stamp = stored(key + old);
      if (stamp && (marked(group, id) || write(key + id, stamp))) write(key + old, null);
    }
  }
}
let catalogue: Promise<Catalogue> | undefined;
export function getCatalogue() {
  return catalogue ??= fetch('/collection-data.json').then(async response => {
    if (!response.ok) throw new Error('catalogue');
    const data: Catalogue = await response.json();
    migrate(data.items);
    return data;
  }).catch(error => { catalogue = undefined; throw error; });
}
export function onChange(refresh: () => void) {
  window.addEventListener('life:change', refresh);
  window.addEventListener('chiisoku:characters', refresh);
  window.addEventListener('storage', event => {
    if (!event.key || event.key.startsWith(prefix) || [charactersKey, plansKey, itineraryKey].includes(event.key)) refresh();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
}

export function feedback(message: string) {
  let notice = document.querySelector<HTMLElement>('[data-life-feedback]');
  if (!notice) {
    notice = document.createElement('div');
    notice.dataset.lifeFeedback = '';
    notice.setAttribute('role', 'status');
    document.body.append(notice);
  }
  notice.textContent = message;
  clearTimeout(hideNotice);
  hideNotice = window.setTimeout(() => { notice.textContent = ''; }, 3200);
}
let hideNotice: number;
export function refreshMarks() {
  document.querySelectorAll<HTMLButtonElement>('button[data-life-mark]').forEach(button => {
    const group = button.dataset.lifeMark as Mark;
    const active = marked(group, button.dataset.id!);
    button.textContent = groups[group][Number(active)];
    button.setAttribute('aria-pressed', String(active));
  });
}

export function bindMarks() {
  refreshMarks();
  onChange(refreshMarks);
  document.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button[data-life-mark]');
    if (!button) return;
    const group = button.dataset.lifeMark as Mark;
    const id = button.dataset.id!;
    const on = !marked(group, id);
    if (!updateMark(group, id, on)) return;
    const labels = { want: 'ほしいもの', own: 'コレクション', star: 'お気に入り', shop: 'フォロー店舗' };
    feedback(labels[group] + (on ? 'に追加しました' : 'から外しました'));
    window.dispatchEvent(new CustomEvent('life:change', { detail: { group, id } }));
  });
}

export function dayRollover(refresh: () => void) {
  let day = japanDate();
  const check = () => {
    const next = japanDate();
    if (next !== day) { day = next; refresh(); }
  };
  window.setInterval(check, 60000);
  document.addEventListener('visibilitychange', check);
}
