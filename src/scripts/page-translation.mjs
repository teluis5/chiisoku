import { defaultLocale, preservesNumbers, translationLocales } from '../data/i18n.mjs';
import { labelDictionary } from '../data/translation-labels.mjs';

const preference = 'chiisoku:language:v1';
const excluded = 'script,style,svg,code,pre,textarea,option:not([value]),[translate="no"],[data-language-control],[contenteditable],.admin-badge,#admin-source';
const attributes = ['alt', 'title', 'aria-label', 'placeholder'];
const statusText = {
  ko: ['번역 중…', '일부 내용은 일본어로 표시됩니다.'],
  'zh-Hans': ['翻译中…', '部分内容以日文显示。'],
  'zh-Hant': ['翻譯中…', '部分內容以日文顯示。'],
  en: ['Translating…', 'Some text is shown in Japanese.'],
};
const normalize = text => text.replace(/\s+/gu, ' ').trim();

function dynamicLabel(text, locale, dictionary) {
  if (locale === defaultLocale) return;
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
  if (text.endsWith(' 販売再開を確認')) return text.replace('販売再開を確認', dictionary.get('販売再開を確認'));
  const day = /^(来場日)\s+(\d{4}\/\d{2}\/\d{2})$/.exec(text);
  if (day) return dictionary.get(day[1]) + ' ' + day[2];
  const time = /^(\d{2}:\d{2})から整理券不要$/.exec(text);
  if (time) return ({ ko: time[1] + '부터 정리권 불필요', 'zh-Hans': time[1] + '起无需整理券',
    'zh-Hant': time[1] + '起無須整理券', en: 'No ticket needed from ' + time[1] })[locale];
  const report = /^(\d+)日前の投稿$/.exec(text);
  if (report) return ({ ko: report[1] + '일 전 게시물', 'zh-Hans': report[1] + '天前发布',
    'zh-Hant': report[1] + '天前發布', en: report[1] + (report[1] === '1' ? ' day ago' : ' days ago') })[locale];
}

// Keep the Japanese text in the live controls so changing language never resets a filter or a dialog.
function display(node, attribute, state, originals) {
  const value = attribute ? node.getAttribute(attribute) : node.nodeValue;
  if (!value?.trim()) return;
  const records = originals.get(node) ?? new Map();
  const previous = records.get(attribute);
  const original = previous?.translated === value ? previous.original : value;
  const text = normalize(original);
  const translated = state.dictionary.get(text) ?? dynamicLabel(text, state.locale, state.dictionary);
  const next = translated ? original.replace(original.trim(), () => translated) : original;
  if (next !== value) {
    if (attribute) node.setAttribute(attribute, next);
    else node.nodeValue = next;
  }
  if (translated) {
    records.set(attribute, { original, translated: next });
    originals.set(node, records);
  } else records.delete(attribute);
  return text;
}

export function startTranslation(control) {
  if (!control) return;
  const select = control.querySelector('select');
  const status = control.querySelector('[role="status"]');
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
    const wanted = new Set();
    const check = (node, attribute) => {
      const text = display(node, attribute, state, originals);
      if (!text || state.dictionary.has(text) || !(state.lookup.has(text) || state.fragments.has(text))) return;
      const element = attribute ? node : node.parentElement;
      if (element.tagName !== 'TITLE' && !state.visible.has(element)) {
        state.intersection.observe(element);
        return;
      }
      for (const part of state.fragments.get(text) ?? [text]) wanted.add(state.lookup.get(part));
    };
    const visit = node => {
      if (node.nodeType === Node.TEXT_NODE) return check(node, '');
      if (node.nodeType !== Node.ELEMENT_NODE || node.matches(excluded)) return;
      for (const attr of attributes) if (node.hasAttribute(attr)) check(node, attr);
      for (const child of node.childNodes) visit(child);
    };
    visit(document.querySelector('title'));
    visit(document.body);
    for (const batch of wanted) {
      if (batch && !state.done.has(batch) && !state.queue.includes(batch)) state.queue.push(batch);
    }
    if (!state.running && state.queue.length) void translate(state);
  }
  const refresh = () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(scan);
    }
  };
  const observer = new MutationObserver(refresh);
  async function getBatch(state, hash, texts) {
    if (!state.local) {
      try {
        const response = await fetch('/api/translate/' + state.locale + '/' + hash, { signal: state.abort.signal });
        if (!response.ok) throw new Error('Translation unavailable');
        return await response.json();
      } catch (error) {
        if (state.abort.signal.aborted || !globalThis.Translator) throw error;
        const options = { sourceLanguage: 'ja', targetLanguage: state.locale };
        if (await Translator.availability(options) !== 'available') throw error;
        state.local = await Translator.create(options);
      }
    }
    const output = [];
    for (const text of texts) output.push(await state.local.translate(text, { signal: state.abort.signal }));
    return output;
  }

  async function translate(state) {
    state.running = true;
    report(statusText[state.locale][0]);
    while (state.queue.length && state === active) {
      const batch = state.queue.shift();
      const [hash, texts] = batch;
      state.done.add(batch);
      try {
        const values = await getBatch(state, hash, texts);
        if (!Array.isArray(values) || values.length !== texts.length) throw new Error('Incomplete batch');
        for (const [i, value] of values.entries()) {
          if (typeof value === 'string' && value.trim() && preservesNumbers(texts[i], value)) {
            if (!state.dictionary.has(texts[i])) state.dictionary.set(texts[i], value);
          } else state.partial = true;
        }
        for (const [text, parts] of state.fragments) {
          if (!state.dictionary.has(text) && parts.every(part => state.dictionary.has(part))) {
            state.dictionary.set(text, parts.map(part => state.dictionary.get(part)).join(' '));
          }
        }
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
      locale, abort: new AbortController(), lookup: new Map(), fragments: new Map(), done: new Set(), queue: [],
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
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes });
    try {
      const response = await fetch('/_i18n/pages' + location.pathname.replace(/\/?$/, '/') + 'index.json', { signal: state.abort.signal });
      if (!response.ok) throw new Error('Missing source');
      const { batches, overrides, fragments } = await response.json();
      if (active !== state) return;
      for (const [text, value] of Object.entries(overrides[locale] ?? {})) state.dictionary.set(text, value);
      for (const batch of batches) for (const text of batch[1]) state.lookup.set(text, batch);
      state.fragments = new Map(Object.entries(fragments));
      refresh();
    } catch {
      if (active === state) report(statusText[locale][1], true);
    }
  }
  let locale = defaultLocale;
  try { locale = localStorage.getItem(preference); } catch {}
  control.hidden = false;
  select.addEventListener('change', () => {
    try { localStorage.setItem(preference, select.value); } catch {}
    void change(select.value);
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try {
      const current = localStorage.getItem(preference);
      if (translationLocales.includes(current) || current === defaultLocale) void change(current);
    } catch {}
  });
  void change(translationLocales.includes(locale) ? locale : defaultLocale);
}
