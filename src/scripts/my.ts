import { japanDate } from '../data/event-title';
import { dayAfter, shortDate, yen } from '../data/life-dates';
import { productLabel } from '../data/life-stats';
import type { Catalogue } from '../data/life-catalog';
import type { Activity, Change } from '../data/life-activity';
import { budgetFor, dayRollover, favorites, feedback, getCatalogue, lastSeen, marked,
  onChange, plans, purchases, refreshMarks, seen, setFavorites } from './life-local';
import { el, link, mark, retry } from './life-ui';
import { visitLine } from './visit-card';
import { getActivity, articleItem, changeItem, list, receptionItem } from './activity-ui';
import { watchSettings } from './life-watches';

const get = (id: string) => document.getElementById('my-' + id)!;
const settings = document.getElementById('settings') as HTMLDetailsElement;
const select = get('select') as HTMLSelectElement;
const buttons = get('characters').querySelectorAll<HTMLButtonElement>('[data-oshi]');
const loadedAt = Date.now();
const { time: since, ids: known } = lastSeen();
const articleId = (row: Activity['articles'][number]) => row.id + '/' + row.updated;
function mount(data: Catalogue, activity: Activity) {
  const changeWatches = watchSettings(get('alerts'), get('result'), data);
  const validShops = data.stores.filter(s => !s.archive);
  select.append(...validShops.map(s => new Option(s.name, s.id)));
  function chooseShop() {
    get('add').replaceChildren();
    if (select.value) get('add').append(mark('shop', select.value));
    refreshMarks();
  }
  select.onchange = chooseShop;
  for (const button of buttons) button.onclick = () => {
    const name = button.dataset.oshi!;
    const previous = favorites();
    const selected = previous.includes(name) ? previous.filter(n => n !== name) : [...previous, name];
    if (setFavorites(selected)) feedback('推しの設定を保存しました');
  };
  function draw() {
    const today = japanDate();
    const month = today.slice(0, 7);
    const sum = purchases().filter(p => p.date.startsWith(month)).reduce((n,p) => n + p.amount, 0);
    const budget = budgetFor(month);
    const wanted = data.items.filter(item => marked('want', item.id));
    const owned = data.items.filter(item => marked('own', item.id));
    const starred = data.items.filter(item => marked('star', item.id));
    const shops = data.stores.filter(s => marked('shop', s.id));
    const characters = favorites();
    const saved = plans();
    const outings = activity.outings.filter(row => saved.ids.has(row.id));
    const news = activity.articles.filter(article => article.characters.some(name => characters.includes(name)));
    const matches = new Map<string, Set<string>>();
    for (const item of wanted) for (const store of item.shops) for (const row of store.reports) {
      for (const id of [row.id, ...row.older ?? []]) {
        const names = matches.get(id) ?? new Set<string>();
        names.add(productLabel(item.name, row.variant));
        matches.set(id, names);
      }
    }
    const names = new Map(data.stores.map(s => [s.id, s.name]));
    const reports: Change[] = data.reports.filter(row => matches.has(row.id)).map(row => ({
      id: row.id, shop: row.storeId, name: names.get(row.storeId)!, at: row.reportedAt,
      subject: [...matches.get(row.id)!].join('、'), status: row.status, href: row.path, source: row.sourceUrl, restockDate: row.restockDate,
    })).sort((a,b) => b.at.localeCompare(a.at));
    const shopPosts = activity.changes.filter(row => row.shop && marked('shop', row.shop));
    const cutoff = dayAfter(today, since ? -30 : -6);
    const recent = [...reports, ...shopPosts.filter(row => !matches.has(row.id))]
      .filter(row => !known.has(row.id) && row.at.slice(0,10) >= cutoff && Date.parse(row.at) <= loadedAt)
      .sort((a,b) => b.at.localeCompare(a.at));
    const articles = news.filter(row => !known.has(articleId(row)) && row.updated >= cutoff);
    const configured = Boolean(wanted.length || shops.length || characters.length);
    const stats = [
      ['/collection/?view=want','ほしい', wanted.length + '品'],
      ['/collection/?view=own','持っている',owned.length + '品'],
      ['/collection/?view=star','お気に入り',starred.length + '品'],
      ['#shops','フォロー',shops.length + '店舗'],
      ['/collection/?view=budget','今月の購入',yen(sum)],
      ['/collection/?view=budget',budget === null ? '予算' : sum > budget ? '超過' : '予算残り',budget === null ? '設定する' : yen(Math.abs(budget - sum))],
    ];
    get('counts').replaceChildren(...stats.map(([url, title, value]) => {
      const a = link(url, title);
      a.append(el('b', '', value));
      return a;
    }));
    get('since').textContent = !configured ? '推しやお店を選ぶと、自分に関係のある新着をここでまとめて確認できます。'
      : since ? '前回 ' + new Date(since).toLocaleString('ja-JP', {timeZone:'Asia/Tokyo'}) + ' から追加された告知・更新記事（直近30日分）'
      : '初回は直近7日間のお知らせを表示します。';
    list(get('new'), [...recent, ...articles], row => 'subject' in row ? changeItem(row) : articleItem(row),
      configured ? '対象の新着はありません。' : '');
    if (!configured) settings.open = true;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(characters.includes(button.dataset.oshi!))));
    get('tags').replaceChildren(...characters.map(name => link('/collection/?character=' + encodeURIComponent(name), name + 'のグッズ', 'life-btn')));
    list(get('news'), news, articleItem, characters.length ? '関連記事はまだありません。' : '推しを選ぶと関連記事が並びます。');
    list(get('want'), reports, changeItem, wanted.length ? 'この商品の店舗告知はまだ確認できていません。' : '図鑑で「ほしい」を押してみましょう。');
    get('shops').replaceChildren(...shops.map(shop => {
      const card = el('div', 'life-follow');
      const head = el('div', 'life-row');
      head.append(link(shop.path, shop.name), mark('shop', shop.id));
      card.append(head, visitLine(shop, today));
      return card;
    }));
    list(get('posts'), shopPosts, changeItem, shops.length ? '直近の店舗告知はありません。' : 'お店をフォローすると、今日の入店方法と最近の告知が並びます。', 3);
    list(get('saved'), outings, row => {
      const li = el('li');
      const visit = saved.itinerary.includes(row.id) && saved.date ? saved.date + ' 訪問予定' : row.start ? shortDate(row.start) + '〜' + shortDate(row.end!) : '保存済み';
      li.append(el('small', 'life-muted', visit + (row.end && row.end < today ? '（終了）' : '')), el('br'), link(row.href, row.title));
      return li;
    }, 'イベントやおでかけ計画を保存すると、ここに表示されます。');
    const tickets = activity.receptionDays.filter(row => row.day >= today).flatMap(row => row.receptions)
      .filter(row => saved.ids.has(row.id) || row.shop && (saved.ids.has(row.shop) || marked('shop', row.shop)));
    const seenTickets = new Set<string>();
    list(get('tickets'), tickets.filter(row => {
      const key = JSON.stringify(row);
      if (seenTickets.has(key)) return false;
      seenTickets.add(key);
      return true;
    }), receptionItem, '保存した予定・お店の直近の受付情報はありません。', 3);
    changeWatches(wanted, shops, characters);
    refreshMarks();
  }
  const reveal = () => {
    if (location.hash === '#settings') settings.open = true;
    const target = document.getElementById(location.hash.slice(1));
    if (target && get('content').contains(target)) target.scrollIntoView();
  };
  onChange(draw);
  window.addEventListener('hashchange', reveal);
  draw();
  get('content').hidden = false;
  get('wait').hidden = true;
  reveal();
  // Publication may lag the official post. Compare public identifiers as well as
  // dates to catch same-day news or a report published after the last visit.
  seen(loadedAt, [...new Set([...data.reports.map(r => r.id), ...activity.changes.map(r => r.id), ...activity.articles.map(articleId)])]);
}
async function load() {
  try { mount(...await Promise.all([getCatalogue(), getActivity()])); }
  catch { retry(get('wait'), load); }
}
dayRollover(() => location.reload());
void load();
