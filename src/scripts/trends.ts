import type { Trends } from '../data/life-trends';
import { groupCounts, mid, summarizeStops, weekday } from '../data/life-stats';
import { momentLabel, reportLabel, shortDate } from '../data/life-dates';
import { el, link, retry } from './life-ui';
import { list } from './activity-ui';

const get = (id: string) => document.getElementById(id)!;
const select = (id: string) => get(id) as HTMLSelectElement;
const shop = select('trend-shop');
const character = select('trend-character');
const status = select('trend-status');
const endShop = select('stop-shop');
const day = select('stop-day');
const weekdays = [...'日月火水木金土'];
function bars(id: string, labels: string[], values: number[]) {
  const max = Math.max(...values, 1);
  get(id).replaceChildren(...labels.map((label, index) => {
    const row = el('div', 'trend-bar');
    const meter = el('meter');
    meter.setAttribute('aria-label', label);
    meter.max = max;
    meter.value = values[index];
    row.append(el('span', '', label), meter, el('span', '', values[index] + '件'));
    return row;
  }));
}
function mount(data: Trends) {
  const stores = new Map(data.shops.map(s => [s.id,s]));
  const reports = new Map(data.posts.map(row => [row.id,row]));
  function storeLink(id: string) {
    const store = stores.get(id)!;
    return link(store.href,store.name);
  }
  for (const s of data.shops) {
    if (data.posts.some(row => row.shop === s.id)) shop.append(new Option(s.name,s.id));
    if (data.stops.some(row => row.shop === s.id)) endShop.append(new Option(s.name,s.id));
  }
  function draw() {
    const matches = (row: {shop:string; characters:string[]}) =>
      (!shop.value || row.shop === shop.value) && (!character.value || row.characters.includes(character.value));
    const filtered = data.posts.filter(row => matches(row) && (!status.value || row.status === status.value));
    const pairs = data.pairs.filter(row => matches(row) && (!status.value || reports.get(row.to)?.status === status.value))
      .sort((a,b) => reports.get(b.to)!.at.localeCompare(reports.get(a.to)!.at));
    const totals = el('div','life-zones');
    const restocks = pairs.filter(p => p.restocked);
    const sold = pairs.filter(p => !p.restocked);
    for (const [name,value] of [
      ['告知', filtered.length + '件'],
      ['品切れ→再入荷 ' + restocks.length + '例', restocks.length ? '中央値 ' + mid(restocks.map(p => p.days)) + '日' : '—'],
      ['再入荷→品切れ ' + sold.length + '例', sold.length ? '中央値 ' + mid(sold.map(p => p.days)) + '日' : '—'],
    ]) {
      const div = el('div','',name);
      div.append(el('b','',value));
      totals.append(div);
    }
    get('trend-total').replaceChildren(totals);
    bars('trend-week', weekdays.map(s => s + '曜'), weekdays.map((_,i) => filtered.filter(row => weekday(row.at) === i).length));
    const hours = [0,6,9,12,15,18,21,24];
    bars('trend-hours', hours.slice(0,-1).map((h,i) => h + '〜' + (hours[i+1] - 1) + '時'),
      hours.slice(0,-1).map((h,i) => filtered.filter(row => {
        const hour = Number(row.at.slice(11,13));
        return h <= hour && hour < hours[i+1];
      }).length));
    const empty = 'この条件で確認できた告知はありません。';
    list(get('trend-ranking'),groupCounts(filtered,p => p.shop), ([id, count]) => {
      const li = el('li', 'life-row');
      li.append(storeLink(id), el('b', '', count + '件'));
      return li;
    },empty);
    list(get('trend-pairs'), pairs, row => {
      const a = reports.get(row.from)!;
      const b = reports.get(row.to)!;
      const li = el('li');
      const dates = el('div', 'life-post');
      dates.append(link(a.source, shortDate(a.at) + ' ' + reportLabel(a) + ' ↗'), ' → ',
        link(b.source, shortDate(b.at) + ' ' + reportLabel(b) + ' ↗'), el('b','life-state', row.days + '日差'));
      li.append(link('/stock/items/#' + row.item, row.name), el('br'), storeLink(row.shop), dates);
      return li;
    }, '同じお店・種類で前後を照合できた例はありません。');
    list(get('trend-sources'), filtered, row => {
      const li = el('li');
      li.append(storeLink(row.shop), el('br'), link(row.source, momentLabel(row.at) + '　' + reportLabel(row) + ' ↗'));
      return li;
    },empty,10);
  }
  function stops() {
    const rows = data.stops.filter(row => (!endShop.value || row.shop === endShop.value)
      && (!day.value || weekday(row.at) === Number(day.value)));
    const summary = summarizeStops(rows);
    get('stop-summary').replaceChildren(...[
      ['終了告知',summary.count + '件'],['最も早い',summary.early],['中央値',summary.median],['最も遅い',summary.late],
    ].map(([label,value]) => {
      const div = el('div','',label);
      div.append(el('b','',value));
      return div;
    }));
    list(get('stop-list'), rows, row => {
      const li = el('li');
      const dates = el('div','life-post');
      if (row.limitedAt && row.limitedSource) dates.append(link(row.limitedSource, row.limitedAt.slice(11,16) + ' 制限告知 ↗'), ' → ');
      dates.append(link(row.source, row.at.slice(11,16) + ' 配布終了告知 ↗'));
      li.append(storeLink(row.shop), el('br'), row.at.slice(0,10).replaceAll('-', '/') + '（' + weekdays[weekday(row.at)] + '）', dates);
      return li;
    },'この条件の配布終了告知はまだありません。',8);
  }
  shop.onchange = character.onchange = status.onchange = draw;
  endShop.onchange = day.onchange = stops;
  draw();
  stops();
  get('stock-filter').hidden = false;
  get('stop-filter').hidden = false;
  if (location.hash === '#stock-filter' || location.hash === '#ticket-stops') get(location.hash.slice(1)).scrollIntoView();
}
async function load() {
  try {
    const response = await fetch('/trends-data.json');
    if (!response.ok) throw new Error('trends');
    mount(await response.json());
    get('trend-wait').hidden = true;
  } catch { retry(get('trend-wait'), load); }
}
void load();
