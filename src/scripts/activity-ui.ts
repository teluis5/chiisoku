import type { Activity, Change, ReceptionRow } from '../data/life-activity';
import { momentLabel, reportLabel, shortDate } from '../data/life-dates';
import { action, el, fields, link } from './life-ui';

export async function getActivity(): Promise<Activity> {
  const response = await fetch('/activity.json');
  if (!response.ok) throw new Error('activity');
  return response.json();
}

export function list<T>(root: HTMLElement, rows: T[], render: (row: T) => HTMLElement, empty: string, limit = 5) {
  root.replaceChildren();
  if (rows.length === 0) {
    root.append(el('p', 'life-muted', empty));
    return;
  }
  const ul = el('ul', 'life-list');
  let shown = 0;
  const more = action('続きを見る', () => append(), 'life-text');
  function append() {
    const batch = rows.slice(shown, shown + limit);
    ul.append(...batch.map(render));
    shown += batch.length;
    more.hidden = shown >= rows.length;
    more.textContent = 'さらに表示（残り' + (rows.length - shown) + '件）';
  }
  append();
  root.append(ul, more);
}

export function receptionItem(row: ReceptionRow) {
  const li = el('li');
  const params = new URLSearchParams({event: row.id});
  if (row.visit && (!row.visitEnd || row.visitEnd === row.visit)) params.set('visit', row.visit);
  const ended = row.deadline && Date.parse(row.deadline) <= Date.now();
  const opening = row.at ? shortDate(row.opens) + ' ' + row.at + '〜'
    : row.minutesBeforeEntry ? '入場の' + row.minutesBeforeEntry + '分前' : shortDate(row.opens) + ' 時刻未確認';
  const date = row.visit && (shortDate(row.visit) + (row.visitEnd && row.visit !== row.visitEnd ? '〜' + shortDate(row.visitEnd) : '') + ' 入場分');
  li.append(el('b', 'life-state', ended ? '締切時刻を経過' : opening),
    el('span', '', '　' + [row.label, row.conditional && '条件あり'].filter(Boolean).join('・')),
    el('br'), link('/tickets/#' + params, row.title));
  const venue = row.venue && !row.title.includes(row.venue) ? row.venue : '';
  const details = [row.prefecture, venue, date, row.slot, row.deadline && '締切 ' + momentLabel(row.deadline), row.note];
  li.append(fields(el('p','life-muted'), details, ' ／ '));
  return li;
}

export function changeItem(row: Change) {
  const li = el('li');
  const head = el('div', 'life-post');
  head.append(link(row.source, momentLabel(row.at) + ' 投稿 ↗'));
  if (row.status) head.append(el('b', 'life-state ' + row.status, reportLabel({status: row.status, restockDate: row.restockDate})));
  li.append(head, link(row.href, row.name), el('p', '', row.subject));
  return li;
}
export function articleItem(row: Activity['articles'][number]) {
  const li = el('li');
  li.append(el('small', 'life-muted', row.updated.replaceAll('-', '/') + (row.updated > row.date ? ' 更新' : ' 公開')),
    el('br'), link(row.url, row.title));
  return li;
}
