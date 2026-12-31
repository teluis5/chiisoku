import { defaultLocale, localLink, originalPath, pathFor, preservesNumbers, translationLocales } from '../data/i18n.mjs';
import { labelDictionary } from '../data/translation-labels.mjs';

const excluded = 'script,style,svg,code,pre,[translate="no"],[data-language-control],[contenteditable],.admin-badge,#admin-source';
const attributes = ['alt', 'title', 'aria-label', 'placeholder'];
const statusText = {
  ko: ['번역 중…', '일부 내용은 일본어로 표시됩니다.'],
  'zh-Hans': ['翻译中…', '部分内容以日文显示。'],
  'zh-Hant': ['翻譯中…', '部分內容以日文顯示。'],
  en: ['Translating…', 'Some text is shown in Japanese.'],
};
const normalize = text => text.replace(/\s+/gu, ' ').trim();

// Reuse the same translated phrase for changing dates, times and counts.
export function phrase(text, dictionary) {
  const values = [];
  const numericKey = text.replace(/[0-9０-９]+/gu, value => '{' + values.push(value) + '}');
  let template = dictionary.get(numericKey);
  if (!template && /[（(][月火水木金土日][）)]/u.test(text)) {
    values.length = 0;
    const weekdayKey = text.replace(/[0-9０-９]+|(?<=[（(])[月火水木金土日](?=[）)])/gu, value =>
      '{' + values.push(dictionary.get(value) ?? value) + '}');
    template = dictionary.get(weekdayKey);
  }
  if (!template) return;
  const result = template.replace(/\{(\d+)\}/gu, (slot, number) => values[Number(number) - 1] ?? slot);
  if (/\{\d+\}/u.test(result)) return;
  if (preservesNumbers(text, result)) return result;
  // A whole hour written as 19時 may appear as 19:00 in English.
  const hours = text.replace(/(\d{1,2})時(?!\d|間)/gu, '$1:00');
  if (preservesNumbers(hours, result)) return result;
  // Japanese prices in units of ten thousand yen may be written in yen.
  const yen = text.replace(/(\d+)万円/gu, '$10000');
  if (preservesNumbers(yen, result)) return result;
}

