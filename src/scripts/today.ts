import { japanDate } from '../data/event-title';
import type { Activity } from '../data/life-activity';
import { dayAfter, shortDate } from '../data/life-dates';
import { dayRollover } from './life-local';
import { el, fields, link, retry } from './life-ui';
import { articleItem, changeItem, getActivity, list, receptionItem } from './activity-ui';

const get = (id: string) => document.getElementById('daily-' + id)!;
function calendarItem(item: Activity['calendar'][number]) {
  const li = el('li');
  const end = item.end !== item.start ? '〜' + shortDate(item.end) : '';
  const closed = item.closed?.includes(japanDate()) ? '本日休業' : '';
  li.append(fields(el('small', 'life-muted'), [shortDate(item.start) + end, item.type, item.prefecture, item.place, closed]),
    el('br'), link(item.url, item.name));
  return li;
}
function draw(data: Activity) {
  const today = japanDate();
  const yesterday = dayAfter(today, -1);
  const tomorrow = dayAfter(today);
  const tickets = data.receptionDays.find(row => row.day === today)?.receptions;
  const releases = data.calendar.filter(e => e.type !== 'イベント' && e.start === today);
  const openings = data.calendar.filter(e => e.type === 'イベント' && e.start === today && !e.closed?.includes(today));
  const ending = data.calendar.filter(e => e.type === 'イベント' && e.start <= today && today <= e.end && e.end <= dayAfter(today, 2))
    .sort((a,b) => a.end.localeCompare(b.end));
  const posts = data.changes.filter(row => row.at.slice(0,10) >= yesterday && Date.parse(row.at) <= Date.now());
  const articles = data.articles.filter(row => row.updated >= yesterday && row.updated <= today);
  get('date').textContent = today.replaceAll('-', '/') + '（日本時間）' + (today !== data.today ? '　' + shortDate(data.today) + '時点の掲載予定' : '');
  const counts = [
    ['receptions', '整理券受付', tickets?.length], ['releases', '発売・予約', releases.length],
    ['openings', '開幕', openings.length], ['closing', '終了間近', ending.length],
    ['changes', '店舗等の告知', posts.length], ['updates', '記事更新', articles.length],
  ] as const;
  get('counts').replaceChildren(...counts.map(([id, title, count]) => {
    const a = link('#' + id, title);
    a.append(el('b', '', count === undefined ? '未確認' : count + '件'));
    return a;
  }));
  list(get('tickets'), tickets ?? [], receptionItem, tickets ? '本日分の受付予定の掲載はありません。' : '直近の受付予定は整理券ナビをご確認ください。');
  list(get('releases'), releases, calendarItem, '本日発売・予約開始の掲載はありません。');
  list(get('openings'), openings, calendarItem, '本日開幕の掲載はありません。');
  list(get('closing'), ending, calendarItem, '終了間近の掲載はありません。');
  list(get('changes'), posts, changeItem, '昨日からの告知はまだ掲載されていません。');
  list(get('articles'), articles, articleItem, '昨日からの新着・更新記事はありません。');
  const next = data.calendar.filter(e => e.start === tomorrow && !e.closed?.includes(tomorrow));
  list(get('tomorrow'), next, calendarItem, '明日始まるイベント・発売予定の掲載はありません。');
  const tomorrowRows = data.receptionDays.find(row => row.day === tomorrow)?.receptions;
  if (tomorrowRows?.length) {
    const details = el('details');
    const rows = el('div');
    details.append(el('summary', '', '明日の整理券受付 ' + tomorrowRows.length + '件'), rows);
    list(rows, tomorrowRows, receptionItem, '');
    get('tomorrow').append(details);
  }
}
async function load() {
  get('body').hidden = true;
  get('wait').hidden = false;
  try {
    draw(await getActivity());
    get('body').hidden = false;
    get('wait').hidden = true;
  } catch { retry(get('wait'), load); }
}
dayRollover(load);
void load();
