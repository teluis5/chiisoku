/** ポップアップ記事の基本形。項目は本文で扱う内容に合わせて変更できる。 */
export type EventTitleTemplate = { eventName: string; venue: string; topics?: string[] };
export function formatEventTitleBase(template: EventTitleTemplate): string {
  const topics = template.topics ?? ['整理券', 'グッズ', '購入特典'];
  const subject = `${template.eventName.trim()} ${template.venue.trim()}`;
  return topics.length ? `${subject}｜${topics.join('・')}` : subject;
}
/** 日本時間の暦日で判定。静的ページにはビルド時点の開催状況を反映する。 */
export function japanDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const part = (type: string) => parts.find(value => value.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function formatEventArticleTitle(template: EventTitleTemplate, event: { start: string; end: string }, today = japanDate()): string {
  const base = formatEventTitleBase(template);
  const dateLabel = (date: string) => `${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日`;
  if (today < event.start) return `${base}【${dateLabel(event.start)}から】`;
  const title = `${base}【${dateLabel(event.end)}まで】`;
  return today > event.end ? `【終了】${title}` : title;
}