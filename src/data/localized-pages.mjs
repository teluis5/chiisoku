import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse, renderSync, ELEMENT_NODE, TEXT_NODE } from 'ultrahtml';
import { decodeHTML, decodeHTMLAttribute } from 'entities';
import { defaultLocale, localLink, pathFor, preservesNumbers, translationLocales } from './i18n.mjs';
import { labelDictionary } from './translation-labels.mjs';
import { checkTerminology } from './translation-glossary.mjs';
import { lookupTranslation } from '../scripts/page-translation.mjs';

const japanese = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const kana = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;
const normalize = text => text.replace(/\s+/gu, ' ').trim();
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function checkTranslation(source, value, locale) {
  const forbidden = locale.startsWith('zh-') ? kana : japanese;
  if (typeof value !== 'string' || !value.trim() || forbidden.test(value)
      || (!source.includes('{') && /\{\d+\}/u.test(value))) {
    throw new Error('Invalid or untranslated ' + locale + ' text: ' + source.slice(0, 80));
  }
}

export function checkNewRows(rows) {
  for (const [text, row] of Object.entries(rows)) {
    if (!Array.isArray(row) || row.length !== translationLocales.length) throw new Error('Incomplete translation: ' + text);
    for (const [index, locale] of translationLocales.entries()) {
      const value = row[index];
      checkTranslation(text, value, locale);
      checkTerminology(text, value, locale);
      if (!preservesNumbers(text, value) || /<[^>]+>/u.test(value)
          || String(text.match(/\{\d+\}/gu)) !== String(value.match(/\{\d+\}/gu))) {
        throw new Error('Unsafe translation: ' + text);
      }
    }
  }
}

function translated(text, locale, dictionary, missing) {
  const source = normalize(text);
  if (!japanese.test(source)) return text;
  const value = lookupTranslation(source, locale, dictionary);
  if (!value) {
    missing.add(source);
    return text;
  }
  checkTranslation(source, value, locale);
  return text.replace(text.trim(), () => value);
}

// Japanese articles often have no spaces around inline links or emphasis.
function spaceEnglishWords(children) {
  const edge = (node, last) => {
    if (node.type === TEXT_NODE) return node.value;
    if (['a', 'strong', 'em', 'b'].includes(node.name)) {
      const child = node.children.at(last ? -1 : 0);
      if (child) return edge(child, last);
    }
    return '';
  };
  for (let i = 1; i < children.length; i++) {
    const left = children[i - 1];
    const right = children[i];
    if (!/[a-zA-Z0-9.,!?)]$/u.test(edge(left, true)) || !/^[a-zA-Z0-9]/u.test(edge(right, false))) continue;
    if (right.type === TEXT_NODE) right.value = ' ' + right.value;
    else if (left.type === TEXT_NODE) left.value += ' ';
  }
}

