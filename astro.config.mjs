import { readdirSync } from 'node:fs';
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
