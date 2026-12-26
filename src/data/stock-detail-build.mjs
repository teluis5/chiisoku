import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Run after translation coverage so deferred content is included in the dictionaries.
export function splitPageAssets(dir) {
  const assets = new Set();
  function save(type, json) {
    const hash = createHash('sha256').update(json).digest('hex').slice(0, 20);
    const path = '/_astro/' + type + '-' + hash + '.json';
    if (!assets.has(path)) writeFileSync(new URL('.' + path, dir), json);
    assets.add(path);
    return path;
  }
  const clinic = new URL('clinic/index.html', dir);
  const history = /<template\b[^>]*\bdata-clinic-history="(?:\d+|catalog)"[^>]*>([\s\S]*?)<\/template>/g;
  const clinicHtml = readFileSync(clinic, 'utf8').replace(history, (_, body) => {
    if (!body.includes('class="venues"') && !body.includes('class="notices"')) throw new Error('Invalid clinic history');
    return '<span hidden data-clinic-history="' + save('clinic', JSON.stringify(body)) + '"></span>';
  });
  if (/<template\b[^>]*data-clinic-history=/.test(clinicHtml)) throw new Error('Unsplit clinic history');
  writeFileSync(clinic, clinicHtml);

  const stock = new URL('stock/index.html', dir);
  const cards = /<article\b[^>]*\bdata-stock-card\b[^>]*>[\s\S]*?<\/article>/g;
  const stockHtml = readFileSync(stock, 'utf8');
  const archive = [];
  let count = 0;
  const initial = stockHtml.replace(cards, card => {
    if (++count <= 12) return card;
    archive.push(card);
    return '';
  });
  if (count !== Number(stockHtml.match(/data-stock-total="(\d+)"/)?.[1])) throw new Error('Stock card count mismatch');
  if (archive.length) {
    const path = save('stock-archive', JSON.stringify(archive.join('')));
    writeFileSync(stock, initial.replace('data-stock-list', 'data-stock-list data-stock-archive="' + path + '"'));
  }

  const pool = /<script\b[^>]*data-role="showcase-pool"[^>]*>([\s\S]*?)<\/script>/g;
  for (const file of readdirSync(fileURLToPath(dir), { recursive: true })) {
    if (!file.endsWith('.html')) continue;
    const path = new URL(file, dir);
    const html = readFileSync(path, 'utf8');
    if (!html.includes('data-role="showcase-pool"')) continue;
    const updated = html.replace(pool, (_, json) => {
      if (!Array.isArray(JSON.parse(json))) throw new Error('Invalid showcase pool in ' + file);
      return '<span hidden data-showcase-src="' + save('showcase', json) + '"></span>';
    });
    if (updated.includes('data-role="showcase-pool"')) throw new Error('Unsplit showcase in ' + file);
    writeFileSync(path, updated);
  }
}

// Astro renders the same accessible markup in dev and production. Move the
// heavy parts into small immutable assets only after CSS scoping and escaping.
export function splitStockDetails(dir) {
  const file = new URL('stock/items/index.html', dir);
  const html = readFileSync(file, 'utf8');
  const template = /<template\b[^>]*\bdata-stock-detail="(i-[a-z0-9]+)"[^>]*>([\s\S]*?)<\/template>/g;
  const urls = new Map();
  let batch = {};
  let bytes = 0;
  function flush() {
    if (!bytes) return;
    const json = JSON.stringify(batch);
    const hash = createHash('sha256').update(json).digest('hex').slice(0, 20);
    const path = '/_astro/stock-' + hash + '.json';
    writeFileSync(new URL('.' + path, dir), json);
    for (const id of Object.keys(batch)) urls.set(id, path);
    batch = {};
    bytes = 0;
  }
  for (const [, id, body] of html.matchAll(template)) {
    if (!body.includes('data-shop=') || id in batch || urls.has(id)) throw new Error('Invalid stock item ' + id);
    if (bytes + Buffer.byteLength(body) > 48000) flush();
    batch[id] = body;
    bytes += Buffer.byteLength(body);
  }
  flush();
  if (!urls.size || urls.size !== (html.match(/data-stock-detail=/g) ?? []).length) {
    throw new Error('Stock detail templates do not match the product index');
  }
  writeFileSync(file, html.replace(template, (_, id) => '<span hidden data-history="' + urls.get(id) + '"></span>'));
}

// Cloudflare can match the generic :store rule even when a more specific
// dynamic rule appears first. Never emit overlapping product patterns.
export function storeStockRedirects(rules, guides, venues) {
  const fixed = rules.filter(line => !/[:*]/.test(line.split(' ')[0]));
  const dynamic = rules.filter(line => /[:*]/.test(line.split(' ')[0]));
  const other = dynamic.filter(line => !line.startsWith('/stock/stores/:store/products/'));
  const direct = [];
  for (const id of [...guides, ...venues]) {
    const from = '/stock/stores/' + id;
    const guide = guides.includes(id);
    if (guide && venues.includes(id)) throw new Error('Duplicate store page ' + from);
    const to = guide ? '/shops/' + id + '/' : from + '/';
    for (const slash of ['/', '']) {
      if (guide) fixed.push(from + slash + ' ' + to + ' 301');
      direct.push(from + '/products/:product' + slash + ' ' + to + '#:product 301');
    }
  }
  // For a larger directory the original rules route via the store URL.
  // That extra redirect preserves the product fragment on a permanent guide.
  const selected = direct.length + other.length <= 100 ? [...direct, ...other] : dynamic;
  if (fixed.length > 2000 || selected.length > 100) throw new Error('Too many redirects for Workers Static Assets');
  return [...fixed, ...selected];
}
