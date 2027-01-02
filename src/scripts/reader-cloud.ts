import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, GoogleAuthProvider,
  initializeAuth, inMemoryPersistence, reauthenticateWithPopup, signInWithPopup, type User,
} from 'firebase/auth';
import { connectFirestoreEmulator, doc, getFirestore, runTransaction, type DocumentSnapshot, type Firestore } from 'firebase/firestore/lite';
import { decode, encode, equal, reconcile, type Copy, type Scope, type Session, type Values } from './reader-model.ts';

const emulator = import.meta.env?.DEV && import.meta.env.PUBLIC_READER_EMULATOR === '1'
  && ['localhost','127.0.0.1'].includes(location.hostname);
export async function createClient(restore: boolean) {
  const projectId = emulator ? 'demo-chiisoku-readers' : 'chiisoku-readers';
  let apiKey = 'demo-key';
  if (!emulator) {
    const response = await fetch('/reader-config.json', { credentials: 'omit', signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('reader-config');
    apiKey = (await response.json()).apiKey;
    if (typeof apiKey !== 'string' || !/^AIza[\w-]{35}$/.test(apiKey)) throw new Error('reader-config');
  }
  const app = initializeApp({
    apiKey, projectId, authDomain: projectId + '.firebaseapp.com',
    appId: '1:184453581193:web:b7a0a20130edb90bad7958',
  }, 'chiisoku-reader');
  // A Google popup alone must not leave a reusable login on a shared device.
  const auth = initializeAuth(app, {
    persistence: restore ? browserLocalPersistence : inMemoryPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  });
  const db = getFirestore(app);
  if (emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:19118', {disableWarnings:true});
    connectFirestoreEmulator(db, '127.0.0.1', 18118);
  }
  auth.languageCode = document.documentElement.lang;
  await auth.authStateReady();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({prompt: 'select_account'});
  return {
    auth, db,
    login: () => signInWithPopup(auth, provider),
    verify: (user: User) => reauthenticateWithPopup(user, provider),
  };
}
export type Client = Awaited<ReturnType<typeof createClient>>;

function read(snapshot: DocumentSnapshot, scope: Scope, expected?: string, parent?: string): Copy {
  const row = snapshot.data();
  if (expected && (!row || row.epoch !== expected)) throw new Error('reader-revoked');
  if (row && (row.schema !== 1 || !/^[a-f0-9-]{36}$/.test(row.epoch) || row.parent !== parent)) {
    throw new Error('invalid-reader-data');
  }
  const data = row ? decode(row.payload, scope) : {};
  return { epoch: row?.epoch ?? crypto.randomUUID(), base: data, data };
}
function record(copy: Copy, scope: Scope, parent?: string) {
  return { schema:1, epoch:copy.epoch, payload:encode(copy.data, scope), ...(parent ? {parent} : {}) };
}
const lists = (db: Firestore, uid: string) => doc(db, 'readers', uid);
const ledger = (db: Firestore, uid: string) => doc(db, 'readerBooks', uid);

// Only explicit user actions may create a document. A browser with an old session
// must never recreate a deleted account or a revoked book when it reconnects.
export function linkReader(db: Firestore, uid: string, incoming: Values) {
  const ref = lists(db, uid);
  return runTransaction(db, async tx => {
    const snapshot = await tx.get(ref);
    const copy = read(snapshot, 'lists');
    const data = reconcile({}, incoming, copy.data, true);
    if (!snapshot.exists() || !equal(data, copy.data)) tx.set(ref, record({...copy, data}, 'lists'));
    return { epoch: copy.epoch, base: data, data };
  });
}

export function enableBook(db: Firestore, s: Session, incoming: Values) {
  const ref = ledger(db, s.uid);
  return runTransaction(db, async tx => {
    read(await tx.get(lists(db, s.uid)), 'lists', s.lists.epoch);
    const snapshot = await tx.get(ref);
    const copy = read(snapshot, 'book', undefined, s.lists.epoch);
    const data = reconcile({}, incoming, copy.data, true);
    if (!snapshot.exists() || !equal(data, copy.data)) tx.set(ref, record({...copy, data}, 'book', s.lists.epoch));
    return { epoch: copy.epoch, base: data, data };
  });
}

export function synchronize(db: Firestore, s: Session) {
  const main = lists(db, s.uid);
  const book = ledger(db, s.uid);
  return runTransaction(db, async tx => {
    const remote = read(await tx.get(main), 'lists', s.lists.epoch);
    const data = reconcile(s.lists.base, s.lists.data, remote.data);
    const receipt = s.book ? await tx.get(book) : null;
    const other = s.book && receipt?.data()?.epoch === s.book.epoch
      ? read(receipt, 'book', s.book.epoch, s.lists.epoch) : null;
    const records = other && s.book ? reconcile(s.book.base, s.book.data, other.data) : null;
    if (!equal(data, remote.data)) tx.set(main, record({...remote, data}, 'lists'));
    if (other && records && !equal(records, other.data)) {
      tx.set(book, record({...other, data: records}, 'book', s.lists.epoch));
    }
    return { data, records };
  });
}

export function removeBook(db: Firestore, s: Session) {
  const ref = ledger(db, s.uid);
  return runTransaction(db, async tx => {
    const snapshot = await tx.get(ref);
    const current = read(snapshot, 'book', s.book!.epoch, s.lists.epoch);
    tx.delete(ref);
    return reconcile(s.book!.base, s.book!.data, current.data);
  });
}

export function removeCloud(db: Firestore, uid: string) {
  return runTransaction(db, async tx => {
    tx.delete(ledger(db, uid));
    tx.delete(lists(db, uid));
  });
}
