import assert from 'node:assert/strict';
import { mkdtempSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { defaultLocale, messages, translationLocales } from '../src/data/i18n.mjs';
import { openTranslationCatalog, translationSources } from '../src/data/translation-catalog.mjs';

const shops = [
  { id: 'store', name: '店舗', place: '会場', visit: { access: '駅から徒歩5分', address: '住所' } },
  { id: 'popup', name: '催事', place: '会場', temporary: true, visit: { access: '駅から徒歩5分' } },
];
const reminders = [{ id: 'event', title: '催事の整理券', hour: 19, lineUrl: 'https://example.com' }];
const key = 'shop.store.access';

test('locale dictionaries cover the Japanese keys and keep ticket requirements distinct', () => {
  const keys = Object.keys(messages[defaultLocale]).sort();
  for (const locale of translationLocales) {
    assert.equal(Intl.getCanonicalLocales(locale)[0], locale);
    assert.deepEqual(Object.keys(messages[locale]).sort(), keys);
    assert.ok(Object.values(messages[locale]).every(message => message.trim()));
    assert.equal(new Set(['required', 'free', 'unknown', 'entry-required', 'closed', 'applicationEnded']
      .map(status => messages[locale][status])).size, 6);
  }
});

test('source units use current store and ticket IDs and exclude booking time, URL, and temporary stores', () => {
  const current = translationSources();
  assert.ok(current.has('shop.mogumogu-fushimi.access'));
  assert.ok(current.has('ticket.chiikawa-pocket5-ikebukuro-2026.title'));
  const units = translationSources(shops, reminders);
  assert.deepEqual([...units.keys()], ['shop.store.name', 'shop.store.place', key, 'ticket.event.title']);
  assert.deepEqual(translationSources(shops, [{ ...reminders[0], hour: 18, lineUrl: 'https://example.org' }]), units);
  assert.throws(() => translationSources([...shops, shops[0]], reminders), /Duplicate/);
});

test('only exact approved translations export, and edits or source changes require review', (t) => {
  const db = openTranslationCatalog(':memory:');
  t.after(() => db.close());
  const units = translationSources(shops, reminders);
  const draft = { ...units.get(key), translation: '역에서 걸어서 5분' };

  assert.throws(() => db.saveDrafts(units, 'zh', [draft]), /Unsupported/);
  assert.throws(() => db.approve(units, 'ko', [draft]), /No matching draft/);
  assert.throws(() => db.saveDrafts(units, 'ko', [draft, draft]), /Duplicate translation/);
  assert.equal(db.entries(units, 'ko', key)[0].status, 'missing');
  db.saveDrafts(units, 'ko', [draft]);
  assert.equal(db.entries(units, 'ko', key)[0].status, 'draft');
  assert.deepEqual(db.approved(units, 'ko'), {});
  assert.throws(() => db.approve(units, 'ko', [{ ...draft, translation: '다른 번역' }]), /No matching draft/);
  db.approve(units, 'ko', [draft]);
  db.saveDrafts(units, 'ko', [draft]); // Importing the same text again keeps the approval.
  assert.deepEqual(db.approved(units, 'ko'), { [key]: { revision: draft.revision, translation: draft.translation } });
  assert.deepEqual(db.approved(units, 'zh-Hant'), {});

  const changed = translationSources([{ ...shops[0], visit: { ...shops[0].visit, address: '新住所' } }], reminders);
  assert.equal(changed.get(key).source, units.get(key).source);
  assert.equal(db.entries(changed, 'ko', key)[0].status, 'stale');
  assert.equal(db.entries(changed, 'ko', key)[0].translation, '');
  assert.throws(() => db.saveDrafts(changed, 'ko', [draft]), /Source changed/);
  assert.deepEqual(db.approved(changed, 'ko'), {});
  assert.deepEqual(db.approved(translationSources([], reminders), 'ko'), {});
  db.saveDrafts(units, 'ko', [{ ...draft, translation: '역에서 도보 5분' }]);
  assert.equal(db.entries(units, 'ko', key)[0].status, 'draft');
});

test('the catalog persists between runs and rejects another application database', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'chiisoku-translations-'));
  const path = join(dir, 'translations.sqlite3');
  const foreignPath = join(dir, 'other.sqlite3');
  const another = new DatabaseSync(foreignPath);
  another.exec('CREATE TABLE other (id INTEGER)');
  another.close();
  const units = translationSources(shops, reminders);
  const row = { ...units.get(key), translation: 'A five-minute walk from the station' };
  let catalog = openTranslationCatalog(path);
  t.after(() => {
    catalog?.close();
    unlinkSync(path);
    unlinkSync(foreignPath);
    rmdirSync(dir);
  });
  catalog.saveDrafts(units, 'en', [row]);
  catalog.close();
  catalog = null;
  catalog = openTranslationCatalog(path);
  assert.equal(catalog.entries(units, 'en', key)[0].translation, row.translation);
  assert.throws(() => openTranslationCatalog(foreignPath), /not an empty database/);
});
