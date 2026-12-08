import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';

const NOINDEX_PREFIXES = ['/favorites/', '/notifications/', '/oshi/', '/tickets/'];

export default defineConfig({
  site: 'https://chiisoku.com',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname;
        return !NOINDEX_PREFIXES.some((prefix) => pathname.startsWith(prefix));
      },
    }),
    mdx(),
  ],
});
