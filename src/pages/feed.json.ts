import { news } from '../data/news';
import { events } from '../data/events';

export const GET = () => new Response(JSON.stringify({ news, events }), {
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
});
