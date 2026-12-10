import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';

const NOINDEX_PREFIXES = ['/favorites/', '/notifications/', '/oshi/', '/tickets/', '/items/'];
const NOINDEX_NEWS_SLUGS = new Set([
  'taichung-popup-2026',
  'hanyu-popup-2026',
  'narita-popup-2026',
  'kyoto-popup-2026',
  'ikebukuro-popup-2026',
  'asahikawa-popup-2026',
  'hamamatsu-popup-2026',
  'ota-popup-2026',
]);

export default defineConfig({
  site: 'https://chiisoku.com',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname;
        if (NOINDEX_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return false;
        const newsMatch = pathname.match(/^\/news\/([^/]+)\/$/);
        if (newsMatch && NOINDEX_NEWS_SLUGS.has(newsMatch[1])) return false;
        return true;
      },
    }),
    mdx(),
  ],
});
