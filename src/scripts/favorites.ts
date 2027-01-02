import { readItem, writeItem } from './reader-storage';
import { track } from './analytics';
const key = 'chiisoku:favorites:v1';
function read(): string[] { try { const v = JSON.parse(readItem(key) || '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } }
function render() { const saved = read(); document.querySelectorAll<HTMLButtonElement>('[data-favorite]').forEach(button => { const active = saved.includes(button.dataset.favorite || ''); button.setAttribute('aria-pressed', String(active)); button.textContent = active ? '♥ 保存済み' : '♡ 保存'; }); const rows = document.querySelectorAll<HTMLElement>('[data-saved-row]'); rows.forEach(row => { row.hidden = !saved.includes(row.dataset.savedRow || ''); }); const empty = document.querySelector<HTMLElement>('#empty'); if (empty) empty.hidden = Array.from(rows).some(row => !row.hidden); }
document.querySelectorAll<HTMLButtonElement>('[data-favorite]').forEach(button => button.addEventListener('click', () => {
  const id = button.dataset.favorite;
  if (!id) return;
  const values = read();
  const remove = values.includes(id);
  try {
    writeItem(key, JSON.stringify(remove ? values.filter(x => x !== id) : [...values, id]));
    track(remove ? 'favorite_remove' : 'favorite_add');
    render();
  } catch { alert('保存できませんでした。ブラウザの保存設定を確認してください。'); }
}));
window.addEventListener('reader:refresh', render);
window.addEventListener('storage', render); render();
