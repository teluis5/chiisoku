const API = 'https://notify.chiisoku.com';
const tokenKey = 'chiisoku:push-token:v1';
const marketTokenKey = 'chiisoku:market-token:v1';
const status = document.querySelector<HTMLElement>('#push-status');
const enable = document.querySelector<HTMLButtonElement>('#push-enable');
const disable = document.querySelector<HTMLButtonElement>('#push-disable');
const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext;
const say = (message: string) => { if (status) status.textContent = message; };
async function refresh() {
  if (!supported) { say('このブラウザでは通知を利用できません。iPhone・iPad はホーム画面に追加してから開いてください。'); return; }
  if (Notification.permission === 'denied') { say('通知がブロックされています。ブラウザまたは端末の設定から通知を許可してください。'); return; }
  const registration = await navigator.serviceWorker.register('/sw.js');
  const subscription = await registration.pushManager.getSubscription();
  if (subscription && localStorage.getItem(tokenKey)) { say('通知を受け取る設定です。'); if (disable) disable.hidden = false; if (enable) enable.hidden = true; }
  else { say('通知はオフです。'); if (enable) enable.hidden = false; if (disable) disable.hidden = true; }
}
enable?.addEventListener('click', async () => {
  enable.disabled = true;
  try {
    if (await Notification.requestPermission() !== 'granted') { say('通知が許可されませんでした。'); return; }
    const registration = await navigator.serviceWorker.register('/sw.js');
    const keyResponse = await fetch(`${API}/key`); if (!keyResponse.ok) throw new Error('key');
    const { key } = await keyResponse.json();
    const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - key.length % 4) % 4)), c => c.charCodeAt(0));
    const subscription = await registration.pushManager.getSubscription() || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
    const token = localStorage.getItem(tokenKey) || crypto.randomUUID();
    const response = await fetch(`${API}/subscribe`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription, token }) });
    if (!response.ok) throw new Error('subscribe');
    localStorage.setItem(tokenKey, token);
    await refresh();
  } catch { say('通知を設定できませんでした。通信環境を確認して、もう一度お試しください。'); }
  finally { enable.disabled = false; }
});
disable?.addEventListener('click', async () => {
  disable.disabled = true;
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    const token = localStorage.getItem(tokenKey);
    if (subscription && token) { const response = await fetch(`${API}/unsubscribe`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription, token }) }); if (!response.ok) throw new Error('unsubscribe'); }
    const marketToken = localStorage.getItem(marketTokenKey);
    if (subscription && marketToken) { const response = await fetch(`${API}/market-unsubscribe`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription, token: marketToken }) }); if (!response.ok) throw new Error('market unsubscribe'); localStorage.removeItem(marketTokenKey); }
    if (subscription && !Object.keys(localStorage).some(key => key.startsWith('chiisoku:ticket-reminder-enabled:v2:') && localStorage.getItem(key) === '1') && !localStorage.getItem(marketTokenKey)) await subscription.unsubscribe();
    localStorage.removeItem(tokenKey); await refresh();
  } catch { say('通知を停止できませんでした。通信環境を確認して、もう一度お試しください。'); }
  finally { disable.disabled = false; }
});
refresh().catch(() => say('通知の設定を確認できませんでした。時間をおいてお試しください。'));
