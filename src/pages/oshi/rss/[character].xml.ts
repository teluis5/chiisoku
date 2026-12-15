import type { APIRoute } from 'astro';
import { news } from '../../../data/news';
import { oshiCharacters } from '../../../data/oshi-characters';

const origin = 'https://chiisoku.com';
const xml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function getStaticPaths() {
  return oshiCharacters.map(character => ({ params: { character } }));
}

export const GET: APIRoute = ({ params }) => {
  const character = params.character ?? '';
  const title = `${character}の新着記事｜ちいそく`;
  const feed = news.filter(item => !item.noindex && item.characters.includes(character))
    .sort((a,b) => b.date.localeCompare(a.date))
    .slice(0,20)
    .map(item => {
      const url = `${origin}/news/${item.slug}/`;
      return `<item><title>${xml(item.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(item.date + 'T00:00:00+09:00').toUTCString()}</pubDate><description>${xml(item.summary)}</description></item>`;
    }).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(title)}</title><link>${origin}/oshi/</link><description>${xml(title)}</description><language>ja</language>${feed}</channel></rss>`, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
};
