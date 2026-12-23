const api = 'https://notify.chiisoku.com';
const tokenKey = 'chiisoku:ticket-preferences-token:v1';
const revisionKey = 'chiisoku:ticket-preferences-revision:v1';
const prefix = 'chiisoku:ticket-reminder-enabled:v2:';
const marker = prefix + 'preferences';

type Settings = {
  preferences: Record<string, boolean>;
  savedGroups: { id: string; label: string }[];
  savedTickets?: { scope: string; label: string; choice?: string }[];
};

type PreferenceRequest = { action: 'list' } | { action: 'set'; scope: string; enabled: boolean; choice?: string };
type Availability = 'loading' | 'ready' | 'unsupported' | 'connection' | 'device' | 'unavailable';

async function request(payload: PreferenceRequest, subscription: PushSubscription) {
  const response = await fetch(api + '/ticket-preferences', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, subscription, token: localStorage.getItem(tokenKey) }),
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

async function subscribe(registration: ServiceWorkerRegistration) {
  const response = await fetch(api + '/key', { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('key');
  const { key } = await response.json();
  const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - key.length % 4) % 4)), c => c.charCodeAt(0));
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
}

export function createTicketPreferences(changed: () => void) {
  let settings: Settings = { preferences: {}, savedGroups: [] };
  let subscription: PushSubscription | null = null;
  let availability: Availability = 'loading';
  let saving = false;
  let supportsWatches = false;
  let settingsRead = 0;
  let loadedRevision: string | null = null;
  let registration: Promise<ServiceWorkerRegistration> | undefined;
  let loading: Promise<void> | undefined;
  const blocked = () => 'Notification' in window && Notification.permission === 'denied';
  const register = () => registration ??= navigator.serviceWorker.register('/sw.js').catch(error => {
    registration = undefined;
    throw error;
  });
  function failed(error: unknown) {
    const code = error instanceof Error ? error.message : '';
    availability = code === 'capabilities' ? 'unavailable'
      : /^(?:4\d\d|device)$/.test(code) ? 'device' : 'connection';
    changed();
  }
  const syncMarker = () => {
    if (Object.keys(settings.preferences).length) localStorage.setItem(marker, '1');
    else localStorage.removeItem(marker);
  };

  async function refresh() {
    const read = ++settingsRead;
    const revision = localStorage.getItem(revisionKey);
    const current = await register().then(worker => worker.pushManager.getSubscription())
      .catch(() => { throw new Error('device'); });
    const data = current && localStorage.getItem(tokenKey) ? await request({ action: 'list' }, current) as Settings : null;
    if (read !== settingsRead) return;
    if (revision !== localStorage.getItem(revisionKey)) {
      await refresh();
      return;
    }
    subscription = current;
    settings = data ?? { preferences: {}, savedGroups: [] };
    loadedRevision = revision;
    syncMarker();
    changed();
  }

  async function load() {
    availability = 'loading';
    changed();
    try {
      const caps = await fetch(api + '/ticket-capabilities', { signal: AbortSignal.timeout(5000) });
      if (!caps.ok) throw new Error(String(caps.status));
      const features = await caps.json();
      if (!features.preferences) throw new Error('capabilities');
      supportsWatches = features.datedWatches === true;
      await refresh();
      availability = 'ready';
      changed();
    } catch (error) { failed(error); }
  }

  function retry() {
    if (availability === 'unsupported' || saving) return;
    return loading ??= load().finally(() => { loading = undefined; });
  }

  function refreshIfChanged() {
    if (availability === 'ready' && loadedRevision !== localStorage.getItem(revisionKey)) void retry();
    else changed();
  }

  function start() {
    if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext)) {
      availability = 'unsupported';
      changed();
      return;
    }
    window.addEventListener('storage', event => {
      if (event.key === revisionKey || event.key === null) refreshIfChanged();
      else if (event.key?.startsWith(prefix)) changed();
    });
    window.addEventListener('chiisoku:ticket-notification-change', changed);
    window.addEventListener('online', () => { if (availability === 'connection') void retry(); });
    window.addEventListener('pageshow', event => { if (event.persisted) refreshIfChanged(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshIfChanged(); });
    void navigator.permissions?.query({ name: 'notifications' }).then(permission =>
      permission.addEventListener('change', refreshIfChanged)).catch(() => {});
    return retry();
  }

  function notice(settingsPage: boolean) {
    if (availability === 'unsupported') return settingsPage
      ? 'このブラウザは通知に対応していません。端末の標準ブラウザで開いてください。iPhone・iPadではホーム画面に追加してから開いてください。' : '';
    if (blocked()) return '通知を受け取るには、ブラウザの設定で「ちいそく」の通知を許可してください。';
    if (availability === 'device') return 'このブラウザの通知登録を読み込めませんでした。';
    if (availability === 'connection') return '通知サービスに接続できませんでした。';
    if (availability === 'unavailable' || (availability === 'ready' && !supportsWatches)) return '整理券ごとの通知は現在利用できません。';
    return '';
  }

  function isEnabled(scope: string, legacyEvents: string[] = []) {
    if (Object.hasOwn(settings.preferences, scope)) return settings.preferences[scope];
    return Boolean(subscription && scope.endsWith('/advance') && (
      localStorage.getItem(prefix + '*') === '1' || legacyEvents.some(id => localStorage.getItem(prefix + id) === '1')
    ));
  }

  async function save(scope: string, enabled: boolean, choice?: string, label = '') {
    if (saving || availability !== 'ready') return '';
    saving = true;
    changed();
    try {
      if (enabled && Notification.permission !== 'granted') {
        if (await Notification.requestPermission() !== 'granted') return blocked() ? '' : '通知の登録をキャンセルしました。';
      }
      if (!subscription) {
        if (!enabled) return 'この端末の登録を再読み込みしてください。';
        const current = await register();
        subscription = await current.pushManager.getSubscription() ?? await subscribe(current);
      }
      if (!localStorage.getItem(tokenKey)) localStorage.setItem(tokenKey, crypto.randomUUID());
      await request({ action: 'set', scope, enabled, choice }, subscription);
      const changedElsewhere = loadedRevision !== localStorage.getItem(revisionKey);
      settingsRead++;
      if (scope.startsWith('event/') && !enabled) {
        delete settings.preferences[scope];
        settings.savedTickets = settings.savedTickets?.filter(ticket => ticket.scope !== scope);
      } else {
        settings.preferences[scope] = enabled;
        if (scope.startsWith('event/')) {
          settings.savedTickets = [...(settings.savedTickets ?? []).filter(ticket => ticket.scope !== scope), { scope, label, choice }];
        }
      }
      syncMarker();
      const revision = crypto.randomUUID();
      localStorage.setItem(revisionKey, revision);
      loadedRevision = revision;
      if (changedElsewhere) {
        try { await refresh(); }
        catch (error) { failed(error); return ''; }
      }
      if (scope.startsWith('event/')) return enabled ? 'この整理券の通知を登録しました。' : 'この整理券の通知を解除しました。';
      return enabled ? '通知をオンにしました。' : '通知をオフにしました。';
    } catch (error) {
      if (error instanceof Error && ['412', '422'].includes(error.message)) return '受付情報が更新されました。ページを再読み込みして来場日を選んでください。';
      if (error instanceof Error && ['404', '410'].includes(error.message)) return 'この受付の通知期間は終了しました。';
      failed(error);
      return '';
    } finally {
      saving = false;
      changed();
    }
  }

  return {
    get supportsWatches() { return supportsWatches; },
    get savedTickets() { return settings.savedTickets ?? []; },
    get availability() { return availability; },
    get saving() { return saving; },
    get savedGroups() { return settings.savedGroups; },
    get blocked() { return blocked(); },
    get canRetry() { return !blocked() && ['device', 'connection', 'unavailable'].includes(availability)
      || (!blocked() && availability === 'ready' && !supportsWatches); },
    notice, start, retry,
    isEnabled,
    save,
  };
}
