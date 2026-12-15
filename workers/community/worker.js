const MAX_IMAGE_BYTES = 1_000_000;
const MAX_MESSAGE_LENGTH = 500;
const ALLOWED_STOCK_STATUSES = new Set(['available', 'low', 'sold-out']);

function json(data, status = 200, origin = '*') {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });
}

function allowedOrigin(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = new Set([env.SITE_ORIGIN, 'http://localhost:4321']);
  return allowed.has(origin) ? origin : null;
}

function pageOffset(url) {
  const value = url.searchParams.get('offset') || '0';
  return /^\d{1,6}$/.test(value) ? Number(value) : 0;
}

function isImage(bytes) {
  const b = new Uint8Array(bytes);
  const webp = b.length >= 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF'
    && String.fromCharCode(...b.slice(8, 12)) === 'WEBP';
  const png = b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47
    && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a;
  const jpeg = b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  return webp ? 'image/webp' : png ? 'image/png' : jpeg ? 'image/jpeg' : null;
}

async function verifyTurnstile(token, request, env) {
  if (!token || !env.TURNSTILE_SECRET) return false;
  const body = new FormData();
  body.set('secret', env.TURNSTILE_SECRET);
  body.set('response', token);
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) body.set('remoteip', ip);
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const result = await response.json();
    return response.ok && result.success === true && result.hostname === new URL(env.SITE_ORIGIN).hostname
      && result.action === 'community_post';
  } catch {
    return false;
  }
}

async function isAdmin(request, env) {
  const token = env.ADMIN_TOKEN;
  const supplied = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') || '';
  if (!token || !supplied || supplied.length !== token.length) return false;
  const a = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(supplied)));
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
  return a.reduce((diff, value, i) => diff | (value ^ b[i]), 0) === 0;
}

