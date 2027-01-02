import { browserLocalPersistence, deleteUser, inMemoryPersistence, onAuthStateChanged, setPersistence, signOut } from 'firebase/auth';
import { createClient, enableBook, linkReader, removeBook, removeCloud, synchronize } from './reader-cloud';
import { advance, dirty, equal, reconcile, scopeOf, unsentBook, type Session } from './reader-model';
import { activeKey, checkContext, deletionPrefix, detach, guest, keepBook, localBook, persist, refreshViews, resetDevice, session, signOutPending } from './reader-storage';

type Confirmation = 'logout' | 'disable' | 'delete';
const errorCode = (e: unknown) => (e as {code?: string})?.code ?? (e instanceof Error ? e.message : '');

export async function run(panel: HTMLDetailsElement | null, say: (name: string) => void) {
  const restore = !!session() || !!localStorage.getItem(signOutPending) ||
    Object.keys(localStorage).some(key => key.startsWith(deletionPrefix));
  const {auth, db, login, verify} = await createClient(restore);
  if (!checkContext()) return;
  if (localStorage.getItem(signOutPending)) {
    await signOut(auth);
    localStorage.removeItem(signOutPending);
  }
  const incomplete = (uid: string) => deletionPrefix + uid;
  const pendingRemoval = () => auth.currentUser && !!localStorage.getItem(incomplete(auth.currentUser.uid));
  if (restore && !session() && !pendingRemoval()) {
    // A stale deletion marker for another account must not enable persistent login.
    if (auth.currentUser) await signOut(auth);
    await setPersistence(auth, inMemoryPersistence);
  }
  const get = <T extends HTMLElement = HTMLElement>(name: string) => document.getElementById('reader-' + name) as T;
  const checked = (name: string) => get<HTMLInputElement>(name).checked;
  let busy = false;
  let requiresVerification = false;
  let timer = 0;
  let attempts = 0;

  function view() {
    if (!panel) return;
    const current = session();
    const user = auth.currentUser;
    get('intro').hidden = !!user;
    get('setup').hidden = !user || !!current || !!pendingRemoval();
    get('connected').hidden = !current;
    get('manage').hidden = !user;
    get('who').hidden = !user;
    get('who').textContent = user?.email ?? '';
    get('verify').hidden = !requiresVerification;
    get('book-off').hidden = !!current?.book;
    get('book-on').hidden = !current?.book;
    get('book-ended').hidden = !current?.bookStopped;
    const keys = Object.keys(localStorage);
    get('import-row').hidden = !keys.some(key => scopeOf(key) === 'lists');
    get('money-row').hidden = !keys.some(key => scopeOf(key) === 'book');
    panel.querySelectorAll('button').forEach(button => button.disabled = busy);
  }
  function present() {
    if (!auth.currentUser) return say('login');
    if (pendingRemoval()) return say('partial');
    const s = session();
    if (!s) return say('choose');
    say(dirty(s) ? 'pending' : 'saved');
  }
  function requireUser(s: Session | null) {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || (s && s.uid !== user.uid)) throw new Error('permission-denied');
    return user;
  }
  function currentFor(s: Session) {
    const current = session();
    if (!current || current.instance !== s.instance || current.book?.epoch !== s.book?.epoch) {
      throw new Error('reader-changed');
    }
    requireUser(current);
    return current;
  }
  function schedule(ms = 450) {
    clearTimeout(timer);
    timer = window.setTimeout(() => void sync(true), ms);
  }
  function fail(e: unknown, background: boolean) {
    switch (errorCode(e)) {
      case 'auth/popup-blocked': case 'auth/operation-not-supported-in-this-environment': return say('blocked');
      case 'auth/popup-closed-by-user': case 'auth/cancelled-popup-request': return say('cancel');
      case 'auth/user-mismatch': case 'auth/requires-recent-login':
      case 'unauthenticated': case 'permission-denied':
        requiresVerification = true;
        return say('denied');
      case 'reader-limit': return say('limit');
      case 'reader-changed': return say('conflict');
      default:
        if (background && session()) {
          schedule(Math.min(120000, 5000 * 2 ** ++attempts));
          say('offline');
        } else say('error');
    }
  }

  // Serialize sync and settings across tabs. Firebase popups must start directly
  // from the button gesture, before the first async lock or network operation.
  async function action(task: () => Promise<void>, options: {popup?: boolean; background?: boolean} = {}) {
    if (busy || !checkContext()) return;
    busy = true;
    view();
    say(options.popup ? 'verify' : 'busy');
    try {
      if (options.popup || !navigator.locks) await task();
      else await navigator.locks.request('chiisoku-reader-sync', async () => {
        if (checkContext()) await task();
      });
      attempts = 0;
      present();
    } catch (e) {
      fail(e, !!options.background);
    } finally {
      busy = false;
      const current = session();
      if (current && current.uid !== auth.currentUser?.uid) authChanged();
      else { view(); if (pendingRemoval()) say('partial'); }
    }
  }
  async function end(s: Session | null) {
    if (s) detach(s);
    clearTimeout(timer);
    try {
      await signOut(auth);
      localStorage.removeItem(signOutPending);
    } finally { location.reload(); }
  }
  async function transfer() {
    const sent = session();
    if (!sent) return;
    requireUser(sent);
    try {
      const {data, records} = await synchronize(db, sent);
      const current = currentFor(sent);
      const lists = advance(sent.lists, current.lists, data);
      const book = sent.book && current.book && records ? advance(sent.book, current.book, records) : undefined;
      const stopped = !!current.book && !book;
      if (stopped) keepBook(current.uid, {...localBook(current.uid), ...unsentBook(current.book!)});
      const next = {...current, lists, book, bookStopped: stopped || current.bookStopped, checked:Date.now()};
      persist(next, current);
      if (!equal(lists.data, current.lists.data) || !equal(book?.data ?? {}, current.book?.data ?? {})) refreshViews();
      if (dirty(next)) schedule();
    } catch (e) {
      if (errorCode(e) !== 'reader-revoked') throw e;
      const current = currentFor(sent);
      // An account deletion elsewhere must not erase this browser’s local-only notes or receipts.
      say('revoked');
      await end(current);
    }
  }
  async function sync(force = false) {
    const s = session();
    if (!s) return;
    if (busy) { if (dirty(s)) schedule(1500); return; }
    if (!force && !dirty(s) && s.checked > Date.now() - 60000) { present(); return; }
    await action(transfer, {background:true});
  }
  function authChanged() {
    if (busy || !checkContext()) return;
    const s = session();
    if (s && auth.currentUser?.uid !== s.uid) {
      persist(null, s);
      location.reload();
      return;
    }
    view();
    if (!s) present();
  }
  onAuthStateChanged(auth, authChanged);

  async function start() {
    if (session() || pendingRemoval()) throw new Error('reader-changed');
    const uid = requireUser(null).uid;
    const incoming = checked('import') ? guest('lists') : {};
    const lists = await linkReader(db, uid, incoming);
    if (requireUser(null).uid !== uid || !checkContext()) throw new Error('reader-changed');
    try {
      await setPersistence(auth, browserLocalPersistence);
      if (requireUser(null).uid !== uid || !checkContext()) throw new Error('reader-changed');
      persist({uid, lists, instance: crypto.randomUUID(), checked:Date.now()}, null);
    } catch (error) {
      if (!session()) {
        // A quota failure can leave the SDK on the new store without a saved user.
        // Reauthenticate on retry so a cached identity cannot mask a failed write.
        try { await signOut(auth); }
        finally { await setPersistence(auth, inMemoryPersistence); }
      }
      throw error;
    }
    location.hash = 'account';
    location.reload();
  }

  async function allowBook() {
    const sent = session()!;
    if (!sent || sent.book) throw new Error('reader-changed');
    requireUser(sent);
    const before = localBook(sent.uid);
    const incoming = checked('money') ? reconcile({}, guest('book'), before, true) : before;
    const received = await enableBook(db, sent, incoming);
    const current = currentFor(sent);
    const after = localBook(current.uid);
    const book = { ...received, data: reconcile(before, after, received.data) };
    persist({ ...current, book, bookStopped:false }, current);
    keepBook(current.uid, {});
    refreshViews();
    schedule();
  }
  async function disableBook() {
    const sent = session()!;
    if (!sent?.book) throw new Error('reader-changed');
    requireUser(sent);
    // Save an offline copy before the destructive action, including on quota failure.
    keepBook(sent.uid, sent.book.data);
    const final = await removeBook(db, sent);
    const current = currentFor(sent);
    keepBook(current.uid, reconcile(sent.book.data, current.book!.data, final));
    persist({...current, book:undefined}, current);
    refreshViews();
  }
  async function closeAccount() {
    const user = requireUser(session());
    await verify(user);
    if (!checkContext() || auth.currentUser?.uid !== user.uid) throw new Error('reader-changed');
    const remove = async () => {
      if (!checkContext() || auth.currentUser?.uid !== user.uid) throw new Error('reader-changed');
      await removeCloud(db, user.uid);
      const marker = incomplete(user.uid);
      resetDevice(user.uid);
      const s = session();
      if (s && s.uid === user.uid) persist(null, s);
      localStorage.setItem(marker, '1');
      try {
        await deleteUser(user);
        localStorage.removeItem(marker);
      } finally { location.reload(); }
    };
    if (navigator.locks) await navigator.locks.request('chiisoku-reader-sync', remove);
    else await remove();
  }

  if (panel) {
    const dialog = get<HTMLDialogElement>('dialog');
    const decisions = { disable: disableBook, logout: () => end(session()), delete: closeAccount };
    const names = Object.keys(decisions) as Confirmation[];
    for (const name of names) {
      get(name).onclick = () => {
        if (name === 'logout' && (!session() || !dirty(session()!))) {
          void action(async () => {
            const s = session();
            if (s && dirty(s)) throw new Error('reader-changed');
            await end(s);
          });
          return;
        }
        for (const other of names) {
          get('confirm-' + other).hidden = name !== other;
          get(other + '-text').hidden = name !== other;
        }
        dialog.showModal();
      };
      get('confirm-' + name).onclick = () => {
        dialog.close();
        void action(decisions[name], {popup:name === 'delete'});
      };
    }
    get('cancel').onclick = () => dialog.close();
    get('login').onclick = () => void action(async () => { await login(); }, {popup:true});
    get('verify').onclick = () => void action(async () => {
      await verify(requireUser(session()));
      requiresVerification = false;
      if (session()) schedule();
    }, {popup:true});
    get('link').onclick = () => void action(start);
    get('sync').onclick = () => void sync(true);
    get('allow').onclick = () => void action(allowBook);
    if (pendingRemoval()) panel.open = true;
  }

  window.addEventListener('reader:pending', () => { say('pending'); schedule(); });
  window.addEventListener('online', () => void sync(true));
  window.addEventListener('pageshow', event => {
    if (!event.persisted || !checkContext()) return;
    // Back/forward navigation can restore a page's in-memory user without reloading.
    if (!session() && auth.currentUser && !pendingRemoval()) location.reload();
    else void sync(true);
  });
  window.addEventListener('storage', event => {
    if (event.key === activeKey && checkContext() && !busy) { view(); present(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void sync(true);
  });
  window.setInterval(() => { if (!document.hidden && panel) void sync(); }, 90000);
  authChanged();
  if (session()) await sync(!!panel);
}
