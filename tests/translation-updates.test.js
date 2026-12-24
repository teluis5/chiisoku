import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openTranslationCatalog } from '../src/data/translation-catalog.mjs';
import { updatedSources, updateFacts, updateSnapshot } from '../src/data/translation-updates.mjs';
import { messages, translationLocales } from '../src/data/i18n.mjs';
import { news } from '../src/data/news.ts';

const article = {
  slug: 'sample', title: '催事', summary: '出店情報', source: 'https://example.org/',
  sections: [{ heading: '入場案内', paragraphs: ['予約制です。'] }],
};
const inputs = { articles: [article], calendar: [], updates: [], reports: [], venues: [], mdxRevision: () => null };
const key = 'news.sample.summary';

test('a changed MDX article invalidates old summaries and skips hidden section text', () => {
  const before = updatedSources({ ...inputs, mdxRevision: () => 'old' });
  const after = updatedSources({ ...inputs, mdxRevision: () => 'new' });
  assert.notEqual(before.get(key).revision, after.get(key).revision);
  assert.equal(before.has('news.sample.section.0.heading'), false);
  assert.equal(updatedSources(inputs).get('news.sample.section.0.paragraphs.0').source, '予約制です。');
});

test('initial sync does not draft the backlog, changes survive retries and manual edits win', (t) => {
  const db = openTranslationCatalog(':memory:');
  t.after(() => db.close());
  const before = updatedSources(inputs);
  const draft = { ...before.get(key), translation: '방문 안내' };
  db.saveDrafts(before, 'ko', [draft]);
  db.approve(before, 'ko', [draft]);
  const baseline = updateSnapshot(db, before, {}, 'initial');
  assert.deepEqual(baseline.autoQueue, []);
  assert.equal(baseline.languages.ko.approved[key].translation, draft.translation);
  const changed = updatedSources({ ...inputs, articles: [{ ...article, summary: '入店方法' }] });
  const next = updateSnapshot(db, changed, {}, 'next', baseline);
  assert.deepEqual(next.autoQueue, [key]);
  assert.deepEqual(next.languages.ko.approved, {});
  assert.deepEqual(updateSnapshot(db, changed, {}, 'retry', next).autoQueue, [key]);
  db.saveDrafts(changed, 'ko', [{ ...changed.get(key), translation: '입장 방법' }]);
  for (const locale of translationLocales) {
    db.saveNewDrafts(changed, locale, [{ ...changed.get(key), translation: 'automated draft' }]);
  }
  assert.equal(db.entries(changed, 'ko', key)[0].translation, '입장 방법');
  const done = updateSnapshot(db, changed, {}, 'done', next);
  assert.deepEqual(done.autoQueue, []);
  assert.deepEqual(done.languages.ko.approved, {});
  assert.equal(JSON.stringify(done).includes('automated draft'), false);
  assert.equal(updateSnapshot(db, updatedSources({ ...inputs, articles: [] }), {}, 'removed', next).autoQueue.length, 0);
});

test('ticket and stock facts reference current source keys and retain their original status codes', () => {
  const units = updatedSources();
  const facts = updateFacts('2026-12-24');
  const ikebukuro = facts.tickets.find(row => row.id === 'chiikawa-pocket5-ikebukuro-2026');
  assert.equal(ikebukuro.officialUrl, news.find(item => item.slug === ikebukuro.id).source);
  assert.ok(ikebukuro.receptions.some(row => row.visit === '2026-12-25' && row.day === '2026-12-24' && row.at === '19:00'));
  assert.ok(!ikebukuro.receptions.some(row => row.visit === '2027-01-01'));
  const event = facts.tickets.find(row => row.id === 'chiikawa-sushi-kyoto-takashimaya-2026');
  assert.equal(event.periods.find(period => period.start <= '2027-01-01' && period.end >= '2027-01-01').status, 'closed');
  for (const ticket of facts.tickets) assert.ok(units.has(ticket.titleKey));
  for (const report of facts.stock) {
    assert.ok(report.products.every(key => units.has(key) && key.startsWith(`stock.${report.storeId}.`)));
    for (const locale of translationLocales) assert.ok(messages[locale][report.status]);
  }
});
