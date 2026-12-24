import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import shops from './shop-master.json' with { type: 'json' };
import ticketReminders from './ticket-reminders.json' with { type: 'json' };
import { translationLocales } from './i18n.mjs';

const applicationId = 0x43485452; // CHTR

export function translationSources(shopRecords = shops, reminders = ticketReminders, additional = []) {
  const units = new Map();
  function add(key, text, context = []) {
    if (typeof text !== 'string' || !text.trim()) throw new Error(`Missing Japanese source: ${key}`);
    if (units.has(key)) throw new Error(`Duplicate translation source: ${key}`);
    const source = text.trim();
    const revision = createHash('sha256').update(JSON.stringify([key, source, context])).digest('hex');
    units.set(key, { key, revision, source });
  }
  for (const shop of shopRecords) {
    if (!shop.visit || shop.temporary || shop.endsOn) continue;
    const key = `shop.${shop.id}`;
    add(`${key}.name`, shop.name);
    add(`${key}.place`, shop.place);
    add(`${key}.access`, shop.visit.access, [shop.name, shop.place, shop.visit.address, shop.visit.accessUrl]);
  }
  for (const reminder of reminders) add(`ticket.${reminder.id}.title`, reminder.title);
  for (const { key, text, context } of additional) add(key, text, context);
  return units;
}

export function openTranslationCatalog(path) {
  const db = new DatabaseSync(path);
  function transaction(work) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  try {
    db.exec('PRAGMA busy_timeout = 5000');
    transaction(() => {
      const { user_version: version } = db.prepare('PRAGMA user_version').get();
      const { application_id: owner } = db.prepare('PRAGMA application_id').get();
      if (owner === applicationId && version === 1) return;
      if (owner !== 0 || version !== 0 || db.prepare('SELECT 1 FROM sqlite_schema LIMIT 1').get()) {
        throw new Error('The file is not an empty database or a supported Chiisoku translation catalog');
      }
      db.exec(`
        CREATE TABLE translations (
          locale TEXT NOT NULL CHECK (locale IN ('ko', 'zh-Hans', 'zh-Hant', 'en')),
          unit_key TEXT NOT NULL,
          source_revision TEXT NOT NULL CHECK (length(source_revision) = 64),
          translation TEXT NOT NULL CHECK (length(trim(translation)) > 0),
          status TEXT NOT NULL CHECK (status IN ('draft', 'approved')),
          PRIMARY KEY (locale, unit_key, source_revision)
        ) STRICT;
        PRAGMA application_id = ${applicationId};
        PRAGMA user_version = 1;
      `);
    });
  } catch (error) {
    db.close();
    throw error;
  }

  const lookup = db.prepare(`
    SELECT unit_key, source_revision, translation, status
    FROM translations WHERE locale = ? ORDER BY unit_key, source_revision
  `);
  const saveDraft = db.prepare(`
    INSERT INTO translations VALUES (?, ?, ?, ?, 'draft')
    ON CONFLICT (locale, unit_key, source_revision) DO UPDATE SET
      translation = excluded.translation, status = 'draft'
    WHERE translations.translation != excluded.translation
  `);
  const approveDraft = db.prepare(`
    UPDATE translations SET status = 'approved'
    WHERE locale = ? AND unit_key = ? AND source_revision = ? AND translation = ?
  `);
  const insertNew = db.prepare(`
    INSERT INTO translations VALUES (?, ?, ?, ?, 'draft')
    ON CONFLICT (locale, unit_key, source_revision) DO NOTHING
  `);
  const assertLocale = (locale) => {
    if (!translationLocales.includes(locale)) throw new Error(`Unsupported translation locale: ${locale}`);
  };

  function entries(units, locale, prefix = '') {
    assertLocale(locale);
    const current = new Map();
    const outdated = new Set();
    for (const row of lookup.all(locale)) {
      const unit = units.get(row.unit_key);
      if (unit?.revision === row.source_revision) current.set(row.unit_key, row);
      else outdated.add(row.unit_key);
    }
    return Array.from(units.values()).filter(unit => unit.key.startsWith(prefix)).map(unit => {
      const row = current.get(unit.key);
      return {
        ...unit,
        status: row?.status ?? (outdated.has(unit.key) ? 'stale' : 'missing'),
        translation: row?.translation ?? '',
      };
    });
  }

  function write(units, locale, rows, mode = 'draft') {
    assertLocale(locale);
    if (!Array.isArray(rows) || !rows.length) throw new Error('Expected a nonempty array of translations');
    const seen = new Set();
    return transaction(() => {
      for (const { key, revision, translation } of rows) {
        if (!units.has(key) || units.get(key).revision !== revision) {
          throw new Error(`Source changed or missing: ${key}`);
        }
        if (seen.has(key)) throw new Error(`Duplicate translation: ${key}`);
        seen.add(key);
        if (typeof translation !== 'string' || !translation.trim()) throw new Error(`Empty translation: ${key}`);
        const text = translation.trim();
        if (mode === 'new') {
          insertNew.run(locale, key, revision, text);
        } else if (mode === 'draft') {
          saveDraft.run(locale, key, revision, text);
        } else if (approveDraft.run(locale, key, revision, text).changes !== 1) {
          throw new Error(`No matching draft to approve: ${key}`);
        }
      }
      return seen.size;
    });
  }

  return {
    entries,
    saveDrafts: (units, locale, rows) => write(units, locale, rows),
    saveNewDrafts: (units, locale, rows) => write(units, locale, rows, 'new'),
    approve: (units, locale, rows) => write(units, locale, rows, 'approve'),
    approved: (units, locale) => approvedTranslations(entries(units, locale)),
    snapshot: (units) => transaction(() => Object.fromEntries(
      translationLocales.map(locale => [locale, entries(units, locale)]),
    )),
    close: () => db.close(),
  };
}

export function approvedTranslations(rows) {
  return Object.fromEntries(rows.filter(row => row.status === 'approved')
    .map(({ key, revision, translation }) => [key, { revision, translation }]));
}
