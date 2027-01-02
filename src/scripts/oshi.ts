import { readItem, writeItem } from './reader-storage';
const key = 'chiisoku:characters:v1';
const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-character]')];
const rows = [...document.querySelectorAll<HTMLElement>('[data-characters]')];
const feeds = document.querySelector<HTMLElement>('#oshi-feeds');
const status = document.querySelector<HTMLElement>('#oshi-status');
let selected: string[] = [];
function loadSelection() {
  selected = [];
  try { const value = JSON.parse(readItem(key) || '[]'); if (Array.isArray(value)) selected = value.filter(x => typeof x === 'string' && buttons.some(button => button.dataset.character === x)); } catch { /* use no selection */ }
  render();
}
function render() {
  window.dispatchEvent(new CustomEvent('chiisoku:characters', { detail: selected }));
  buttons.forEach(button => button.setAttribute('aria-pressed', String(selected.includes(button.dataset.character || ''))));
  if (feeds) {
    feeds.replaceChildren(...selected.map(character => {
      const link = document.createElement('a');
      link.href = `/oshi/rss/${encodeURIComponent(character)}.xml`;
      link.textContent = `${character}の新着RSS`;
      link.style.marginInlineEnd = '1em';
      return link;
    }));
    feeds.hidden = !selected.length;
  }
  let count = 0;
  rows.forEach(row => { const tags: string[] = JSON.parse(row.dataset.characters || '[]'); row.hidden = !selected.length || !selected.some(character => tags.includes(character)); if (!row.hidden) count++; });
  if (status) status.textContent = !selected.length ? 'キャラクターを選んでください。' : count ? `${selected.join('・')}に関連する記事：${count}件` : '選んだキャラクターの記事はまだありません。';
}
buttons.forEach(button => button.addEventListener('click', () => { const character = button.dataset.character; if (!character) return; selected = selected.includes(character) ? selected.filter(value => value !== character) : [...selected, character]; let saved = true; try { writeItem(key, JSON.stringify(selected)); } catch { saved = false; } render(); if (!saved && status) status.textContent += ' このブラウザでは選択を保存できません。'; }));
window.addEventListener('reader:refresh', loadSelection);
window.addEventListener('storage', event => { if (event.key === key || event.key === null) loadSelection(); });
loadSelection();