export function renderLanguage(html, route, routes, locale, dictionary, missing) {
  const doc = parse(html);
  const translate = text => escape(translated(text, locale, dictionary, missing));
  function visit(node) {
    if (node.type === TEXT_NODE) {
      if (japanese.test(decodeHTML(node.value))) node.value = translate(decodeHTML(node.value));
      return;
    }
    if (node.type === ELEMENT_NODE) {
      const a = node.attributes;
      if (a.translate === 'no' || ['script', 'style', 'svg', 'code', 'pre'].includes(node.name)) return;
      if (node.name === 'html') a.lang = locale;
      if (node.name === 'a' && a.href) a.href = localLink(a.href, routes, locale);
      if (node.name === 'option' && a.value === undefined) {
        a.value = escape(normalize(node.children.map(child => decodeHTML(child.value ?? '')).join('')));
      }
      if (node.name === 'select' && a['data-language-switch'] !== undefined) {
        for (const option of node.children) {
          if (option.attributes?.value === locale) option.attributes.selected = '';
        }
      }
      if ((node.name === 'link' && a.rel === 'canonical') || (node.name === 'meta' && a.property === 'og:url')) {
        const key = node.name === 'link' ? 'href' : 'content';
        a[key] = new URL(pathFor(locale, route), a[key]).href;
      }
      if (node.name === 'meta' && (a.name === 'description' || /^(?:og|twitter):(?:title|description|image:alt|site_name)$/u.test(a.property ?? a.name))) {
        a.content = translate(decodeHTMLAttribute(a.content ?? ''));
      }
      for (const key of ['alt', 'title', 'aria-label', 'placeholder']) {
        if (a[key]) a[key] = translate(decodeHTMLAttribute(a[key]));
      }
      if (node.name === 'textarea') return;
    }
    for (const child of node.children ?? []) visit(child);
    if (locale === 'en' && ['p', 'li', 'dd'].includes(node.name)) spaceEnglishWords(node.children);
  }
  if (locale !== defaultLocale) visit(doc);
  const links = [defaultLocale, ...translationLocales, 'x-default'].map(code => {
    const path = pathFor(code === 'x-default' ? defaultLocale : code, route);
    return '<link rel="alternate" hreflang="' + code + '" href="https://chiisoku.com' + path + '">';
  }).join('');
  // Temporarily disable AdSense script on localized routes while focusing review on Japanese pages.
  const output = locale === defaultLocale
    ? html
    : renderSync(doc).replace(/<script[^>]+src="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^"]*"[^>]*><\/script>/giu, '');
  return output.replace('</head>', links + '</head>');
}

// Run after deferred stock and clinic assets have been split. They remain shared between languages.
export function localizedPages(site, localizedUrls) {
  return {
    name: 'localized-pages',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        localizedUrls.length = 0;
        const report = new URL('../../.astro/', import.meta.url);
        const { pages } = JSON.parse(readFileSync(new URL('translation-pages.json', report), 'utf8'));
        const routes = new Set(pages.map(page => page.route));
        writeFileSync(new URL('_i18n/routes.json', dir), JSON.stringify([...routes]));
        const missing = new Set();
        const dictionaries = new Map(translationLocales.map(locale => {
          const dictionary = labelDictionary(locale);
          const rows = JSON.parse(readFileSync(new URL('_i18n/phrases/' + locale + '.json', dir), 'utf8'));
          for (const [text, value] of Object.entries(rows)) if (!dictionary.has(text)) dictionary.set(text, value);
          for (const [text, value] of dictionary) checkTerminology(text, value, locale);
          return [locale, dictionary];
        }));
        for (const { route, texts } of pages) {
          const file = new URL('.' + route + 'index.html', dir);
          const html = readFileSync(file, 'utf8');
          const { overrides } = JSON.parse(readFileSync(new URL('_i18n/pages' + route + 'translations.json', dir), 'utf8'));
          for (const [locale, shared] of dictionaries) {
            for (const [text, value] of Object.entries(overrides[locale] ?? {})) checkTerminology(text, value, locale);
            const dictionary = overrides[locale] ? new Map([...shared, ...Object.entries(overrides[locale])]) : shared;
            for (const text of texts) translated(text, locale, dictionary, missing);
            const path = pathFor(locale, route);
            const target = new URL('.' + path, dir);
            mkdirSync(target, { recursive: true });
            const result = renderLanguage(html, route, routes, locale, dictionary, missing);
            writeFileSync(new URL('index.html', target), result);
            localizedUrls.push(new URL(path, site).href);
          }
          writeFileSync(file, renderLanguage(html, route, routes, defaultLocale));
        }
        writeFileSync(new URL('translation-gaps.json', report), JSON.stringify([...missing]));
        if (missing.size && process.env.CHIISOKU_TRANSLATION_PREPARE !== '1') {
          throw new Error('未翻訳 ' + missing.size + ' 件。公開を中止: ' + [...missing].slice(0, 3).join(' / '));
        }
        logger.info(pages.length + ' ページ × 4言語、未翻訳 ' + missing.size + ' 件');
      },
    },
  };
}
