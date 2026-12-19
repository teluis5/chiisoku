import mdxSanitize from './src/data/mdx-sanitize-build.mjs';
import rakutenAffiliateIds from './src/data/rakuten-affiliate-build.mjs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import { news } from './src/data/news';
import { stockHistoryPaths } from './src/data/stock-reports';

const NOINDEX_PREFIXES = ['/favorites/', '/notifications/', '/oshi/', '/tickets/', '/items/', '/planner/', '/community/', '/search/', '/tags/', '/stock/stores/', '/stock/items/', '/stock/images/', '/events/monthly/', '/categories/', '/guides/restaurant/', '/guides/trip/', '/anime-movie/', '/games/'];
const NOINDEX_NEWS_SLUGS = new Set(news.filter((item) => item.noindex).map((item) => item.slug));

export default defineConfig({
  site: 'https://chiisoku.com',
  trailingSlash: 'always',
  integrations: [mdxSanitize(), rakutenAffiliateIds(), 
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname;
        if (pathname !== '/tickets/' && NOINDEX_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return false;
        if (pathname.startsWith('/guides/releases/') && pathname !== '/guides/releases/') return false;
        if (pathname.startsWith('/stock/stores/') && pathname.includes('/products/')) return stockHistoryPaths.has(pathname);
        const newsMatch = pathname.match(/^\/news\/([^/]+)\/$/);
        if (newsMatch && NOINDEX_NEWS_SLUGS.has(newsMatch[1])) return false;
        return true;
      },
    }),
    mdx(),
  ],
});