function dynamicLabel(text, locale, dictionary) {
  if (locale === defaultLocale) return;
  // A rolling ticket calendar contains a variable number of daily summaries.
  const days = text.split(/ (?=\d{1,2}\/\d{1,2}（[月火水木金土日]） (?:予約制|抽選制|整理券必要|通常入店|休業))/u);
  if (days.length > 1 && days.every(day => /^\d{1,2}\/\d{1,2}（[月火水木金土日]） /u.test(day))) {
    const translated = days.map(day => dictionary.get(day) ?? phrase(day, dictionary));
    if (translated.every(Boolean)) return translated.join(' | ');
  }
  const opening = /^(?:(.+)で)?(開催|スタート)$/u.exec(text);
  if (opening) {
    const venue = opening[1] && (lookupTranslation(opening[1], locale, dictionary)
      ?? (!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(opening[1]) ? opening[1] : undefined));
    const action = dictionary.get(opening[2]);
    if (action && !opening[1]) return action;
    if (venue && action) return ({
      ko: venue + '에서 ' + action, 'zh-Hans': '在' + venue + action, 'zh-Hant': '在' + venue + action,
      en: action + ' at ' + venue,
    })[locale];
  }
  const datedWeekday = /^(\d{4}年\d{1,2}月\d{1,2}日)([月火水木金土日]曜日)$/u.exec(text);
  if (datedWeekday && dictionary.has(datedWeekday[2])) {
    const date = phrase(datedWeekday[1], dictionary);
    if (date) return date + ' ' + dictionary.get(datedWeekday[2]);
  }
  const schedule = /^(.+) (\d{4}-\d{2}-\d{2}(?:〜\d{4}-\d{2}-\d{2})?) (.+)$/u.exec(text);
  if (schedule && dictionary.has(schedule[3])) {
    const venue = dictionary.get(schedule[1]) ?? phrase(schedule[1], dictionary);
    if (venue) return [venue, schedule[2], dictionary.get(schedule[3])].join(' ');
  }
  const details = /^(.+)の(整理券の詳細と通知|施設入場案内|整理券案内)$/u.exec(text);
  if (details && dictionary.has(details[1]) && dictionary.has(details[2])) {
    return dictionary.get(details[1]) + ' · ' + dictionary.get(details[2]);
  }
  const weekday = /^[（(]([月火水木金土日])[）)]$/u.exec(text);
  if (weekday && dictionary.has(weekday[1])) return '(' + dictionary.get(weekday[1]) + ')';
  const location = /^([^/]+) \/ (.+)$/.exec(text);
  if (location && dictionary.has(location[1]) && dictionary.has(location[2])) {
    return dictionary.get(location[1]) + ' / ' + dictionary.get(location[2]);
  }
  const venue = /^会場：(.+)$/.exec(text);
  if (venue && dictionary.has(venue[1])) return dictionary.get('会場') + ': ' + dictionary.get(venue[1]);
  const facility = /^(.+)（([^（）]+)）$/.exec(text);
  if (facility && dictionary.has(facility[1]) && dictionary.has(facility[2])) {
    return dictionary.get(facility[1]) + '（' + dictionary.get(facility[2]) + '）';
  }
  const stock = /^(.+) · STOCK UPDATES$/.exec(text);
  if (stock && dictionary.has(stock[1])) return dictionary.get(stock[1]) + ' · STOCK UPDATES';
  const area = /^(.+)のイベント・常設店を見る →$/.exec(text);
  if (area && dictionary.has(area[1])) {
    const name = dictionary.get(area[1]);
    return ({ ko: name + ' 이벤트·상설 매장 보기 →', 'zh-Hans': '查看' + name + '的活动和常设店 →',
      'zh-Hant': '查看' + name + '的活動和常設店 →', en: 'Events & permanent stores in ' + name + ' →' })[locale];
  }
  const reference = /^（(.+)）$/.exec(text);
  if (reference && dictionary.has(reference[1])) return '（' + dictionary.get(reference[1]) + '）';
  const link = /^(.+) →$/.exec(text);
  if (link && dictionary.has(link[1])) return dictionary.get(link[1]) + ' →';
  const store = /^(.+) (入店予約|ちいかわクリニック入店制限|12月18日新商品・再販 入店制限)$/.exec(text);
  if (store && dictionary.has(store[1])) return dictionary.get(store[1]) + ' · ' + dictionary.get(store[2]);
  const count = /^(\d+)件$/.exec(text);
  if (count) return count[1] + ({ ko: '건', 'zh-Hans': '条', 'zh-Hant': '筆', en: '' })[locale];
  const matches = /^(\d+)件の情報が見つかりました。$/.exec(text);
  if (matches) return ({ ko: matches[1] + '건을 찾았습니다.', 'zh-Hans': '找到 ' + matches[1] + ' 条结果',
    'zh-Hant': '找到 ' + matches[1] + ' 筆結果', en: matches[1] + ' results found' })[locale];
  const shown = /^(\d+)件中 (\d+)件を表示$/.exec(text);
  if (shown) return ({ ko: shown[1] + '건 중 ' + shown[2] + '건 표시', 'zh-Hans': '共 ' + shown[1] + ' 条，显示 ' + shown[2] + ' 条',
    'zh-Hant': '共 ' + shown[1] + ' 筆，顯示 ' + shown[2] + ' 筆', en: 'Showing ' + shown[2] + ' of ' + shown[1] })[locale];
  const visit = /^(受付翌日|受付当日|今日|明日)（([\d/]+)）の入場分$/.exec(text);
  if (visit) {
    const when = dictionary.get(visit[1]);
    return ({ ko: when + ' (' + visit[2] + ') 입장', 'zh-Hans': when + '（' + visit[2] + '）入场',
      'zh-Hant': when + '（' + visit[2] + '）入場', en: 'Entry ' + when + ' (' + visit[2] + ')' })[locale];
  }
  const market = /^(検索結果|掲載商品) (\d+)件$/.exec(text);
  if (market) return dictionary.get(market[1]) + ' ' + market[2];
  if (text.endsWith(' 販売再開を確認')) {
    const name = text.slice(0, -' 販売再開を確認'.length);
    const product = dictionary.get(name) ?? phrase(name, dictionary);
    if (product) return product + ' ' + dictionary.get('販売再開を確認');
  }
  const day = /^(来場日)\s+(\d{4}\/\d{2}\/\d{2})$/.exec(text);
  if (day) return dictionary.get(day[1]) + ' ' + day[2];
  const time = /^(\d{2}:\d{2})から整理券不要$/.exec(text);
  if (time) return ({ ko: time[1] + '부터 정리권 불필요', 'zh-Hans': time[1] + '起无需整理券',
    'zh-Hant': time[1] + '起無須整理券', en: 'No numbered ticket required from ' + time[1] })[locale];
  const report = /^(\d+)日前の投稿$/.exec(text);
  if (report) return ({ ko: report[1] + '일 전 게시물', 'zh-Hans': report[1] + '天前发布',
    'zh-Hant': report[1] + '天前發布', en: report[1] + (report[1] === '1' ? ' day ago' : ' days ago') })[locale];
}

