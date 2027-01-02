// Start Firebase emulators for demo-chiisoku-readers, then run this test explicitly.
// There is intentionally no production option or fallback.
import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, GoogleAuthProvider, signInWithCredential, signInAnonymously } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, setLogLevel, setDoc, doc, getDoc, getDocs, collection, deleteDoc } from 'firebase/firestore/lite';
import { linkReader, enableBook, removeBook, synchronize, removeCloud } from '../src/scripts/reader-cloud.ts';
import { life } from '../src/scripts/reader-model.ts';

setLogLevel('silent');
const denied = error => error.code === 'permission-denied';
async function client(t, type = 'google', sub = crypto.randomUUID()) {
  const app = initializeApp({projectId:'demo-chiisoku-readers', apiKey:'demo-key'},crypto.randomUUID());
  t.after(() => deleteApp(app));
  const auth = getAuth(app);
  connectAuthEmulator(auth,'http://127.0.0.1:19118',{disableWarnings:true});
  const db = getFirestore(app);
  connectFirestoreEmulator(db,'127.0.0.1',18118);
  if (type === 'google') {
    const profile = {sub, email:sub+'@example.com', email_verified:true};
    await signInWithCredential(auth,GoogleAuthProvider.credential(JSON.stringify(profile)));
  } else if (type === 'anon') await signInAnonymously(auth);
  return { db, uid:auth.currentUser?.uid, sub };
}

test('owner can read their own lists, other clients cannot read, list, write or delete them', async t => {
  const {db,uid} = await client(t);
  const data = { [life+'want:i-a']:'1234' };
  const lists = await linkReader(db,uid,data);
  const reader = doc(db,'readers',uid);
  const book = doc(db,'readerBooks',uid);
  assert.ok((await getDoc(reader)).exists());
  assert.ok(!(await getDoc(book)).exists());
  await enableBook(db,{uid,lists},{[life+'budget:2027-01']:'900'});
  assert.ok((await getDoc(book)).exists());
  for (const mode of ['guest','google','anon']) {
    const other = await client(t,mode);
    for (const path of ['readers','readerBooks']) {
      const target = doc(other.db,path,uid);
      await assert.rejects(getDoc(target),denied);
      await assert.rejects(setDoc(target,{schema:1,epoch:lists.epoch,payload:'{}'}),denied);
      await assert.rejects(deleteDoc(target),denied);
    }
    if (mode === 'anon') await assert.rejects(linkReader(other.db,other.uid,{}),denied);
  }
  await assert.rejects(getDocs(collection(db,'readers')),denied);
  await assert.rejects(getDoc(doc(db,'article_sources','test')),denied);
  const original = {schema:1,epoch:lists.epoch,payload:'{}'};
  await assert.rejects(setDoc(reader,{...original,extraneous:true}),denied);
  await assert.rejects(setDoc(reader,{...original,epoch:crypto.randomUUID()}),denied);
  await assert.rejects(setDoc(reader,{...original,payload:'あ'.repeat(270000)}),denied);
  await assert.rejects(setDoc(book,{...original,parent:crypto.randomUUID()}),denied);
  await removeCloud(db,uid);
});
test('two devices merge writes; stale books and deleted lists never silently reappear', async t => {
  const {db,uid,sub} = await client(t);
  const other = await client(t,'google',sub);
  assert.equal(other.uid,uid);
  const one = life+'own:i-1', two = life+'star:i-2', three = life+'want:i-3';
  const a = {uid, lists:await linkReader(db,uid,{[one]:'1'})};
  const b = {uid, lists:await linkReader(other.db,uid,{})};
  a.lists.data = {[two]:'2'};
  b.lists.data = {[one]:'1',[three]:'3'};
  await Promise.all([synchronize(db,a),synchronize(other.db,b)]);
  assert.deepEqual((await linkReader(db,uid,{})).data,{[two]:'2',[three]:'3'});
  const budget = life+'budget:2027-02';
  a.book = await enableBook(db,a,{[budget]:'300'});
  assert.equal((await synchronize(other.db,b)).records,null);
  b.book = await enableBook(other.db,b,{});
  assert.equal(b.book.data[budget],'300');
  b.book.data = {[budget]:'999'};
  await removeBook(db,a);
  assert.equal((await synchronize(other.db,b)).records,null);
  assert.ok(!(await getDoc(doc(db,'readerBooks',uid))).exists());
  const replacement = await enableBook(db,a,{[budget]:'600'});
  assert.notEqual(replacement.epoch,b.book.epoch);
  assert.equal((await synchronize(other.db,b)).records,null);
  assert.equal((await enableBook(db,a,{})).data[budget],'600');
  await removeCloud(db,uid);
  await assert.rejects(synchronize(other.db,b),/reader-revoked/);
  assert.ok(!(await getDoc(doc(db,'readers',uid))).exists());
  assert.ok(!(await getDoc(doc(db,'readerBooks',uid))).exists());
  const fresh = await linkReader(db,uid,{});
  assert.notEqual(fresh.epoch,a.lists.epoch);
  await assert.rejects(synchronize(db,a),/reader-revoked/);
  await removeCloud(db,uid);
});
