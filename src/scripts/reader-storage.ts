import { characters, clean, itinerary, life, scopeOf, type Session, type Values } from './reader-model.ts';

export const activeKey = 'chiisoku:reader:v1:active';
const deviceKey = (uid: string) => 'chiisoku:reader:v1:local:' + uid;
const notesKey = 'itineraryNotes';
export const deletionPrefix = 'chiisoku:reader:v1:deleting:';
export const signOutPending = 'chiisoku:reader:v1:sign-out';
export function detach(s: Session) {
  persist(null, s);
  localStorage.setItem(signOutPending, '1');
}
let cached: Session | null = null;
let serialized: string | null = null;
export function session(): Session | null {
  const raw = localStorage.getItem(activeKey);
  if (raw !== serialized) {
    const next = raw ? JSON.parse(raw) : null;
    if (raw && (!next?.instance || !next.uid || !next.lists?.epoch || !next.lists.data)) throw new Error('reader-corrupt');
    serialized = raw;
    cached = next;
  }
  return cached;
}

let pageIdentity: string | undefined;
try { pageIdentity = session()?.instance; } catch { /* Storage may be unavailable. */ }
function context() {
  const current = session();
  if (current?.instance !== pageIdentity) throw new Error('reader-changed');
  return current;
}
export function checkContext() {
  try {
    if (session()?.instance !== pageIdentity) {
      document.documentElement.style.visibility = 'hidden';
      location.reload();
      return false;
    }
  } catch { return false; }
  return true;
}

function device(uid: string): Values {
  return JSON.parse(localStorage.getItem(deviceKey(uid)) || '{}');
}
function writeDevice(uid: string, fields: Values) {
  localStorage.setItem(deviceKey(uid), JSON.stringify(fields));
}
export function resetDevice(uid: string) {
  localStorage.removeItem(deviceKey(uid));
}
export function localBook(uid: string): Values {
  return Object.fromEntries(Object.entries(device(uid)).filter(([k]) => scopeOf(k) === 'book'));
}
export function keepBook(uid: string, data: Values) {
  const extra = device(uid);
  for (const k of Object.keys(extra)) if (scopeOf(k) === 'book') delete extra[k];
  writeDevice(uid, {...extra, ...data});
}

export function guest(scope: 'lists' | 'book') {
  const data: Values = {};
  for (const key of Object.keys(localStorage)) {
    if (scopeOf(key) !== scope) continue;
    const raw = localStorage.getItem(key);
    if (raw !== null) data[key] = clean(key, raw);
  }
  return data;
}

export function persist(next: Session | null, expected: Session | null) {
  if (session() !== expected) throw new Error('reader-changed');
  if (next) localStorage.setItem(activeKey, JSON.stringify(next));
  else localStorage.removeItem(activeKey);
}

export function readItem(key: string) {
  const s = context();
  if (!s) return localStorage.getItem(key);
  const scope = scopeOf(key);
  if (!scope) return key === life + 'lastSeen' ? device(s.uid)[key] ?? null : null;
  const raw = (s[scope]?.data ?? device(s.uid))[key] ?? null;
  if (key !== itinerary || !raw) return raw;
  return JSON.stringify({ ...JSON.parse(raw), notes: device(s.uid)[notesKey] ?? '' });
}
export function readerKeys() {
  const s = context();
  if (!s) return Object.keys(localStorage);
  return [...Object.keys(s.lists.data), ...Object.keys(s.book?.data ?? localBook(s.uid))];
}
export function writeItem(key: string, raw: string | null) {
  const s = context();
  if (!s) {
    if (raw === null) localStorage.removeItem(key);
    else localStorage.setItem(key, raw);
    return;
  }
  const scope = scopeOf(key);
  if (!scope && key !== life + 'lastSeen') throw new Error('reader-field');
  const value = scope && raw !== null ? clean(key, raw) : raw;
  if (key === itinerary) {
    const note = raw ? JSON.parse(raw).notes ?? '' : '';
    const extra = device(s.uid);
    if (note !== extra[notesKey]) writeDevice(s.uid, { ...extra, [notesKey]: note });
  }
  const copy = scope && s[scope];
  if (!copy || !scope) {
    const extra = device(s.uid);
    if (value === null) delete extra[key];
    else extra[key] = value;
    writeDevice(s.uid, extra);
    return;
  }
  if ((copy.data[key] ?? null) === value) return;
  const data = { ...copy.data };
  if (value === null) delete data[key];
  else data[key] = value;
  persist({ ...s, [scope]: { ...copy, data } }, s);
  window.dispatchEvent(new Event('reader:pending'));
}

export function refreshViews() {
  const values = JSON.parse(readItem(characters) || '[]');
  window.dispatchEvent(new CustomEvent('chiisoku:characters', { detail: values }));
  window.dispatchEvent(new Event('reader:refresh'));
}

export function bindReaderStorage() {
  window.addEventListener('storage', event => {
    if (event.key !== activeKey && event.key !== null && !event.key.startsWith('chiisoku:reader:v1:local:')) return;
    const previous = cached;
    if (!checkContext()) return;
    const current = session();
    if (!current) return;
    if (event.key === activeKey && previous &&
      JSON.stringify([previous.lists.data, previous.book?.data]) === JSON.stringify([current.lists.data, current.book?.data])) return;
    refreshViews();
  });
  window.addEventListener('pageshow', event => { if (event.persisted && checkContext() && session()) refreshViews(); });
  window.addEventListener('focus', checkContext);
}