export function lookupTranslation(text, locale, dictionary) {
  const direct = dictionary.get(text) ?? dynamicLabel(text, locale, dictionary) ?? phrase(text, dictionary);
  if (direct || locale === defaultLocale) return direct;
  // The ticket list joins a date, a distribution note and an optional application method.
  const parts = text.split(' ／ ');
  if (parts.length > 1) {
    const values = parts.map(part => lookupTranslation(part, locale, dictionary));
    if (values.every(Boolean)) return values.join(' ／ ');
  }
  const method = /^(.+)（([^（）]+)）$/u.exec(text);
  if (method && dictionary.has(method[2])) {
    const note = lookupTranslation(method[1], locale, dictionary);
    if (note) return note + '（' + dictionary.get(method[2]) + '）';
  }
}

// Keep the original values of filters and controls when replacing display text.
function display(node, attribute, state, originals) {
  const value = attribute ? node.getAttribute(attribute) : node.nodeValue;
  if (!value?.trim()) return;
  const records = originals.get(node) ?? new Map();
  const previous = records.get(attribute);
  const original = previous?.translated === value ? previous.original : value;
  const text = normalize(original);
  const translated = lookupTranslation(text, state.locale, state.dictionary);
  const next = translated ? original.replace(original.trim(), () => translated) : original;
  if (next !== value) {
    // An option without a value attribute normally submits its visible label.
    if (!attribute && node.parentElement?.matches('option:not([value])')) {
      const option = node.parentElement;
      option.setAttribute('value', option.value);
    }
    if (attribute) node.setAttribute(attribute, next);
    else node.nodeValue = next;
  }
  if (translated) {
    records.set(attribute, { original, translated: next });
    originals.set(node, records);
    return;
  }
  records.delete(attribute);
  return text;
}

