import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { news } from './news.ts';
import { events, getTicketStatusPeriods, getEventXTicketNotices } from './events.ts';
import { japanDate } from './event-title.ts';
import { editorialUpdates } from './editorial-updates.ts';
import { stockReports, productRouteId, normalizeProductName } from './stock-reports.ts';
import { getObservedLineTickets, getStandaloneLineTicketEvents, lineTicketVenues } from './line-ticket-observations.ts';
import { getCollectedTicketLinks } from './collected-ticket-links.ts';
import { reminderReceptions, ticketLinks } from './ticket-reminders.ts';
import reminders from './ticket-reminders.json' with { type: 'json' };
import { nextCalendarDate } from './ticket-reminder-dates.js';
import { approvedTranslations, translationSources } from './translation-catalog.mjs';
import { messages, translationLocales } from './i18n.mjs';

function bodyRevision(slug) {
  const file = new URL(`../content/blog/${slug}/index.mdx`, import.meta.url);
  if (!existsSync(file)) return null;
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

export function updatedSources({
  articles = news, calendar = events, updates = editorialUpdates, reports = stockReports, venues = lineTicketVenues,
  mdxRevision = bodyRevision,
} = {}) {
  const fields = [];
  function add(key, text, context) {
    fields.push({ key, text, context });
  }
  for (const article of articles) {
    const key = `news.${article.slug}`;
    const mdx = mdxRevision(article.slug);
    const context = [article.source, article.updatedDate, mdx];
    add(`${key}.title`, article.title, context);
    add(`${key}.summary`, article.summary, context);
    // The MDX component replaces sections in the published article.
    if (mdx) continue;
    for (const [index, section] of article.sections.entries()) {
      const part = `${key}.section.${index}`;
      add(`${part}.heading`, section.heading, context);
      for (const field of ['paragraphs', 'bullets']) {
        for (const [i, text] of (section[field] ?? []).entries()) {
          add(`${part}.${field}.${i}`, text, [...context, section.heading]);
        }
      }
    }
  }
  for (const update of updates) {
    const key = `update.${update.target}.${update.topic}`;
    const context = [update.source, update.date, update.validThrough];
    add(`${key}.title`, update.title, context);
    for (const [i, text] of update.paragraphs.entries()) {
      add(`${key}.paragraphs.${i}`, text, [...context, update.title]);
    }
  }
  for (const event of calendar) {
    if (event.category !== 'イベント') continue;
    const key = `event.${event.id}`;
    add(`${key}.title`, event.title);
    if (event.participationNote) {
      add(`${key}.participationNote`, event.participationNote,
        [event.title, event.start, event.end, event.officialUrl, event.ticketApplicationUrl,
          event.ticketPeriods, event.ticketNotRequiredPeriods, event.closedDates, event.ticketReceptions]);
    }
  }
  for (const venue of venues) add(`line.${venue.id}.title`, venue.venue);
  const products = new Map();
  for (const report of reports) {
    for (const name of report.products) {
      const key = `stock.${report.storeId}.${productRouteId(report.storeId, name)}`;
      const normalized = normalizeProductName(name);
      if (products.has(key) && products.get(key) !== normalized) throw new Error(`Product ID collision: ${key}`);
      products.set(key, normalized);
    }
  }
  for (const [key, name] of products) add(key, name);
  return translationSources(undefined, undefined, fields);
}

// Keep the original facts next to the translations. A translated label never decides admission or availability.
export function updateFacts(today = japanDate()) {
  const calendar = [...events, ...getStandaloneLineTicketEvents(today)];
  const tickets = calendar.filter(event => event.category === 'イベント' && event.end >= today)
    .map(event => {
      const reminder = reminders.find(entry => entry.id === event.id);
      const periods = getTicketStatusPeriods(event);
      const receptions = [...(event.ticketReceptions ?? [])];
      if (reminder) {
        for (const period of periods.filter(period => period.status === 'required')) {
          for (let day = period.start; day <= period.end; day = nextCalendarDate(day)) {
            if (day >= today) receptions.push(...reminderReceptions(reminder, day));
          }
        }
      }
      const titleKey = reminder ? `ticket.${event.id}.title`
        : `${events.includes(event) ? 'event' : 'line'}.${event.id}.title`;
      return {
        id: event.id, titleKey, start: event.start, end: event.end, periods, receptions,
        ...ticketLinks(event, reminder, news.find(item => item.slug === event.id)?.source),
        notices: getEventXTicketNotices(event, today),
        observed: getObservedLineTickets(event, today), collected: getCollectedTicketLinks(event, today),
        freeEntryFrom: event.freeEntryFrom,
      };
    });
  const stock = stockReports.map(({ storeId, id, status, reportedAt, restockDate, sourceUrl, products }) => ({
    storeId, id, status, reportedAt, restockDate, sourceUrl,
    products: products.map(name => `stock.${storeId}.${productRouteId(storeId, name)}`),
  }));
  return { today, tickets, stock };
}

export function updateSnapshot(catalog, units, facts, commit, previous) {
  const rows = catalog.snapshot(units);
  const languages = Object.fromEntries(translationLocales.map(locale => [locale, {
    messages: messages[locale],
    approved: approvedTranslations(rows[locale]),
    pending: rows[locale].filter(row => row.status !== 'approved').map(({ key, status }) => ({ key, status })),
  }]));
  const sources = [...units.values()];
  // The first run establishes a baseline. Only subsequent additions and edits need automatic drafts.
  const old = new Map(previous?.sources.map(unit => [unit.key, unit.revision]));
  const waiting = new Set(previous?.autoQueue);
  const pending = new Set(Object.values(rows).flatMap(entries =>
    entries.filter(row => row.status === 'stale' || row.status === 'missing').map(row => row.key)));
  const autoQueue = sources.filter(unit => pending.has(unit.key)
    && (waiting.has(unit.key) || (previous && old.get(unit.key) !== unit.revision))).map(unit => unit.key);
  return { commit, facts, sources, languages, autoQueue };
}
