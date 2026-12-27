import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { translationLocales } from '../src/data/i18n.mjs';
import { pageCoverage, pageSource } from '../src/data/page-translation-coverage.mjs';
import { checkNewRows, renderLanguage } from '../src/data/localized-pages.mjs';
import { translationSources } from '../src/data/translation-catalog.mjs';

const html = (lang, text, revision = '') =>
  `<html lang="${lang}"><head><meta name="translation-source-revision" content="${revision}"></head><body>${text}</body></html>`;

test('four-language publication rejects missing rows, residual Japanese and changed times', () => {
  const source = '受付19:00';
  const row = ['접수 19:00', '受理19:00', '受理19:00', 'Apply at 19:00'];
  assert.doesNotThrow(() => checkNewRows({ [source]: row }));
  assert.throws(() => checkNewRows({ [source]: row.slice(1) }), /Incomplete/);
  for (const [index, value] of [[0, '受付19:00'], [1, '受付です19:00'], [2, '受付です19:00'], [3, 'Apply at 18:00']]) {
    const invalid = [...row];
    invalid[index] = value;
    assert.throws(() => checkNewRows({ [source]: invalid }));
  }
});

test('localized HTML keeps public links, form values, script data and language alternatives', () => {
  const markup = html('ja', '<a href="/tickets/#event=one">整理券</a><option>整理券</option>' +
    '<script type="application/json">{"label":"整理券"}</script><img alt="整理券">');
  const missing = new Set();
  const result = renderLanguage(markup, '/', new Set(['/', '/tickets/']), 'ko',
    new Map([['整理券', '입장권 & "예약"']]), missing);
  assert.equal(missing.size, 0);
  assert.match(result, /lang="ko"/);
  assert.match(result, /href="\/ko\/tickets\/#event=one"/);
  assert.match(result, /value="整理券">입장권 &amp; &quot;예약&quot;/);
  assert.match(result, /alt="입장권 &amp; &quot;예약&quot;"/);
  assert.match(result, /{"label":"整理券"}/);
  assert.match(result, /hreflang="zh-Hant" href="https:\/\/chiisoku.com\/zh-hant\/"/);
});

test('rendered page text includes stock templates and excludes scripts and raw URLs', () => {
  const page = pageSource(html('ja', '<h1>商品</h1><template>品切れ</template><img alt="店舗"><script>秘密</script>'));
  assert.deepEqual(page.texts, ['商品', '品切れ', '店舗']);
  assert.notEqual(pageSource(html('ja', '受付 19:00')).revision, pageSource(html('ja', '受付 20:00')).revision);
  assert.notEqual(pageSource(html('ja', '<a href="/a">申込</a>')).revision, pageSource(html('ja', '<a href="/b">申込</a>')).revision);
});

test('public ticket data includes venue labels and changes the revision when a reception time changes', () => {
  function tickets(at) {
    const data = JSON.stringify([{ id: 'private-key', venue: '池袋', receptions: [{ at, note: '前日に受付' }] }]);
    return pageSource(html('ja', `<script type="application/json" id="ticket-data">${data}</script>
      <script type="application/ld+json">{"title":"構造化データ"}</script>`));
  }
  assert.deepEqual(tickets('19:00').texts, ['池袋', '前日に受付']);
  assert.notEqual(tickets('19:00').revision, tickets('20:00').revision);
});

test('encoded home event data contributes its display text but not internal identifiers', () => {
  const markup = '<section data-openings="[{&quot;title&quot;:&quot;催事&quot;,&quot;venue&quot;:&quot;池袋&quot;,&quot;id&quot;:&quot;event-1&quot;}]">A &amp; B</section>';
  assert.deepEqual(pageSource(html('ja', markup)).texts, ['催事', '池袋', 'A & B']);
});

test('search results include the text inserted after a query, without collecting user input', () => {
  const entries = [{ title: '新着記事', summary: '会場案内', date: '2026-12-26', category: 'イベント' }];
  assert.deepEqual(pageSource(html('ja', '<input value="検索語">'), entries).texts,
    ['新着記事', '会場案内', '2026.12.26 イベント']);
});

test('all new page routes enter the queue and incomplete or stale language sets fail', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'chiisoku-coverage-'));
  const dir = pathToFileURL(root);
  const files = new Set();
  const folders = new Set();
  t.after(() => {
    for (const file of files) unlinkSync(file);
    for (const folder of [...folders].reverse()) rmdirSync(folder);
    rmdirSync(root);
  });
  function put(route, content) {
    let folder = root;
    for (const segment of route.split('/')) {
      folder = join(folder, segment);
      if (!folders.has(folder)) mkdirSync(folder);
      folders.add(folder);
    }
    const file = join(folder, 'index.html');
    writeFileSync(file, content);
    files.add(file);
  }
  put('news/new-article', html('ja', '新しい記事'));
  const first = pageCoverage(dir);
  assert.throws(() => pageCoverage(dir, false, undefined, true), /Missing language switch/);
  assert.equal(first.missing.length, translationLocales.length);
  assert.throws(() => pageCoverage(dir, true), /Missing translations/);
  const units = translationSources([], [], first.pages);
  assert.equal([...units.values()][0].source, '新しい記事');
  const revision = first.pages[0].revision;
  const [unit] = units.values();
  const translations = { ko: '새 기사', 'zh-Hans': '新文章', 'zh-Hant': '新文章', en: 'New article' };
  const approved = locale => ({ [unit.key]: { revision: unit.revision, translation: translations[locale] } });
  for (const locale of translationLocales) {
    put(locale.toLowerCase() + '/news/new-article', html(locale, translations[locale], revision));
  }
  assert.deepEqual(pageCoverage(dir, true, approved).missing, []);
  assert.throws(() => pageCoverage(dir, true, () => ({})), /Missing approved text/);
  put('ko/news/new-article', html('ko', '新しい記事', revision));
  assert.throws(() => pageCoverage(dir, true, approved), /Missing rendered text/);
  put('ko/news/new-article', html('ko', translations.ko, revision));
  put('news/new-article', html('ja', '追記'));
  assert.throws(() => pageCoverage(dir, true, approved), /Outdated translation/);
  put('news/new-article', html('ja', '新しい記事'));
  put('stock/stores/new', html('ja', '新しい店舗'));
  assert.throws(() => pageCoverage(dir, true, approved), /Missing translations/);
});
