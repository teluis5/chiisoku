import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, ELEMENT_NODE, TEXT_NODE } from 'ultrahtml';
import { decodeHTML, decodeHTMLAttribute } from 'entities';
import { defaultLocale, translationLocales } from './i18n.mjs';
import { translationSources } from './translation-catalog.mjs';
import { labelDictionary } from './translation-labels.mjs';
import { marketLabels } from './market-labels.mjs';

const digest = value => createHash('sha256').update(value).digest('hex');
const localePrefixes = new Map(translationLocales.map(locale => [locale.toLowerCase(), locale]));
const translatedFields = new Set([
  'title', 'venue', 'series', 'relatedSeries', 'prefecture', 'region', 'label', 'slot', 'note', 'admissionLabel',
  'shopName', 'category', 'categories', 'characters', 'scenes', 'themes', 'audiences', 'headline', 'description',
]);
const publicDataAttributes = ['data-events', 'data-periods', 'data-reminder', 'data-schedule', 'data-groups',
  'data-notice-starts', 'data-individual', 'data-ticket-links', 'data-openings', 'data-features', 'data-reminders'];

// Inspect the rendered page, including MDX and the stock templates before they are split into JSON.
export function pageSource(html, searchEntries = []) {
  const texts = new Set();
  const sourceParts = [];
  let language;
  let translatedRevision;
  const choices = new Set();
  const add = value => {
    const text = value?.replace(/\s+/gu, ' ').trim();
    if (!text) return;
    sourceParts.push(text);
    if (/\p{L}/u.test(text) && !/^https?:\/\//iu.test(text)) texts.add(text);
  };
  function collectLabels(value, field) {
    if (typeof value === 'string' && translatedFields.has(field)) add(value);
    if (Array.isArray(value)) {
      for (const item of value) collectLabels(item, field);
    } else if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) collectLabels(item, key);
    }
  }
  function visit(node) {
    if (node.type === TEXT_NODE) add(decodeHTML(node.value));
    if (node.type === ELEMENT_NODE) {
      const attrs = node.attributes;
      if (node.name === 'option' && node.parent?.attributes?.['data-language-switch'] !== undefined) {
        choices.add(attrs.value);
      }
      if (attrs.translate === 'no') return;
      if (node.name === 'html') language = attrs.lang;
      if (node.name === 'meta' && attrs.name === 'translation-source-revision') translatedRevision = attrs.content;
      if (node.name === 'script' && attrs.type === 'application/json'
        && (['ticket-data', 'goods-catalog-data'].includes(attrs.id) || attrs['data-role'] === 'showcase-pool')) {
        const data = JSON.parse(node.children.map(child => child.value).join(''));
        sourceParts.push(data);
        collectLabels(data);
      }
      if (['script', 'style', 'svg', 'noscript'].includes(node.name)) return;
      for (const attribute of publicDataAttributes) {
        if (!attrs[attribute]) continue;
        const data = JSON.parse(decodeHTMLAttribute(attrs[attribute]));
        sourceParts.push([attribute, data]);
        collectLabels(data);
      }
      if (node.name === 'a' && attrs.href) sourceParts.push(['href', attrs.href]);
      if (node.name === 'time' && attrs.datetime) sourceParts.push(['datetime', attrs.datetime]);
      if (node.name === 'meta' && attrs.name === 'description') add(decodeHTMLAttribute(attrs.content ?? ''));
      for (const field of ['alt', 'aria-label', 'title', 'placeholder']) {
        if (attrs[field]) add(decodeHTMLAttribute(attrs[field]));
      }
    }
    for (const child of node.children ?? []) visit(child);
  }
  visit(parse(html));
  for (const entry of searchEntries) {
    add(entry.title);
    add(entry.summary);
    add([entry.date?.replaceAll('-', '.'), entry.category].filter(Boolean).join(' '));
  }
  return { language, translatedRevision, choices, revision: digest(JSON.stringify(sourceParts)), texts: [...texts] };
}

function approvedExport(locale) {
  const file = new URL(`./translations/${locale}.json`, import.meta.url);
  const data = JSON.parse(readFileSync(file, 'utf8'));
  if (data.locale !== locale || !data.entries) throw new Error(`Invalid translation export: ${locale}`);
  return data.entries;
}

