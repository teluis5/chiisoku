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

async function appendKvLog(kv, key, entry, maxItems = 100) {
  try {
    const raw = await kv.get(key);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(entry);
    if (list.length > maxItems) list.length = maxItems;
    await kv.put(key, JSON.stringify(list));
  } catch {
    // ログ保存失敗でレスポンスを壊さない
  }
}

export async function onRequest(context) {
  const response = await context.next();

  try {
    const ua = context.request.headers.get('user-agent') || '';
    const botType = classifyBot(ua);
    if (!botType) return response;

    const url = new URL(context.request.url);
    const entry = {
      at: toJstIso(),
      bot: botType,
      status: response.status,
      method: context.request.method,
      path: url.pathname + url.search,
      ua: ua.slice(0, 200),
      ray: context.request.headers.get('cf-ray') || '',
      country: context.request.cf?.country || '',
    };

    console.log('[bot-crawl]', JSON.stringify(entry));

    const kv = context.env?.CRAWLER_LOG_KV;
    if (kv && typeof kv.get === 'function' && typeof kv.put === 'function') {
      const key = botType === 'googlebot' ? 'recent:googlebot' : 'recent:ads';
      context.waitUntil(appendKvLog(kv, key, entry, 100));
    }
  } catch {
    // 計測処理の例外は完全に無視し、本来のレスポンスをそのまま返す
  }

  return response;
}
