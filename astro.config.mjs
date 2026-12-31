import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { splitPageAssets, splitStockDetails, storeStockRedirects } from './src/data/stock-detail-build.mjs';
import mdxSanitize from './src/data/mdx-sanitize-build.mjs';
import { checkNewsSocialImages } from './src/data/news-social-images.mjs';
import { checkPageTranslations } from './src/data/page-translation-coverage.mjs';
import { localizedPages } from './src/data/localized-pages.mjs';
import { defaultLocale, originalPath, translationLocales } from './src/data/i18n.mjs';
import rakutenAffiliateIds from './src/data/rakuten-affiliate-build.mjs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import { news } from './src/data/news';
import './src/data/editorial-targets.ts';

const NOINDEX_PREFIXES = ['/my/', '/today/', '/collection/', '/shopping/', '/map/', '/favorites/', '/notifications/', '/oshi/', '/tickets/', '/items/', '/planner/', '/community/', '/search/', '/tags/', '/stock/stores/', '/stock/items/', '/stock/images/', '/events/monthly/', '/categories/', '/guides/restaurant/', '/guides/trip/', '/anime-movie/', '/games/'];
const NOINDEX_NEWS_SLUGS = new Set(news.filter((item) => item.noindex).map((item) => item.slug));
const site = 'https://chiisoku.com';
const localizedUrls = [];

export default defineConfig({
  site,
  trailingSlash: 'always',
  integrations: [mdxSanitize(), rakutenAffiliateIds(), 
    mdx(),
    checkNewsSocialImages(news, site),
    checkPageTranslations(),
    {
      name: 'stock-detail-assets',
      hooks: { 'astro:build:done': ({ dir }) => {
        splitStockDetails(dir);
        splitPageAssets(dir);
      } },
    },
    {
      name: 'merge-store-stock',
      hooks: {
        'astro:build:done': ({ dir }) => {
          // Keep static paths fragment-free so browsers carry old #p-… bookmarks forward.
          const file = new URL('_redirects', dir);
          const rules = readFileSync(file, 'utf8').trimEnd().split(/\r?\n/);
          const ids = path => {
            const folder = new URL(path + '/', dir);
            if (!existsSync(folder)) return [];
            return readdirSync(folder, { withFileTypes: true })
              .filter(entry => entry.isDirectory() && existsSync(new URL(entry.name + '/index.html', folder)))
              .map(entry => entry.name);
          };
          const redirects = storeStockRedirects(rules, ids('shops'), ids('stock/stores'));
          writeFileSync(file, [...redirects, ''].join('\n'));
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
    // The translated HTML is generated after Astro collects its own routes.
    localizedPages(site, localizedUrls),
    sitemap({
      customPages: localizedUrls,
      i18n: {
        defaultLocale,
        locales: Object.fromEntries([defaultLocale, ...translationLocales].map(code => [code.toLowerCase(), code])),
      },
      filter: (page) => {
        const pathname = originalPath(new URL(page).pathname);
        if (pathname !== '/tickets/' && NOINDEX_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return false;
        if (pathname.startsWith('/guides/releases/') && pathname !== '/guides/releases/') return false;
        const newsMatch = pathname.match(/^\/news\/([^/]+)\/$/);
        if (newsMatch && NOINDEX_NEWS_SLUGS.has(newsMatch[1])) return false;
        return true;
      },
    }),
  ],
});
