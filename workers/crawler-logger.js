const BOT_RULES = [
  { type: 'adsense', pattern: /Mediapartners-Google/i },
  { type: 'adsbot', pattern: /AdsBot-Google|Google-Display-Ads-Bot|Google-AdWords/i },
  { type: 'googlebot', pattern: /Googlebot/i },
];

function classifyBot(userAgent) {
  if (!userAgent) return null;
  for (const rule of BOT_RULES) {
    if (rule.pattern.test(userAgent)) return rule.type;
  }
  return null;
}

function toJstIso(date = new Date()) {
  const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return jst.toISOString().replace('Z', '+09:00');
}

async function appendKvLog(kv, key, entry, maxItems = 500) {
  try {
    const raw = await kv.get(key);
    const list = raw ? JSON.parse(raw) : [];
    const safeList = Array.isArray(list) ? list : [];
    safeList.unshift(entry);
    if (safeList.length > maxItems) safeList.length = maxItems;
    await kv.put(key, JSON.stringify(safeList));
  } catch {
    // ログ保存失敗でレスポンスを壊さない
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/reader-config.json') {
      // Only expose the Firebase Web app identifier, never an OAuth secret or Admin credentials.
      const key = env.CHIISOKU_READER_WEB_KEY;
      if (request.method !== 'GET' || !/^AIza[\w-]{35}$/.test(key ?? '')) {
        return new Response(null, {status:404, headers:{'Cache-Control':'no-store'}});
      }
      return Response.json({apiKey:key}, {headers:{
        'Cache-Control':'public, max-age=300', 'X-Robots-Tag':'noindex',
        'Cross-Origin-Resource-Policy':'same-origin', 'X-Content-Type-Options':'nosniff',
      }});
    }
    let response = await env.ASSETS.fetch(request);
    if ((url.pathname === '/events/' || url.pathname === '/events') && url.searchParams.has('q')
      && response.status === 200 && response.headers.get('content-type')?.includes('text/html')) {
      response = new HTMLRewriter().on('script[src*="adsbygoogle.js"]', {
        element(script) { script.remove(); },
      }).transform(response);
    }

    try {
      const ua = request.headers.get('user-agent') || '';
      const botType = classifyBot(ua);
      if (!botType) return response;

      const entry = {
        at: toJstIso(),
        bot: botType,
        status: response.status,
        method: request.method,
        path: url.pathname + url.search,
        ua: ua.slice(0, 200),
        ray: request.headers.get('cf-ray') || '',
        country: request.cf?.country || '',
      };

      console.log('[bot-crawl]', JSON.stringify(entry));

      const kv = env?.CRAWLER_LOG_KV;
      if (kv && typeof kv.get === 'function' && typeof kv.put === 'function') {
        const key = botType === 'googlebot' ? 'recent:googlebot' : 'recent:ads';
        ctx.waitUntil(appendKvLog(kv, key, entry, 500));
      }
    } catch {
      // 計測処理の例外は完全に無視し、本来のレスポンスをそのまま返す
    }

    return response;
  },
};
