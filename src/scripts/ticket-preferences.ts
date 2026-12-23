const api = 'https://notify.chiisoku.com';
const tokenKey = 'chiisoku:ticket-preferences-token:v1';
const revisionKey = 'chiisoku:ticket-preferences-revision:v1';
const prefix = 'chiisoku:ticket-reminder-enabled:v2:';
const marker = prefix + 'preferences';

type Settings = {
  preferences: Record<string, boolean>;
  savedGroups: { id: string; label: string }[];
  savedTickets?: { scope: string; label: string }[];
};

type PreferenceRequest = { action: 'list' } | { action: 'set'; scope: string; enabled: boolean };
type Availability = 'loading' | 'ready' | 'unsupported' | 'unavailable';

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

export function createTicketPreferences(changed: () => void, report: (message: string) => void) {
  let settings: Settings = { preferences: {}, savedGroups: [] };
  let subscription: PushSubscription | null = null;
  let availability: Availability = 'loading';
  let saving = false;
  let supportsWatches = false;
  let settingsRead = 0;
  let loadedRevision: string | null = null;
  let registration: Promise<ServiceWorkerRegistration> | undefined;
  const register = () => registration ??= navigator.serviceWorker.register('/sw.js');
  const syncMarker = () => {
    if (Object.keys(settings.preferences).length) localStorage.setItem(marker, '1');
    else localStorage.removeItem(marker);
  };

  async function refresh() {
    const read = ++settingsRead;
    const revision = localStorage.getItem(revisionKey);
    const current = await (await register()).pushManager.getSubscription();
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

  function refreshIfChanged() {
    if (availability !== 'ready') return;
    if (loadedRevision === localStorage.getItem(revisionKey)) {
      changed();
      return;
    }
    void refresh().catch(() => report('最新の通知設定を確認できませんでした。'));
  }

  async function start() {
    if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext)) {
      availability = 'unsupported';
      changed();
      return;
    }
    window.addEventListener('storage', event => {
      if (event.key === revisionKey) refreshIfChanged();
      else if (event.key?.startsWith(prefix)) changed();
    });
    window.addEventListener('chiisoku:ticket-notification-change', changed);
    window.addEventListener('pageshow', event => { if (event.persisted) refreshIfChanged(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshIfChanged(); });
    try {
      const caps = await fetch(api + '/ticket-capabilities', { signal: AbortSignal.timeout(5000) });
      if (!caps.ok) throw new Error('availability');
      const features = await caps.json();
      if (!features.preferences) throw new Error('availability');
      supportsWatches = features.eventWatches === true;
      await refresh();
      availability = 'ready';
    } catch {
      availability = 'unavailable';
      report('通知設定を確認できませんでした。ページを再読み込みしてください。');
    }
    changed();
  }

  function isEnabled(scope: string, legacyEvents: string[] = []) {
    if (Object.hasOwn(settings.preferences, scope)) return settings.preferences[scope];
    return Boolean(subscription && scope.endsWith('/advance') && (
      localStorage.getItem(prefix + '*') === '1' || legacyEvents.some(id => localStorage.getItem(prefix + id) === '1')
    ));
  }

  async function save(scope: string, enabled: boolean) {
    if (saving || availability !== 'ready') return '';
    saving = true;
    changed();
    try {
      if (!subscription) {
        if (await Notification.requestPermission() !== 'granted') return 'この端末で通知を許可してください。';
        const current = await register();
        subscription = await current.pushManager.getSubscription() ?? await subscribe(current);
      }
      if (!localStorage.getItem(tokenKey)) localStorage.setItem(tokenKey, crypto.randomUUID());
      await request({ action: 'set', scope, enabled }, subscription);
      const changedElsewhere = loadedRevision !== localStorage.getItem(revisionKey);
      settingsRead++;
      if (scope.startsWith('event/') && !enabled) {
        delete settings.preferences[scope];
        settings.savedTickets = settings.savedTickets?.filter(ticket => ticket.scope !== scope);
      } else {
        settings.preferences[scope] = enabled;
      }
      syncMarker();
      const revision = crypto.randomUUID();
      localStorage.setItem(revisionKey, revision);
      loadedRevision = revision;
      if (changedElsewhere) {
        try { await refresh(); }
        catch { report('最新の通知設定を確認できませんでした。'); }
      }
      if (scope.startsWith('event/')) return enabled ? 'この整理券の通知を登録しました。' : 'この整理券の個別登録を解除しました。';
      return enabled ? '通知をオンにしました。' : '通知をオフにしました。';
    } catch (error) {
      return error instanceof Error && ['404', '410'].includes(error.message)
        ? 'この受付の通知期間は終了しました。' : '設定を保存できませんでした。時間をおいてお試しください。';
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
    start,
    isEnabled,
    save,
  };
}
