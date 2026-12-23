import test from 'node:test';
import assert from 'node:assert/strict';
import { createTicketPreferences } from '../src/scripts/ticket-preferences.ts';

function browser(t) {
  const saved = new Map();
  const requests = [];
  const device = { permission: 'default', answer: 'granted', prompts: 0, failure: '', subscribed: false };
  const notification = {
    get permission() { return device.permission; },
    async requestPermission() { device.prompts++; return device.permission = device.answer; },
  };
  const storage = new Map();
  const window = Object.assign(new EventTarget(), { Notification: notification, PushManager: class {}, isSecureContext: true });
  const subscription = { endpoint: 'local-test' };
  const manager = {
    async getSubscription() { return device.subscribed ? subscription : null; },
    async subscribe() { device.subscribed = true; return subscription; },
  };
  const globals = {
    window, document: new EventTarget(), Notification: notification,
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    navigator: { serviceWorker: { async register() {
      if (device.failure === 'worker') throw new Error('service worker unavailable');
      return { pushManager: manager };
    } } },
    fetch: async (url, init) => {
      if (device.failure === 'network') throw new TypeError('offline');
      if (url.endsWith('/ticket-capabilities')) return Response.json({ preferences: true, eventWatches: true, datedWatches: true });
      if (url.endsWith('/key')) return Response.json({ key: 'AAAA' });
      const body = JSON.parse(init.body);
      requests.push(body.action);
      if (device.failure === 'account') return new Response(null, { status: 409 });
      if (body.action === 'list') return Response.json({ preferences: Object.fromEntries(saved), savedGroups: [] });
      if (body.enabled) saved.set(body.scope, true);
      else saved.delete(body.scope);
      return Response.json({ ok: true });
    },
  };
  for (const [key, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => before ? Object.defineProperty(globalThis, key, before) : delete globalThis[key]);
  }
  return { device, requests, saved, storage, prefs: createTicketPreferences(() => {}) };
}

test('retry reads the saved state without requesting permission or writing a subscription', async t => {
  const { prefs, device, requests, saved, storage } = browser(t);
  const scope = 'event/test';
  device.subscribed = true;
  saved.set(scope, true);
  storage.set('chiisoku:ticket-preferences-token:v1', 'local');
  device.failure = 'network';
  await prefs.start();
  assert.equal(prefs.availability, 'connection');
  assert.equal(prefs.canRetry, true);
  device.failure = 'worker';
  await prefs.retry();
  assert.equal(prefs.availability, 'device');
  device.failure = 'account';
  await prefs.retry();
  assert.equal(prefs.availability, 'device');
  device.failure = '';
  await prefs.retry();
  assert.equal(prefs.availability, 'ready');
  assert.equal(prefs.isEnabled(scope), true);
  assert.deepEqual(requests, ['list', 'list']);
  assert.equal(device.prompts, 0);
});

test('permission is requested only on opt-in and a failed write is reconciled by reading', async t => {
  const { prefs, device, requests } = browser(t);
  await prefs.start();
  assert.equal(device.prompts, 0);
  assert.equal(await prefs.save('event/test', true), 'この整理券の通知を登録しました。');
  assert.equal(device.prompts, 1);
  device.failure = 'network';
  await prefs.save('event/test', false);
  assert.equal(prefs.availability, 'connection');
  device.failure = '';
  await prefs.retry();
  assert.equal(prefs.isEnabled('event/test'), true);
  device.permission = 'denied';
  assert.equal(prefs.blocked, true);
  assert.match(prefs.notice(false), /許可/);
  assert.equal(await prefs.save('event/test', false), 'この整理券の通知を解除しました。');
  assert.deepEqual(requests, ['set', 'list', 'set']);
  assert.equal(device.prompts, 1);
});
