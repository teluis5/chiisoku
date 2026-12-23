import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { splitStockDetails } from './src/data/stock-detail-build.mjs';
import mdxSanitize from './src/data/mdx-sanitize-build.mjs';
import { checkNewsSocialImages } from './src/data/news-social-images.mjs';
import rakutenAffiliateIds from './src/data/rakuten-affiliate-build.mjs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import { news } from './src/data/news';
import './src/data/editorial-targets.ts';

const NOINDEX_PREFIXES = ['/favorites/', '/notifications/', '/oshi/', '/tickets/', '/items/', '/planner/', '/community/', '/search/', '/tags/', '/stock/stores/', '/stock/items/', '/stock/images/', '/events/monthly/', '/categories/', '/guides/restaurant/', '/guides/trip/', '/anime-movie/', '/games/'];
const NOINDEX_NEWS_SLUGS = new Set(news.filter((item) => item.noindex).map((item) => item.slug));
const site = 'https://chiisoku.com';

export default defineConfig({
  site,
  trailingSlash: 'always',
  integrations: [mdxSanitize(), rakutenAffiliateIds(), 
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname;
        if (pathname !== '/tickets/' && NOINDEX_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return false;
        if (pathname.startsWith('/guides/releases/') && pathname !== '/guides/releases/') return false;
        const newsMatch = pathname.match(/^\/news\/([^/]+)\/$/);
        if (newsMatch && NOINDEX_NEWS_SLUGS.has(newsMatch[1])) return false;
        return true;
      },
    }),
    mdx(),
    checkNewsSocialImages(news, site),
    {
      name: 'stock-detail-assets',
      hooks: { 'astro:build:done': ({ dir }) => splitStockDetails(dir) },
    },
    {
      name: 'merge-store-stock',
      hooks: {
        'astro:build:done': ({ dir }) => {
          // Keep static paths fragment-free so browsers carry old #p-… bookmarks forward.
          const file = new URL('_redirects', dir);
          const rules = readFileSync(file, 'utf8').trimEnd().split(/\r?\n/);
          const redirects = [];
          for (const entry of readdirSync(new URL('shops/', dir), { withFileTypes: true })) {
            if (!entry.isDirectory() || !existsSync(new URL('shops/' + entry.name + '/index.html', dir))) continue;
            const from = '/stock/stores/' + entry.name;
            const to = '/shops/' + entry.name + '/';
            if (existsSync(new URL('.' + from + '/index.html', dir))) throw new Error('Duplicate store page ' + from);
            for (const slash of ['/', '']) {
              redirects.push(from + slash + ' ' + to + ' 301');
              redirects.push(from + '/products/:product' + slash + ' ' + to + '#:product 301');
            }
          }
          // Specific rules precede the shared fallback for temporary venues.
          writeFileSync(file, [...redirects, ...rules, ''].join('\n'));
        },
      },
    },
    {
      name: 'single-ticket-page',
      hooks: {
        'astro:build:done': ({ dir }) => {
          const files = readdirSync(new URL('tickets/', dir), { withFileTypes: true });
          if (files.length !== 1 || !files[0].isFile() || files[0].name !== 'index.html') {
            throw new Error('整理券の公開先は /tickets/ の1ページです。会場は ticket-details のデータに追加してください。');
          }
        },
      },
    },
  ],
});
