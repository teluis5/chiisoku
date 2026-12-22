type Listing = {
  title: string;
  product_url: string;
  preorder: 0 | 1;
  order_status?: string;
  restocked_at?: number | null;
};
type Change = { title: string; product_url: string; event_type: string; checked_at: number };
type Feed = {
  lastCheckedAt: number | null;
  status?: string;
  events: Change[];
  listings?: Listing[];
  truncated?: boolean;
};

const changeLabels: Record<string, string> = {
  stock: '販売再開を確認', preorder: '予約受付を確認', made_to_order: '受注商品表示を確認',
  unlisted: '一覧から非表示', listed: '確認対象に追加', available: '販売中を確認',
};
const clock = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
});
const batchSize = 12;
const maxAge = 15 * 60 * 60_000;
const isProduct = (row: Listing | Change) => typeof row?.title === 'string'
  && /^https:\/\/chiikawamarket\.jp\/products\/[\w-]+\/?$/.test(row.product_url);

// Accept hiragana, katakana, full/half-width input, and space-separated keywords.
const normalize = (text: string) => text.normalize('NFKC').toLowerCase()
  .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));

// The store name in a title is not a character match. Keep the full title for all other terms.
function matchesWord(title: string, word: string) {
  const text = word === 'ちいかわ' ? title.replace(/^(?:【[^】]+】)*ちいかわ\s+(?:アニメ『ちいかわ』\s+)?/, '') : title;
  return normalize(text).includes(word);
}

// Decorative category symbols, not product photos.
const symbols: [RegExp, string, string][] = [
  [/ぬいぐるみ|マスコット|あみぐるみ|フェルト/, 'rose', 'M6 13C-2 4 10 1 12 8Q16 7 20 8C22 1 34 4 26 13C34 33 -2 33 6 13ZM11 17v1m10-1v1m-7 2q2 3 4 0'],
  [/ケース|ポーチ|バッグ|財布|巾着/, 'sky', 'M6 11H26L28 27H4ZM11 14V9a5 5 0 0110 0v5M14 20h4'],
  [/ペン|ライナー|ステッカー|ノート|消しゴム|シール|筆記/, 'mint', 'M6 20L21 5Q23 3 25 5L27 7Q29 9 27 11L12 26L4 28ZM6 20L12 26M18 8L24 14M15 17L10 22'],
  [/マグ|カップ|コップ|ボトル|ランチ|お弁当|食器/, 'honey', 'M5 11H23V19Q23 26 14 26Q5 26 5 19ZM23 12C31 10 31 21 23 20M12 7Q9 5 12 3M18 7Q15 5 18 3'],
  [/キーホルダー|チャーム|ストラップ|アクセ|お守り/, 'rose', 'M16 10a4 4 0 110-8a4 4 0 010 8ZM16 8v6M16 28C-4 16 12 10 16 17C20 10 36 16 16 28Z'],
];
const gift = 'M5 15V27H27V15M3 10H29V15H3ZM16 10V27M16 10C1 10 9 -4 16 10C23 -4 31 10 16 10Z';

