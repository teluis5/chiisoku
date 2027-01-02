import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advance, characters, clean, decode, dirty, encode, equal, favorites, itinerary, life,
  reconcile, saved, scopeOf, unsentBook,
} from '../src/scripts/reader-model.ts';
import worker from '../workers/crawler-logger.js';

const want = life + 'want:i-aa', own = life + 'own:i-bb';
const plan = { date: '2027-01-04', region: '東京都', itemIds: ['popup-a'], checkedTicketIds: [], checkedPackingIds: ['phone'] };
const receipt = { id: crypto.randomUUID(), name: 'パン', item: '', date: '2027-01-01', quantity: 2, amount: 840, memo: '支店' };
const purchase = life + 'purchase:' + receipt.id;
const budget = life + 'budget:2027-01';

test('blocked storage keeps the login panel locked, including direct account links', async t => {
  const states = ['guest', 'locked', 'loading'].map(readerState => ({dataset:{readerState}}));
  const listeners = [];
  const panel = {
    open: false, querySelectorAll: () => states, querySelector: () => null,
    addEventListener: type => listeners.push(type),
  };
  function replace(key, descriptor) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {configurable:true, ...descriptor});
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
  replace('window', {value:{addEventListener() {}}});
  replace('document', {value:{querySelector: () => panel}});
  replace('location', {value:{hash:'#account'}});
  replace('localStorage', {get() {throw new DOMException('Storage denied', 'SecurityError');}});
  await import('../src/scripts/reader-start.ts');
  assert.equal(panel.open, true);
  assert.deepEqual(states.filter(el => !el.hidden).map(el => el.dataset.readerState), ['locked']);
  assert.ok(!listeners.includes('toggle'));
});

test('the sync allowlist excludes authentication, notifications, coordinates, notes and view history', () => {
  for (const key of ['teluis_admin','chiisoku:watch-token:v1','chiisoku:push-token:v1','firebase:authUser',
    'chiisoku:reader:v1:active', life + 'lastSeen', life + 'shop:', life + 'want:i-1:token', 'location', '__proto__']) {
    assert.equal(scopeOf(key), null);
    assert.throws(() => encode({ [key]:'1' }, 'lists'));
  }
  const rows = { [itinerary]:JSON.stringify({...plan, notes:'only local', position:'secret'}) };
  const encoded = encode(rows,'lists');
  assert.doesNotMatch(encoded,/notes|position|secret|only local/);
  assert.deepEqual(JSON.parse(decode(encoded, 'lists')[itinerary]), plan);
});
test('purchase fields are separated in both directions even on restore', () => {
  const data = {[purchase]:JSON.stringify(receipt), [budget]:'5000'};
  const serialized = encode(data,'book');
  assert.equal(JSON.parse(decode(serialized,'book')[purchase]).memo, receipt.memo);
  assert.throws(() => encode(data,'lists'));
  assert.throws(() => decode(serialized,'lists'));
  assert.throws(() => encode({[own]:'12'},'book'));
  assert.throws(() => clean(purchase, JSON.stringify({...receipt,id:crypto.randomUUID()})));
  assert.throws(() => clean(budget,'-50'));
});
test('invalid or oversized documents cannot be written or interpreted as missing values', () => {
  assert.throws(() => decode('null','lists'));
  assert.throws(() => decode('{"__proto__":"token"}','lists'));
  assert.throws(() => clean(characters, '{"x":true}'));
  assert.throws(() => clean(saved,'["<script>"]'));
  assert.throws(() => clean(want,'null'));
  const huge = Object.fromEntries(Array.from({length:20000},(_,i) => [life+'shop:shop-'+i,'1756832470200']));
  assert.throws(() => encode(huge,'lists'),/reader-limit/);
});
test('initial guest import is additive and does not overwrite cloud plans or budgets', () => {
  const initial = {[want]:'99',[favorites]:'["a","b"]',[itinerary]:'local'};
  const remote = {[own]:'123',[favorites]:'["b","c"]',[itinerary]:'remote'};
  assert.deepEqual(reconcile({},initial,remote,true), {...remote,[want]:'99',[favorites]:'["b","c","a"]'});
  assert.deepEqual(reconcile({},{[budget]:'10'},{[budget]:'42'},true),{[budget]:'42'});
});
test('different devices keep additions and removals, including members of list fields', () => {
  const base = {[want]:'1',[saved]:'["one","two"]'};
  const client = {...base,[own]:'2',[saved]:'["two","three"]'};
  const server = {[saved]:'["one","four"]'};
  assert.deepEqual(reconcile(base,client,server),{[own]:'2',[saved]:'["four","three"]'});
  assert.deepEqual(reconcile(base,base,{}),{});
  assert.deepEqual(reconcile(base,{},base),{});
});
test('editing during a request survives acknowledgement and retries only the changes', () => {
  const s = {epoch:'a',base:{},data:{[want]:'10'}};
  const server = {...s.data,[own]:'8'};
  const ack = advance(s,{...s,data:{[characters]:'["うさぎ"]'}},server);
  assert.equal(ack.base,server);
  assert.deepEqual(ack.data,{[own]:'8',[characters]:'["うさぎ"]'});
  assert.ok(dirty({lists:ack}));
  assert.ok(!dirty({lists:{...ack,base:ack.data}}));
  assert.throws(() => advance(s,{...s,epoch:'b'},server),/reader-stale/);
  assert.equal(equal({a:'1',b:'2'},{b:'2',a:'1'}),true);
});

test('remote opt-out keeps only an offline device’s unsent additions and edits', () => {
  const old = life + 'budget:2026-12';
  const base = { [budget]:'100', [old]:'300' };
  const data = { ...base, [budget]:'250', [purchase]:JSON.stringify(receipt) };
  assert.deepEqual(unsentBook({base,data}),{[budget]:'250',[purchase]:data[purchase]});
  assert.deepEqual(unsentBook({base,data:base}),{});
  assert.deepEqual(unsentBook({base,data:{}}),{});
});

test('the public config route exposes only a valid Web SDK key and never any other bindings', async () => {
  const url = 'https://chiisoku.com/reader-config.json';
  const get = () => new Request(url);
  const env = { PRIVATE:'not-for-readers', CHIISOKU_READER_WEB_KEY:'incorrect' };
  assert.equal((await worker.fetch(get(),env,{})).status,404);
  const apiKey = 'AIza' + 'x'.repeat(35);
  env.CHIISOKU_READER_WEB_KEY = apiKey;
  assert.equal((await worker.fetch(new Request(url,{method:'POST'}),env,{})).status,404);
  const response = await worker.fetch(get(),env,{});
  assert.equal(response.headers.get('x-robots-tag'),'noindex');
  assert.deepEqual(await response.json(), {apiKey});
});
