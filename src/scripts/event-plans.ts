import { readItem, writeItem } from './reader-storage';
import { track } from './analytics';
const key = 'chiisoku:event-plans:v1';

function read(): string[] {
  try {
    const value = JSON.parse(readItem(key) || '[]');
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function setPlannerLink(control: HTMLElement) {
  const link = control.querySelector<HTMLAnchorElement>('[data-plan-next]');
  if (!link) return;
  const date = control.closest('[data-outing-date-scope]')?.querySelector<HTMLInputElement>('[data-outing-date]')?.value;
  const url = new URL(link.href);
  const selection = new URLSearchParams(url.hash.slice(1));
  if (date) selection.set('date', date);
  else selection.delete('date');
  url.hash = selection.toString();
  link.href = url.href;
}

function render() {
  const saved = read();
  document.querySelectorAll<HTMLButtonElement>('[data-plan-id], [data-event-plan]').forEach(button => {
    const active = saved.includes(button.dataset.planId || button.dataset.eventPlan || '');
    button.setAttribute('aria-pressed', String(active));
    button.textContent = active ? '♥ 行きたい' : '♡ 行きたい';
    const control = button.closest<HTMLElement>('[data-event-plan-control]');
    const actions = control?.querySelector<HTMLElement>('[data-plan-actions]');
    const message = control?.querySelector<HTMLElement>('[data-plan-message]');
    if (actions && control) {
      actions.hidden = !active;
      if (active) setPlannerLink(control);
    }
    if (!active && message) message.textContent = '';
  });
  const rows = document.querySelectorAll<HTMLElement>('[data-plan-row]');
  rows.forEach(row => { row.hidden = !saved.includes(row.dataset.planRow || ''); });
  const count = document.querySelector<HTMLElement>('[data-plan-count]');
  if (count) count.textContent = String(rows.length ? Array.from(rows).filter(row => !row.hidden).length : saved.length);
  const empty = document.querySelector<HTMLElement>('[data-plan-empty]');
  if (empty) empty.hidden = Array.from(rows).some(row => !row.hidden);
}

document.querySelectorAll<HTMLButtonElement>('[data-plan-id], [data-event-plan]').forEach(button => {
  button.addEventListener('click', () => {
    const id = button.dataset.planId || button.dataset.eventPlan;
    if (!id) return;
    const saved = read();
    const removing = saved.includes(id);
    const next = removing ? saved.filter(value => value !== id) : [...saved, id];
    try {
      writeItem(key, JSON.stringify(next));
      track(removing ? 'outing_remove' : 'outing_save');
      render();
      const control = button.closest<HTMLElement>('[data-event-plan-control]');
      if (!control) return;
      const message = control.querySelector<HTMLElement>('[data-plan-message]');
      if (message) message.textContent = removing ? '行きたいリストから外しました。' : '行きたいリストに追加しました。';
    } catch {
      alert('予定を保存できませんでした。ブラウザの保存設定をご確認ください。');
    }
  });
});

for (const scope of document.querySelectorAll('[data-outing-date-scope]')) {
  const updateLinks = () => scope.querySelectorAll<HTMLElement>('[data-event-plan-control]').forEach(setPlannerLink);
  // Reset buttons set the date value without firing a change event.
  scope.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('[data-outing-date-reset]')) updateLinks();
  });
  scope.addEventListener('change', updateLinks);
  window.addEventListener('pageshow', updateLinks);
}
window.addEventListener('reader:refresh', render);
window.addEventListener('storage', render);
render();