export function startTranslation(control) {
  if (!control) return;
  const select = control.querySelector('select');
  const status = control.querySelector('[role="status"]');
  const route = originalPath(location.pathname);
  const current = document.documentElement.lang;
  const originals = new WeakMap();
  let active;
  let scheduled = false;
  let timer;
  const report = (text, temporary = false) => {
    clearTimeout(timer);
    status.hidden = !text;
    status.textContent = text;
    if (temporary) timer = setTimeout(() => { status.hidden = true; }, 4500);
  };

  function scan() {
    scheduled = false;
    const state = active;
    let untranslated = false;
    const check = (node, attribute) => {
      const text = display(node, attribute, state, originals);
      if (text && state.locale !== defaultLocale && /[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) {
        const element = attribute ? node : node.parentElement;
        if (element.getClientRects().length) untranslated = true;
      }
      if (!state.sources.has(text)) return;
      const element = attribute ? node : node.parentElement;
      if (element.tagName !== 'TITLE' && !state.visible.has(element)) {
        state.intersection.observe(element);
        return;
      }
      state.sources.delete(text);
      state.queue.push(text);
    };
    const visit = node => {
      if (node.nodeType === Node.TEXT_NODE) return check(node, '');
      if (node.nodeType !== Node.ELEMENT_NODE || node.matches(excluded)) return;
      if (state.routes && node.tagName === 'A') {
        const href = node.getAttribute('href');
        const local = localLink(href, state.routes, state.locale);
        if (local !== href) node.setAttribute('href', local);
      }
      for (const attr of attributes) if (node.hasAttribute(attr)) check(node, attr);
      // Translate the placeholder, but preserve the user's note and the default value.
      if (node.tagName === 'TEXTAREA') return;
      for (const child of node.childNodes) visit(child);
    };
    visit(document.querySelector('title'));
    visit(document.body);
    if (!state.running && state.queue.length) void translate(state);
    return untranslated;
  }
  const refresh = () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(scan);
    }
  };
  const observer = new MutationObserver(refresh);
  async function translate(state) {
    state.running = true;
    report(statusText[state.locale][0]);
    while (state.queue.length && state === active) {
      const text = state.queue.shift();
      try {
        const value = await state.local.translate(text, { signal: state.abort.signal });
        if (typeof value === 'string' && value.trim() && preservesNumbers(text, value)) {
          state.dictionary.set(text, value);
        } else state.partial = true;
      } catch {
        if (state !== active) return;
        state.partial = true;
      }
      refresh();
    }
    state.running = false;
    if (state === active) report(state.partial ? statusText[state.locale][1] : '', true);
  }

  async function change(locale) {
    active?.abort.abort();
    active?.local?.destroy();
    active?.intersection?.disconnect();
    observer.disconnect();
    const state = active = {
      locale, abort: new AbortController(), sources: new Set(), queue: [],
      dictionary: locale === defaultLocale ? new Map() : labelDictionary(locale),
    };
    select.value = locale;
    document.documentElement.lang = locale;
    report('');
    scan();
    if (locale === defaultLocale) return;
    state.visible = new WeakSet();
    state.intersection = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        state.visible.add(entry.target);
        state.intersection.unobserve(entry.target);
        refresh();
      }
    }, { rootMargin: '200px 0px 350px' });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...attributes, 'href'] });
    try {
      const options = { signal: state.abort.signal };
      const [routes, response, shared] = await Promise.all([
        fetch('/_i18n/routes.json', options).then(result => result.json()),
        fetch('/_i18n/pages' + route.replace(/\/?$/, '/') + 'translations.json', options),
        fetch('/_i18n/phrases/' + locale + '.json', options)
          .then(response => response.ok ? response.json() : null).catch(() => null),
      ]);
      if (active !== state) return;
      state.routes = new Set(routes);
      if (shared) {
        for (const [text, value] of Object.entries(shared)) {
          if (!state.dictionary.has(text)) state.dictionary.set(text, value);
        }
        refresh();
      }
      if (!response.ok) throw new Error('Missing source');
      const { sources, overrides } = await response.json();
      if (active !== state) return;
      for (const [text, value] of Object.entries(overrides[locale] ?? {})) state.dictionary.set(text, value);
      refresh();
      const languages = { sourceLanguage: 'ja', targetLanguage: locale };
      if (!globalThis.Translator || await Translator.availability(languages) !== 'available') {
        if (active === state && scan()) report(statusText[locale][1], true);
        return;
      }
      if (active !== state) return;
      state.local = await Translator.create({ ...languages, signal: state.abort.signal });
      if (active !== state) return state.local.destroy();
      state.sources = new Set(sources);
      refresh();
    } catch {
      if (active === state) report(statusText[locale][1], true);
    }
  }
  control.hidden = false;
  select.addEventListener('change', () => {
    location.assign(pathFor(select.value, route) + location.search + location.hash);
  });
  window.addEventListener('pageshow', () => { select.value = current; });
  void change(translationLocales.includes(current) ? current : defaultLocale);
}
