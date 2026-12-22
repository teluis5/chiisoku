import type { APIRoute } from 'astro';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { news, type NewsItem } from '../../../data/news';
import { newsSocialImage } from '../../../data/news-social-images.mjs';

const width = 1200;
const height = 630;
const font = createRequire(import.meta.url).resolve('@expo-google-fonts/noto-sans-jp/700Bold/NotoSansJP_700Bold.ttf');
const palette: Record<NewsItem['category'], [string, string]> = {
  'ポップアップ': ['#f8e8eb', '#9a3853'],
  'グッズ': ['#e8f1f6', '#315f7c'],
  'コラボ': ['#f7f0df', '#765b26'],
  '店舗・カフェ': ['#f0e9e3', '#71543e'],
  'アニメ・映画': ['#eee9f5', '#665188'],
  'ゲーム': ['#e8f1e9', '#476b4b'],
};

export function getStaticPaths() {
  return news
    .filter(({ slug }) => newsSocialImage(slug).generated)
    .map((item) => ({ params: { slug: item.slug }, props: { item } }));
}

async function textImage(value: string, color: string, size: number, maxWidth: number) {
  const escaped = value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return sharp({
    text: {
      text: `<span foreground="${color}">${escaped}</span>`,
      font: `Noto Sans JP Bold ${size}`,
      fontfile: font,
      width: maxWidth,
      wrap: 'word-char',
      rgba: true,
    },
  }).png().toBuffer({ resolveWithObject: true });
}

async function articleCard(item: NewsItem) {
  const [tint, accent] = palette[item.category] ?? palette['ポップアップ'];
  const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="1200" height="630" fill="${tint}"/>
    <rect x="22" y="22" width="1156" height="586" rx="29" fill="#fffdf9"/>
    <circle cx="1128" cy="522" r="170" fill="${tint}"/>
    <circle cx="1128" cy="522" r="114" fill="#fffdf9"/>
    <rect x="72" y="68" width="8" height="32" rx="4" fill="${accent}"/>
    <path d="M72 503H1128" stroke="${accent}" opacity=".25"/>
  </svg>`);
  const heading = item.title.trim().replace(/\s+/g, ' ');
  let title = await textImage(heading, '#342d2c', heading.length > 35 ? 50 : 60, 1040);
  if (title.info.height > 315) title = await textImage(heading, '#342d2c', 42, 1040);
  if (title.info.height > 315) {
    const chars = [...new Intl.Segmenter('ja').segment(heading)].map(({ segment }) => segment);
    let retained = Math.min(chars.length - 1, 100);
    do {
      title = await textImage(chars.slice(0, retained).join('') + '…', '#342d2c', 42, 1040);
      retained = Math.max(0, retained - 8);
    } while (title.info.height > 315 && retained > 0);
  }
  const [category, brand, date] = await Promise.all([
    textImage(item.category, accent, 26, 400),
    textImage('ちいそく', accent, 34, 270),
    textImage(item.date.replaceAll('-', '.'), '#6d6260', 24, 240),
  ]);
  return sharp(background).composite([
    { input: category.data, left: 97, top: 67 },
    { input: title.data, left: 76, top: Math.round(147 + (328 - title.info.height) / 2) },
    { input: brand.data, left: 76, top: 536 },
    { input: date.data, left: 1126 - date.info.width, top: 548 },
  ]).png().toBuffer();
}

export const GET: APIRoute = async ({ props }) => {
  const image = await articleCard(props.item as NewsItem);
  return new Response(Uint8Array.from(image), { headers: { 'Content-Type': 'image/png' } });
};