export default {
  async fetch(request, env) {
    const origin = allowedOrigin(request, env);
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return origin ? new Response(null, { status: 204, headers: {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400', Vary: 'Origin',
      } }) : new Response(null, { status: 403 });
    }
    const publicPhoto = url.pathname.match(/^\/photos\/([0-9a-f-]{36})$/i);
    if (publicPhoto && request.method === 'GET') {
      const post = await env.DB.prepare("SELECT photo_data, photo_type FROM community_posts WHERE id = ? AND status = 'published'")
        .bind(publicPhoto[1]).first();
      if (!post?.photo_data) return new Response('Not found', { status: 404 });
      return new Response(new Uint8Array(post.photo_data), { headers: {
        'Content-Type': post.photo_type || 'application/octet-stream',
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      } });
    }

    if (!origin) return json({ error: 'origin_not_allowed' }, 403, 'null');

    if (url.pathname === '/posts' && request.method === 'GET') {
      const offset = pageOffset(url);
      const result = await env.DB.prepare(
        `SELECT id, created_at AS createdAt, nickname, message, product_id AS productId,
          stock_status AS stockStatus, stock_location AS stockLocation
         FROM community_posts WHERE status = 'published' ORDER BY published_at DESC, id DESC LIMIT 51 OFFSET ?`,
      ).bind(offset).all();
      const rows = result.results || [];
      return json({ posts: rows.slice(0, 50), nextOffset: rows.length > 50 ? offset + 50 : null }, 200, origin);
    }

    if (url.pathname === '/posts' && request.method === 'POST') {
      const contentLength = request.headers.get('Content-Length') || '';
      if (contentLength && (!/^\d+$/.test(contentLength) || Number(contentLength) > 1_100_000)) {
        return json({ error: 'invalid_photo' }, 413, origin);
      }
      let form;
      try { form = await request.formData(); } catch { return json({ error: 'invalid_input' }, 400, origin); }
      const field = name => { const value = form.get(name); return typeof value === 'string' ? value.trim() : ''; };
      if (!(await verifyTurnstile(field('cf-turnstile-response'), request, env))) {
        return json({ error: 'verification_failed' }, 400, origin);
      }
      if (field('consent') !== 'on') return json({ error: 'invalid_input' }, 400, origin);
      const nickname = field('nickname').slice(0, 30) || 'ちいそく読者';
      const message = field('message');
      const productId = field('productId').slice(0, 100) || null;
      const stockStatus = field('stockStatus') || null;
      const stockLocation = field('stockLocation').slice(0, 100) || null;
      const photo = form.get('photo');
      if (message.length < 2 || message.length > MAX_MESSAGE_LENGTH || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(message)) {
        return json({ error: 'invalid_input' }, 400, origin);
      }
      if (stockStatus && (!ALLOWED_STOCK_STATUSES.has(stockStatus) || !stockLocation)) {
        return json({ error: 'invalid_input' }, 400, origin);
      }
      if (!(photo instanceof File) || photo.size < 1 || photo.size > MAX_IMAGE_BYTES) return json({ error: 'invalid_photo' }, 400, origin);
      const bytes = await photo.arrayBuffer();
      const contentType = isImage(bytes);
      if (!contentType) return json({ error: 'invalid_photo' }, 400, origin);

      const id = crypto.randomUUID();
      await env.DB.prepare(
        `INSERT INTO community_posts (id, created_at, status, nickname, message, product_id, stock_status, stock_location, photo_data, photo_type)
         VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(id, new Date().toISOString(), nickname, message, productId, stockStatus, stockLocation, new Uint8Array(bytes), contentType).run();
      return json({ ok: true }, 201, origin);
    }

    if (url.pathname === '/admin/posts' && request.method === 'GET') {
      if (!(await isAdmin(request, env))) return json({ error: 'unauthorized' }, 401, origin);
      const status = ['published', 'rejected'].includes(url.searchParams.get('status') || '')
        ? url.searchParams.get('status') : 'pending';
      const offset = pageOffset(url);
      const result = await env.DB.prepare(
        `SELECT id, created_at AS createdAt, nickname, message, product_id AS productId,
          stock_status AS stockStatus, stock_location AS stockLocation
         FROM community_posts WHERE status = ? ORDER BY created_at ASC, id ASC LIMIT 21 OFFSET ?`,
      ).bind(status, offset).all();
      const rows = result.results || [];
      return json({ posts: rows.slice(0, 20), nextOffset: rows.length > 20 ? offset + 20 : null }, 200, origin);
    }

    const adminPhoto = url.pathname.match(/^\/admin\/photos\/([0-9a-f-]{36})$/i);
    if (adminPhoto && request.method === 'GET') {
      if (!(await isAdmin(request, env))) return json({ error: 'unauthorized' }, 401, origin);
      const post = await env.DB.prepare("SELECT photo_data, photo_type FROM community_posts WHERE id = ? AND status IN ('pending', 'rejected', 'published')")
        .bind(adminPhoto[1]).first();
      if (!post?.photo_data) return new Response('Not found', { status: 404, headers: { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } });
      return new Response(new Uint8Array(post.photo_data), { headers: {
        'Content-Type': post.photo_type || 'application/octet-stream',
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
        'Access-Control-Allow-Origin': origin, Vary: 'Origin',
      } });
    }

    const adminPost = url.pathname.match(/^\/admin\/posts\/([0-9a-f-]{36})$/i);
    if (adminPost && request.method === 'POST') {
      if (!(await isAdmin(request, env))) return json({ error: 'unauthorized' }, 401, origin);
      let body;
      try { body = await request.json(); } catch { return json({ error: 'invalid_input' }, 400, origin); }
      if (!['published', 'rejected', 'deleted'].includes(body.status)) return json({ error: 'invalid_input' }, 400, origin);
      const post = await env.DB.prepare('SELECT status FROM community_posts WHERE id = ?').bind(adminPost[1]).first();
      if (!post) return json({ error: 'not_found' }, 404, origin);
      if (body.status === 'published') {
        if (post.status === 'published') return json({ ok: true }, 200, origin);
        if (post.status !== 'pending') return json({ error: 'invalid_transition' }, 409, origin);
        const transition = await env.DB.prepare("UPDATE community_posts SET status = 'published', published_at = ? WHERE id = ? AND status = 'pending'")
          .bind(new Date().toISOString(), adminPost[1]).run();
        if (transition.meta.changes !== 1) {
          const current = await env.DB.prepare('SELECT status FROM community_posts WHERE id = ?').bind(adminPost[1]).first();
          if (current?.status === 'published') return json({ ok: true }, 200, origin);
          return json({ error: 'invalid_transition' }, 409, origin);
        }
      } else if (body.status === 'rejected') {
        if (post.status !== 'pending') return json({ error: 'invalid_transition' }, 409, origin);
        const transition = await env.DB.prepare("UPDATE community_posts SET status = 'rejected', published_at = NULL, photo_data = NULL, photo_type = NULL WHERE id = ? AND status = 'pending'")
          .bind(adminPost[1]).run();
        if (transition.meta.changes !== 1) return json({ error: 'invalid_transition' }, 409, origin);
      } else {
        if (post.status === 'published') {
          const transition = await env.DB.prepare("UPDATE community_posts SET status = 'deleted', published_at = NULL WHERE id = ? AND status = 'published'")
            .bind(adminPost[1]).run();
          if (transition.meta.changes !== 1) {
            const current = await env.DB.prepare('SELECT status FROM community_posts WHERE id = ?').bind(adminPost[1]).first();
            if (current?.status !== 'deleted') return json({ error: 'invalid_transition' }, 409, origin);
          }
        } else if (post.status !== 'deleted') return json({ error: 'invalid_transition' }, 409, origin);
        await env.DB.prepare("DELETE FROM community_posts WHERE id = ? AND status = 'deleted'")
          .bind(adminPost[1]).run();
      }
      return json({ ok: true }, 200, origin);
    }

    return json({ error: 'not_found' }, 404, origin);
  },

  async scheduled(_event, env) {
    await env.DB.prepare(
      `DELETE FROM community_posts WHERE status IN ('pending', 'rejected')
       AND created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days')`,
    ).run();
  },
};
