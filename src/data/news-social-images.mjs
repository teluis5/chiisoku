import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

/** @param {string} slug */
export function newsSocialImage(slug) {
  const filename = `${slug}.png`;
  const stored = existsSync(resolve('public', 'og', 'news', filename));
  return { path: stored ? `/og/news/${filename}` : `/og/articles/${filename}`, generated: !stored };
}

/**
 * @param {{ slug: string }[]} articles
 * @param {string} site
 * @returns {import('astro').AstroIntegration}
 */
export function checkNewsSocialImages(articles, site) {
  return {
    name: 'check-news-social-images',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        let generatedCount = 0;
        for (const { slug } of articles) {
          const { path, generated } = newsSocialImage(slug);
          const html = await readFile(new URL(`news/${slug}/index.html`, dir), 'utf8');
          const imageUrl = new URL(path, site).href;
          if (!html.includes(`<meta property="og:image" content="${imageUrl}"`)
            || !html.includes(`<meta name="twitter:image" content="${imageUrl}"`)) {
            throw new Error(`シェア画像のURLが記事のメタタグと一致しません (${slug})`);
          }

          const png = await readFile(new URL(`.${path}`, dir));
          if (png.length < 24 || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
            || png.toString('ascii', 12, 16) !== 'IHDR'
            || png.readUInt32BE(16) !== 1200 || png.readUInt32BE(20) !== 630) {
            throw new Error(`シェア画像には1200 × 630のPNGが必要です (${path})`);
          }
          if (generated) generatedCount++;
        }

        const generatedDir = new URL('og/articles/', dir);
        const generatedPngs = existsSync(generatedDir)
          ? (await readdir(generatedDir)).filter((name) => name.endsWith('.png'))
          : [];
        if (generatedPngs.length !== generatedCount) {
          throw new Error('記事別画像がないニュース記事の件数と、自動生成されたPNGの件数が一致しません。');
        }
        logger.info(`${articles.length}記事のシェア画像を確認しました（既存${articles.length - generatedCount}件、自動生成${generatedCount}件）。`);
      },
    },
  };
}
