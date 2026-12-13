import { track } from './analytics';
const key = 'chiisoku:event-plans:v1';

function read(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function render() {
  const saved = read();
  document.querySelectorAll<HTMLButtonElement>('[data-plan-id], [data-event-plan]').forEach(button => {
    const active = saved.includes(button.dataset.planId || button.dataset.eventPlan || '');
    button.setAttribute('aria-pressed', String(active));
    button.textContent = active ? '♥ 行きたい' : '♡ 行きたい';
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
    const next = saved.includes(id) ? saved.filter(value => value !== id) : [...saved, id];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      track(saved.includes(id) ? 'outing_remove' : 'outing_save');
      render();
    } catch {
      alert('予定を保存できませんでした。ブラウザの保存設定をご確認ください。');
    }
  });
});

window.addEventListener('storage', render);
render();
