import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
export default defineConfig({ site: 'https://chiisoku.com', trailingSlash: 'always', integrations: [sitemap({ filter: (page) => !new URL(page).pathname.startsWith('/admin/') }), mdx()] });