export function pageCoverage(dir, requireAll = false, loadApproved = approvedExport, sameUrl = false) {
  const root = fileURLToPath(dir);
  const originals = new Map();
  const translations = new Map();
  for (const file of readdirSync(root, { recursive: true }).sort()) {
    if (!file.endsWith('.html')) continue;
    const route = '/' + file.split(sep).join('/').replace(/index\.html$/, '');
    const prefix = route.split('/')[1];
    const locale = localePrefixes.get(prefix);
    if (locale && prefix !== locale.toLowerCase()) throw new Error(`Invalid locale path: ${route}`);
    const searchEntries = sameUrl && route === '/search/'
      ? JSON.parse(readFileSync(join(root, 'search-index.json'), 'utf8')) : [];
    const page = pageSource(readFileSync(join(root, file), 'utf8'), searchEntries);
    if (sameUrl && !locale && [defaultLocale, ...translationLocales].some(code => !page.choices.has(code))) {
      throw new Error(`Missing language switch: ${route}`);
    }
    if (page.language !== (locale ?? defaultLocale) || !page.texts.length) {
      throw new Error(`Invalid language or empty page: ${route}`);
    }
    if (locale) {
      translations.set(route, page);
    } else {
      originals.set(route, { route, revision: page.revision, texts: page.texts });
    }
  }
  if (!originals.size) throw new Error('No Japanese HTML pages found');
  const pages = [...originals.values()];
  const missing = [];
  const approved = new Map();
  for (const page of pages) {
    for (const locale of translationLocales) {
      const route = '/' + locale.toLowerCase() + page.route;
      const translated = translations.get(route);
      if (!translated) {
        missing.push(route);
        continue;
      }
      if (translated.translatedRevision !== page.revision) throw new Error(`Outdated translation: ${route}`);
      if (!approved.has(locale)) approved.set(locale, loadApproved(locale));
      const rendered = new Set(translated.texts);
      for (const unit of translationSources([], [], [page]).values()) {
        const entry = approved.get(locale)[unit.key];
        if (!entry?.translation?.trim() || entry.revision !== unit.revision) {
          throw new Error(`Missing approved text: ${route} (${unit.key})`);
        }
        if (!rendered.has(entry.translation.replace(/\s+/gu, ' ').trim())) {
          throw new Error(`Missing rendered text: ${route} (${unit.key})`);
        }
      }
      translations.delete(route);
    }
  }
  if (translations.size) throw new Error(`Orphan translation: ${translations.keys().next().value}`);
  // Japanese-only builds collect the backlog. Once any translation ships, all routes must be covered.
  if (missing.length && (requireAll || missing.length !== pages.length * translationLocales.length)) {
    throw new Error(`Missing translations (${missing.length}): ${missing.slice(0, 8).join(', ')}`);
  }
  return { locales: translationLocales, pages, missing: sameUrl ? [] : missing };
}

// Each browser can request only a fixed, content-addressed batch of public text.
export function writePageTranslations(dir, pages) {
  const folder = new URL('_i18n/text/', dir);
  mkdirSync(folder, { recursive: true });
  const known = labelDictionary('en');
  const approved = new Map();
  for (const locale of translationLocales) {
    const file = new URL(`./translations/${locale}.json`, import.meta.url);
    if (existsSync(file)) approved.set(locale, approvedExport(locale));
  }
  for (const page of pages) {
    const batches = [];
    const overrides = {};
    const fragments = {};
    const included = new Set();
    let batch = [];
    let size = 0;
    function flush() {
      if (!batch.length) return;
      const payload = JSON.stringify(batch);
      // Invalidate previously cached failures for titles with edition brackets.
      const hash = digest(/[＜＞<>]/u.test(payload) ? 'brackets-v2:' + payload : payload);
      const file = new URL(hash + '.json', folder);
      if (!existsSync(file)) writeFileSync(file, payload);
      batches.push([hash, batch]);
      batch = [];
      size = 0;
    }
    for (const unit of translationSources([], [], [page]).values()) {
      const text = unit.source;
      for (const [locale, entries] of approved) {
        const entry = entries[unit.key];
        if (entry?.revision === unit.revision && entry.translation?.trim()) {
          (overrides[locale] ??= {})[text] = entry.translation;
        }
      }
      if (known.has(text) || !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) continue;
      const parts = [];
      let remainder = text;
      while (remainder.length > 600) {
        const prefix = remainder.slice(0, 600);
        const boundary = Math.max(prefix.lastIndexOf('。'), prefix.lastIndexOf('、')) + 1;
        const end = boundary > 0 ? boundary : 600;
        parts.push(remainder.slice(0, end));
        remainder = remainder.slice(end);
      }
      parts.push(remainder);
      if (parts.length > 1) fragments[text] = parts;
      for (const part of parts) {
        if (included.has(part)) continue;
        included.add(part);
        if (batch.length === 24 || size + part.length > 1300) flush();
        batch.push(part);
        size += part.length;
      }
    }
    flush();
    const target = new URL('_i18n/pages' + page.route, dir);
    mkdirSync(target, { recursive: true });
    writeFileSync(new URL('index.json', target), JSON.stringify({ batches, overrides, fragments }));
  }
}

async function collectMarketLabels(pages, logger) {
  const page = pages.find(page => page.route === '/official-market/');
  if (!page) return;
  try {
    const response = await fetch('https://notify.chiisoku.com/market-events?listings=1', {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error('Market feed unavailable');
    const feed = await response.json();
    const texts = new Set(page.texts);
    for (const product of [...(feed.listings ?? []), ...(feed.events ?? [])]) {
      if (typeof product.title !== 'string' || !/^https:\/\/chiikawamarket\.jp\/products\/[\w-]+\/?$/.test(product.product_url)) continue;
      for (const text of [product.title, ...Object.values(marketLabels(product.title))]) {
        if (text.trim()) texts.add(text.replace(/\s+/gu, ' ').trim());
      }
    }
    page.texts = [...texts];
    page.revision = digest(JSON.stringify([page.revision, page.texts]));
  } catch {
    logger.warn('公式通販の最新商品名を取得できませんでした。共通の表示文言を使用します。');
  }
}

export function checkPageTranslations() {
  return {
    name: 'page-translation-coverage',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const coverage = pageCoverage(dir, process.env.CHIISOKU_REQUIRE_TRANSLATIONS === '1', approvedExport, true);
        await collectMarketLabels(coverage.pages, logger);
        writePageTranslations(dir, coverage.pages);
        const output = new URL('../../.astro/', import.meta.url);
        mkdirSync(output, { recursive: true });
        writeFileSync(new URL('translation-pages.json', output), JSON.stringify(coverage) + '\n');
        logger.info(`同一URLの言語切り替えを ${coverage.pages.length} ページで確認（${translationLocales.length} 言語）`);
      },
    },
  };
}
