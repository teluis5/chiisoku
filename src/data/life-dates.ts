import { japanDate } from './event-title';
import type { StockStatus } from './stock-reports';

export const dayAfter = (day: string, delta = 1) =>
  new Date(Date.parse(day) + delta * 86400000).toISOString().slice(0, 10);
export const shortDate = (day: string) => Number(day.slice(5, 7)) + '/' + Number(day.slice(8, 10));
export const momentLabel = (time: string) => time.slice(0, 10).replaceAll('-', '/') + ' ' + time.slice(11, 16);
export const yen = (value: number) => value.toLocaleString('ja-JP') + '円';
export function reportLabel(post: {status: StockStatus; restockDate?: string}, today = japanDate()) {
  if (post.status === 'sold-out-reported') return '品切れ告知';
  if (post.status === 'restock-confirmed') return '再入荷報告';
  if (!post.restockDate) return '再入荷の告知（日付未確認）';
  return shortDate(post.restockDate) + (post.restockDate < today ? '予定・入荷未確認' : ' 再入荷予定');
}
