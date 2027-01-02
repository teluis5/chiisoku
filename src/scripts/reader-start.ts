import { dirty } from './reader-model.ts';
import { bindReaderStorage, checkContext, deletionPrefix, detach, session } from './reader-storage.ts';

const panel = document.querySelector<HTMLDetailsElement>('[data-reader]');
function state(name: string) {
  panel?.querySelectorAll<HTMLElement>('[data-reader-state]').forEach(el => {
    el.hidden = el.dataset.readerState !== name;
  });
  const label = panel?.querySelector<HTMLElement>('#reader-status');
  if (label) label.dataset.tone = name === 'saved' ? 'ok' :
    ['offline','error','unavailable','denied','limit','partial','locked'].includes(name) ? 'error' : '';
  const time = panel?.querySelector<HTMLTimeElement>('#reader-time');
  if (time) {
    time.hidden = name !== 'saved';
    if (name === 'saved') {
      const date = new Date(session()!.checked);
      time.dateTime = date.toISOString();
      time.textContent = date.toLocaleString(document.documentElement.lang, {dateStyle:'short', timeStyle:'short'});
    }
  }
}

function disconnected() {
  if (!panel) return;
  let currentSession;
  try { currentSession = session(); } catch { state('locked'); return; }
  state('unavailable');
  const retry = document.getElementById('reader-retry') as HTMLButtonElement;
  retry.hidden = false;
  retry.onclick = () => location.reload();
  if (!currentSession) return;

  // If Firebase cannot start, users on shared devices can still end the local
  // session. Sign the SDK out before the next login can see the previous identity.
  const get = (id: string) => document.getElementById('reader-' + id)!;
  for (const key of ['intro','setup','connected','who','delete','verify','disable-text','delete-text','confirm-disable','confirm-delete']) {
    get(key).hidden = true;
  }
  get('manage').hidden = false;
  const dialog = get('dialog') as HTMLDialogElement;
  function leave() {
    if (!checkContext()) return;
    const s = session();
    if (!s) return;
    detach(s);
    location.reload();
  }
  const exit = get('logout') as HTMLButtonElement;
  exit.disabled = false;
  exit.onclick = () => {
    const current = session();
    if (current && dirty(current)) dialog.showModal();
    else leave();
  };
  get('confirm-logout').onclick = leave;
  get('cancel').onclick = () => dialog.close();
}

let started = false;
function boot() {
  if (started) return;
  started = true;
  state('loading');
  void import('./reader-control').then(module => module.run(panel, state)).catch(disconnected);
}

bindReaderStorage();
try {
  // Do not wire up the lazy login controller when site storage is blocked.
  const active = session();
  const hasRemoval = panel && Object.keys(localStorage).some(k => k.startsWith(deletionPrefix));
  if (panel) {
    const reveal = () => { if (location.hash === '#account') panel.open = true; };
    panel.addEventListener('toggle', () => { if (panel.open) boot(); });
    window.addEventListener('hashchange', reveal);
    reveal();
  }
  if (active || panel?.open || hasRemoval) boot();
} catch {
  if (panel && location.hash === '#account') panel.open = true;
  state('locked');
}
