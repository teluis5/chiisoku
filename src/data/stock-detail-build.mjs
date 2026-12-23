import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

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