export function setupMarketCatalog(api: string, onHealth: (ready: boolean) => void) {
  const byId = (id: string) => document.getElementById(id)!;
  const catalog = byId('catalog');
  const query = byId('market-query') as HTMLInputElement;
  const filters = catalog.querySelectorAll<HTMLButtonElement>('[data-kind]');
  const keywords = byId('keywords');
  const list = byId('products');
  const template = byId('product-row') as HTMLTemplateElement;
  const count = byId('result-count');
  const clear = byId('clear-query');
  const more = byId('show-more');
  const empty = byId('catalog-empty');
  const status = byId('market-check-status');
  const reload = byId('market-reload') as HTMLButtonElement;
  const history = byId('market-events');
  let products: Listing[] = [];
  let preorders = false;
  let limit = batchSize;
  let truncated = false;
  let checked = 0;
  let fresh = false;
  let loading = false;

  function itemRow(item: Listing) {
    const element = template.content.cloneNode(true) as DocumentFragment;
    const link = element.querySelector('a')!;
    link.href = item.product_url;
    // Keep shipping and order conditions in the link, separate from the product name.
    const title = item.title.replace(/^(?:【[^】]+】)*ちいかわ\s+/, '');
    const [,tone, path] = symbols.find(([pattern]) => pattern.test(title)) ?? [null, 'rose', gift] as const;
    link.dataset.tone = /ハチワレ/.test(title) ? 'sky' : /うさぎ/.test(title) ? 'honey' : /モモンガ/.test(title) ? 'lilac' : tone;
    element.querySelector('path')!.setAttribute('d', path);
    const conditions = title.match(/(?:【[^】]+】)+$/)?.[0] ?? '';
    element.querySelector('strong')!.textContent = title.slice(0, title.length - conditions.length) || item.title;
    const prefix = item.title.match(/^(?:【[^】]+】)+/)?.[0] ?? '';
    element.querySelector('small')!.textContent = (title === item.title ? '' : prefix) + conditions;
    const badge = element.querySelector('.badge')!;
    if (item.preorder) badge.textContent = item.order_status === 'confirmed' ? '受注商品' : '予約商品';
    else if (item.restocked_at && Number.isFinite(item.restocked_at)) badge.textContent = clock.format(item.restocked_at) + ' 販売再開を確認';
    return element;
  }

  function render() {
    const words = normalize(query.value).trim().split(/\s+/).filter(Boolean);
    const matches = products.filter(item => words.every(word => matchesWord(item.title, word)));
    for (const button of filters) {
      const kind = button.dataset.kind === 'preorder';
      button.setAttribute('aria-pressed', String(kind === preorders));
      button.querySelector('span')!.textContent = String(matches.filter(p => Boolean(p.preorder) === kind).length);
    }
    for (const chip of keywords.querySelectorAll('button')) {
      chip.setAttribute('aria-pressed', String(normalize(chip.textContent!) === normalize(query.value.trim())));
    }
    clear.hidden = !query.value;
    const current = matches.filter(p => Boolean(p.preorder) === preorders);
    const other = preorders ? '再入荷' : '予約・受注';
    count.textContent = (words.length ? '検索結果 ' : '掲載商品 ') + current.length + '件';
    empty.hidden = current.length > 0;
    if (!current.length) {
      empty.textContent = matches.length ? other + 'に該当商品があります。上のタブからご覧ください。'
        : words.length ? '一致する商品がありません。キーワードを短くするか、公式一覧もご確認ください。'
        : '確認時点で掲載商品がありません。最新の情報は公式一覧をご確認ください。';
    }
    list.replaceChildren(...current.slice(0, limit).map(itemRow));
    more.hidden = current.length <= limit;
    more.textContent = 'さらに' + Math.min(batchSize, Math.max(0, current.length - limit)) + '件見る';
    byId('result-note').textContent = (truncated ? '先頭1,000件が検索対象です。' : '')
      + (fresh ? '' : '前回の記録です。')
      + (preorders ? '予約条件・発送予定は商品名を押して公式通販でご確認ください。'
        : '再入荷一覧の掲載分です。商品名から公式通販で在庫を確認。');
  }

  function reset() { limit = batchSize; render(); }
  filters.forEach(button => button.addEventListener('click', () => {
    preorders = button.dataset.kind === 'preorder';
    reset();
  }));
  query.addEventListener('input', reset);
  clear.addEventListener('click', () => { query.value = ''; reset(); query.focus(); });
  more.addEventListener('click', () => {
    const next = limit;
    limit += batchSize;
    render();
    list.children[next]?.querySelector('a')?.focus({preventScroll: true});
  });

  function renderHistory(events: Change[], awaitingFirstCheck: boolean) {
    history.replaceChildren();
    for (const event of events) {
      if (!isProduct(event) || !Number.isFinite(event.checked_at)) continue;
      const row = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = changeLabels[event.event_type] || '掲載内容の変更';
      const time = document.createElement('time');
      time.dateTime = new Date(event.checked_at).toISOString();
      time.textContent = clock.format(event.checked_at);
      const link = document.createElement('a');
      link.href = event.product_url;
      link.textContent = event.title;
      link.rel = 'nofollow';
      row.append(label, time, link);
      history.append(row);
    }
    const message = byId('market-empty');
    message.hidden = history.childElementCount > 0;
    message.textContent = awaitingFirstCheck
      ? '初回の確認を待っています。最初は現在の販売状況を記録し、既存商品は通知しません。'
      : '変化の記録はまだありません。';
  }

  function setHealth(ready: boolean) {
    fresh = ready;
    onHealth(ready);
    status.classList.toggle('outdated', !ready);
    const stamp = checked ? clock.format(checked) + '（日本時間）' : '';
    status.textContent = ready ? '最終確認 ' + stamp
      : checked ? '更新待ち · 前回確認 ' + stamp : '最新の確認日時を取得できません。';
    reload.hidden = ready;
  }

  async function load() {
    if (loading) return;
    loading = reload.disabled = true;
    try {
      const response = await fetch(api + '/market-events?listings=1', { signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error('market');
      const feed: Feed = await response.json();
      if (!Array.isArray(feed.events)) throw new Error('events');
      checked = Number(feed.lastCheckedAt) || 0;
      setHealth(checked > 0 && Date.now() - checked <= maxAge && (feed.status === 'ready' || feed.status === undefined));
      renderHistory(feed.events, feed.status === 'pending' && checked === 0);
      if (!Array.isArray(feed.listings)) {
        catalog.hidden = true;
        list.replaceChildren();
        empty.hidden = reload.hidden = false;
        more.hidden = true;
        empty.textContent = '商品一覧を取得できません。公式の一覧からお探しください。';
        return;
      }
      products = feed.listings.filter(isProduct);
      catalog.hidden = false;
      truncated = Boolean(feed.truncated);
      keywords.replaceChildren();
      for (const word of ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'マスコット', 'ぬいぐるみ', 'ラッコ', 'くりまんじゅう', 'シーサー', '古本屋']) {
        if (!products.some(p => matchesWord(p.title, normalize(word)))) continue;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.textContent = word;
        chip.addEventListener('click', () => {
          query.value = chip.getAttribute('aria-pressed') === 'true' ? '' : word;
          reset();
        });
        keywords.append(chip);
      }
      reset();
    } catch {
      setHealth(false);
      if (catalog.hidden) {
        empty.hidden = false;
        empty.textContent = '商品を読み込めませんでした。公式の一覧からお探しください。';
        byId('market-empty').textContent = '記録を取得できませんでした。';
      } else render();
    } finally { loading = reload.disabled = false; }
  }
  reload.addEventListener('click', load);
  void load();
  window.setInterval(() => {
    if (fresh && Date.now() - checked > maxAge) {
      setHealth(false);
      if (!catalog.hidden) render();
    }
  }, 60000);
}
