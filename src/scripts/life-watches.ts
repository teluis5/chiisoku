import type { Catalogue, Product, Shop } from '../data/life-catalog';
import { action, el } from './life-ui';

const api = 'https://notify.chiisoku.com';
const tokenKey = 'chiisoku:watch-token:v1';
const supported = window.isSecureContext && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;

async function request(subscription: PushSubscription, operation: 'enable' | 'disable' | 'list', topic?: string) {
  let token = localStorage.getItem(tokenKey);
  if (!token && operation === 'enable') {
    token = crypto.randomUUID();
    localStorage.setItem(tokenKey, token);
  }
  if (!token) return [];
  const response = await fetch(api + '/life-watch', {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({action: operation, subscription, token, topic}),
  });
  if (!response.ok) throw new Error('watch');
  const result = await response.json();
  if (!result.ok || !Array.isArray(result.topics)) throw new Error('watch');
  if (operation === 'disable' && !result.topics.length) localStorage.removeItem(tokenKey);
  return result.topics as string[];
}

async function subscriptionFor(action: 'enable' | 'disable' | 'list') {
  if (action === 'enable' && await Notification.requestPermission() !== 'granted') throw new Error('permission');
  const reg = action === 'enable' ? await navigator.serviceWorker.register('/sw.js') : await navigator.serviceWorker.getRegistration('/');
  if (!reg) return null;
  const current = await reg.pushManager.getSubscription();
  if (current || action !== 'enable') return current;
  const res = await fetch(api + '/key');
  if (!res.ok) throw new Error('key');
  const { key } = await res.json();
  const raw = key.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - key.length % 4) % 4);
  const bytes = Uint8Array.from(atob(raw), char => char.charCodeAt(0));
  await navigator.serviceWorker.ready;
  return reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:bytes});
}

export function watchSettings(root: HTMLElement, result: HTMLElement, data: Catalogue) {
  const names = new Map<string,string>();
  const current = new Set(data.items.map(item => item.id));
  const legacy = new Map<string, string | null>();
  for (const item of data.items) {
    names.set('item:' + item.id, item.name);
    for (const old of item.previous) if (!current.has(old)) legacy.set(old, legacy.has(old) ? null : item.id);
  }
  for (const shop of data.stores) names.set('store:' + shop.id, shop.name);
  let enabled: string[] = [];
  let choices: string[] = [];
  let loading = false;
  let failed = false;
  function label(topic: string) {
    if (topic.startsWith('character:')) return topic.slice(10) + 'の新着記事';
    const id = topic.startsWith('item:') ? legacy.get(topic.slice(5)) : undefined;
    return names.get(id ? 'item:' + id : topic) ?? '掲載終了または商品名の変更　' + topic;
  }
  function render() {
    root.replaceChildren();
    if (!supported) {
      result.textContent = 'このブラウザでは通知を利用できません。iPhone・iPadはホーム画面に追加してからお試しください。';
      return;
    }
    if (failed) {
      root.append(action('通知設定を再確認', () => void sync()));
      return;
    }
    const subscribed = new Set(enabled.map(topic => {
      const id = topic.startsWith('item:') ? legacy.get(topic.slice(5)) : undefined;
      return id ? 'item:' + id : topic;
    }));
    const topics = [...enabled, ...choices.filter(topic => !subscribed.has(topic))];
    if (!topics.length) root.append(el('p', 'life-empty', 'まず推し、お店、ほしいものを選びましょう。'));
    for (const topic of topics) {
      const on = enabled.includes(topic);
      const row = el('div', 'life-row life-alert');
      const button = action(on ? '通知をオフにする' : '通知をオンにする', () => void toggle(topic, on));
      button.dataset.watch = topic;
      button.disabled = loading;
      button.setAttribute('aria-pressed', String(on));
      button.setAttribute('aria-label', label(topic) + '　' + button.textContent);
      row.append(el('span', '', label(topic)), button);
      root.append(row);
    }
  }
  async function sync() {
    if (!supported || loading) return;
    try {
      if (!localStorage.getItem(tokenKey)) {
        enabled = [];
        failed = false;
        return;
      }
      loading = true;
      result.textContent = '通知の設定を確認しています…';
      render();
      const sub = await subscriptionFor('list');
      enabled = sub ? await request(sub, 'list') : [];
      failed = false;
      result.textContent = sub ? '' : 'このブラウザの配信登録は失効しています。必要な通知を再度オンにしてください。';
    } catch {
      failed = true;
      result.textContent = '通知の設定を確認できません。通信環境とブラウザの保存設定をご確認ください。';
    } finally {
      loading = false;
      render();
    }
  }
  async function toggle(topic: string, wasOn: boolean) {
    if (loading) return;
    loading = true;
    result.textContent = '設定中…';
    render();
    try {
      const operation = wasOn ? 'disable' : 'enable';
      const sub = await subscriptionFor(operation);
      if (!sub) throw new Error('registration');
      enabled = await request(sub, operation, topic);
      result.textContent = label(topic) + 'の通知を' + (wasOn ? 'オフ' : 'オン') + 'にしました。';
    } catch (error) {
      failed = !(error instanceof Error && error.message === 'permission');
      result.textContent = failed ? '変更を確認できません。再確認してください。' : '端末またはブラウザの設定から通知を許可してください。';
    } finally {
      loading = false;
      render();
      [...root.querySelectorAll<HTMLButtonElement>('button[data-watch]')].find(button => button.dataset.watch === topic)?.focus({preventScroll:true});
    }
  }
  window.addEventListener('pageshow', event => { if (event.persisted) void sync(); });
  window.addEventListener('storage', event => { if (!event.key || event.key === tokenKey) void sync(); });
  void sync();
  return (wanted: Product[], shops: Shop[], characters: string[]) => {
    choices = [
      ...wanted.map(item => 'item:' + item.id),
      ...shops.filter(shop => !shop.archive).map(shop => 'store:' + shop.id),
      ...characters.map(name => 'character:' + name),
    ];
    render();
  };
}
