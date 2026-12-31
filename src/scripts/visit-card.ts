import type { Shop } from '../data/life-catalog';
import { visitRows } from '../data/store-visit-schedule';
import { shortDate } from '../data/life-dates';
import { el, link } from './life-ui';
import type { VisitPlan } from '../data/store-visit-schedule';

export function visitStopped(plan: VisitPlan, day: string) {
  return ['休業', '受付終了', '整理券終了'].includes(visitRows(plan, day)[0].method);
}

export function inPeriod(shop: Pick<Shop, 'archive' | 'openedOn' | 'endsOn'>, day: string) {
  return !shop.archive && (!shop.openedOn || shop.openedOn <= day) && (!shop.endsOn || shop.endsOn >= day);
}

export function visitLine(shop: Shop, day: string) {
  const box = el('div', 'life-post');
  if (!inPeriod(shop, day)) {
    box.append(el('strong', '', shop.archive ? '過去の記録' : '営業・開催期間外'));
    return box;
  }
  const row = visitRows(shop.visit, day)[0];
  box.append(el('span', '', shortDate(day) + 'の入店方法'),
    el('b', 'life-state ' + (row.tone === 'alert' ? 'sold-out-reported' : ''), row.method));
  if (row.reception !== '—') box.append(el('span', '', '受付　' + row.reception));
  if (row.notice) box.append(link(row.notice.url, '当日の告知 ↗'));
  return box;
}
